import React,{useEffect,useRef,useState} from "react";
import {ChevronDown,X,ArrowUpRight} from "lucide-react";
import {ApplicableLaw,countries,countryName,defaultLaw,flag,jurisdictions,lawStorageKey,legalSources,readSavedLaw,validCountry,browserCountry,effectiveLaw,validateLaw} from "../lib/applicableLaw";
import {pullCloud,pushCloud} from "../lib/cloudStore";
import "./applicable-law.css";

// Default desh: pehli baar visitor jis desh se site khole, wahi desh apne
// aap select hota hai (Cloudflare request country, bina GPS/permission ke).
// User khud desh badle to woh pasand is device par aur login ho to account
// mein bhi save rehti hai; auto-detect use kabhi nahi badalta.
export function useApplicableLaw(uid:string|undefined,workspace:string){
 const key=lawStorageKey(uid,workspace);
 const cloudKey=("applicable-law-"+workspace).replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,60);
 const [saved,setSaved]=useState<{key:string;value:ApplicableLaw|null}>(()=>({key,value:readSavedLaw(key,localStorage)}));
 const [detected,setDetected]=useState(()=>browserCountry(Intl.DateTimeFormat().resolvedOptions().timeZone,navigator.language));
 const manual=saved.key===key?saved.value:readSavedLaw(key,localStorage);
 const changedAt=useRef(0);
 useEffect(()=>{
   if(manual)return;
   const controller=new AbortController();
   fetch("/api/location-country",{signal:controller.signal,cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{
     if(!controller.signal.aborted&&validCountry(data?.country))setDetected(data.country);
   }).catch(()=>{});
   return ()=>controller.abort();
 },[key,manual]);
 useEffect(()=>{
   if(!uid)return;
   let live=true;
   const startedAt=Date.now();
   pullCloud(cloudKey).then(raw=>{
     if(!live||changedAt.current>startedAt)return;
     if(raw==="auto"){try{localStorage.removeItem(key)}catch{}setSaved({key,value:null});return}
     let accountLaw:ApplicableLaw|null=null;
     try{accountLaw=validateLaw(JSON.parse(raw||"null"))}catch{}
     if(accountLaw){try{localStorage.setItem(key,JSON.stringify(accountLaw))}catch{}setSaved({key,value:accountLaw});return}
     const local=readSavedLaw(key,localStorage);
     if(local)pushCloud(cloudKey,JSON.stringify(local));
   }).catch(()=>{});
   return ()=>{live=false};
 },[uid,key,cloudKey]);
 const value=effectiveLaw(manual,detected);
 const apply=(next:ApplicableLaw)=>{changedAt.current=Date.now();try{localStorage.setItem(key,JSON.stringify(next))}catch{}setSaved({key,value:next});if(uid)pushCloud(cloudKey,JSON.stringify(next))};
 const auto=()=>{changedAt.current=Date.now();try{localStorage.removeItem(key)}catch{}setSaved({key,value:null});if(uid)pushCloud(cloudKey,"auto")};
 return [value,apply,auto] as const;
}
export function ApplicableLawPicker({value,onChange,onAuto}:{value:ApplicableLaw;onChange:(law:ApplicableLaw)=>void;onAuto?:()=>void}){
 const modal=useRef<HTMLDialogElement>(null);
 const [draft,setDraft]=useState<ApplicableLaw>(defaultLaw);
 const [customRegion,setCustomRegion]=useState(false);
 const regionOptions=jurisdictions[draft.country]||[];
 const sources=legalSources[draft.country]||[];
 const valid=validateLaw(draft);
 const open=()=>{setDraft(value);setCustomRegion(!!value.region&&!jurisdictions[value.country]?.includes(value.region));modal.current?.showModal()};
 const close=()=>modal.current?.close();
 return <>
  <button type="button" className="applicable-law-trigger" onClick={open} title="Applicable law" aria-label={"Applicable law: "+countryName(value.country)+(value.region?", "+value.region:"")}><span aria-hidden="true">{flag(value.country)}</span><span className="country-label">{countryName(value.country)}</span><ChevronDown size={14}/></button>
  <dialog ref={modal} className="desk-dialog applicable-law-dialog" aria-labelledby="applicable-law-title">
   <button type="button" className="tool-close" aria-label="Close" onClick={close}><X size={17}/></button>
   <h2 id="applicable-law-title">Applicable law</h2>
   <p>Choose the law for this workspace on this device. Country is suggested automatically from your approximate location; choose the actual governing jurisdiction and change it at any time. Changes apply to future chat requests.</p>
   <form onSubmit={e=>{e.preventDefault();if(valid){onChange(valid);close()}}}>
    <label htmlFor="law-country">Country or territory</label>
    <select id="law-country" value={draft.country} onChange={e=>{setDraft({country:e.target.value,region:""});setCustomRegion(false)}}>{countries.map(c=><option key={c.code} value={c.code}>{flag(c.code)} {c.name}</option>)}</select>
    <label htmlFor="law-region">State, region or legal system</label>
    <select id="law-region" value={customRegion?"__other__":draft.region} onChange={e=>{const selected=e.target.value;setCustomRegion(selected==="__other__");setDraft({...draft,region:selected==="__other__"?"":selected})}}>
     <option value="">Optional region</option>
     {regionOptions.map(r=><option key={r} value={r}>{r}</option>)}
     <option value="__other__">Other region or legal system…</option>
    </select>
    {customRegion&&<input className="law-custom-region" aria-label="Other region or legal system" value={draft.region} maxLength={80} placeholder="Enter region or legal system" onChange={e=>setDraft({...draft,region:e.target.value})}/>}
    {!valid&&<p role="alert">Enter a valid region name (up to 80 characters).</p>}
    <div className="applicable-law-sources">{sources.length?sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}<ArrowUpRight size={13}/></a>):<p>Geographic regions are not necessarily separate legal jurisdictions. Legal research will search current official sources for this selection. Confirm the governing law with local counsel if uncertain.</p>}</div>
    <button type="submit" className="primary" disabled={!valid}>Apply jurisdiction</button>
    {onAuto&&<button type="button" className="law-detect-auto" onClick={()=>{onAuto();close()}}>Use detected country</button>}
   </form>
  </dialog>
 </>;
}
