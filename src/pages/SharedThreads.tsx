import React,{useState} from "react";
import {getHistory} from "../lib/history";
import {reviewDraft} from "../components/ChatApps";

export function SharedThreads(){
  const [filter,setFilter]=useState("");
  const [selected,pick]=useState("");
  const chats=getHistory().filter(t=>!t.archived&&t.type==="Chat"&&t.messages?.length&&t.title.toLowerCase().includes(filter.trim().toLowerCase()));
  return <section className="desk">
    <h1>Share a conversation</h1>
    <p>Choose a saved chat and review the text before sharing. Remove confidential details. Attachments stay out of the draft.</p>
    <div className="desk-row"><input type="search" placeholder="Search saved chats" value={filter} onChange={e=>setFilter(e.target.value)}/></div>
    {!chats.length&&<p>No matching saved conversations.</p>}
    {chats.map(t=>{
      const text=t.messages!.map(m=>(m.role==="user"?"You":"Legal Advisories")+"\n"+(m.displayText??m.content)).join("\n\n");
      return <article key={t.id} className="desk-card">
        <h2>{t.title}</h2>
        <button className="text-sm underline" onClick={()=>pick(selected===t.id?"":t.id)}>{selected===t.id?"Hide preview":"Preview conversation"}</button>
        {selected===t.id&&<div className="whitespace-pre-wrap text-sm my-4 break-words">{text}</div>}
        <div className="desk-row">
          <button onClick={()=>reviewDraft(0,t.title,text)}>Prepare email</button>
          <button onClick={()=>reviewDraft(4,t.title,text)}>Export Word</button>
          <button onClick={()=>reviewDraft(5,t.title,text)}>Review & copy</button>
        </div>
      </article>
    })}
  </section>
}
