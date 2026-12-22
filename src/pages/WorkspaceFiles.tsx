import React,{useEffect,useRef,useState} from 'react';
import {Download,FileText,Folder,Star,Trash2,Upload,MessageSquare} from 'lucide-react';
import {prepareChat} from '../lib/chatSeed';
import {cloudKeyFromScope,pullCloud,pushCloud} from '../lib/cloudStore';

type Entry={scope:string;id:string;name:string;file?:File;folder?:string;star?:boolean};
const folders:Record<string,string>={statements:"Statements",delta:"Delta",supply:"Supply agreements"};
function records(scope:string,change?: (store:IDBObjectStore)=>void):Promise<Entry[]> {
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
  async function pushToCloud(rows:Entry[]){
    try{
      const out:any[]=[];let total=0;
      for(const x of rows){
        const row:any={id:x.id,name:x.name,folder:x.folder||"",star:!!x.star};
        if(x.file&&x.file.size<=350_000&&total+x.file.size<=450_000){
          const buf=new Uint8Array(await x.file.arrayBuffer());let bin="";
          for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode(...buf.subarray(i,i+8192));
          row.data=btoa(bin);row.type=x.file.type;total+=x.file.size;
        } else if(x.file){row.size=x.file.size}
        out.push(row);
      }
      pushCloud(cloudKeyFromScope(scope),JSON.stringify(out));
    }catch{}
  }
  async function sync(change?:(store:IDBObjectStore)=>void){
    const n=++revision.current;
    try{
      const rows=await records(scope,change);
      if(n===revision.current){setItems(rows);setError("");if(change)void pushToCloud(rows)}
    }catch{if(n===revision.current)setError("Could not access browser storage. Check storage space and permissions.")}
  }
  useEffect(()=>{void (async()=>{
    await sync();
    const raw=await pullCloud(cloudKeyFromScope(scope));
    if(!raw){const rows=await records(scope).catch(()=>[] as Entry[]);if(rows.length)void pushToCloud(rows);return}
    try{
      const server=JSON.parse(raw);const local=await records(scope).catch(()=>[] as Entry[]);
      const have=new Set(local.map(x=>x.id));
      const missing=server.filter((x:any)=>!have.has(x.id));
      if(missing.length)await sync(store=>missing.forEach((x:any)=>{
        let file:File|undefined;
        if(x.data){const bin=atob(x.data);const buf=new Uint8Array(bin.length);
          for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
          file=new File([buf],x.name,{type:x.type||"application/octet-stream"});}
        store.put({scope,id:x.id,name:x.name,folder:x.folder||"",star:!!x.star,file});
      }));
    }catch{}
  })()},[scope]);
  const groups=[...Object.entries(folders).map(([id,name])=>({id,name})),...items.filter(x=>!x.file)];
  const visible=items.filter(x=>x.file&&(!folder||x.folder===folder)&&(!starred||x.star)&&x.name.toLowerCase().includes(filter.trim().toLowerCase()));
  function add(files:File[]){
    if(files.length)void sync(store=>files.forEach(file=>store.add({id:crypto.randomUUID(),scope,file,name:file.name,folder})));
  }
  return <section className="desk">
    <h1>{isVault?"Vault":kind==="library"?"Library":"Knowledge bases"}</h1>
    <p>Files are saved to your account (small files sync across devices; very large files stay on this device). Choose a file to attach it to a chat for review.</p>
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
      <h2>{folder?groups.find(g=>g.id===folder)?.name:"All files"}</h2>
      {!visible.length&&<p>{filter||starred?"No matching files.":"Drop files here or use Upload files."}</p>}
      {visible.map(x=><div className="desk-item" key={x.id}><FileText size={18}/><span>{x.name}<small>{Math.ceil(x.file!.size/1024)} KB</small></span>
        <button title="Star file" aria-pressed={!!x.star} onClick={()=>sync(store=>store.put({...x,star:!x.star}))}><Star size={16}/></button>
        <button title="Attach to chat" onClick={()=>prepareChat("Review the attached document.",[x.file!])}><MessageSquare size={16}/></button>
        <button title="Download file" onClick={()=>{const a=document.createElement("a");a.href=URL.createObjectURL(x.file!);a.download=x.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}}><Download size={16}/></button>
        <button title="Delete file" onClick={()=>{if(confirm("Remove "+x.name+"?"))void sync(store=>store.delete([scope,x.id]))}}><Trash2 size={16}/></button>
      </div>)}
    </div>
  </section>
}
