import * as Nav from "lucide-react";
import {Gift,Cable,MessageCircleMore as ChatsIcon,Workflow as FlowIcon,Library as DocsIcon,Ellipsis as MoreIcon} from 'lucide-react'
import {deskCall} from './FeedbackButtons'
import {ShieldCheck} from 'lucide-react'
import {ConversationList} from "./ConversationList";
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus,
  Folder,
  Network,
  Clock,
  BookOpen,
  FileText,
  HelpCircle,
  Wand2,
  ChevronDown,
  MoreVertical,
  Sidebar as SidebarIcon,
  Share2,
  Lightbulb,
  Database,
  LogOut,
  Trash2,
  MessageSquare,
  Check,
  X,
  Edit2
} from "lucide-react";
import { cn } from "../lib/utils";
import { User } from "../lib/auth";
import { getHistory, HistoryItem, deleteHistoryItem, renameHistoryItem } from "../lib/history";
import { 
  getWorkspaces, 
  getActiveWorkspace, 
  setActiveWorkspace, 
  deleteWorkspace,
  Workspace 
} from "../lib/workspaces";
import { CreateWorkspaceModal } from "./CreateWorkspaceModal";

import {Mark} from "./AppMarks";
import {Bell, SquarePen, GraduationCap, Blocks, Search, Settings, LayoutGrid, Briefcase, CalendarDays, Scale, PenLine, CreditCard} from "lucide-react";
export type PageId = "legal-updates" | "tasker" | "workflowtemplates" | keyof typeof import("../pages/Practice").pages | "admin" | "desk" | "integrations" | "dashboard" | "billing" | "vault" | "vault-statements" | "vault-delta" | "vault-supply" | "workflows" | "cases" | "research" | "history" | "library" | "guidance" | "knowledge" | "help" | "create" | "generator" | "compliance" | "shared-threads" | "tips" | "options" | "document-analysis";

interface SidebarProps {
  currentChatId?: string | null;
  onChatSelect?: (id: string | null) => void;
  currentPage: PageId;
  onPageChange: (page: PageId) => void;
  isOpen: boolean;
  onToggle: () => void;
  onLogout?: () => void;
  user?: User | null;
  audienceMode?: "user" | "lawyer";
  onAudienceModeChange?: (mode: "user" | "lawyer") => void;
}

export function Sidebar({ currentPage, onPageChange, isOpen, onToggle, onLogout, user, currentChatId, onChatSelect }: SidebarProps) {
 const [admin,setAdmin]=useState(false)
 useEffect(()=>{
 let active=true
 const refresh=()=>deskCall('access',{},'/api/admin').then(s=>{if(active)setAdmin(s.admin||s.setup)}).catch(()=>setAdmin(false))
 if(user)refresh()
 window.addEventListener('admin-access',refresh)
 return ()=>{active=false;window.removeEventListener('admin-access',refresh)}
 },[user?.uid])
  const [chatHistory, setChatHistory] = React.useState<HistoryItem[]>([]);


  const [chatSearchQuery, setChatSearchQuery] = React.useState("");

  const [isWorkspaceOpen, setIsWorkspaceOpen] = React.useState(false);
  const chat=true;
  const sections:[PageId,string][][]=[
    [["dashboard","New chat"],["skills","Skills"],["connections","Connections"],["legal-updates","Legal updates"]],
    [["overview","Overview"],["calendar","Calendar"],["tasks","Task board"],["timesheet","Time tracking"],["intake","Client intake"],["clients","Clients"],["cases","Matters"],["compliance","Deadlines"]],
    [["tasker","Tasker"],["workflows","Workflows"],["workflowtemplates","Templates"],["activity","Activity"]],
    [["library","Documents"],["create","Templates"],["records","Records"],["partners","Partners"],["desk","Document desk"],["vault","Vault"],["knowledge","Knowledge bases"]]
  ];
  const icons:Partial<Record<PageId,typeof Folder>>={tasker:Nav.ListChecks,overview:LayoutGrid,calendar:CalendarDays,tasks:Nav.Columns3,timesheet:Nav.Timer,intake:Nav.Inbox,clients:Nav.Users,partners:Nav.Handshake,cases:Briefcase,compliance:Bell,workflows:FlowIcon,activity:Nav.Activity,library:Nav.Files,create:Nav.FilePlus2,records:Nav.Database,desk:Nav.BookOpen,vault:Nav.Lock,knowledge:DocsIcon}
  const sectionFor=()=>Math.max(0,sections.findIndex(items=>items.some(([id])=>id===currentPage)));
  const [section,selectSection]=useState(sectionFor);
  useEffect(()=>selectSection(sectionFor()),[currentPage]);
  const pinsKey=JSON.stringify([user?.uid,"rail-pins"]);
  const [pins,pin]=useState<PageId[]>(()=>{try{return JSON.parse(localStorage.getItem(pinsKey)||"[]")}catch{return []}});

  const [more,setMore]=useState(false)
  const [tray,setTray]=useState<"alerts"|"search"|"skills"|null>(null);
  const [deadlines,setDeadlines]=useState<{id:string;name:string;date:string}[]>([]);
  const term=chatSearchQuery.trim().toLowerCase();
  const [archive,showArchive]=useState(false);
  const filtered=chatHistory.filter(item=>Boolean(item.archived)===archive&&(
    [item.title,item.client,item.matter].some(x=>x?.toLowerCase().includes(term))||
    item.messages?.some(m=>(m.displayText||m.content).toLowerCase().includes(term))));
  const closeTray=()=>{setTray(null);setChatSearchQuery("")};
  useEffect(()=>{setMore(false);closeTray();setIsWorkspaceOpen(false)},[currentPage,isOpen,currentChatId]);
  useEffect(()=>{
    if(!isOpen||!chat)return;
    const escape=(event:KeyboardEvent)=>{
      if(event.key!=="Escape"||document.querySelector("dialog[open]"))return;
      if(more)setMore(false);else if(isWorkspaceOpen)setIsWorkspaceOpen(false);
      else if(tray)closeTray();
      else if(innerWidth<768)onToggle();
    };
    document.addEventListener("keydown",escape);
    return ()=>document.removeEventListener("keydown",escape);
  },[isOpen,chat,isWorkspaceOpen,tray,onToggle,more]);
  React.useEffect(() => {
    const loadHistory = () => setChatHistory(getHistory().filter(h => h.type === "Chat"));
    loadHistory();
    window.addEventListener("history-updated", loadHistory);
    return () => window.removeEventListener("history-updated", loadHistory);
  }, []);
  const [isCreateWorkspaceModalOpen, setIsCreateWorkspaceModalOpen] = React.useState(false);
  const [workspaces, setWorkspaces] = React.useState<Workspace[]>(() => getWorkspaces(user?.displayName));
  const [activeWorkspace, setActiveWorkspaceState] = React.useState<Workspace>(() => getActiveWorkspace(user?.displayName, user?.email));
  const workspaceRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleWorkspaceChanged = () => {
      setWorkspaces(getWorkspaces(user?.displayName));
      setActiveWorkspaceState(getActiveWorkspace(user?.displayName, user?.email));
    };
    window.addEventListener("workspace-changed", handleWorkspaceChanged);
    return () => window.removeEventListener("workspace-changed", handleWorkspaceChanged);
  }, [user?.displayName, user?.email]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (workspaceRef.current && !workspaceRef.current.contains(event.target as Node)) {
        setIsWorkspaceOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(()=>{
    if(!chat||!user)return;
    const refresh=()=>{
      try{
        const rows=JSON.parse(localStorage.getItem(JSON.stringify([user.uid,activeWorkspace.id,"compliance"]))||"[]");
        setDeadlines(rows.filter((t:{done:boolean})=>!t.done).sort((a:{date:string},b:{date:string})=>a.date.localeCompare(b.date)));
      }catch{setDeadlines([])}
    };
    refresh();
    window.addEventListener("storage",refresh);
    window.addEventListener("cloud-data-synced",refresh);
    return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("cloud-data-synced",refresh)};
  },[chat,user,activeWorkspace.id,isOpen]);
  const go=(page:PageId)=>{
    setMore(false);closeTray();onPageChange(page);
    if(innerWidth<768)onToggle();
  };
  const toggle=(name:typeof tray)=>{
    setMore(false);setIsWorkspaceOpen(false);setChatSearchQuery("");setTray(tray===name?null:name);
  };
  if (!isOpen) {
    return (
      <aside data-panel={currentPage} className="hidden md:flex w-[60px] bg-[#F9F9FA] dark:bg-neutral-950 flex-col items-center py-4 h-full text-gray-800 dark:text-neutral-200 border-r border-gray-200 dark:border-neutral-800/80 transition-all flex-shrink-0 z-40">
        <button 
          onClick={onToggle}
          className="text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors p-1.5 rounded-lg hover:bg-gray-100 dark:bg-neutral-800"
          title="Expand Sidebar"
        >
          <SidebarIcon className="w-5 h-5" />
        </button>
        <button 
          id="collapsed-new-chat-btn"
          onClick={() => {
            onPageChange("dashboard");
            if (onChatSelect) onChatSelect(null);
            window.dispatchEvent(new CustomEvent('start-new-chat'));
          }}
          className="mt-3 p-2 text-gray-700 dark:text-neutral-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
          title="New Chat (⌘N)"
        >
          <Plus className="w-5 h-5" />
        </button>
      </aside>
    );
  }

  return (
    <>
      {/* Mobile overlay */}
      <div 
        className="md:hidden fixed inset-0 bg-black/20 z-40"
        onClick={onToggle}
      />
      
      <aside data-panel={currentPage} className={(chat?"dark la-chat-nav ":"")+"chat-side fixed md:static inset-y-0 left-0 z-50 w-[260px] bg-[#F9F9FA] dark:bg-neutral-950 flex flex-col h-full text-gray-800 dark:text-neutral-200 border-r border-gray-200 dark:border-neutral-800/80 transition-all flex-shrink-0"}>
        {chat&&<nav className="chat-rail" aria-label="Workspace shortcuts">
          {[ChatsIcon,LayoutGrid,FlowIcon,DocsIcon].map((Icon,i)=><button key={i} title={["Agent","Practice manager","Workflows","Library"][i]} aria-current={section===i?"page":undefined} onClick={()=>{setMore(false);closeTray();selectSection(i);if(!i)go("dashboard")}}><Icon/></button>)}
          {sections.flat().filter(([id])=>pins.includes(id)).map(([id,name])=><button key={id} title={name} onClick={()=>go(id)}>{name.slice(0,2)}</button>)}
          <button title="Credits and rewards" onClick={()=>{
            if(currentPage!=="dashboard"){go("billing");return}
            if(innerWidth<768)onToggle();
            const options=document.querySelector<HTMLDetailsElement>(".conversation-tools");
            if(options){options.open=true;const balance=options.querySelector<HTMLDetailsElement>(".balance");if(balance)balance.open=true;options.querySelector("summary")?.focus()}
          }}><Gift color="#ffe57f"/></button>
          <button title="More tools" aria-expanded={more} onClick={()=>{setMore(!more);closeTray();setIsWorkspaceOpen(false)}}><MoreIcon/></button>
          <button title="Settings" onClick={()=>go("options")}><Settings/></button>
        </nav>}
        <div className="corner-scroll flex-1 overflow-y-auto min-h-0 p-4 custom-scrollbar">
        {/* Top Header */}
        <div className="corner-head flex items-center justify-between mb-4">
          <div className="relative" ref={workspaceRef}>
            <button 
              aria-label={"Switch workspace, "+activeWorkspace.name} aria-expanded={isWorkspaceOpen} title={activeWorkspace.name}
              onClick={() => {closeTray();setIsWorkspaceOpen(!isWorkspaceOpen)}}
              className="flex items-center gap-2 hover:bg-gray-100 dark:bg-neutral-800 p-1.5 -ml-1.5 rounded-lg transition-colors group cursor-pointer"
            >
              <img width="30" height="30" alt="Legal Advisories" src="/favicon.svg?v=original" />
              {chat?<span className="corner-brand">Legal Advisories</span>:(
              <div className="flex flex-col text-left min-w-0 max-w-[140px]">
                <span className="text-[13.5px] font-bold text-[#0F172A] dark:text-neutral-100 tracking-tight whitespace-nowrap truncate leading-tight">
                  {activeWorkspace.name}
                </span>
                <span className="text-[10px] text-gray-500 dark:text-neutral-400 truncate leading-tight mt-0.5">
                  {activeWorkspace.practiceArea || "Workspace"}
                </span>
              </div>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 stroke-[2.5] shrink-0" />
            </button>
            
            {/* Workspace Dropdown */}
            {isWorkspaceOpen && (
              <div className="workspace-picker absolute top-full left-0 mt-1 w-64 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-2 py-1.5 border-b border-gray-100 dark:border-neutral-800 mb-1">
                  <div className="text-[10.5px] text-gray-400 dark:text-neutral-500 font-semibold uppercase tracking-wider px-2 py-0.5">
                    Account
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveWorkspace('account');
                      setIsWorkspaceOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer group mt-0.5",
                      activeWorkspace.id === 'account'
                        ? "bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 font-semibold"
                        : "hover:bg-gray-50 dark:hover:bg-neutral-800 text-gray-700 dark:text-neutral-300"
                    )}
                    title="Switch to Account"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-5 h-5 bg-[#1C2333] rounded flex items-center justify-center text-white text-[10px] font-semibold shrink-0 shadow-xs">
                        {user?.displayName 
                          ? user.displayName.substring(0, 2).toUpperCase() 
                          : (user?.email ? user.email.substring(0, 2).toUpperCase() : "JA")}
                      </div>
                      <div className="truncate min-w-0">
                        <div className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 truncate leading-tight">
                          {user?.displayName || (user?.email ? user.email.split('@')[0] : "Personal Account")}
                        </div>
                        <div className="text-[10px] text-gray-400 dark:text-neutral-500 truncate leading-tight mt-0.5">
                          {user?.email || "Personal Workspace"}
                        </div>
                      </div>
                    </div>
                    {activeWorkspace.id === 'account' && (
                      <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 ml-1.5" />
                    )}
                  </button>
                </div>

                {/* Workspaces list */}
                <div className="px-2 py-1 max-h-48 overflow-y-auto custom-scrollbar">
                  <div className="text-[10.5px] font-semibold text-gray-400 dark:text-neutral-500 uppercase tracking-wider px-2 py-1">
                    Your Workspaces
                  </div>
                  {workspaces.length === 0 ? (
                    <div className="px-3 py-3 text-center text-xs text-gray-400 dark:text-neutral-500">
                      No custom workspaces
                    </div>
                  ) : (
                    workspaces.map((ws) => (
                      <div
                        key={ws.id}
                        className={cn(
                          "w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors group",
                          ws.id === activeWorkspace.id 
                            ? "bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 font-semibold"
                            : "hover:bg-gray-50 dark:hover:bg-neutral-800 text-gray-700 dark:text-neutral-300"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveWorkspace(ws.id);
                            setIsWorkspaceOpen(false);
                          }}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div 
                            className="w-5 h-5 rounded flex items-center justify-center text-white text-[10px] font-bold shrink-0 shadow-xs"
                            style={{ backgroundColor: ws.color || '#1C2333' }}
                          >
                            {ws.initials || ws.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="truncate">
                            <div className="text-[12.5px] truncate leading-tight">{ws.name}</div>
                            <div className="text-[10px] text-gray-400 dark:text-neutral-500 truncate leading-tight">{ws.practiceArea}</div>
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0 ml-1.5">
                          {ws.id === activeWorkspace.id && (
                            <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteWorkspace(ws.id, user?.displayName, user?.email);
                              const remaining = getWorkspaces(user?.displayName);
                              setWorkspaces(remaining);
                              setActiveWorkspaceState(getActiveWorkspace(user?.displayName, user?.email));
                            }}
                            className="opacity-60 group-hover:opacity-100 p-1 hover:bg-red-50 dark:hover:bg-red-950/50 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-all cursor-pointer"
                            title="Remove workspace"
                            aria-label={`Remove workspace ${ws.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-gray-100 dark:border-neutral-800 mt-1 pt-1 px-2">
                  <button 
                    onClick={() => {
                      setIsWorkspaceOpen(false);
                      setIsCreateWorkspaceModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg text-gray-700 dark:text-neutral-300 text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Create workspace</span>
                  </button>
                  <button 
                    onClick={() => {
                      setIsWorkspaceOpen(false);
                      onLogout?.();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg text-red-600 dark:text-red-400 text-[13px] mt-0.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    <span>Log out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          
          {chat?<div className="corner-icons">
            <button title="Notifications" aria-label="Notifications" aria-expanded={tray==="alerts"} onClick={()=>toggle("alerts")}><Bell size={17}/>{deadlines.length>0&&<i/>}</button>
            <button title="Search conversations" aria-expanded={tray==="search"} onClick={()=>toggle("search")}><Search size={17}/></button>
          </div>:(
          <button 
            onClick={onToggle}
            className="text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors p-1 rounded-lg hover:bg-gray-100 dark:bg-neutral-800 cursor-pointer"
            title="Collapse Sidebar"
          >
            <SidebarIcon className="w-[18px] h-[18px]" />
          </button>
          )}
        </div>

        {chat&&tray==="alerts"&&<section className="corner-tray" aria-label="Notifications">
          <strong>Notifications</strong>
          {deadlines.length===0?<p>No notifications yet. Deadline reminders will appear here.</p>:deadlines.slice(0,4).map(t=><button key={t.id} onClick={()=>go("compliance")}>{t.name}<small>Due {t.date}</small></button>)}
          <button onClick={()=>go("compliance")}>Manage deadlines →</button>
        </section>}
        {chat&&tray==="search"&&<label className="find-chat"><Search size={15}/><input autoFocus type="search" placeholder="Search chats" aria-label="Search chats" value={chatSearchQuery} onChange={e=>setChatSearchQuery(e.target.value)} onKeyDown={e=>{
          if(e.key==="Enter"&&filtered.length){onChatSelect?.(filtered[0].id);go("dashboard")}
        }}/><button aria-label="Close search" onClick={closeTray}><X size={14}/></button></label>}
        {section!==0?<nav className="section-links">{sections[section].map(([id,name])=><button key={id} aria-current={id===currentPage?"page":undefined} onClick={()=>{setMore(false);go(id)}}>{React.createElement(icons[id]||Folder,{size:15})}{name}</button>)}</nav>:<>
        {/* Primary New Chat Button */}
        <button 
          id="sidebar-new-chat-btn"
          onClick={() => { 
            onPageChange("dashboard"); 
            if (onChatSelect) onChatSelect(null); 
            window.dispatchEvent(new CustomEvent('start-new-chat'));
            if (window.innerWidth < 768) onToggle(); 
          }}
          className="w-full flex items-center justify-between bg-gray-950 dark:bg-white text-white dark:text-neutral-950 hover:bg-gray-800 dark:hover:bg-neutral-100 shadow-sm hover:shadow transition-all rounded-xl px-3.5 py-2.5 text-[14px] font-semibold mb-2 group cursor-pointer active:scale-[0.98]"
          title="Start a new chat (⌘N)"
        >
          <div className="flex items-center gap-2.5">
            <SquarePen size={17}/>
            <span>New chat</span>
          </div>
        </button>
        <button id="sidebar-templates-btn" aria-current={currentPage==="skills"?"page":undefined} onClick={()=>go("skills")}>
          <GraduationCap size={18}/>{chat?"Skills":"Templates"}{chat&&<ChevronDown size={13}/>}
        </button>
        {chat&&<button className="connector-link" aria-current={currentPage==="connections"?"page":undefined} onClick={()=>go("connections")}><Cable size={16}/>Connections</button>}
        <button className="connector-link" aria-current={currentPage==="legal-updates"?"page":undefined} onClick={()=>go("legal-updates")}><Bell size={16}/>Legal updates</button>
        <button className="connector-link" onClick={()=>go("tasker")}><Nav.ListChecks size={16}/>Tasker</button>
        <div className={chat?"corner-recents":"contents"}>
          <ConversationList items={filtered} current={currentChatId} archive={archive} toggle={()=>showArchive(!archive)}
            open={id=>{onChatSelect?.(id);if(!id)window.dispatchEvent(new Event("start-new-chat"));go("dashboard")}}/>
        </div>
        </>}
        {(!chat||more)&&<div className={chat?"rail-menu":"contents"}>
        {chat&&<button onClick={()=>setMore(false)}><X size={16}/>Close menu</button>}
        <button className="app-shortcut" onClick={()=>{
          if(currentPage==="dashboard")window.dispatchEvent(new Event("chat-apps"));
          else window.dispatchEvent(new CustomEvent("navigate",{detail:{page:"integrations",draft:{title:"",content:""}}}));
          if(window.innerWidth<768)onToggle();
        }}><Blocks size={17}/>Apps<span>{[0,2,4].map(i=><Mark key={i} id={i}/>)}</span></button>
        {chat&&<button onClick={()=>go("connections")}><Folder size={17}/>Connected accounts</button>}
        <details className="pins"><summary>Pin shortcuts</summary>{sections.flat().map(([id,name])=><label key={id}><input type="checkbox" checked={pins.includes(id)} onChange={()=>{const next=pins.includes(id)?pins.filter(x=>x!==id):[...pins,id];pin(next);localStorage.setItem(pinsKey,JSON.stringify(next))}}/>{name}</label>)}</details>
        {/* Navigation */}
        <details key={currentPage} open={chat?more:true}><summary className="cursor-pointer text-sm p-2"><LayoutGrid size={17}/>Workspace tools<ChevronDown size={14}/></summary><nav className="space-y-1">
          <button 
            onClick={() => { onPageChange("dashboard"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "dashboard" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <Wand2 className={cn("w-[18px] h-[18px]", currentPage === "dashboard" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Assistant
          </button>

          <button 
            onClick={() => { onPageChange("vault"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage.startsWith("vault") ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <Folder className={cn("w-[18px] h-[18px]", currentPage.startsWith("vault") ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Vault
          </button>

          <button 
            onClick={() => { onPageChange("document-analysis"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "document-analysis" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <FileText className={cn("w-[18px] h-[18px]", currentPage === "document-analysis" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Document Analysis
          </button>

          <button 
            onClick={() => { onPageChange("workflows"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "workflows" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <Network className={cn("w-[18px] h-[18px]", currentPage === "workflows" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Workflows
          </button>

          <button 
            onClick={() => { onPageChange("knowledge"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "knowledge" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <Database className={cn("w-[18px] h-[18px]", currentPage === "knowledge" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Knowledge Base
          </button>

          <button 
            onClick={() => { onPageChange("library"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "library" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <BookOpen className={cn("w-[18px] h-[18px]", currentPage === "library" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Library
          </button>

          <button 
            onClick={() => { onPageChange("guidance"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "guidance" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <FileText className={cn("w-[18px] h-[18px]", currentPage === "guidance" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Guidance
          </button>

          <button 
            onClick={() => { onPageChange("tips"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "tips" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <Lightbulb className={cn("w-[18px] h-[18px]", currentPage === "tips" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Tips
          </button>

          <button 
            onClick={() => { onPageChange("shared-threads"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "shared-threads" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <Share2 className={cn("w-[18px] h-[18px]", currentPage === "shared-threads" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            Share a chat
          </button>

          <button 
            onClick={() => { onPageChange("history"); if (window.innerWidth < 768) onToggle(); }}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
              currentPage === "history" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
            )}
          >
            <Clock className={cn("w-[18px] h-[18px]", currentPage === "history" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
            History
          </button>
          {admin&&<button className="flex w-full items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-black/5" onClick={()=>{onPageChange("admin");if(window.innerWidth<768)onToggle()}}><ShieldCheck size={18}/>Administration</button>}
          {([["desk" ,"Document desk",Folder],["cases","Cases",Briefcase],["research","Legal research",Scale],["generator","Document generator",PenLine],["compliance","Court deadlines",CalendarDays],["billing","Billing",CreditCard]] as const).map(([id,label,Icon])=>
            <button key={id} aria-current={currentPage===id?"page":undefined} className="flex w-full items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-black/5" onClick={()=>{onPageChange(id);if(window.innerWidth<768)onToggle()}}><Icon size={18}/>{label}</button>)}
        </nav></details>
        {chat&&<><button onClick={()=>go("help")}><Settings size={16}/>Help</button>
        <button onClick={()=>{setMore(false);window.dispatchEvent(new Event("command-menu"));if(innerWidth<768)onToggle()}}><Search size={16}/>Search workspace</button>
        <button onClick={onToggle}><SidebarIcon size={16}/>Close sidebar</button></>}
        </div>}

      </div>

      {chat&&<footer className="rail-footer"><button title="Sign out" aria-label="Sign out" onClick={()=>onLogout?.()}><LogOut size={15}/></button><button title="Account settings" onClick={()=>go("options")}>{(user?.displayName||user?.email||"LA").slice(0,2).toUpperCase()}</button><button onClick={()=>section?go("dashboard"):document.getElementById("sidebar-new-chat-btn")?.click()}><SquarePen size={15}/>{section?"Ask your lawyer":"New chat"}</button></footer>}
      {!chat&&<div className="mt-auto p-4 space-y-1 border-t border-gray-200 dark:border-neutral-800/60">
        {chat&&<button className="corner-collapse" title="Collapse Sidebar" onClick={onToggle}><SidebarIcon size={16}/>Close sidebar</button>}
        <button 
          onClick={()=>{onPageChange("options");if(window.innerWidth<768)onToggle()}} className="flex items-center gap-2 text-sm px-3 py-2 w-full"><Settings size={17}/>Settings</button>
        <button
          onClick={() => { onPageChange("help"); if(window.innerWidth<768)onToggle(); }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
            currentPage === "help" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
          )}
        >
          <HelpCircle className={cn("w-[18px] h-[18px]", currentPage === "help" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
          Help
        </button>
        
        <div className="pt-4 mt-4 border-t border-gray-200 dark:border-neutral-800/60 px-3 flex flex-wrap gap-x-3 gap-y-1">
          <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'terms' }))} className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Terms</button>
          <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'privacy' }))} className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Privacy</button>
          <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'disclaimer' }))} className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Disclaimer</button>
          <a href="/contact" className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Contact</a>
        </div>
      </div>}
    </aside>

    <CreateWorkspaceModal 
      isOpen={isCreateWorkspaceModalOpen}
      onClose={() => setIsCreateWorkspaceModalOpen(false)}
      userDisplayName={user?.displayName}
      onWorkspaceCreated={(newWs) => {
        setWorkspaces(getWorkspaces(user?.displayName));
        setActiveWorkspaceState(newWs);
      }}
    />
    </>
  );
}
