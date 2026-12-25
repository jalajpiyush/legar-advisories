import {type Session,type Provider,configured,initAccount,authorize,directWorkspacePermitted} from "./accounts";
export type DirectTarget="Gmail"|"Outlook"|"Google Calendar"|"Google Drive"|"OneDrive";
export const directScopes:Record<DirectTarget,string>={Gmail:"https://www.googleapis.com/auth/gmail.compose",Outlook:"Mail.ReadWrite","Google Calendar":"https://www.googleapis.com/auth/calendar.events.owned","Google Drive":"https://www.googleapis.com/auth/drive.file",OneDrive:"Files.ReadWrite"};
export async function authorizeAction(p:DirectTarget):Promise<Session>{
 if(!directWorkspacePermitted(p))throw Error("Direct account actions are unavailable until their separate provider permissions are verified. Use the draft or export option instead.");
 const scope=directScopes[p];
 if(configured(p)){await initAccount(p);return authorize(p,scope)}
 const [{auth},{OAuthProvider,GoogleAuthProvider,reauthenticateWithPopup}]=await Promise.all([import("./auth"),import("firebase/auth")]);
 const user=auth.currentUser,microsoft=p==="Outlook"||p==="OneDrive",issuer=microsoft?"microsoft.com":"google.com";
 if(!user?.providerData.some(x=>x.providerId===issuer))throw Error("Configure "+(microsoft?"Microsoft":"Google")+" account authorization first.");
 const oauth=microsoft?new OAuthProvider("microsoft.com"):new GoogleAuthProvider();oauth.addScope(scope);oauth.setCustomParameters({prompt:"consent"});
 const result=await reauthenticateWithPopup(user,oauth),token=(microsoft?OAuthProvider:GoogleAuthProvider).credentialFromResult(result)?.accessToken;
 if(!token||auth.currentUser?.uid!==user.uid)throw Error("Account authorization failed.");
 return {token,until:Date.now()+30*60000}
}
export type DirectInput={title:string;body:string;recipient?:string;when?:string;minutes?:number;file?:Blob;filename?:string};
const cleanHeader=(value:string)=>{if(/[\r\n]/.test(value))throw Error("Invalid email header");return value.trim()};
const mime64=(value:string)=>{const bytes=new TextEncoder().encode(value);let str="";for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(str)};
function encodeMime(value:string){return mime64(value).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"")}
const knownRecipient=(address:string)=>!address||/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(address);
export async function directAction(p:DirectTarget,session:Session,input:DirectInput,fetcher:typeof fetch=fetch){
 if(session.until<=Date.now()||!session.token)throw Error("Reconnect your account");
 const title=cleanHeader(input.title),body=input.body||"",recipient=cleanHeader(input.recipient||"");
 if(!title||title.length>200||body.length>30000||!knownRecipient(recipient))throw Error("Check the title, text length and recipient");
 let url:string,params:RequestInit={method:"POST",headers:{"Content-Type":"application/json"}};
 if(p==="Gmail"){
  const message=[...(recipient?["To: "+recipient]:[]),"Subject: =?UTF-8?B?"+mime64(title)+"?=","MIME-Version: 1.0","Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: base64","",mime64(body)].join("\r\n");
  url="https://gmail.googleapis.com/gmail/v1/users/me/drafts";params.body=JSON.stringify({message:{raw:encodeMime(message)}});
 }else if(p==="Outlook"){
  url="https://graph.microsoft.com/v1.0/me/messages";params.body=JSON.stringify({subject:title,body:{contentType:"Text",content:body},...(recipient?{toRecipients:[{emailAddress:{address:recipient}}]}:{})});
 }else if(p==="Google Calendar"){
  const start=new Date(input.when||""),min=Number(input.minutes||30);
  if(!Number.isFinite(+start)||!Number.isFinite(min)||min<5||min>1440)throw Error("Choose a valid event time");
  url="https://www.googleapis.com/calendar/v3/calendars/primary/events";
  params.body=JSON.stringify({summary:title,description:body,start:{dateTime:start.toISOString()},end:{dateTime:new Date(+start+min*60000).toISOString()},visibility:"private"});
 }else{
  const file=input.file;if(!file||file.size===0||file.size>5*1024*1024)throw Error("Choose a nonempty document up to 5 MB");
  const filename=(input.filename||title+".docx").replace(/[^\p{L}\p{N} ._-]/gu,"_").slice(0,130);
  if(p==="Google Drive"){
   const boundary="la_"+crypto.randomUUID().replaceAll("-","");
   const payload=new Blob(["--"+boundary+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify({name:filename,mimeType:file.type})+"\r\n--"+boundary+"\r\nContent-Type: "+(file.type||"application/octet-stream")+"\r\n\r\n",file,"\r\n--"+boundary+"--\r\n"]);
   url="https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink";params.headers={"Content-Type":"multipart/related; boundary="+boundary};params.body=payload;
  }else{
   // New random suffix prevents overwriting an existing client document.
   const dot=filename.lastIndexOf("."),name=(dot<0?filename:filename.slice(0,dot))+"-"+crypto.randomUUID().slice(0,8)+(dot<0?"":filename.slice(dot));
   url="https://graph.microsoft.com/v1.0/me/drive/root:/"+encodeURIComponent(name)+":/content";params={method:"PUT",headers:{"Content-Type":file.type||"application/octet-stream"},body:file};
  }
 }
 const response=await fetcher(url,{...params,headers:{...params.headers,Authorization:"Bearer "+session.token},cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error("Provider did not confirm the operation. Check permissions and account before retrying.");
 const result=await response.json();if(typeof result.id!=="string"||!result.id)throw Error("Provider response did not confirm creation. Check your account before retrying.");
 return {id:result.id,url:result.htmlLink||result.webLink||result.webViewLink||result.webUrl||null};
}
