import React,{useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {X,Maximize2} from "lucide-react";
import {PersonalAssistant} from "../pages/PersonalAssistant";
import "../pages/personal-assistant.css";
export function AssistantDock({uid,workspace,go}:{uid:string;workspace:string;go:(page:any)=>void}){
 const [open,setOpen]=useState(false),[phase,setPhase]=useState("idle"),button=useRef<HTMLButtonElement>(null),panel=useRef<HTMLElement>(null);
 const close=()=>{setOpen(false);setPhase("idle");requestAnimationFrame(()=>button.current?.focus())};
 useEffect(()=>{if(!open)return;const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();close()}};document.addEventListener("keydown",key);requestAnimationFrame(()=>panel.current?.querySelector("textarea")?.focus());return()=>document.removeEventListener("keydown",key)},[open]);
 const navigate=(page:any)=>{close();go(page)};
 return createPortal(<div className="assistant-dock">
 {open&&<aside className="assistant-dock-panel" aria-label="Personal assistant side panel" ref={panel}>
 <div className="assistant-dock-head"><div className="assistant-dock-avatar" aria-hidden="true"><span className={"legal-orb "+phase}><i/><b/><em/></span></div><div><strong>Legal Assistant</strong><small>{phase==="listening"?"Listening":phase==="speaking"?"Speaking":phase==="working"?"Working":"Ready for your next task"}</small></div><button aria-label="Open full Personal Assistant" onClick={()=>navigate("assistant")}><Maximize2 size={16}/></button><button aria-label="Close assistant" onClick={close}><X size={18}/></button></div>
 <div className="assistant-dock-body"><PersonalAssistant uid={uid} workspace={workspace} go={navigate} compact onNavigateAway={close} onVoiceState={setPhase}/></div>
 </aside>}
 <button ref={button} className={"assistant-dock-launch "+(open?"open":"")} aria-label={open?"Minimize personal assistant":"Open personal assistant"} aria-expanded={open} onClick={()=>open?close():setOpen(true)} title={open?"Minimize assistant":"Personal assistant"}>{open?<X size={19}/>:<span className={"legal-orb "+phase} aria-hidden="true"><i/><b/><em/></span>}</button>
 </div>,document.body);
}
