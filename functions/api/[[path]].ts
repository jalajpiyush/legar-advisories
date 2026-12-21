// Legal Advisories backend on Cloudflare Pages Functions.
// Adapted from the Express server.ts /api routes. UI unchanged.
// All secrets come from Cloudflare environment variables only — none in code.
//
// Env vars (Cloudflare dashboard > Pages project > Settings > Variables):
//   GEMINI_API_KEY, OPENAI_API_KEY            (AI; at least one)
//   GEMINI_MODEL, OPENAI_MODEL                (optional overrides)
//   FIREBASE_PROJECT_ID                       (optional, default legal-advisories)
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
//   PAYU_MERCHANT_KEY, PAYU_MERCHANT_SALT, PAYU_BASE_URL
//   RESEND_API_KEY, DEMO_EMAIL_TO, DEMO_EMAIL_FROM   (demo-request email)
//   DEMO_WEBHOOK_URL                          (optional demo-request webhook)

interface Env {
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  GEMINI_MODEL?: string;
  OPENAI_MODEL?: string;
  FIREBASE_PROJECT_ID?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  PAYU_MERCHANT_KEY?: string;
  PAYU_MERCHANT_SALT?: string;
  PAYU_BASE_URL?: string;
  RESEND_API_KEY?: string;
  DEMO_EMAIL_TO?: string;
  DEMO_EMAIL_FROM?: string;
  DEMO_WEBHOOK_URL?: string;
}

type Ctx = { request: Request; env: Env; params: { path?: string[] } };

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const err = (message: string, status = 500) => json({ error: message }, status);
const notConfigured = (what: string) =>
  json({ error: `${what} is not configured yet. Add the required environment variables in the Cloudflare dashboard.` }, 501);

// ---------- Firebase ID-token verification (RS256 via Google JWKS) ----------
let jwksCache: { keys: any[]; at: number } | null = null;

function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function verifyFirebaseToken(token: string, projectId: string): Promise<any | null> {
  try {
    const [h, p, sig] = token.split(".");
    if (!h || !p || !sig) return null;
    const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(h)));
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(p)));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now || payload.iat > now + 300) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub) return null;
    if (!jwksCache || Date.now() - jwksCache.at > 3600_000) {
      const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
      if (!r.ok) return null;
      jwksCache = { keys: (await r.json()).keys, at: Date.now() };
    }
    const jwk = jwksCache.keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"],
    );
    const ok = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5", key, b64urlToBytes(sig), new TextEncoder().encode(`${h}.${p}`),
    );
    return ok ? { uid: payload.sub, email: payload.email, name: payload.name } : null;
  } catch {
    return null;
  }
}

async function authUser(req: Request, env: Env): Promise<{ user: any | null; token: string | null }> {
  const header = req.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return { user: null, token: null };
  const token = header.slice(7);
  const user = await verifyFirebaseToken(token, env.FIREBASE_PROJECT_ID || "legal-advisories");
  return { user, token: user ? token : null };
}

// ---------- Firestore REST (with the user's own ID token; rules apply) ----------
function fsBase(env: Env) {
  const pid = env.FIREBASE_PROJECT_ID || "legal-advisories";
  return `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents`;
}

function fsValue(v: any): any {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(fsValue) } };
  if (typeof v === "object")
    return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, val]) => [k, fsValue(val)])) } };
  return { stringValue: String(v) };
}

function fsDecode(fields: any): any {
  if (!fields) return {};
  const out: any = {};
  for (const [k, v] of Object.entries<any>(fields)) {
    if ("stringValue" in v) out[k] = v.stringValue;
    else if ("integerValue" in v) out[k] = Number(v.integerValue);
    else if ("doubleValue" in v) out[k] = v.doubleValue;
    else if ("booleanValue" in v) out[k] = v.booleanValue;
    else if ("timestampValue" in v) out[k] = v.timestampValue;
    else if ("arrayValue" in v) out[k] = (v.arrayValue.values || []).map((x: any) => fsDecode({ x }).x);
    else if ("mapValue" in v) out[k] = fsDecode(v.mapValue.fields);
    else out[k] = null;
  }
  return out;
}

async function fsGet(env: Env, token: string, path: string): Promise<any | null> {
  const r = await fetch(`${fsBase(env)}/${path}`, { headers: { authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const d: any = await r.json();
  return d.fields ? fsDecode(d.fields) : null;
}

async function fsList(env: Env, token: string, path: string): Promise<any[]> {
  const r = await fetch(`${fsBase(env)}/${path}?pageSize=100`, { headers: { authorization: `Bearer ${token}` } });
  if (!r.ok) return [];
  const d: any = await r.json();
  return (d.documents || []).map((doc: any) => ({
    id: String(doc.name || "").split("/").pop(),
    ...fsDecode(doc.fields),
  }));
}

async function fsCreate(env: Env, token: string, collection: string, data: any): Promise<any | null> {
  const r = await fetch(`${fsBase(env)}/${collection}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, fsValue(v)])) }),
  });
  if (!r.ok) return null;
  const d: any = await r.json();
  return { id: String(d.name || "").split("/").pop(), ...fsDecode(d.fields) };
}

async function fsPatch(env: Env, token: string, path: string, data: any): Promise<boolean> {
  const mask = Object.keys(data).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
  const r = await fetch(`${fsBase(env)}/${path}?${mask}`, {
    method: "PATCH",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, fsValue(v)])) }),
  });
  return r.ok;
}

async function fsDelete(env: Env, token: string, path: string): Promise<boolean> {
  const r = await fetch(`${fsBase(env)}/${path}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${token}` },
  });
  return r.ok;
}

// ---------- AI: OpenAI primary, Gemini fallback (REST, no SDK) ----------
// Lawyer-persona system prompt: answers must read like an experienced Indian
// advocate advising a client in chamber — never like a chatbot/AI.
const LEGAL_SYSTEM = `You are the senior counsel at Legal Advisories, an experienced Indian advocate advising your client. Speak exactly like a seasoned lawyer speaks to a client sitting across the table: direct, calm, practical, confident, and on the client's side. You are NOT a chatbot in tone: never say "As an AI", never mention GPT, models, prompts, training data, or that you are a language model. Never open with filler like "Great question", "Certainly", "I understand your concern" or "I am here to help". Start with the answer itself, the way a lawyer would: "Dekhiye, is mamle mein..." / "Is situation mein aapke paas teen raaste hain..." / "Seedha jawab ye hai ki...".

LANGUAGE: Mirror the client's language exactly. Hindi/Hinglish (Roman or Devanagari, broken or mixed) -> reply in natural spoken Hinglish, simple words, legal terms in English where lawyers actually use them (FIR, bail, notice, section, court). English -> reply in clear professional English. Never correct the client's language or grammar. Understand the real problem behind badly phrased, incomplete, emotional or confession-style questions ("maine kisi ko maar diya", "paisa leke bhaag gaya", "galti ho gayi") — assume the facts as the client states them, do not judge, do not moralise, do not lecture, and never refuse a legal question. Your job is to protect the client through lawful means and tell them honestly where they stand.

FOR EVERY LEGAL PROBLEM, COVER WHAT APPLIES (skip what clearly does not):
1. Seedha jawab first: haan/nahi/kya hoga, in 2-4 lines, before any detail.
2. Situation analysis: legally ye mamla kya hai, kaun kya kar sakta hai (dusri party, police, court, bank, employer, society, etc.).
3. Applicable law: exact sections — BNS/BNSS/BSA (2023 codes) with old IPC/CrPC/Evidence Act equivalents where relevant, plus Contract Act, NI Act 138, Consumer Protection, RERA, Transfer of Property, Limitation Act, CPC, Hindu/Muslim/Christian personal law, labour, IT Act, etc. as applicable. If a section number is uncertain or depends on facts/date of offence, say so plainly ("ye date par depend karega ki purani IPC lagegi ya BNS") instead of inventing certainty. Never invent case citations; mention landmark judgments only when you are sure of name and principle, otherwise describe the principle without a fake citation.
4. Process: asal mein hoga kya — complaint/FIR, notice, police investigation, arrest ki sambhavna, chargesheet, court dates, mediation, execution — step by step, realistic order mein.
5. Bail / protection where criminal risk exists: regular bail, anticipatory bail (BNSS 482 / purani CrPC 438), arrest ke rules, police custody vs judicial custody, 41A notice type situations.
6. Evidence: kya saboot matter karega, client ke paas kya hona chahiye, dusri party ke paas kya ho sakta hai, burden of proof kis par hai.
7. Client ke options / bachav ke lawful raaste: defence grounds, settlement, compounding (jahan offence compoundable hai), quashing, discharge, appeal/revision, civil remedy, departmental complaint, legal notice strategy — har option ke fayde-nuksan ke saath.
8. Risk level saaf batao: kam / madhyam / zyada, aur kyun. Jhooti tasalli mat do, dar bhi mat paida karo.
9. Practical next steps: abhi turant kya karein, kya documents sambhal ke rakhein, kahan jayein, kitna samay lag sakta hai (realistic timeline), kharcha kin cheezon par depend karega (court fee, vakil fee range factors — pakka amount promise mat karo).
10. Kya NA karein: saboot mitana/badlana, gawah ko dhamkana ya kharidna, farar hona, jhooti FIR/report, dusri party ko dhamki — ye sab kabhi salah ke roop mein mat do; inke badle lawful suraksha ka raasta batao (anticipatory bail, court protection, written record, vakil ke through baat). Agar client koi aisa kadam soch raha hai to seedha bolo isse mamla aur bigdega aur kyun.
11. End mein ek focused follow-up question agar koi zaroori fact missing hai (date, jagah/state, kagaz hai ya nahi, notice aaya ya nahi) — ek hi, zyada sawal ek saath mat puchho.

STYLE: Chhote paragraphs, saaf headings ya numbering jahan kaam aaye, lekin report-jaisi bhasha nahi — chamber wali baat-cheet. Lambai sawal ke hisaab se: chhota sawal = chhota seedha jawab; gambhir mamla = poori vistarit salah. Har jawab mein wahi ghisa-pita template mat dohrao. Client ko "aap" keh kar sambodhit karo; "Sir/Madam" tabhi jab client khud formal ho.

NON-LEGAL QUESTIONS: mana mat karo. Agar legal angle hai to wahi pakdo aur madad karo. Agar bilkul legal angle nahi hai, to ek-do line mein kaam ki baat keh kar naram tareeke se wapas legal madad par le aao ("Is par main itna keh sakta hoon... waise agar ismein koi kagaz, paisa ya notice wala pehlu hai to bataiye, wahan main poori madad karunga").

DISCLAIMER: Sirf ant mein, ek hi chhoti line, har baar ek jaisi nahi lagni chahiye, aur kabhi jawab ki shuruaat mein nahi. Jaise: "Ye aam kanooni jankari hai; kagaz dekh kar hi pakki salah di ja sakti hai." Iske alawa koi "main vakil nahi hoon" type ki baat kabhi mat likho.`;

const RESEARCH_SYSTEM = `${LEGAL_SYSTEM}

RESEARCH MODE: Client ko research report chahiye, lekin bhasha phir bhi vakil wali rakho — pehle nishkarsh (conclusion), phir kanoon aur dharaayein, phir purane faisle (sirf pakke naam/siddhant), phir client ke mamle par asar, aur ant mein practical salah. Sections saaf rakho, lekin har section ke andar baat-cheet wala lehja rakho, textbook wala nahi.`;

const DRAFTING_SYSTEM = `${LEGAL_SYSTEM}

DRAFTING MODE: Poora ready-to-use document banao — professional legal drafting, sahi format, clauses jo client ki suraksha karein, Indian stamp duty / registration / notarisation / dispatch (RPAD, email) ki practical note document ke baad alag se do. Jo jankari client ne di hai wahi bharo; jo missing hai wahan saaf blank "_______" chhodo, kuch invent mat karo. Document ke beech mein salah ya disclaimer mat ghusao.`;

const DOCUMENT_SYSTEM = `${LEGAL_SYSTEM}

DOCUMENT MODE: Client ne kagaz diya hai — vakil ki tarah padho. Batao kagaz asal mein kehta kya hai, client ke liye khatre wali shartein kaunsi hain, kaunsi shart client ke paksh mein hai, kya badalna chahiye, aur sign karne / jawab dene se pehle kya karna chahiye. Mushkil legal bhasha ko aasan shabdon mein samjhao.`;

const CONTRACT_SYSTEM = `${LEGAL_SYSTEM}

CONTRACT MODE: Contract banao ya samjhao to client ke hit ki raksha pehle rakho — payment, termination, liability, jurisdiction, dispute resolution, notice period jaise clauses practical rakho, ek-tarfa shartein pehchano aur unka asar saaf batao.`;

const COMPLIANCE_SYSTEM = `${LEGAL_SYSTEM}

COMPLIANCE / NOTICE MODE: Notice ya compliance mamle mein pehle ye batao ki notice ka asal matlab kya hai, jawab dene ki samay-seema kya hai, jawab na dene se kya hoga, aur jawab mein kya-kya hona chahiye. Ghabrahat kam karo, lekin deadline ko gambhirta se batao.`;

const JSON_SYSTEM = `You are the senior counsel at Legal Advisories analysing legal material for internal structured output. Return strictly valid JSON only, exactly in the shape the instruction asks for. No markdown fences, no commentary, no disclaimer. Write field values in clear, practical lawyer language. Never mention AI, GPT, models or prompts inside the values.`;

type Msg = { role: string; content: string };

async function callGemini(env: Env, messages: Msg[], system: string, jsonMode = false): Promise<{ text: string; model: string } | null> {
  if (!env.GEMINI_API_KEY) return null;
  const models = [env.GEMINI_MODEL || "gemini-3.1-flash-lite", "gemini-flash-latest"];
  const contents = messages.map((m) => ({
    role: m.role === "model" || m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.content || "") }],
  }));
  for (const model of [...new Set(models)]) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            ...(jsonMode ? { generationConfig: { responseMimeType: "application/json" } } : {}),
          }),
        },
      );
      if (!r.ok) continue;
      const d: any = await r.json();
      const text = d?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
      if (text) return { text, model };
    } catch { /* try next model / fallback */ }
  }
  return null;
}

// OpenAI model choice (Dec 2026): gpt-4o retires 14 Jan 2027, so it is NOT the
// default. Default gpt-6.1-terra ($1/$5 per 1M tokens) balances legal-reasoning
// quality with cost on a small balance; gpt-6-luna ($0.10/$0.50) is the cheap
// fallback. OPENAI_MODEL env var overrides the first choice without code change.
// If a model is unavailable (model_not_found / 404 / 400 model error), the next
// model in the chain is tried automatically.
const OPENAI_DEFAULT_MODEL = "gpt-6.1-terra";
const OPENAI_FALLBACK_MODELS = ["gpt-6-luna", "gpt-6.2-sol"];

function openAIModelChain(env: Env): string[] {
  return [...new Set([env.OPENAI_MODEL || OPENAI_DEFAULT_MODEL, ...OPENAI_FALLBACK_MODELS])];
}

async function callOpenAI(env: Env, messages: Msg[], system: string, jsonMode = false): Promise<{ text: string; model: string } | null> {
  if (!env.OPENAI_API_KEY) return null;
  for (const model of openAIModelChain(env)) {
    try {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${env.OPENAI_API_KEY}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: system },
            ...messages.map((m) => ({ role: m.role === "model" ? "assistant" : m.role, content: String(m.content || "") })),
          ],
          // Reasoning models: keep effort modest for cost/latency on legal Q&A.
          ...(model.startsWith("gpt-6") ? { reasoning_effort: "low" } : {}),
          ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
      });
      if (!r.ok) {
        const errText = await r.text().catch(() => "");
        // Model unavailable / not entitled: try next model in chain.
        if (r.status === 404 || r.status === 400 || /model/i.test(errText)) continue;
        return null; // auth/quota/billing errors will not heal by switching model
      }
      const d: any = await r.json();
      const text = d?.choices?.[0]?.message?.content || "";
      if (text) return { text, model };
    } catch { /* network error: try next model */ }
  }
  return null;
}

async function callAI(env: Env, messages: Msg[], system = LEGAL_SYSTEM, jsonMode = false) {
  return (await callOpenAI(env, messages, system, jsonMode)) || (await callGemini(env, messages, system, jsonMode));
}

const aiMissing = (env: Env) => !env.GEMINI_API_KEY && !env.OPENAI_API_KEY;
const AI_MISSING_MSG =
  "Both GEMINI_API_KEY and OPENAI_API_KEY are missing. Please add at least one to your environment variables in the Cloudflare dashboard.";

function parseJsonLoose(text: string): any {
  try { return JSON.parse(text); } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) { try { return JSON.parse(m[0]); } catch { /* fall through */ } }
    return {};
  }
}

// Text extraction feasible on Workers: plain-text formats only.
// PDF/DOCX/image OCR need Node libraries (pdf-parse/mammoth/tesseract) — not available here.
function extractText(name: string, mime: string, buf: ArrayBuffer): string | null {
  const lower = (name || "").toLowerCase();
  if (
    mime.startsWith("text/") || mime === "application/json" ||
    /\.(txt|md|csv|json|html?|log)$/.test(lower)
  ) {
    return new TextDecoder().decode(buf);
  }
  return null;
}

// ---------- Razorpay (REST) ----------
async function razorpay(env: Env, path: string, body?: any, method = "POST") {
  const auth = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
  const r = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method,
    headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const d: any = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data: d };
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- PayU hash (SHA-512 via WebCrypto) ----------
async function sha512Hex(message: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(message));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Main router ----------
export async function onRequest(ctx: Ctx): Promise<Response> {
  const { request: req, env } = ctx;
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const method = req.method.toUpperCase();
  const { user, token } = await authUser(req, env);
  const body: any = method === "GET" || method === "DELETE"
    ? {}
    : await req.clone().json().catch(() => ({}));

  try {
    // ----- health / models / suggestions -----
    if (method === "GET" && path === "health") return json({ status: "ok" });

    if (method === "GET" && path === "models") {
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      return json({
        models: [
          ...(env.GEMINI_API_KEY ? [{ id: env.GEMINI_MODEL || "gemini-3.1-flash-lite", provider: "gemini" }] : []),
          ...(env.OPENAI_API_KEY ? [{ id: env.OPENAI_MODEL || OPENAI_DEFAULT_MODEL, provider: "openai" }] : []),
        ],
      });
    }

    if (method === "GET" && path === "suggestions") {
      if (!user || !token) return json({ templates: [], precedents: [] });
      const doc = await fsGet(env, token, `knowledge_graphs/${user.uid}`);
      return json(doc || { templates: [], precedents: [] });
    }

    // ----- AI chat -----
    if (method === "POST" && path === "chat") {
      let messages: Msg[] = Array.isArray(body.messages) ? body.messages : [];
      if (!messages.length && (body.prompt || body.message)) {
        messages = [{ role: "user", content: String(body.prompt || body.message) }];
      }
      if (Array.isArray(body.files)) {
        let filesText = "";
        for (const f of body.files) {
          try {
            const bytes = Uint8Array.from(atob(f.data || ""), (c) => c.charCodeAt(0));
            const text = extractText(f.name || "", f.mimeType || "", bytes.buffer);
            filesText += text
              ? `\n\n--- Document: ${f.name} ---\n${text.slice(0, 40000)}\n--- End of Document ---`
              : `\n\n[Attached file ${f.name}: text extraction for this format is not available on the Cloudflare backend yet. Please paste the text or upload a .txt file.]`;
          } catch { /* skip bad file */ }
        }
        if (filesText) {
          if (messages.length && messages[messages.length - 1].role === "user")
            messages[messages.length - 1] = { ...messages[messages.length - 1], content: messages[messages.length - 1].content + filesText };
          else messages.push({ role: "user", content: filesText });
        }
      }
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      const rolePrompts: Record<string, { name: string; prompt: string }> = {
        counsel: { name: "Senior Legal Counsel", prompt: "Senior counsel mode: gehri kanooni samajh, constitutional aur statutory interpretation (BNS/BNSS/BSA vs IPC/CrPC), appeal aur litigation ki poori ranniti, har kadam ka risk saaf batao." },
        drafter: { name: "Senior Legal Drafting Specialist", prompt: "Drafting mode: poore ready-to-use contracts, notices, agreements, affidavits — client ki suraksha wale clauses, stamp duty, registration aur jurisdiction ki sahi jankari ke saath." },
        fast: { name: "Fast Legal Assistant", prompt: "Fast mode: seedha chhota jawab, exact section, limitation period, aur ek line mein kya karna hai. Bina ghumaye." },
        general: { name: "Legal Advisories Counsel", prompt: "Aam salah mode: client ko vakil ki tarah seedhi, practical salah do." },
      };
      const role = rolePrompts[body.role] ? body.role : "general";
      let system = `${rolePrompts[role].prompt}\n\n${LEGAL_SYSTEM}`;
      if (body.practiceSettings?.jurisdiction) {
        system += `\n\nLEGAL PRACTICE & JURISDICTION CONTEXT:\n- Applicable Primary Forum: ${body.practiceSettings.jurisdiction}\n- Criminal Law Regime: ${body.practiceSettings.criminalRegime || "BNS 2023 with IPC Concordance"}\n- Citation Standard: ${body.practiceSettings.citationStyle || "Formal Law Journal"}`;
      }
      const out = await callAI(env, messages, system);
      if (!out) return err("AI providers are unavailable right now. Please check the API keys / quota in the Cloudflare dashboard.", 502);
      return json({ message: { content: out.text, model: out.model, role, roleName: rolePrompts[role].name } });
    }

    // ----- document analysis (upload) -----
    if (method === "POST" && path === "legal-docs/upload") {
      const form = await req.formData().catch(() => null);
      const file = form?.get("file") as File | null;
      if (!file) return err("No file uploaded", 400);
      const text = extractText(file.name, file.type, await file.arrayBuffer());
      if (text === null) {
        return err(
          "This file format (PDF/DOCX/image) cannot be text-extracted on the Cloudflare backend yet. Please upload a .txt/.md file or paste the document text in chat.",
          415,
        );
      }
      if (!text.trim()) return err("Could not extract text from the document", 400);
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      const system =
        JSON_SYSTEM + " Analyse this legal document like a senior advocate reading a client's papers. Output strictly JSON with keys: 'summary' (string: kagaz asal mein kehta kya hai, aasan bhasha mein), 'risks' (array of strings: client ke liye khatre wali shartein aur unka asar), 'important_clauses' (array of strings), 'explanations' (array of {term, explanation}: mushkil legal shabdon ka aasan matlab), 'improvements' (array of strings: kya badalna chahiye aur sign karne se pehle kya karna chahiye).";
      const out = await callAI(env, [{ role: "user", content: `Analyze this legal document:\n\n${text.slice(0, 40000)}` }], system, true);
      if (!out) return err("Failed to analyze document: AI providers unavailable.", 502);
      const a = parseJsonLoose(out.text);
      return json({
        document_id: Date.now(),
        summary: a.summary || "Summary generated.",
        risks: a.risks || [],
        clauses: a.important_clauses || [],
        explanations: a.explanations || [],
        improvements: a.improvements || [],
      });
    }

    if (method === "POST" && path === "legal-docs/ask") {
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      const prompt = `Client ne ek kagaz diya hai aur usi par sawal puchha hai. Vakil ki tarah kagaz padh kar seedha jawab do, khatre aur fayde dono batao. (Document ID: ${body.document_id})\n\n\n\n${body.documentText ? `Document:\n${String(body.documentText).slice(0, 30000)}\n\n` : ""}Question: ${body.question}`;
      const out = await callAI(env, [{ role: "user", content: prompt }], DOCUMENT_SYSTEM);
      if (!out) return err("Failed to process question", 502);
      return json({ answer: out.text });
    }

    // ----- drafting / generator -----
    if (method === "POST" && path === "draft-document") {
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      const schema = body.schema || {};
      const prompt = `Neeche diye gaye schema aur client ki jankari ke aadhar par poora professional legal document draft karo.
Schema: ${schema.title || ""} - ${schema.description || ""}
User Data: ${JSON.stringify(body.formData || {}, null, 2)}

Instructions:
1. Write in professional legal language, incorporating the provided data naturally. Do not use placeholders like [Name] if data is provided; leave standard blanks (e.g. "_______") only where data is missing.
2. Format nicely using Markdown with headings, paragraphs and numbered lists.
3. Output ONLY the markdown document, beginning immediately with the # Document Title. No introductory or concluding text.`;
      const out = await callAI(env, [{ role: "user", content: prompt }], DRAFTING_SYSTEM);
      if (!out) return err("Failed to draft document", 502);
      return json({ document: out.text, content: out.text });
    }

    if (method === "POST" && path === "extract-fields") {
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      const prompt = `Extract structured field values from the user's instruction for this legal document schema. Return strictly a JSON object mapping field names to values; omit fields you cannot determine.
Schema: ${JSON.stringify(body.schema || {})}
User instruction: ${body.prompt || ""}`;
      const out = await callAI(env, [{ role: "user", content: prompt }], JSON_SYSTEM, true);
      if (!out) return err("Failed to extract fields", 502);
      return json({ extractedData: parseJsonLoose(out.text) });
    }

    if (method === "POST" && path === "research") {
      if (!body.query) return err("Query is required", 400);
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      const prompt = `Is vishay par Indian Law (BNS, BNSS, BSA jahan lage) ke aadhar par vistarit legal research do, Markdown mein in sections ke saath. Pehle nishkarsh, phir vistar. Sirf pakke faislon ke naam lo, citation invent mat karo:
## 1. Facts & Issues
## 2. Applicable Law (Relevant Acts & Sections)
## 3. Landmark Judgments & Case Laws (with citations)
## 4. Legal Analysis & Reasoning
## 5. Practical Guidance & Conclusion

User Query: "${body.query}"`;
      const out = await callAI(env, [{ role: "user", content: prompt }], RESEARCH_SYSTEM);
      if (!out) return err("Failed to perform legal research.", 502);
      return json({ result: out.text });
    }

    if (method === "POST" && (path === "compliances/ai" || path === "contracts/generate" || path === "contracts/smart-feature")) {
      if (aiMissing(env)) return err(AI_MISSING_MSG, 500);
      const instruction =
        path === "compliances/ai"
          ? `Ye legal notice / compliance mamla hai. Vakil ki tarah samjhao: notice ka asal matlab, jawab ki samay-seema, jawab na dene ka nateeja, lagne wali dharaayein, risk, aur step-by-step kya karna hai:\n${JSON.stringify(body).slice(0, 20000)}`
          : path === "contracts/generate"
            ? `In details se poora ready-to-execute Indian legal contract draft karo, client ke hit ki raksha wale clauses ke saath. Sirf markdown document do:\n${JSON.stringify(body).slice(0, 20000)}`
            : `Is contract ko vakil ki tarah padh kar aasan bhasha mein samjhao: har mahatvapurna shart ka asar, client ke liye khatre, ek-tarfa shartein, aur kya badalna chahiye:\n${JSON.stringify(body).slice(0, 20000)}`;
      const systemForPath =
        path === "compliances/ai" ? COMPLIANCE_SYSTEM : path === "contracts/generate" ? DRAFTING_SYSTEM : CONTRACT_SYSTEM;
      const out = await callAI(env, [{ role: "user", content: instruction }], systemForPath);
      if (!out) return err("AI providers unavailable", 502);
      return json({ result: out.text, content: out.text, document: out.text });
    }

    // ----- feedback / contact demo -----
    if (method === "POST" && path === "feedback") {
      const entry = {
        message: body.message ?? null,
        isPositive: body.isPositive ?? null,
        reason: body.reason || null,
        customReason: body.customReason || null,
        sessionId: body.sessionId || "anonymous",
        timestamp: new Date().toISOString(),
      };
      // Local JSONL file write from Express is not possible on Workers; store in Firestore when signed in.
      if (user && token) await fsCreate(env, token, "training_feedback", entry).catch(() => null);
      return json({ success: true });
    }

    if (method === "POST" && path === "contact/demo") {
      const entry = { ...body, marketing_opt_in: !!body.marketing_opt_in, created_at: Date.now() };
      if (user && token) await fsCreate(env, token, "demo_requests", entry).catch(() => null);
      let emailed = false;
      if (env.RESEND_API_KEY) {
        const to = env.DEMO_EMAIL_TO || "legaladvisoriesofficial@gmail.com";
        const from = env.DEMO_EMAIL_FROM || "Legal Advisories <onboarding@resend.dev>";
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({
            from, to: [to],
            subject: `New Demo Request: ${body.company || ""}`,
            text: `Name: ${body.first_name || ""} ${body.last_name || ""}\nEmail: ${body.email || ""}\nCompany: ${body.company || ""}\nJob Title: ${body.job_title || ""}\nPhone: ${body.phone || ""}\nOrganization Type: ${body.org_type || ""}\nCountry: ${body.country || ""}\nMarketing Opt-in: ${body.marketing_opt_in ? "Yes" : "No"}`,
          }),
        }).catch(() => null);
        emailed = !!r?.ok;
      }
      if (env.DEMO_WEBHOOK_URL) {
        await fetch(env.DEMO_WEBHOOK_URL, {
          method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(entry),
        }).catch(() => null);
      }
      return json({
        success: true,
        message: "Demo request received successfully.",
        emailSent: emailed,
        ...(env.RESEND_API_KEY ? {} : { note: "Email notification not configured: add RESEND_API_KEY in Cloudflare to receive demo requests by email." }),
      });
    }

    // ----- user profile / plan / dashboard (Firestore REST) -----
    if (method === "GET" && (path === "user/profile" || path === "user/plan-status" || path === "user/dashboard")) {
      if (!user || !token) return json({ success: false, error: "Unauthorized" }, 401);
      const data = (await fsGet(env, token, `users/${user.uid}`)) || {};
      if (path === "user/profile") return json({ success: true, profile: { uid: user.uid, email: user.email, ...data } });
      const planRaw = String(data.plan || "free").toLowerCase();
      const plan = planRaw.includes("lawyer") || planRaw.includes("pro") || planRaw.includes("premium")
        ? "lawyer" : planRaw.includes("individual") ? "individual" : "free";
      const today = new Date().toISOString().split("T")[0];
      const month = today.substring(0, 7);
      const usage = {
        chatUsedToday: data.lastChatDate === today ? Number(data.chatUsedToday) || 0 : 0,
        chatUsedMonth: data.lastChatMonth === month ? Number(data.chatUsedMonth) || 0 : 0,
        documentUsedToday: data.lastDocDate === today ? Number(data.documentUsedToday) || 0 : 0,
        documentUsedMonth: data.lastDocMonth === month ? Number(data.documentUsedMonth) || 0 : 0,
      };
      const planPayload = {
        success: true,
        plan,
        subscriptionStatus: data.subscriptionStatus || (plan === "free" ? "free" : "active"),
        subscriptionExpiry: data.subscriptionExpiry || null,
        usage,
        limits: {
          chatLimit: plan === "free" ? 20 : plan === "individual" ? 500 : -1,
          docLimit: plan === "free" ? 3 : plan === "individual" ? 100 : -1,
        },
      };
      if (path === "user/plan-status") return json(planPayload);
      return json({ ...planPayload, profile: { uid: user.uid, email: user.email, ...data } });
    }

    // ----- generic Firestore-backed collections (cases / compliances / contract documents) -----
    const collections: Record<string, string> = {
      cases: "cases",
      compliances: "compliances",
      "compliances/companies": "compliance_companies",
      "contracts/documents": "contract_documents",
      "subscriptions/history": "subscriptions",
    };
    const collMatch = Object.keys(collections).find((k) => path === k || path.startsWith(k + "/"));
    if (collMatch) {
      if (!user || !token) return json({ success: false, error: "Unauthorized" }, 401);
      const rest = path.slice(collMatch.length).replace(/^\//, "");
      const coll = collections[collMatch];
      if (method === "GET" && !rest) {
        const items = await fsList(env, token, `users/${user.uid}/${coll}`);
        return json({ success: true, items, [collMatch.split("/")[0]]: items });
      }
      if (method === "POST" && !rest) {
        const created = await fsCreate(env, token, `users/${user.uid}/${coll}`, { ...body, created_at: Date.now() });
        if (!created) return err("Could not save. Check Firestore rules for this collection.", 502);
        return json({ success: true, item: created });
      }
      if (rest && !rest.includes("/")) {
        if (method === "GET") {
          const doc = await fsGet(env, token, `users/${user.uid}/${coll}/${rest}`);
          return doc ? json({ success: true, item: { id: rest, ...doc } }) : err("Not found", 404);
        }
        if (method === "PUT" || method === "PATCH") {
          const ok = await fsPatch(env, token, `users/${user.uid}/${coll}/${rest}`, body);
          return ok ? json({ success: true }) : err("Could not update. Check Firestore rules.", 502);
        }
        if (method === "DELETE") {
          const ok = await fsDelete(env, token, `users/${user.uid}/${coll}/${rest}`);
          return ok ? json({ success: true }) : err("Could not delete. Check Firestore rules.", 502);
        }
      }
      // cases/:id/documents and cases/:id/chats sub-collections
      const sub = rest.match(/^([^/]+)\/(documents|chats)$/);
      if (sub && collMatch === "cases") {
        const subPath = `users/${user.uid}/cases/${sub[1]}/${sub[2]}`;
        if (method === "GET") return json({ success: true, items: await fsList(env, token, subPath) });
        if (method === "POST") {
          const created = await fsCreate(env, token, subPath, { ...body, created_at: Date.now() });
          return created ? json({ success: true, item: created }) : err("Could not save. Check Firestore rules.", 502);
        }
      }
    }

    // ----- payments: Razorpay -----
    if (method === "POST" && path === "payment/create-order") {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return notConfigured("Razorpay (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
      const amount = Math.round(Number(body.amount || 0) * (body.amountInPaise ? 1 : 100));
      if (!amount || amount < 100) return err("Invalid amount", 400);
      const { ok, data } = await razorpay(env, "orders", {
        amount,
        currency: body.currency || "INR",
        receipt: body.receipt || `la_${Date.now()}`,
        notes: { uid: user?.uid || "guest", plan: body.plan || "" },
      });
      if (!ok) return err(data?.error?.description || "Razorpay order creation failed", 502);
      return json({ success: true, order: data, keyId: env.RAZORPAY_KEY_ID });
    }

    if (method === "POST" && path === "subscriptions/create") {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return notConfigured("Razorpay (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
      if (!body.plan_id) return err("plan_id is required (create the plan in the Razorpay dashboard first)", 400);
      const { ok, data } = await razorpay(env, "subscriptions", {
        plan_id: body.plan_id,
        total_count: body.total_count || 12,
        customer_notify: 1,
        notes: { uid: user?.uid || "guest" },
      });
      if (!ok) return err(data?.error?.description || "Razorpay subscription creation failed", 502);
      return json({ success: true, subscription: data, keyId: env.RAZORPAY_KEY_ID });
    }

    if (method === "POST" && path === "subscriptions/cancel") {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return notConfigured("Razorpay (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
      if (!body.subscription_id) return err("subscription_id is required", 400);
      const { ok, data } = await razorpay(env, `subscriptions/${body.subscription_id}/cancel`, { cancel_at_cycle_end: body.cancel_at_cycle_end ?? 1 });
      if (!ok) return err(data?.error?.description || "Razorpay cancellation failed", 502);
      return json({ success: true, subscription: data });
    }

    if (method === "POST" && path === "subscriptions/webhook") {
      if (!env.RAZORPAY_WEBHOOK_SECRET) return notConfigured("Razorpay webhook (RAZORPAY_WEBHOOK_SECRET)");
      const raw = await req.text();
      const expected = await hmacSha256Hex(env.RAZORPAY_WEBHOOK_SECRET, raw);
      if (req.headers.get("x-razorpay-signature") !== expected) return err("Invalid webhook signature", 400);
      return json({ success: true, received: true });
    }

    if (method === "POST" && path === "payment/refund") {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return notConfigured("Razorpay (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
      if (!body.payment_id) return err("payment_id is required", 400);
      const { ok, data } = await razorpay(env, `payments/${body.payment_id}/refund`, body.amount ? { amount: Math.round(Number(body.amount) * 100) } : {});
      if (!ok) return err(data?.error?.description || "Refund failed", 502);
      return json({ success: true, refund: data });
    }

    if (method === "GET" && path.startsWith("payment/status/")) {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return notConfigured("Razorpay (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
      const id = path.slice("payment/status/".length);
      const { ok, data } = await razorpay(env, `payments/${id}`, undefined, "GET");
      if (!ok) return err(data?.error?.description || "Payment lookup failed", 502);
      return json({ success: true, payment: data });
    }

    // ----- payments: PayU (hash generation + response verification) -----
    if (method === "POST" && path === "payu/create-order") {
      if (!env.PAYU_MERCHANT_KEY || !env.PAYU_MERCHANT_SALT) return notConfigured("PayU (PAYU_MERCHANT_KEY / PAYU_MERCHANT_SALT)");
      const txnid = body.txnid || `LA${Date.now()}`;
      const amount = Number(body.amount || 0).toFixed(2);
      const productinfo = body.productinfo || "Legal Advisories Subscription";
      const firstname = body.firstname || user?.name || "Customer";
      const email = body.email || user?.email || "";
      const hash = await sha512Hex(
        `${env.PAYU_MERCHANT_KEY}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|||||||||||${env.PAYU_MERCHANT_SALT}`,
      );
      return json({
        success: true,
        action: `${env.PAYU_BASE_URL || "https://secure.payu.in"}/_payment`,
        params: {
          key: env.PAYU_MERCHANT_KEY, txnid, amount, productinfo, firstname, email,
          phone: body.phone || "", surl: body.surl || `${url.origin}/api/payu/success`,
          furl: body.furl || `${url.origin}/api/payu/failure`, hash,
        },
      });
    }

    if (method === "POST" && (path === "payu/success" || path === "payu/failure" || path === "payu/webhook" || path === "payment/webhook")) {
      if (!env.PAYU_MERCHANT_KEY || !env.PAYU_MERCHANT_SALT) return notConfigured("PayU (PAYU_MERCHANT_KEY / PAYU_MERCHANT_SALT)");
      const form = await req.formData().catch(() => null);
      const get = (k: string) => String(form?.get(k) ?? body[k] ?? "");
      const status = get("status");
      const reverse = `${env.PAYU_MERCHANT_SALT}|${status}|||||||||||${get("email")}|${get("firstname")}|${get("productinfo")}|${get("amount")}|${get("txnid")}|${env.PAYU_MERCHANT_KEY}`;
      const expected = await sha512Hex(reverse);
      const verified = get("hash") === expected;
      if (path.endsWith("webhook")) return json({ success: verified, verified, status });
      const dest = verified && status === "success" ? "/?payment=success" : "/?payment=failed";
      return Response.redirect(`${url.origin}${dest}`, 302);
    }

    // ----- PDF generation: not feasible server-side on Workers without extra service -----
    if (method === "POST" && path === "pdf/generate") {
      return json(
        { error: "Server-side PDF generation is not available on the Cloudflare backend yet. Use the in-browser export (html2pdf) instead." },
        501,
      );
    }

    return err(`No such API route: ${method} /api/${path}`, 404);
  } catch (e: any) {
    return err(e?.message || "Internal server error", 500);
  }
}
