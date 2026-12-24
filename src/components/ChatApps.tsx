import React from "react";
import { Mark, tools } from "./AppMarks";
import { ArrowUpRight, X } from "lucide-react";

export const destinations = [...tools, "Clipboard"];
const actions = ["Prepare an email", "Prepare an email", "Create an event", "Download an event", "Export a document", "Copy plain text"];

export function reviewDraft(tool: number, title: string, content: string, when?:string) {
  window.dispatchEvent(new CustomEvent("navigate", {
    detail: {page: "integrations", draft: {tool, title, content, when}}
  }));
}

export function AppPicker({query,active,choose,close,tools}: {
  tools:(name:"connections"|"skills")=>void; query:string; active:number; choose:(id:number)=>void; close:()=>void;
}) {
  const matches = matchingApps(query);
  return <div className="picker-menu" role="group" aria-label="Choose an app">
    <div className="app-choices"><button onClick={()=>tools("connections")}>Connected accounts</button><button onClick={()=>tools("skills")}>My skills</button></div>
    <header>Use the next reply in<button onClick={close} aria-label="Close app picker"><X size={15}/></button></header>
    {matches.map((id,index)=><button key={id} data-active={index===active} onClick={()=>choose(id)}>
      <Mark id={id}/><span>{destinations[id]}<small>{actions[id]}</small></span><ArrowUpRight size={14}/>
    </button>)}
    {!matches.length && <p>No matching apps</p>}
  </div>
}

export function matchingApps(query:string) {
  return destinations.map((_,i)=>i).filter(i=>destinations[i].toLowerCase().replaceAll(" ","").includes(query.toLowerCase()));
}
