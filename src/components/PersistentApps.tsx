import React,{useEffect,useState} from "react";
import {Mail,CalendarDays,HardDrive,ShieldCheck,FileText,Link as LinkIcon} from "lucide-react";
import {appProviders,type AppProvider} from "../lib/connectedApps";
import {deskCall} from "./FeedbackButtons";
import {Mark} from "./AppMarks";
import {reviewDraft} from "./ChatApps";
import "./persistent-apps.css";
const api=(action:string,data={})=>deskCall(action,data,"/api/legal-updates");
type Kind="gmail"|AppProvider;
const choices:{id:Kind;name:string;detail:string;icon:React.ReactNode}[]=[
 {id:"gmail",name:"Gmail",detail:"Legal email alerts from a selected label",icon:<Mark id={0}/>},
 {id:"outlook",name:"Outlook",detail:appProviders.outlook.purpose,icon:<Mark id={1}/>},
 {id:"google-calendar",name:"Google Calendar",detail:appProviders["google-calendar"].purpose,icon:<Mark id={2}/>},
 {id:"google-drive",name:"Google Drive",detail:appProviders["google-drive"].purpose,icon:<HardDrive size={25}/>},
 {id:"onedrive",name:"OneDrive",detail:appProviders.onedrive.purpose,icon:<HardDrive size={25}/>}
];
export function PersistentApps({active=true}:{active?:boolean}){
 const [selected,setSelected]=useState<Kind>("gmail"),[status,setStatus]=useState<any>(),[connections,setConnections]=useState<any[]>([]),[consent,setConsent]=useState(false),[scopeConsent,setScopeConsent]=useState(false),[scopes,setScopes]=useState<any[]>([]),[selection,setSelection]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(()=>{
  const params=new URLSearchParams(window.location.search);
  const app=params.get("app");if(app)return app==="connected"?"App connected. Choose what to monitor.":app==="expired"?"The provider sign-in session expired or was already used. Connect again when ready.":app==="cancelled"?"Connection cancelled. No monitoring enabled.":app==="scope"?"Unexpected provider permissions. No credentials were saved.":"App connection could not be completed.";
  const result=params.get("mail");
  return result==="connected"?"Gmail metadata connection successful. Choose a dedicated legal label to monitor.":result==="expired"?"Your Gmail sign-in session expired or was already used. Start a fresh connection and complete Google consent within ten minutes.":result==="cancelled"?"Gmail connection cancelled. No mailbox monitoring has been enabled.":result==="scope"?"Google returned an unexpected Gmail permission. No mailbox credentials were saved.":result==="failed"?"Gmail connection could not be completed. Check provider consent and try again.":"";
 });
 const refresh=async()=>{const [r,a]=await Promise.all([api("status"),api("appStatus")]);setStatus(r);setConnections(a.apps||[])};
 useEffect(()=>{if(active)refresh().catch(()=>setMessage("Sign in to manage connected apps."))},[active]);
 const current=selected==="gmail"?{configured:status?.mailConfigured,connected:status?.mail?.connected,active:!!status?.mail?.label,status:status?.mail?.status,lastAt:status?.mail?.lastAt,account:status?.mail?.account}:connections.find(c=>c.provider===selected);
 const gmail=selected==="gmail";
 const verificationPending=(id:Kind)=>status?.verification&&!(id==="gmail"?status.verification.googleGmail:id==="outlook"||id==="onedrive"?status.verification.microsoft:status.verification.googleApps);
 const pending=verificationPending(selected);
 async function run(fn:()=>Promise<any>,done="Saved"){setBusy(true);setMessage("");try{await fn();await refresh();setMessage(done);window.dispatchEvent(new Event("legal-updates-read"))}catch(e:any){setMessage(e.message||"Connection unavailable")}finally{setBusy(false)}}
 return <section className="persistent-apps" aria-label="Automatic app connections">
 <div className="app-connect-intro"><ShieldCheck size={18}/><div><h3>Connected apps & automations</h3><p>Authorize each account once. After you choose the scope, the server checks it automatically and shows alerts in Legal Updates. You can pause or disconnect at any time.</p></div></div>
 <div className="app-connect-grid">{choices.map(c=><button type="button" key={c.id} aria-pressed={selected===c.id} onClick={()=>{setSelected(c.id);setConsent(false);setScopes([]);setSelection("");setScopeConsent(false);setMessage("")}} disabled={busy}><span className="app-connect-icon">{c.icon}</span><strong>{c.name}</strong><small>{c.detail}</small><span className="app-connect-state">{(()=>{const a=c.id==="gmail"?{configured:status?.mailConfigured,connected:status?.mail?.connected,active:!!status?.mail?.label}:connections.find(x=>x.provider===c.id);return a?.connected?(a.active&&a.configured?"Monitoring":"Connected · choose scope"):a?.configured?(verificationPending(c.id)?"Test connection":"Connect"):status?(verificationPending(c.id)?"Verification pending":"Setup required"):"Checking…"})()}</span></button>)}
 <button type="button" onClick={()=>reviewDraft(3,"","")} disabled={busy}><span className="app-connect-icon"><Mark id={3}/></span><strong>Apple Calendar</strong><small>Prepare and download an .ics event for Calendar. No account connection required.</small><span className="app-connect-state">Create event</span></button>
 <button type="button" onClick={()=>reviewDraft(4,"","")} disabled={busy}><span className="app-connect-icon"><Mark id={4}/></span><strong>Microsoft Word</strong><small>Create and download editable Word documents without account authorization.</small><span className="app-connect-state">Create document</span></button>
 </div>
 <div className="app-connect-detail"><h3>{choices.find(c=>c.id===selected)?.name}</h3><p>Read-only connection. Selected notifications use email, file or event metadata only. No automated sending, editing, deleting, or legal filing.</p>{pending&&<p className="app-setup-note">{current?.configured?"Local test only. Provider verification is pending; use an authorized empty test account.":"Provider verification pending. Customer account authorization is not available yet."}</p>}{!current?.connected&&current?.configured&&<p className="app-setup-note">Complete provider consent within 10 minutes. If Connect is pressed again during a pending sign-in, the same session is reused.</p>}
 {current?.connected?<><p><strong>Connected</strong>{current.account?" · "+current.account:""} · {current.status||"Ready"}</p>
 <button disabled={busy||!current.configured} onClick={()=>run(async()=>{const r=await api(gmail?"labels":"appSelections",gmail?{}:{provider:selected});setScopes(r.labels||r.selections||[]);setSelection("")},"Available scopes loaded. Choose a dedicated legal label, folder or calendar. If none appear, create one in the connected app first.")}>Choose legal {gmail?"label":selected==="google-calendar"?"calendar":"folder"}</button>
 {scopes.length>0&&<><label htmlFor="apps-monitor-scope">Monitor only</label><select id="apps-monitor-scope" value={selection} onChange={e=>setSelection(e.target.value)}><option value="">Choose one</option>{scopes.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><label className="app-connect-check"><input type="checkbox" checked={scopeConsent} onChange={e=>setScopeConsent(e.target.checked)}/> Allow automatic checks of this selected scope until I pause or disconnect.</label><button className="primary" disabled={busy||!current.configured||!selection||!scopeConsent} onClick={()=>run(()=>api(gmail?"setLabel":"appMonitor",gmail?{label:selection,consent:true}:{provider:selected,selection,consent:true}),"Automatic monitoring enabled")}>Start automatic monitoring</button></>}
 <div className="toolrow"><button disabled={busy||!current.active} onClick={()=>run(()=>api(gmail?"pauseMail":"appPause",gmail?{}:{provider:selected}),"Monitoring paused")}>Pause monitoring</button><button disabled={busy} onClick={()=>run(async()=>{await api(gmail?"disconnect":"appDisconnect",gmail?{}:{provider:selected});setScopes([])},"Disconnected locally. You can also revoke access from your provider account.")}>Disconnect</button></div>
 {current.lastAt&&<p>Last checked {new Date(current.lastAt).toLocaleString()}</p>}
 </>:<><label className="app-connect-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> {gmail?"I authorize Gmail metadata only (sender, subject, date and label; no message bodies). I will choose a label after sign-in.":"I authorize this read-only connection. I will choose what to monitor after sign-in."}</label><button className="primary" disabled={busy||!consent||!current?.configured} onClick={()=>run(async()=>{const r=await api(gmail?"connect":"appConnect",gmail?{consent:true}:{provider:selected,consent:true});window.location.assign(r.url)},"Opening provider consent")}>{gmail?"Connect Gmail for legal alerts (metadata only)":"Connect "+choices.find(c=>c.id===selected)?.name}</button>{status&&!current?.configured&&<p className="app-setup-note">This connector requires administrator OAuth setup and provider verification before customer access. Use the draft or export tool below without connecting an account.</p>}</>}
 </div>
 {message&&<p role="status">{message}</p>}<button type="button" onClick={()=>window.dispatchEvent(new CustomEvent("navigate",{detail:"legal-updates"}))}><LinkIcon size={14}/>View Legal Updates</button>
 </section>
}
