import React,{useEffect,useState,useRef} from "react";
import {Bell,Mail,ShieldCheck,RefreshCw,ExternalLink} from "lucide-react";
import {deskCall} from "../components/FeedbackButtons";
import {useApplicableLaw} from "../components/ApplicableLaw";
import {watchTopics} from "../lib/legalUpdates";
import {countries,jurisdictions,flag,lawLabel} from "../lib/applicableLaw";
import {safeLink} from "../lib/evidence";
import "./legal-updates.css";
const api=(action:string,data={})=>deskCall(action,data,"/api/legal-updates");
export function LegalUpdateBell({open}:{open:()=>void}){
 const [unread,set]=useState(0),[notice,setNotice]=useState(false);const prior=useRef<number|null>(null);
 useEffect(()=>{let live=true;const refresh=()=>api("count").then(r=>{if(live){const n=Number(r.unread||0);if(prior.current!==null&&n>prior.current)setNotice(true);prior.current=n;set(n)}}).catch(()=>{});refresh();const timer=setInterval(refresh,60000);window.addEventListener("legal-updates-read",refresh);return()=>{live=false;clearInterval(timer);window.removeEventListener("legal-updates-read",refresh)}},[]);
 return <><button className="legal-updates-bell" title="Your legal updates" aria-label={unread?unread+" unread legal updates":"Legal updates"} onClick={()=>{setNotice(false);open()}}><Bell size={17}/>{unread>0&&<span>{unread>99?"99+":unread}</span>}</button>{notice&&<button className="legal-update-toast" role="status" onClick={()=>{setNotice(false);open()}}>New private legal update · View</button>}</>
}
export function LegalUpdates({uid,workspace}:{uid:string;workspace:string}){
 const [detected]=useApplicableLaw(uid,workspace);
 const [law,setLaw]=useState(detected),[topics,setTopics]=useState<string[]>([]),[enabled,setEnabled]=useState(false),[consent,setConsent]=useState(false);
 const [publicData,setPublicData]=useState<any>(null),[publicOpt,setPublicOpt]=useState(false),[publicConsent,setPublicConsent]=useState(false);
 const [device,setDevice]=useState<any>(null),[deviceMessage,setDeviceMessage]=useState(""),[deviceBusy,setDeviceBusy]=useState(false);
 const [mailConsent,setMailConsent]=useState(false),[labelConsent,setLabelConsent]=useState(false),[label,setLabel]=useState(""),[labels,setLabels]=useState<any[]>([]),[data,setData]=useState<any>(null),[message,say]=useState(""),[busy,setBusy]=useState(false);
 const refresh=async()=>{const r=await api("status");setData(r);return r};
 useEffect(()=>{let alive=true;api("status").then(r=>{if(!alive)return;setData(r);if(r.profile){setLaw(r.profile.law);setTopics(r.profile.topics);setEnabled(r.profile.enabled);setConsent(r.profile.enabled)}else setLaw(detected)}).catch(()=>say("Could not load your legal updates. Sign in and retry."));return()=>{alive=false}},[uid,workspace]);
 async function run(action:()=>Promise<any>,success="Saved"){setBusy(true);say("");try{await action();await refresh();say(success);window.dispatchEvent(new Event("legal-updates-read"))}catch(e:any){say(e.message||"Action unavailable")}finally{setBusy(false)}}
 useEffect(()=>{api("pushStatus").then(setDevice).catch(()=>{});api("publicStatus").then(r=>{setPublicData(r);setPublicOpt(!!r.profile?.enabled);setPublicConsent(!!r.profile?.enabled)}).catch(()=>{})},[uid]);
 const pushSupported=typeof navigator!=="undefined"&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
 async function enableDevice(){
  setDeviceBusy(true);setDeviceMessage("");
  try{
   if(!device?.configured||!pushSupported)throw Error("This device or server does not support push notifications.");
   if(await Notification.requestPermission()!=="granted")throw Error("Notifications were not authorized on this device.");
   const reg=await navigator.serviceWorker.register("/legal-updates-sw.js");
   const ready=await navigator.serviceWorker.ready;
   const raw=String(device.publicKey).replace(/-/g,"+").replace(/_/g,"/");
   const key=Uint8Array.from(atob(raw.padEnd(Math.ceil(raw.length/4)*4,"=")),c=>c.charCodeAt(0));
   const subscription=await ready.pushManager.getSubscription()||await ready.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
   await api("pushSubscribe",{subscription:subscription.toJSON(),consent:true});
   setDevice(await api("pushStatus"));setDeviceMessage("Device notification subscription enabled.");
  }catch(e:any){setDeviceMessage(e.message||"Could not enable device notifications.")}finally{setDeviceBusy(false)}
 }
 async function disableDevice(){
  setDeviceBusy(true);try{const reg=await navigator.serviceWorker.getRegistration("/legal-updates-sw.js")||await navigator.serviceWorker.getRegistration("/");const sub=await reg?.pushManager.getSubscription();if(sub){await api("pushUnsubscribe",{endpoint:sub.endpoint});await sub.unsubscribe()}setDevice(await api("pushStatus"));setDeviceMessage("Notifications disabled on this device.")}catch{setDeviceMessage("Could not disable device notifications. You can change notification permissions in your browser.")}finally{setDeviceBusy(false)}
 }
 const items=data?.items||[];
 return <section className="legal-updates">
 <header><div className="update-kicker"><Bell size={16}/> Your daily briefing</div><h1>Legal updates, for you.</h1><p>Follow legal developments and notices relevant to your work. You choose what to monitor. New alerts appear here and in your notification bell.</p></header>
 <div className="update-grid">
 <article className="update-panel"><h2><ShieldCheck size={19}/> Your legal interests</h2><p>Research uses official public legal sources. No email, private document or case details are sent to web research.</p>
 <label htmlFor="watch-country">Country or territory</label><select id="watch-country" value={law.country} onChange={e=>setLaw({country:e.target.value,region:""})}>{countries.map(c=><option key={c.code} value={c.code}>{flag(c.code)} {c.name}</option>)}</select>
 <label htmlFor="watch-region">State, region or legal system</label><select id="watch-region" value={law.region} onChange={e=>setLaw({...law,region:e.target.value})}><option value="">Optional region</option>{law.region&&!jurisdictions[law.country]?.includes(law.region)&&<option>{law.region}</option>}{(jurisdictions[law.country]||[]).map(r=><option key={r}>{r}</option>)}</select>
 <label>Follow up to five topics</label><div className="topic-chips">{Object.entries(watchTopics).map(([key,name])=><button type="button" key={key} aria-pressed={topics.includes(key)} disabled={!topics.includes(key)&&topics.length>=5} onClick={()=>setTopics(v=>v.includes(key)?v.filter(t=>t!==key):[...v,key])}>{name}</button>)}</div>
 <label className="update-check"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Daily legal research</label>
 {enabled&&<label className="update-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I authorize daily public-source research using my selected topics. This may use AI research credits.</label>}
 {data&&!data.researchEnabled&&<p className="update-note">Daily background research is not enabled on this server yet. Your preferences can be saved; no paid requests will run.</p>}
 <button className="update-primary" disabled={busy||(enabled&&(!consent||!topics.length))} onClick={()=>run(()=>api("save",{law,topics,enabled,consent}),"Legal preferences saved")}>Save preferences</button>
 {data?.researchStatus&&<p className="update-note">{data.researchStatus}{data.lastResearch?" · "+new Date(data.lastResearch).toLocaleString():""}</p>}
 </article>
 <article className="update-panel"><h2>Free public-source alerts</h2><p>Receive topic-matched national publications from available public feeds without AI credits. Coverage is limited, and an announcement or proposed rule is not automatically a binding law. No personal data is sent.</p><p>Available feed coverage: {publicData?.sources?Object.values(publicData.sources).join("; "):"Checking…"}</p><label className="update-check"><input type="checkbox" checked={publicOpt} onChange={e=>setPublicOpt(e.target.checked)}/> Monitor free official public sources for the selected country and topics</label>{publicOpt&&<label className="update-check"><input type="checkbox" checked={publicConsent} onChange={e=>setPublicConsent(e.target.checked)}/> I authorize daily public-source checks. I understand coverage is limited.</label>}<button className="update-primary" disabled={busy||(publicOpt&&(!publicConsent||!topics.length||!publicData?.sources?.[law.country]||!publicData?.enabled))} onClick={()=>run(async()=>{await api("publicSave",{law,topics,enabled:publicOpt,consent:publicConsent});setPublicData(await api("publicStatus"))},"Public-source preferences saved")}>Save public-source preferences</button>{publicData?.profile?.status&&<p className="update-note">{publicData.profile.status}</p>}{publicOpt&&!publicData?.sources?.[law.country]&&<p className="update-note">A verified free national feed is not yet available for this country.</p>}</article>
 <article className="update-panel"><h2><Mail size={19}/> Connected apps</h2><p>Manage email, calendar and document connections in Apps. Once authorized and configured, selected scopes are checked automatically. New relevant notices and upcoming events appear in this private feed.</p><button className="update-primary" onClick={()=>window.dispatchEvent(new CustomEvent("navigate",{detail:"connections"}))}>Manage connected apps</button>
  </article></div>
 <article className="update-panel"><h2><Bell size={18}/> Device notifications</h2><p>Opt in once per device to receive generic alerts from scheduled updates, even with the site closed where your browser supports Web Push. No email subject or private matter appears in a notification.</p><button className="update-primary" disabled={deviceBusy||!pushSupported||!device?.configured} onClick={enableDevice}>Enable device notifications</button><button disabled={deviceBusy||!pushSupported} onClick={disableDevice}>Disable on this device</button>{device&&!device.configured&&<p className="update-note">Background device delivery requires administrator setup. The private feed and in-app bell remain available.</p>}{deviceMessage&&<p role="status">{deviceMessage}</p>}</article>
 <div role="status" className="update-message">{message}</div>
 <section className="update-panel update-feed"><div className="update-feed-head"><div><h2>Latest updates</h2><p>{data?.unread||0} unread · {lawLabel(law)}</p></div><button onClick={()=>run(async()=>{},"Feed refreshed")} disabled={busy}><RefreshCw size={15}/> Refresh</button></div>
 {items.length===0?<div className="update-empty">No updates yet. Enable the options above to receive relevant alerts.</div>:items.map((item:any)=><article key={item.id} className="update-item"><div><small>{item.kind==="public"?"Public-source notice":item.kind==="task"?"Task reminder":item.kind==="mail"?"Legal email":item.kind==="connector"?(item.app||"Connected app"):"Official legal research"} · {new Date(item.created).toLocaleString()}</small><h3>{!item.seen&&"● "}{item.title}</h3></div><p style={{whiteSpace:"pre-wrap"}}>{item.body}</p>{(item.kind==="mail"||item.kind==="connector")&&safeLink(item.url)&&<a target="_blank" rel="noopener noreferrer" href={item.url}>Open in connected app <ExternalLink size={14}/></a>}{item.kind==="task"&&<button onClick={()=>window.dispatchEvent(new CustomEvent("navigate",{detail:"assistant"}))}>Open Personal Assistant</button>}{item.sources?.length>0&&<details><summary>Sources ({item.sources.length})</summary>{item.sources.map((s:any,i:number)=>safeLink(s.url)&&<a key={i} target="_blank" rel="noopener noreferrer" href={s.url}>{s.title||s.url}</a>)}</details>}{!item.seen&&<button disabled={busy} onClick={()=>run(()=>api("seen",{id:item.id}),"Marked read")}>Mark read</button>}</article>)}
 {items.length>0&&<button disabled={busy} onClick={()=>{if(window.confirm("Clear your alert history? This does not disconnect accounts or pause monitoring."))run(()=>api("clear"),"Alert history cleared")}}>Clear alert history</button>}</section>
 </section>
}
