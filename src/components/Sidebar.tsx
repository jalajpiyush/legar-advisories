import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, Search,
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
  Settings,
  Database,
  LogOut,
  User as UserIcon,
  Scale,
  Briefcase,
  ShieldCheck
} from "lucide-react";
import { cn } from "../lib/utils";
import { User } from "../lib/auth";
import { getHistory, HistoryItem, deleteHistoryItem, renameHistoryItem } from "../lib/history";
import { MessageSquare, Trash2, Edit2, Check, X } from "lucide-react";

export type PageId = "dashboard" | "billing" | "vault" | "vault-statements" | "vault-delta" | "vault-supply" | "workflows" | "cases" | "research" | "history" | "library" | "guidance" | "knowledge" | "help" | "create" | "generator" | "compliance" | "shared-threads" | "tips" | "options" | "document-analysis";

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

export function Sidebar({ currentPage, onPageChange, isOpen, onToggle, onLogout, user, currentChatId, onChatSelect, audienceMode: propAudienceMode, onAudienceModeChange }: SidebarProps) {
  const [internalMode, setInternalMode] = useState<"user" | "lawyer">(() => {
    return (localStorage.getItem("legal_advisories_audience_mode") as "user" | "lawyer") || "user";
  });
  const currentMode = propAudienceMode || internalMode;

  useEffect(() => {
    const handleAudienceEvent = (e: any) => {
      if (e.detail && (e.detail === "user" || e.detail === "lawyer")) {
        setInternalMode(e.detail);
      }
    };
    window.addEventListener("audience-mode-changed", handleAudienceEvent);
    return () => window.removeEventListener("audience-mode-changed", handleAudienceEvent);
  }, []);

  const handleModeChange = (mode: "user" | "lawyer") => {
    setInternalMode(mode);
    localStorage.setItem("legal_advisories_audience_mode", mode);
    window.dispatchEvent(new CustomEvent("audience-mode-changed", { detail: mode }));
    if (onAudienceModeChange) onAudienceModeChange(mode);
  };

  const [chatHistory, setChatHistory] = React.useState<HistoryItem[]>([]);
  const [editingChatId, setEditingChatId] = React.useState<string | null>(null);
  const [editingTitle, setEditingTitle] = React.useState("");
  const [chatSearchQuery, setChatSearchQuery] = React.useState("");

  React.useEffect(() => {
    const loadHistory = () => setChatHistory(getHistory().filter(h => h.type === "Chat"));
    loadHistory();
    window.addEventListener("history-updated", loadHistory);
    return () => window.removeEventListener("history-updated", loadHistory);
  }, []);
  const [isWorkspaceOpen, setIsWorkspaceOpen] = React.useState(false);
  const workspaceRef = React.useRef<HTMLDivElement>(null);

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
      <aside className="hidden md:flex w-[60px] bg-[#F9F9FA] dark:bg-neutral-950 flex-col items-center py-4 h-full text-gray-800 dark:text-neutral-200 border-r border-gray-200 dark:border-neutral-800/80 transition-all flex-shrink-0 z-40">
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
      
      <aside className="fixed md:static inset-y-0 left-0 z-50 w-[260px] bg-[#F9F9FA] dark:bg-neutral-950 flex flex-col h-full text-gray-800 dark:text-neutral-200 border-r border-gray-200 dark:border-neutral-800/80 transition-all flex-shrink-0">
        <div className="flex-1 overflow-y-auto min-h-0 p-4 custom-scrollbar">
        {/* Top Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="relative" ref={workspaceRef}>
            <button 
              onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}
              className="flex items-center gap-2 hover:bg-gray-100 dark:bg-neutral-800 p-1.5 -ml-1.5 rounded-lg transition-colors group"
            >
              <motion.div 
                key={`logo-${currentPage}`}
                initial={{ opacity: 0, rotate: -10, scale: 0.9 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="sidebar-logo w-7 h-7 bg-black rounded flex items-center justify-center"
              >
                <span className="text-white font-serif text-[16px] font-bold leading-none select-none" style={{ fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif' }}>L</span>
              </motion.div>
              <motion.span 
                key={`text-${currentPage}`}
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.05, ease: [0.23, 1, 0.32, 1] }}
                className="text-[16px] font-bold text-[#0F172A] dark:text-neutral-100 tracking-tight whitespace-nowrap truncate max-w-[140px]"
              >
                {user?.displayName || "Legal Advisories"}
              </motion.span>
              <ChevronDown className="w-4 h-4 text-slate-400 stroke-[2.5]" />
            </button>
            
            {/* Workspace Dropdown */}
            {isWorkspaceOpen && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-xl py-2 z-50">
                <div className="px-4 py-2 border-b border-gray-100 dark:border-neutral-800 mb-1">
                  <div className="text-[12px] text-gray-500 dark:text-neutral-400 font-medium mb-1">{user?.email || "Account"}</div>
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-[#1C2333] rounded flex items-center justify-center text-white text-[10px] font-semibold">
                      {user?.displayName ? user.displayName.substring(0, 2).toUpperCase() : "U"}
                    </div>
                    <span className="text-[13px] font-semibold text-gray-900 dark:text-neutral-100">{user?.displayName || "User"}</span>
                  </div>
                </div>
                <div className="px-2">
                </div>
                <div className="border-t border-gray-100 dark:border-neutral-800 mt-1 pt-1 px-2">
                  <button className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-50 dark:bg-neutral-800 rounded-lg text-gray-700 dark:text-neutral-300 text-[13px]">
                    <Plus className="w-4 h-4 text-gray-400 dark:text-neutral-500" />
                    Create workspace
                  </button>
                  <button 
                    onClick={() => {
                      setIsWorkspaceOpen(false);
                      onLogout?.();
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-red-50 rounded-lg text-red-600 text-[13px] mt-1"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    Log out
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <button 
            onClick={onToggle}
            className="text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors p-1 rounded-lg hover:bg-gray-100 dark:bg-neutral-800"
            title="Collapse Sidebar"
          >
            <SidebarIcon className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* 1 User / 2 For Lawyers Switcher in Sidebar */}
        <div className="mb-4 p-1 bg-gray-200/70 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800/80 rounded-xl flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleModeChange("user")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[12.5px] font-medium transition-all cursor-pointer",
              currentMode === "user"
                ? "bg-white dark:bg-neutral-800 text-gray-900 dark:text-neutral-100 shadow-sm font-semibold"
                : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-neutral-200"
            )}
            title="Switch to User Mode"
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>User</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange("lawyer")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[12.5px] font-medium transition-all cursor-pointer",
              currentMode === "lawyer"
                ? "bg-white dark:bg-neutral-800 text-gray-900 dark:text-neutral-100 shadow-sm font-semibold"
                : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-neutral-200"
            )}
            title="Switch to Lawyer Mode"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>For Lawyers</span>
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
          onClick={() => { onPageChange("create"); if (onChatSelect) onChatSelect(null); if (window.innerWidth < 768) onToggle(); }}
          className="w-full flex items-center justify-between bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 shadow-sm hover:border-gray-300 dark:hover:border-neutral-700 hover:shadow-sm transition-all rounded-xl px-3 py-2 text-[13px] font-medium text-gray-700 dark:text-neutral-300 mb-5 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-gray-400 dark:text-neutral-500" />
            <span>Templates</span>
          </div>
          <span className="text-gray-400 dark:text-neutral-500 font-serif font-normal italic text-xs">⌘K</span>
        </button>

        {/* Navigation: Adapts between User and For Lawyers */}
        <nav className="space-y-1">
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

          {currentMode === "lawyer" ? (
            <>
              <button 
                onClick={() => { onPageChange("cases"); if (window.innerWidth < 768) onToggle(); }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
                  currentPage === "cases" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
                )}
              >
                <Briefcase className={cn("w-[18px] h-[18px]", currentPage === "cases" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
                Cases & Litigation
              </button>

              <button 
                onClick={() => { onPageChange("research"); if (window.innerWidth < 768) onToggle(); }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
                  currentPage === "research" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
                )}
              >
                <Scale className={cn("w-[18px] h-[18px]", currentPage === "research" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
                Legal Research
              </button>

              <button 
                onClick={() => { onPageChange("compliance"); if (window.innerWidth < 768) onToggle(); }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
                  currentPage === "compliance" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
                )}
              >
                <ShieldCheck className={cn("w-[18px] h-[18px]", currentPage === "compliance" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
                Compliance Manager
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
                onClick={() => { onPageChange("vault"); if (window.innerWidth < 768) onToggle(); }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
                  currentPage.startsWith("vault") ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
                )}
              >
                <Folder className={cn("w-[18px] h-[18px]", currentPage.startsWith("vault") ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
                Evidence & Vault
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
                onClick={() => { onPageChange("shared-threads"); if (window.innerWidth < 768) onToggle(); }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
                  currentPage === "shared-threads" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
                )}
              >
                <Share2 className={cn("w-[18px] h-[18px]", currentPage === "shared-threads" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
                Shared Threads
              </button>
            </>
          ) : (
            <>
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
                onClick={() => { onPageChange("research"); if (window.innerWidth < 768) onToggle(); }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
                  currentPage === "research" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
                )}
              >
                <Search className={cn("w-[18px] h-[18px]", currentPage === "research" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
                Legal Research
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
                Tips & Legal Rights
              </button>
            </>
          )}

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
        </nav>

        {/* Recent Chats */}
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
            <div className="space-y-0.5 max-h-48 overflow-y-auto custom-scrollbar pr-1">
              {chatHistory.slice(0, 10).map((chat) => (
                <div
                  key={chat.id}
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
          onClick={() => { onPageChange("help"); onToggle(); }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
            currentPage === "help" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
          )}
        >
          <HelpCircle className={cn("w-[18px] h-[18px]", currentPage === "help" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
          Help
        </button>
        <button 
          onClick={() => { onPageChange("options"); onToggle(); }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors",
            currentPage === "options" ? "bg-white dark:bg-neutral-900 shadow-sm border border-gray-100 dark:border-neutral-800 text-gray-900 dark:text-neutral-100 font-semibold" : "text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800/50 hover:text-gray-900 dark:text-neutral-100"
          )}
        >
          <Settings className={cn("w-[18px] h-[18px]", currentPage === "options" ? "text-gray-900 dark:text-neutral-100" : "text-gray-500 dark:text-neutral-400")} />
          Settings
        </button>
        
        <div className="pt-4 mt-4 border-t border-gray-200 dark:border-neutral-800/60 px-3 flex flex-wrap gap-x-3 gap-y-1">
          <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'terms' }))} className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Terms</button>
          <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'privacy' }))} className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Privacy</button>
          <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'disclaimer' }))} className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Disclaimer</button>
          <a href="mailto:support@legaladvisories.example.com" className="text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:text-neutral-300 transition-colors">Contact</a>
        </div>
      </div>
    </aside>
    </>
  );
}
