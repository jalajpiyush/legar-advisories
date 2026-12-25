import React,{useEffect,useRef,useState} from 'react';
import {Download,FileText,Folder,Star,Trash2,Upload,MessageSquare} from 'lucide-react';
import {prepareChat} from '../lib/chatSeed';

type Entry={scope:string;id:string;name:string;file?:File;folder?:string;star?:boolean};
const folders:Record<string,string>={statements:"Statements",delta:"Delta",supply:"Supply agreements"};
export function records(scope:string,change?: (store:IDBObjectStore)=>void):Promise<Entry[]> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("legal-advisories-files",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("items",{keyPath:["scope","id"]}).createIndex("scope","scope");
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction("items",change?"readwrite":"readonly");
      const store=tx.objectStore("items");
      tx.onabort=()=>reject(tx.error);
      try{
        change?.(store);
        const list=store.index("scope").getAll(scope);
        tx.oncomplete=()=>resolve(list.result);
      }catch(e){tx.abort();reject(e)}
      finally{db.close()}
    }
  })
}

export function WorkspaceFiles({scope,page}:{scope:string;page:string}){
  const kind=page.split("-")[0],isVault=kind==="vault";
  const [items,setItems]=useState<Entry[]>([]);
  const [filter,setFilter]=useState("");
  const [starred,setStarred]=useState(false);
  const [error,setError]=useState("");
  const [creating,create]=useState(false);
  const [folder,open]=useState(page.split("-")[1]||"");
  const input=useRef<HTMLInputElement>(null);
  const revision=useRef(0);
  async function sync(change?:(store:IDBObjectStore)=>void){
    const n=++revision.current;
    try{
      const rows=await records(scope,change);
      if(n===revision.current){setItems(rows);setError("")}
    }catch{if(n===revision.current)setError("Could not access browser storage. Check storage space and permissions.")}
  }
  useEffect(()=>{void sync()},[scope]);
  const groups=[...Object.entries(folders).filter(([id])=>items.some(x=>x.file&&x.folder===id)).map(([id,name])=>({id,name})),...items.filter(x=>!x.file)];
  const visible=items.filter(x=>x.file&&(!folder||x.folder===folder)&&(!starred||x.star)&&x.name.toLowerCase().includes(filter.trim().toLowerCase()));
  function add(files:File[]){
    if(files.length)void sync(store=>files.forEach(file=>store.add({id:crypto.randomUUID(),scope,file,name:file.name,folder})));
  }
  return <section className="desk">
    <h1>{isVault?"Vault":kind==="library"?"Library":"Knowledge bases"}</h1>
    <p>Files stay in this browser. Choose a file to attach it to a chat for review. Clearing site data removes local files.</p>
    <div className="desk-row">
      <input type="search" aria-label="Search files" placeholder="Search files" value={filter} onChange={e=>setFilter(e.target.value)}/>
      <button aria-pressed={starred} onClick={()=>setStarred(!starred)}><Star size={15}/> Starred</button>
      {isVault&&<button onClick={()=>create(!creating)}>New folder</button>}
      <input hidden multiple type="file" ref={input} onChange={e=>{add(Array.from(e.target.files||[]));e.target.value=""}}/>
      <button className="solid" onClick={()=>input.current?.click()}><Upload size={15}/>Upload files</button>
    </div>
    {creating&&<form className="desk-row" onSubmit={e=>{
      e.preventDefault();const name=String(new FormData(e.currentTarget).get("name")).trim();
      if(!name||groups.some(x=>x.name.toLowerCase()===name.toLowerCase()))return setError("Choose a unique folder name.");
      void sync(store=>store.add({scope,id:crypto.randomUUID(),name}));create(false)
    }}><input autoFocus name="name" placeholder="Folder name" required maxLength={80}/><button>Create folder</button></form>}
    {isVault&&<div className="desk-row">{[{id:"",name:"All files"},...groups].map(g=><button key={g.id} aria-pressed={folder===g.id} onClick={()=>open(g.id)}><Folder size={15}/>{g.name}</button>)}</div>}
    {error&&<p role="alert">{error}</p>}
    <div className="desk-card" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();add(Array.from(e.dataTransfer.files))}}>
      <h2>{folder?groups.find(g=>g.id===folder)?.name||folders[folder]||"All files":"All files"}</h2>
      {!visible.length&&<p>{filter||starred?"No matching files.":folder?"This folder is empty. Drop files here or use Upload files.":"No documents yet. Drop files here or use Upload files."}</p>}
      {visible.map(x=><div className="desk-item" key={x.id}><FileText size={18}/><span>{x.name}<small>{Math.ceil(x.file!.size/1024)} KB</small></span>
        <button title="Star file" aria-pressed={!!x.star} onClick={()=>sync(store=>store.put({...x,star:!x.star}))}><Star size={16}/></button>
        <button title="Attach to chat" onClick={()=>prepareChat("Review the attached document.",[x.file!])}><MessageSquare size={16}/></button>
        <button title="Download file" onClick={()=>{const a=document.createElement("a");a.href=URL.createObjectURL(x.file!);a.download=x.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}}><Download size={16}/></button>
        <button title="Delete file" onClick={()=>{if(confirm("Remove "+x.name+" from this browser?"))void sync(store=>store.delete([scope,x.id]))}}><Trash2 size={16}/></button>
      </div>)}
    </div>
  </section>
}
