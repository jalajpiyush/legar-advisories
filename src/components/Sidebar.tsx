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
import {Blocks, Search, Settings, LayoutGrid, Briefcase, CalendarDays, Scale, PenLine, CreditCard} from "lucide-react";
export type PageId = "integrations" | "dashboard" | "billing" | "vault" | "vault-statements" | "vault-delta" | "vault-supply" | "workflows" | "cases" | "research" | "history" | "library" | "guidance" | "knowledge" | "help" | "create" | "generator" | "compliance" | "shared-threads" | "tips" | "options" | "document-analysis";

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
  const [chatHistory, setChatHistory] = React.useState<HistoryItem[]>([]);


  const [chatSearchQuery, setChatSearchQuery] = React.useState("");

  const filtered = chatHistory.filter(item=>item.title.toLowerCase().includes(chatSearchQuery.trim().toLowerCase()));
  React.useEffect(() => {
    const loadHistory = () => setChatHistory(getHistory().filter(h => h.type === "Chat"));
    loadHistory();
    window.addEventListener("history-updated", loadHistory);
    return () => window.removeEventListener("history-updated", loadHistory);
  }, []);
  const [isWorkspaceOpen, setIsWorkspaceOpen] = React.useState(false);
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
      
      <aside data-panel={currentPage} className={"chat-side fixed md:static inset-y-0 left-0 z-50 w-[260px] bg-[#F9F9FA] dark:bg-neutral-950 flex flex-col h-full text-gray-800 dark:text-neutral-200 border-r border-gray-200 dark:border-neutral-800/80 transition-all flex-shrink-0"}>
        <div className="flex-1 overflow-y-auto min-h-0 p-4 custom-scrollbar">
        {/* Top Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="relative" ref={workspaceRef}>
            <button 
              onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}
              className="flex items-center gap-2 hover:bg-gray-100 dark:bg-neutral-800 p-1.5 -ml-1.5 rounded-lg transition-colors group cursor-pointer"
            >
              <img width="30" height="30" alt="Legal Advisories" src="/favicon.svg?v=original" />
              <div className="flex flex-col text-left min-w-0 max-w-[140px]">
                <span className="text-[13.5px] font-bold text-[#0F172A] dark:text-neutral-100 tracking-tight whitespace-nowrap truncate leading-tight">
                  {activeWorkspace.name}
                </span>
                <span className="text-[10px] text-gray-500 dark:text-neutral-400 truncate leading-tight mt-0.5">
                  {activeWorkspace.practiceArea || "Workspace"}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 stroke-[2.5] shrink-0" />
            </button>
            
            {/* Workspace Dropdown */}
            {isWorkspaceOpen && (
              <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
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
          
          <button 
            onClick={onToggle}
            className="text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors p-1 rounded-lg hover:bg-gray-100 dark:bg-neutral-800 cursor-pointer"
            title="Collapse Sidebar"
          >
            <SidebarIcon className="w-[18px] h-[18px]" />
          </button>
        </div>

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
            <Plus className="w-[18px] h-[18px] shrink-0" />
            <span>New Chat</span>
          </div>
          <span className="text-[11px] font-mono opacity-70 bg-white/15 dark:bg-black/15 px-1.5 py-0.5 rounded">⌘N</span>
        </button>

        {/* Templates Button */}
        <button 
          id="sidebar-templates-btn"
          onClick={() => { onPageChange("create"); if (window.innerWidth < 768) onToggle(); }}
          className="w-full flex items-center justify-between bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 shadow-sm hover:border-gray-300 dark:hover:border-neutral-700 hover:shadow-sm transition-all rounded-xl px-3 py-2 text-[13px] font-medium text-gray-700 dark:text-neutral-300 mb-5 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-gray-400 dark:text-neutral-500" />
            <span>Templates</span>
          </div>
          <span className="text-gray-400 dark:text-neutral-500 font-serif font-normal italic text-xs">⌘K</span>
        </button>

        <button className="app-shortcut" onClick={()=>{
          if(currentPage==="dashboard")window.dispatchEvent(new Event("chat-apps"));
          else window.dispatchEvent(new CustomEvent("navigate",{detail:{page:"integrations",draft:{title:"",content:""}}}));
          if(window.innerWidth<768)onToggle();
        }}><Blocks size={17}/>Apps<span>{[0,2,4].map(i=><Mark key={i} id={i}/>)}</span></button>
        {/* Navigation */}
        <details key={currentPage} open={currentPage!=="dashboard"}><summary className="cursor-pointer text-sm p-2"><LayoutGrid size={17}/>Workspace tools<ChevronDown size={14}/></summary><nav className="space-y-1">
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
          {([["cases","Cases",Briefcase],["research","Legal research",Scale],["generator","Document generator",PenLine],["compliance","Compliance",CalendarDays],["billing","Billing",CreditCard]] as const).map(([id,label,Icon])=>
            <button key={id} aria-current={currentPage===id?"page":undefined} className="flex w-full items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-black/5" onClick={()=>{onPageChange(id);if(window.innerWidth<768)onToggle()}}><Icon size={18}/>{label}</button>)}
        </nav></details>

        {/* Recent Chats */}
        {chatHistory.length===0 && <div className="empty-history"><strong>Recent chats</strong><p>New conversations will appear here.</p></div>}
        {chatHistory.length > 0 && (
          <div className="mt-5 pt-4 border-t border-gray-200 dark:border-neutral-800/60">
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-neutral-500">
                Recent Chats
              </span>
              <button
                id="sidebar-recent-new-chat-btn"
                onClick={() => {
                  onPageChange("dashboard");
                  if (onChatSelect) onChatSelect(null);
                  window.dispatchEvent(new CustomEvent('start-new-chat'));
                  if (window.innerWidth < 768) onToggle();
                }}
                className="p-1 text-gray-400 hover:text-gray-700 dark:text-neutral-500 dark:hover:text-neutral-300 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded transition-colors cursor-pointer"
                title="New Chat"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <label className="find-chat"><Search size={15}/><input type="search" placeholder="Search chats" aria-label="Search chats" value={chatSearchQuery} onChange={e=>setChatSearchQuery(e.target.value)}/></label>
            {!filtered.length && <p className="p-2 text-xs">No matching chats</p>}
            <div className="space-y-0.5 max-h-72 overflow-y-auto custom-scrollbar pr-1">
              {filtered.slice(0,chatSearchQuery?50:10).map((chat) => (
                <div
                  key={chat.id}
                  tabIndex={0}
                  onKeyDown={e=>{if(e.target===e.currentTarget && e.key==="Enter")e.currentTarget.click()}}
                  className={cn(
                    "group relative flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer",
                    currentChatId === chat.id && currentPage === "dashboard"
                      ? "bg-white dark:bg-neutral-900 text-gray-900 dark:text-neutral-100 shadow-sm border border-gray-100 dark:border-neutral-800 font-semibold"
                      : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:hover:bg-neutral-800/50 hover:text-gray-900 dark:hover:text-neutral-200"
                  )}
                  onClick={() => {
                    if (onChatSelect) onChatSelect(chat.id);
                    onPageChange("dashboard");
                    if (window.innerWidth < 768) onToggle();
                  }}
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-neutral-300" />
                    <span className="truncate">{chat.title}</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteHistoryItem(chat.id);
                      if (currentChatId === chat.id && onChatSelect) {
                        onChatSelect(null);
                        window.dispatchEvent(new CustomEvent('start-new-chat'));
                      }
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-opacity shrink-0 cursor-pointer"
                    title="Delete Chat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-auto p-4 space-y-1 border-t border-gray-200 dark:border-neutral-800/60">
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
      </div>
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
