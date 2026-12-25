import React,{useState} from "react"
import {ArrowLeft,ArrowRight,Plus,Search,Trash2,Play,Square} from "lucide-react"
import {SkillLibrary} from "../components/SkillLibrary"
import {AccountPanel} from "../components/AccountPanel"
import {prepareChat} from "../lib/chatSeed"
import {pushScoped,syncScopedList} from "../lib/cloudStore"
import "./tools.css"
import "./practice.css"

export const pages={overview:"Overview",calendar:"Calendar",tasks:"Task board",timesheet:"Time tracking",intake:"Client intake",clients:"Clients",partners:"Partners",records:"Records",skills:"Skills",connections:"Connections",activity:"Activity"}
type View=keyof typeof pages
type Item={id:string,name:string,date:string,done?:boolean,status?:string,minutes?:number,note?:string,start?:number}
const day=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")
function read(key:string):Item[]{try{return JSON.parse(localStorage.getItem(key)||"[]")||[]}catch{return []}}
export function Practice({page,scope,go}:{page:View,scope:string,go:(id:any)=>void}){
 const [uid,workspace]=JSON.parse(scope)
 const key=(id:string)=>JSON.stringify([uid,workspace,id])
 const store=["tasks","calendar","overview"].includes(page)?key("compliance"):scope
 const [rows,set]=useState(()=>read(store))
 const [query,search]=useState(""),[form,show]=useState(false),[error,warn]=useState("")
 const [month,move]=useState(()=>new Date()),[board,mode]=useState(true)
 const [now,tick]=useState(Date.now)
 const active=rows.find(x=>x.start)
 React.useEffect(()=>{if(active){const id=setInterval(()=>tick(Date.now()),1000);return()=>clearInterval(id)}},[active])
 React.useEffect(()=>{if(page==="skills"||page==="connections")return;void syncScopedList<Item>(store,set);if(page==="overview")void syncScopedList<Item>(key("clients"),()=>tick(Date.now()))},[store])
 function save(items:Item[]){
  try{localStorage.setItem(store,JSON.stringify(items));pushScoped(store,JSON.stringify(items));set(items);warn("");return true}
  catch{warn("Storage unavailable. Your change was not saved.");return false}
 }
 const visible=rows.filter(x=>[x.name,x.note,x.date].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
 const today=day(new Date())
 const dateMode=page==="tasks"||page==="calendar"
 const label=({tasks:"task",calendar:"deadline",intake:"intake",clients:"client",partners:"partner",records:"record",timesheet:"time entry"} as Record<string,string>)[page]
 const offset=new Date(month.getFullYear(),month.getMonth(),1).getDay()
 const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate()
 const states=page==="intake"?["New","Review","Accepted","Declined"]:["To do","In progress","Done"]
 const state=(x:Item)=>x.done?"Done":x.status||states[0]
 function row(x:Item){return <article key={x.id}><div><strong>{x.name}</strong><small>{x.date} {x.note} {x.minutes!=null&&x.minutes+" min"}</small></div>
 {(dateMode||page==="intake")&&<select aria-label={"Status of "+x.name} value={state(x)} onChange={e=>save(rows.map(r=>r.id===x.id?{...r,status:e.target.value==="Done"?"To do":e.target.value,done:e.target.value==="Done"}:r))}>{states.map(s=><option key={s}>{s}</option>)}</select>}
 {x.start&&<button onClick={()=>save(rows.map(r=>r.id===x.id?{...r,start:undefined,minutes:Math.ceil((Date.now()-x.start!)/60000)}:r))}><Square size={12}/>Stop {Math.max(0,Math.floor((now-x.start)/1000))}s</button>}
 {page!=="activity"&&<button aria-label={"Remove "+x.name} onClick={()=>confirm("Remove this entry?")&&save(rows.filter(r=>r.id!==x.id))}><Trash2 size={14}/></button>}</article>}
 return <section className="practice">
 {page==="skills"?<div className="desk-dialog practice-tool"><SkillLibrary scope={scope} apply={text=>prepareChat(text)}/></div>:
 page==="connections"?<div className="desk-dialog practice-tool"><AccountPanel active attach={file=>prepareChat("",[file])}/></div>:
 page==="overview"?<><h1>Today</h1><div className="practice-grid">{([["tasks","Open tasks",rows.filter(x=>!x.done).length],["calendar","Due today",rows.filter(x=>!x.done&&x.date===today).length],["clients","Clients",read(key("clients")).length]] as const).map(([id,title,n])=><button key={id} onClick={()=>go(id)}>{title}<strong>{n}</strong></button>)}</div><h2>Upcoming deadlines</h2>{rows.filter(x=>!x.done&&x.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,8).map(row)}<button onClick={()=>go("compliance")}>Manage deadlines →</button></>:
 <><header>{label&&<button className="primary" onClick={()=>show(!form)}><Plus size={15}/>Add {label}</button>}
 {page==="timesheet"&&!active&&<button onClick={()=>{const name=prompt("What are you working on?")?.trim();if(name)save([{name,id:crypto.randomUUID(),date:today,start:Date.now()},...rows])}}><Play size={14}/>Start timer</button>}
 {page==="tasks"&&<button onClick={()=>mode(!board)}>{board?"List":"Board"} view</button>}
 <label><Search size={15}/><input type="search" placeholder={"Search "+pages[page].toLowerCase()} value={query} onChange={e=>search(e.target.value)}/></label></header>
 {form&&<form onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget),name=String(data.get("name")).trim();if(name&&save([{id:crypto.randomUUID(),name,date:String(data.get("date")||today),note:String(data.get("note")||""),done:false,...(page==="timesheet"?{minutes:Number(data.get("minutes"))}:{})},...rows]))show(false)}}>
 <input autoFocus name="name" required pattern=".*\S.*" placeholder="Name or description" aria-label="Name or description"/>
 {(dateMode||page==="timesheet")&&<input name="date" type="date" defaultValue={today} aria-label="Date" required/>}
 {page==="timesheet"&&<input name="minutes" type="number" required min="1" placeholder="Minutes"/>}
 {!dateMode&&<input name="note" placeholder="Notes"/>}<button className="primary">Save</button><button type="button" onClick={()=>show(false)}>Cancel</button></form>}
 {page==="calendar"?<><header><button aria-label="Previous month" onClick={()=>move(new Date(month.getFullYear(),month.getMonth()-1,1))}><ArrowLeft size={16}/></button>{month.toLocaleString("en",{month:"long",year:"numeric"})}<button aria-label="Next month" onClick={()=>move(new Date(month.getFullYear(),month.getMonth()+1,1))}><ArrowRight size={16}/></button></header>
 <div className="month-grid">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><small key={d}>{d}</small>)}{Array.from({length:count},(_,i)=>{const date=day(new Date(month.getFullYear(),month.getMonth(),i+1));return <div key={date} style={{gridColumn:i?undefined:offset+1}} aria-current={today===date?"date":undefined}>{i+1}{visible.filter(x=>x.date===date).map(x=><small key={x.id}>{x.done?"✓ ":""}{x.name}</small>)}</div>})}</div></>:
 page==="tasks"&&board?<div className="practice-grid">{states.map(s=><section key={s}><h2>{s}</h2>{visible.filter(x=>state(x)===s).map(row)}</section>)}</div>:
 visible.length?visible.map(row):<p>{query?"No matching entries":page==="activity"?"No workflows opened for review yet.":"No "+pages[page].toLowerCase()+" entries yet."}</p>}
 <small>Saved to your account for this workspace, with a copy in this browser.</small></>}
 {error&&<p role="alert">{error}</p>}</section>
}
