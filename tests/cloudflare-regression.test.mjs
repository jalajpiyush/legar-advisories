// Run with Node 24+: node --test tests/cloudflare-regression.test.mjs
// All network calls are mocked; no Firebase project, payment or AI key is contacted.
import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createSign, createHash } from "node:crypto";
import { onRequest } from "../functions/api/[[path]].ts";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({format:"jwk"}), kid:"test-key", alg:"RS256" };
const project = "test-project";
const env = { FIREBASE_PROJECT_ID: project, OPENAI_API_KEY:"mock", PAYU_MERCHANT_KEY:"mock-merchant",
  PAYU_MERCHANT_SALT:"mock-salt", FIREBASE_SERVICE_ACCOUNT_JSON:JSON.stringify({
    project_id:project, client_email:"mock@example.test", private_key:privateKey.export({ type:"pkcs8",format:"pem" })
  }) };
const now = () => new Date(Date.now()+330*60_000).toISOString().slice(0,10);
const tok = uid => {
  const stamp = Math.floor(Date.now()/1000);
  const base = Buffer.from(JSON.stringify({alg:"RS256",kid:"test-key"})).toString("base64url") + "." +
    Buffer.from(JSON.stringify({sub:uid, aud:project, iss:"https://securetoken.google.com/"+project,
      email:uid+"@example.test", email_verified:true, iat:stamp, exp:stamp+3600})).toString("base64url");
  return base+"."+createSign("RSA-SHA256").update(base).sign(privateKey).toString("base64url");
};
const docs = new Map();
let counter = 0, cite = true, researchCalls = 0, documentPrompt = "";
const val = v => typeof v==="string"?{stringValue:v}:typeof v==="number"?{integerValue:String(v)}:
  typeof v==="boolean"?{booleanValue:v}: {nullValue:null};
const put = (path,data) => docs.set(path,{updateTime:String(++counter), fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,val(v)]))});
const read = (path,k) => Object.values(docs.get(path)?.fields[k]||{})[0];
const response = (data,status=200) => new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json"}});
const orig = globalThis.fetch;
globalThis.fetch = async (input, opts={}) => {
  const u = new URL(String(input));
  if (u.hostname === "www.googleapis.com") return response({keys:[jwk]});
  if (u.hostname === "oauth2.googleapis.com") return response({access_token:"trusted-test-token"});
  if (u.hostname === "api.openai.com" && u.pathname.endsWith("/responses")) {
    researchCalls++;
    return response({ output:[{type:"message",content:[{type:"output_text",text:"Test legal research.",annotations:cite?[{type:"url_citation",title:"Test citation",url:"https://example.test/law"}]:[]}]}] });
  }
  if (u.hostname === "api.openai.com" && u.pathname.endsWith("/chat/completions")) {
    documentPrompt=JSON.stringify(JSON.parse(opts.body).messages);
    return response({choices:[{message:{content:JSON.stringify({ summary:"Test summary", key_points:[], extracted_text:"Scan evidence" })}}]});
  }
  if (u.hostname !== "firestore.googleapis.com") throw Error("Unexpected external request: "+u.hostname);
  if (u.pathname.endsWith("documents:commit")) {
    const { writes } = JSON.parse(opts.body);
    const entries = writes.map(w=>[w,w.update.name.split("/documents/")[1]]);
    for (const [w,path] of entries) {
      const v=docs.get(path);
      if ((w.currentDocument.exists === false && v) ||
          (w.currentDocument.updateTime && w.currentDocument.updateTime !== v?.updateTime))
        return response({error:{status:"FAILED_PRECONDITION"}},400);
      if ((path.startsWith("payu_orders/") || path.startsWith("payments/") ||
           w.updateMask.fieldPaths.some(k=>/UsedToday|UsedMonth/.test(k))) &&
           opts.headers.authorization !== "Bearer trusted-test-token") throw Error("Untrusted sensitive write");
    }
    for (const [w,path] of entries) docs.set(path,{ updateTime:String(++counter),
       fields:{...(docs.get(path)?.fields||{}), ...w.update.fields} });
    return response({});
  }
  const path=u.pathname.split("/documents/")[1];
  if(path==="plans")return response({documents:[]});
  const d=docs.get(path);
  return d ? response(d):response({error:{status:"NOT_FOUND"}},404);
};
const call = (path,body,uid="alice",envOverride=env,method=body===undefined?"GET":"POST") => onRequest({
  request:new Request("https://delalpha.example/api/"+path,{
    method, headers:{...(uid?{authorization:"Bearer "+tok(uid)}:{}), ...(body===undefined?{}:{"content-type":"application/json"})},
    ...(body===undefined?{}:{body:JSON.stringify(body)})
  }), env:envOverride, params:{}
});
const law={country:"IN",region:""};
test("concurrent requests cannot exceed free chat limit",async()=>{
  put("users/alice",{plan:"free",chatUsedToday:19,chatUsedMonth:19,lastChatDate:now(),lastChatMonth:now().slice(0,7)});
  const before=researchCalls;
  const results=await Promise.all([call("research",{query:"one",applicableLaw:law}), call("research",{query:"two",applicableLaw:law})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,429]);
  assert.equal(read("users/alice","chatUsedToday"),"20");
  assert.equal(researchCalls-before,1);
  const successful=await results.find(r=>r.ok).json();
  assert.equal(successful.sources[0].officialSource,false);
});
test("unconfigured trusted usage fails closed, research without sources is not returned",async()=>{
  put("users/alice",{plan:"free",chatUsedToday:0,lastChatDate:now()});
  const before=researchCalls;
  assert.equal((await call("research",{query:"law",applicableLaw:law},"alice",{...env,FIREBASE_SERVICE_ACCOUNT_JSON:undefined})).status,503);
  assert.equal(researchCalls,before);
  cite=false;
  assert.equal((await call("research",{query:"law",applicableLaw:law})).status,503);
  assert.equal(read("users/alice","chatUsedToday"),"0");
  cite=true;
});
test("prepared document uses selected law and reports analysed text limit",async()=>{
  put("users/alice",{plan:"free"});
  const raw="a".repeat(41000);
  const r=await call("legal-docs/upload",{name:"sample.pdf",text:raw,applicableLaw:{country:"GB",region:"England"}});
  assert.equal(r.status,200);
  const data=await r.json();
  assert.equal(data.excerpt.length,40000);
  assert.equal(data.truncated,true);
  assert.match(documentPrompt,/England/);
});
test("payment requires a stored order and replay is idempotent",async()=>{
  put("users/alice",{plan:"free"});
  const order=await call("payu/create-order",{planId:"plan_individual_monthly"});
  assert.equal(order.status,200);
  const { params }=await order.json();
  const callback={...params,status:"success",mihpayid:"test-gateway-id"};
  const hash = f => createHash("sha512").update(`${env.PAYU_MERCHANT_SALT}|${f.status}||||||${f.udf5}|${f.udf4}|${f.udf3}|${f.udf2}|${f.udf1}|${f.email}|${f.firstname}|${f.productinfo}|${f.amount}|${f.txnid}|${env.PAYU_MERCHANT_KEY}`).digest("hex");
  const wrong={...callback,amount:"1.00"}; wrong.hash=hash(wrong);
  assert.equal((await call("payu/webhook",wrong,null)).status,503);
  assert.equal(read("users/alice","plan"),"free");
  callback.hash=hash(callback);
  const first=await call("payu/webhook",callback,null); assert.equal(first.status,200);
  const expiry=read("users/alice","subscriptionExpiry");
  assert.ok(expiry);
  const replay=await call("payu/webhook",callback,null); assert.equal(replay.status,200);
  assert.equal(read("users/alice","subscriptionExpiry"),expiry);
  assert.equal(read("payu_orders/"+params.txnid,"status"),"activated");
});
test("cloud revisions reject stale writes and accounts are isolated",async()=>{
  put("users/alice",{plan:"free"});put("users/bob",{plan:"free"});
  const g=await call("user/app-data?key=settings"); const initial=await g.json();
  assert.equal(initial.value,"");
  const body={key:"settings",value:"alice data",revision:initial.revision};
  assert.equal((await call("user/app-data",body,"alice",env,"PUT")).status,200);
  assert.equal((await call("user/app-data",{...body,value:"stale"},"alice",env,"PUT")).status,409);
  assert.equal((await (await call("user/app-data?key=settings",undefined,"bob")).json()).value,"");
  assert.equal((await (await call("user/app-data?key=settings")).json()).value,"alice data");
});
test("preview guard blocks an unset or production Firebase project before authentication",async()=>{
  const unsafe={...env,REQUIRE_STAGING_FIREBASE:"true",FIREBASE_PROJECT_ID:undefined};
  const health=await call("health",undefined,null,unsafe);
  assert.equal(health.status,503);
  assert.equal((await health.json()).stagingValid,false);
  assert.equal((await call("research",{query:"test"},null,unsafe)).status,503);
  assert.equal((await call("health",undefined,null,{...unsafe,FIREBASE_PROJECT_ID:"legal-advisories"})).status,503);
});
test("preview guard confirms separate project and rejects mismatched service-account project",async()=>{
  const safe={...env,REQUIRE_STAGING_FIREBASE:"true"};
  const r=await call("health",undefined,null,safe);
  assert.equal(r.status,200);
  const state=await r.json();
  assert.equal(state.firebaseProjectId,project);
  assert.equal(state.stagingValid,true);
  assert.equal(state.capabilities.trustedUsageConfigured,true);
  const mismatched={...safe,FIREBASE_SERVICE_ACCOUNT_JSON:JSON.stringify({...JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON),project_id:"another-project"})};
  const health=await call("health",undefined,null,mismatched);
  assert.equal((await health.json()).capabilities.trustedUsageConfigured,false);
  assert.equal((await call("research",{query:"test",applicableLaw:law},"alice",mismatched)).status,503);
});
test("guarded preview cannot create a live payment order",async()=>{
  const staging={...env,REQUIRE_STAGING_FIREBASE:"true",PAYU_BASE_URL:"https://secure.payu.in"};
  assert.equal((await call("payu/create-order",{planId:"plan_individual_monthly"},"alice",staging)).status,503);
  const result=await call("payu/create-order",{planId:"plan_individual_monthly"},"alice",{...staging,PAYU_BASE_URL:"https://test.payu.in"});
  assert.equal(result.status,200);
  assert.equal((await result.json()).action,"https://test.payu.in/_payment");
});
test.after(()=>{globalThis.fetch=orig});
