import React,{useEffect,useState} from "react";
import {cloudKeyFromScope,mergeById,pullCloud,pushCloud} from "../lib/cloudStore";
import {CalendarPlus,Trash2} from "lucide-react";
import {reviewDraft} from "../components/ChatApps";
import {prepareChat} from "../lib/chatSeed";
type Task={id:string;name:string;date:string;done:boolean};
export function DeadlineDesk({scope}:{scope:string}){
  const [tasks,set]=useState<Task[]>(()=>{try{return JSON.parse(localStorage.getItem(scope)||"[]")}catch{return []}});
  const [error,say]=useState("");
  useEffect(()=>{void pullCloud(cloudKeyFromScope(scope)).then(raw=>{
    if(!raw){const local=localStorage.getItem(scope);if(local&&local!=="[]")pushCloud(cloudKeyFromScope(scope),local);return}
    try{const merged=mergeById<Task>(JSON.parse(raw),JSON.parse(localStorage.getItem(scope)||"[]"));
      localStorage.setItem(scope,JSON.stringify(merged));set(merged);
      if(merged.length!==JSON.parse(raw).length)pushCloud(cloudKeyFromScope(scope),JSON.stringify(merged));}catch{}
  })},[scope]);
  function save(rows:Task[]){
    try{localStorage.setItem(scope,JSON.stringify(rows));pushCloud(cloudKeyFromScope(scope),JSON.stringify(rows));set(rows);say("");return true}
    catch{say("Could not save. Check your browser storage.");return false}
  }
  return <section className="desk">
    <h1>Compliance manager</h1>
    <p>Track your deadlines. They are saved to your account. Confirm dates before adding them to your calendar.</p>
    <form className="desk-row" onSubmit={e=>{
      e.preventDefault();const data=new FormData(e.currentTarget);const name=String(data.get("task")).trim();
      if(!name)return say("Enter a task name.");
      if(save([...tasks,{name,date:String(data.get("date")),id:crypto.randomUUID(),done:false}]))e.currentTarget.reset();
    }}>
      <input name="task" required placeholder="Task or filing" maxLength={150}/>
      <input name="date" type="date" aria-label="Due date" required/>
      <button className="solid">Add deadline</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    <div className="desk-card">
      <h2>{tasks.length?tasks.filter(t=>t.done).length+" of "+tasks.length+" completed":"Deadlines"}</h2>
      {!tasks.length&&<p>No deadlines yet.</p>}
      {[...tasks].sort((a,b)=>a.date.localeCompare(b.date)).map(t=><div key={t.id} className="desk-item">
        <input type="checkbox" aria-label={"Complete "+t.name} checked={t.done} onChange={()=>save(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/>
        <span>{t.name}<small>{t.date} · {t.done?"Completed":new Date(t.date+"T23:59:59")<new Date()?"Overdue":"Pending"}</small></span>
        <button title="Review calendar event" onClick={()=>reviewDraft(2,t.name,"Deadline for "+t.name,t.date+"T09:00")}><CalendarPlus size={16}/></button>
        <button title="Delete deadline" onClick={()=>{if(confirm("Delete this deadline?"))save(tasks.filter(x=>x.id!==t.id))}}><Trash2 size={16}/></button>
      </div>)}
    </div>
    <div className="desk-row">
      <button onClick={()=>window.dispatchEvent(new CustomEvent("navigate",{detail:"vault"}))}>Open Vault</button>
      <button onClick={()=>prepareChat("Help me prepare a compliance checklist for ")}>Ask the assistant</button>
    </div>
  </section>
}
