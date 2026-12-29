import React, { useState, useEffect } from 'react';
import { Search, Clock, MessageSquare, Wand2, FileText, Filter, ChevronDown, ChevronUp, Trash2, ArrowUpRight, X, AlertTriangle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ExportMenu } from '../components/ExportMenu';
import { isDelAlphaHost } from '../lib/brand';
import { getHistory, HistoryItem, deleteHistoryItem, renameHistoryItem } from '../lib/history';
import { auth } from '../lib/auth';
import { motion, AnimatePresence } from "framer-motion";

interface HistoryProps {
  onResume?: (id: string) => void;
}

export function History({ onResume }: HistoryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<HistoryItem | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [filterType, setFilterType] = useState<string>("All");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const confirmDelete = () => {
    if (!itemToDelete) return;
    deleteHistoryItem(itemToDelete.id);
    setHistoryItems(getHistory());
    if (expandedItem === itemToDelete.id) {
      setExpandedItem(null);
    }
    setItemToDelete(null);
  };

  const startEdit = (e: React.MouseEvent, item: HistoryItem) => {
    e.stopPropagation();
    setEditingId(item.id);
    setEditTitle(item.title);
  };

  const saveEdit = (e: React.FormEvent | React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (e.type === 'submit') e.preventDefault();
    if (editTitle.trim()) {
      renameHistoryItem(id, editTitle.trim());
      setHistoryItems(getHistory());
    }
    setEditingId(null);
  };

  useEffect(() => {
    const refreshHistory = () => setHistoryItems(getHistory());
    refreshHistory();
    window.addEventListener("history-updated", refreshHistory);
    return () => window.removeEventListener("history-updated", refreshHistory);
  }, []);

  const availableTypes = ["All", "Archived", ...Array.from(new Set(historyItems.map(i => i.type)))];

  const filteredItems = historyItems.filter(item => 
    (filterType==="Archived"?!!item.archived:!item.archived&&(filterType==="All"||item.type===filterType)) &&
    [item.title,item.type,item.client,item.matter].some(t=>t?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'MessageSquare': return MessageSquare;
      case 'Wand2': return Wand2;
      case 'FileText': return FileText;
      default: return MessageSquare;
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 ">
      {/* Header section */}
      <div className="px-4 sm:px-8 py-6 border-b border-gray-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 sticky top-0 z-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <motion.h1 layoutId="page-title" className="text-2xl font-serif text-gray-900 dark:text-neutral-100 mb-1">History</motion.h1>
            <motion.p layoutId="page-description" className="text-[14px] text-gray-500 dark:text-neutral-400">Review your past conversations, workflows, and document analyses.</motion.p>
          </div>
          <div className="relative">
            <button 
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`flex items-center gap-2 border px-4 py-2 rounded-lg text-[14px] font-semibold transition-colors shadow-sm ${
                isFilterOpen || filterType !== "All" 
                  ? "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" 
                  : "border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-neutral-300 bg-white dark:bg-neutral-900 hover:bg-gray-50 dark:bg-neutral-900"
              }`}
            >
              <Filter className="w-4 h-4" /> 
              {filterType === "All" ? "Filter" : filterType}
            </button>
            
            {isFilterOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsFilterOpen(false)} />
                <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 rounded-xl shadow-lg z-50 py-2 animate-in fade-in slide-in-from-top-2">
                  {availableTypes.map(type => (
                    <button
                      key={type}
                      onClick={() => {
                        setFilterType(type);
                        setIsFilterOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-[14px] flex items-center justify-between hover:bg-gray-50 dark:bg-neutral-900 transition-colors"
                    >
                      <span className={filterType === type ? "font-semibold text-gray-900 dark:text-neutral-100" : "text-gray-600 dark:text-neutral-400"}>
                        {type}
                      </span>
                      {filterType === type && <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-gray-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text"
            placeholder="Search history..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl text-[14px] outline-none focus:border-gray-300 dark:border-neutral-700 focus:bg-white dark:bg-neutral-900 transition-all text-gray-800 dark:text-neutral-200 placeholder:text-gray-400 dark:text-neutral-500"
          />
        </div>
      </div>

      {/* Content section */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#FAFAFA] dark:bg-neutral-900">
        <div className="max-w-[1000px] mx-auto">
          <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800/80 rounded-xl shadow-sm overflow-hidden">
            <div className="divide-y divide-gray-100">
              {filteredItems.length > 0 ? (
                filteredItems.map(item => {
                  const Icon = getIcon(item.iconName);
                  const isExpanded = expandedItem === item.id;
                  return (
                    <div key={item.id} className="border-b border-gray-100 dark:border-neutral-800 last:border-0">
                      <div 
                        className="flex items-start gap-3 sm:gap-4 p-4 sm:p-5 hover:bg-gray-50 dark:bg-neutral-900 transition-colors cursor-pointer group"
                        onClick={() => {
                          if (onResume && item.type === "Chat") {
                            onResume(item.id);
                          } else {
                            setExpandedItem(isExpanded ? null : item.id);
                          }
                        }}
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${item.bg} ${item.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          
                          {editingId === item.id ? (
                            <form onSubmit={(e) => saveEdit(e, item.id)} className="mb-1.5 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <input 
                                type="text" 
                                value={editTitle} 
                                onChange={e => setEditTitle(e.target.value)} 
                                autoFocus
                                className="px-2 py-1 border border-gray-300 dark:border-neutral-700 rounded text-sm w-full max-w-xs focus:outline-none focus:border-blue-500" 
                              />
                              <button type="button" onClick={(e) => saveEdit(e, item.id)} className="text-sm text-white bg-blue-600 px-2 py-1 rounded">Save</button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); setEditingId(null); }} className="text-sm text-gray-600 dark:text-neutral-400 bg-gray-100 dark:bg-neutral-800 px-2 py-1 rounded">Cancel</button>
                            </form>
                          ) : (
                            <h3 className="text-[15px] font-medium text-gray-900 dark:text-neutral-100 mb-1.5 flex items-center gap-2 group/title min-w-0">
                              <span className="truncate min-w-0">{item.title}</span>
                              <button onClick={(e) => startEdit(e, item)} className="opacity-0 group-hover/title:opacity-100 text-gray-400 dark:text-neutral-500 hover:text-blue-600 transition-opacity p-1">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                              </button>
                            </h3>
                          )}

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-gray-500 dark:text-neutral-400">
                            <span className="font-medium bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 px-2 py-0.5 rounded-md shadow-sm">{item.type}</span>
                            <span className="w-1 h-1 bg-gray-300 dark:bg-neutral-700 rounded-full"></span>
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {item.date}</span>
                            {item.messages && item.messages.length > 0 && (
                               <span className="px-2 py-0.5 bg-gray-100 dark:bg-neutral-800 rounded text-xs">{item.messages.length} messages</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 self-center shrink-0" onClick={(e) => e.stopPropagation()}>
                          {item.messages && item.messages.length > 0 && (
                            <ExportMenu title={item.title} content={item.messages.map(msg => `**${msg.role === 'user' ? 'User' : 'Legal Advisories'}**\n\n${msg.content}`).join('\n\n---\n\n')} />
                          )}
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setItemToDelete(item);
                            }} 
                            className="p-2 text-gray-400 dark:text-neutral-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-all cursor-pointer" 
                            title="Delete conversation"
                          >
                            <Trash2 className="w-[18px] h-[18px]" />
                          </button>
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedItem(isExpanded ? null : item.id);
                            }}
                            className="p-2 text-gray-400 dark:text-neutral-500 hover:text-gray-900 dark:text-neutral-100 hover:bg-gray-100 dark:bg-neutral-800 rounded-lg transition-all cursor-pointer"
                            title={isExpanded ? "Collapse preview" : "Expand conversation preview"}
                          >
                            {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-700 dark:text-neutral-200" /> : <ChevronDown className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>
                      
                      {isExpanded && (
                        <div className="p-4 sm:p-6 bg-gray-50 dark:bg-neutral-900/50 border-t border-gray-100 dark:border-neutral-800 space-y-5 animate-in fade-in duration-200">
                          {item.messages && item.messages.length > 0 ? (
                            <>
                              <div className="flex items-center justify-between pb-3 border-b border-gray-200/70 dark:border-neutral-800">
                                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-neutral-500">
                                  Previewing {item.messages.length} message{item.messages.length === 1 ? '' : 's'}
                                </span>
                                {onResume && item.type === "Chat" && (
                                  <button
                                    type="button"
                                    onClick={() => onResume(item.id)}
                                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 hover:underline cursor-pointer"
                                  >
                                    Open in Assistant <ArrowUpRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="space-y-4">
                                {item.messages.map((msg, idx) => (
                                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                                    <div className={`flex max-w-[92%] sm:max-w-[85%] min-w-0 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"} gap-3 sm:gap-4`}>
                                      <div className={`w-8 h-8 flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-gray-200 dark:bg-neutral-700 text-gray-800 dark:text-neutral-200 rounded-xl" : isDelAlphaHost ? "" : "bg-black rounded-full"}`}>
                                        {msg.role === "user" ? (
                                          auth.currentUser?.photoURL ? (
                                            <img src={auth.currentUser.photoURL} alt="User" className="w-8 h-8 rounded-xl object-cover" referrerPolicy="no-referrer" />
                                          ) : (
                                            <span className="text-[14px] font-medium leading-none">
                                              {auth.currentUser?.displayName ? auth.currentUser.displayName.substring(0, 1).toUpperCase() : auth.currentUser?.email ? auth.currentUser.email.substring(0, 1).toUpperCase() : "U"}
                                            </span>
                                          )
                                        ) : isDelAlphaHost ? <img src="/delalpha-logo.svg?v=3" alt="Del Alpha" className="w-full h-auto select-none dark:invert" /> : <span className="text-white font-serif text-[18px] font-bold leading-none select-none" style={{ fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif' }}>L</span>}
                                      </div>
                                      <div className={`p-4 rounded-2xl min-w-0 break-words ${msg.role === "user" ? "bg-gray-100 dark:bg-neutral-800 text-gray-900 dark:text-neutral-100" : "bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800/80 shadow-sm text-gray-800 dark:text-neutral-200"}`}>
                                        <div className="text-[15px] prose prose-gray max-w-none break-words prose-p:leading-relaxed dark:prose-invert">
                                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </>
                          ) : (
                            <div className="py-6 text-center text-sm text-gray-500 dark:text-neutral-400">
                              No messages recorded for this session.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="p-12 text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-neutral-800 flex items-center justify-center mb-3">
                    <Search className="w-6 h-6 text-gray-400 dark:text-neutral-500" />
                  </div>
                  <h3 className="text-[15px] font-medium text-gray-900 dark:text-neutral-100 mb-1">No history found</h3>
                  <p className="text-[14px] text-gray-500 dark:text-neutral-400 max-w-sm">
                    We couldn't find any history items matching "{searchQuery}". Try adjusting your search.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal (never blocked by iframe sandbox) */}
      <AnimatePresence>
        {itemToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-neutral-100">Delete Conversation?</h3>
                  <p className="text-xs text-gray-500 dark:text-neutral-400">This action cannot be undone.</p>
                </div>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-neutral-800/50 rounded-xl border border-gray-100 dark:border-neutral-800">
                <p className="text-sm text-gray-700 dark:text-neutral-200 font-medium truncate">
                  {itemToDelete.title}
                </p>
                <div className="flex items-center gap-2 mt-1 text-xs text-gray-400 dark:text-neutral-500">
                  <span>{itemToDelete.type}</span>
                  <span>•</span>
                  <span>{itemToDelete.date}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setItemToDelete(null)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-neutral-300 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
