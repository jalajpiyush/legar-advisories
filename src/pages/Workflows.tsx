import {prepareChat} from "../lib/chatSeed";
import {pushScoped,syncScopedList} from "../lib/cloudStore";
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, Wand2, Activity, Plus, FileText, ArrowRight, Network, X, CheckCircle2 } from 'lucide-react';
import { motion } from "motion/react";

const workflowCategories = [
  "All", "Drafting", "Extraction", "Analysis", "Compliance", "Due Diligence"
];

const workflows = [
  { id: 1, title: "Draft a client alert", description: "Generate a comprehensive client alert on recent regulatory changes or case law updates.", category: "Drafting", icon: Wand2, steps: 5, color: "text-purple-600", bg: "bg-purple-50" },
  { id: 2, title: "Generate post-closing timeline", description: "Create a detailed timeline of obligations and deadlines following a transaction closing.", category: "Analysis", icon: Activity, steps: 2, color: "text-blue-600", bg: "bg-blue-50" },
  { id: 3, title: "Extract chronology of key events", description: "Analyze case files to build a chronological sequence of factual events.", category: "Extraction", icon: Plus, steps: 2, color: "text-emerald-600", bg: "bg-emerald-50" },
  { id: 4, title: "Extract terms from stock purchase agreements", description: "Identify and tabulate key commercial terms from SPAs.", category: "Extraction", icon: Activity, steps: 2, color: "text-blue-600", bg: "bg-blue-50" },
  { id: 5, title: "Draft employment contract", description: "Generate a standard employment agreement based on role, jurisdiction, and compensation.", category: "Drafting", icon: Wand2, steps: 4, color: "text-purple-600", bg: "bg-purple-50" },
  { id: 6, title: "Analyze non-compete enforceability", description: "Review restrictive covenants against current state laws to assess enforceability.", category: "Compliance", icon: Network, steps: 3, color: "text-amber-600", bg: "bg-amber-50" },
  { id: 7, title: "M&A Due Diligence summary", description: "Summarize red flags and material findings from a data room export.", category: "Due Diligence", icon: FileText, steps: 6, color: "text-rose-600", bg: "bg-rose-50" },
  { id: 8, title: "Draft board resolutions", description: "Create standard board resolutions for routine corporate actions.", category: "Drafting", icon: Wand2, steps: 3, color: "text-purple-600", bg: "bg-purple-50" },
];

export function Workflows({scope,templates=false}:{scope:string;templates?:boolean}) {
  const [view,changeView]=useState(templates?"Templates":"All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [workflowsList, setWorkflowsList] = useState(()=>{try{return [...JSON.parse(localStorage.getItem(scope)||"[]").map((x:any)=>({...x,icon:Plus})),...workflows]}catch{return workflows}});

  useEffect(()=>{void syncScopedList<any>(scope,rows=>setWorkflowsList([...rows.map((x:any)=>({...x,icon:Plus})),...workflows]))},[scope]);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState("Drafting");

  const [selectedWorkflow, setSelectedWorkflow] = useState<any>(null);
  const [focus,setFocus]=useState("");
  const [files,setFiles]=useState<File[]>([]);
  const resetRun=()=>{setFocus("");setFiles([])};

  const filteredWorkflows = workflowsList.filter(w => {
    const matchesSearch = w.title.toLowerCase().includes(searchQuery.toLowerCase()) || w.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || w.category === selectedCategory;
    return matchesSearch && matchesCategory && (view==="All"||(view==="Templates")===workflows.some(x=>x.id===w.id));
  });

  const handleCreate = () => {
    if (!newTitle.trim()) return;
    
    const newWorkflow = {
      id: Date.now(),
      title: newTitle,
      description: newDescription || "Prepare a draft for review.",
      category: newCategory,
      icon: Plus, // Default icon
      steps: 1,
      color: "text-blue-600",
      bg: "bg-blue-50"
    };

    const all=[newWorkflow,...workflowsList];
    try{const custom=JSON.stringify(all.filter(w=>w.id>8));localStorage.setItem(scope,custom);pushScoped(scope,custom)}catch{alert("Browser storage unavailable.");return}
    setWorkflowsList(all);
    setNewTitle("");
    setNewDescription("");
    setNewCategory("Drafting");
    changeView("My workflows"); setSelectedCategory("All"); setSearchQuery("");
    setIsCreateModalOpen(false);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 relative">
      {/* Header section */}
      <div className="px-4 sm:px-8 py-4 sm:py-6 border-b border-gray-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 sticky top-0 z-10 pt-16 sm:pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-6 gap-4">
          <div>
            <motion.h1 layoutId="page-title" className="text-2xl font-serif text-gray-900 dark:text-neutral-100 mb-1">Workflows</motion.h1>
            <motion.p layoutId="page-description" className="text-[14px] text-gray-500 dark:text-neutral-400">Choose a task, add context and review the prompt in chat.</motion.p>
          </div>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 rounded-lg text-[14px] font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors shadow-sm flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" /> Create Workflow
          </button>
        </div>

        <div className="flow-tabs">{["All","My workflows","Templates"].map(t=><button key={t} aria-pressed={view===t} onClick={()=>changeView(t)}>{t}</button>)}</div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-gray-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Search workflows..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl text-[14px] outline-none focus:border-gray-300 dark:border-neutral-700 focus:bg-white dark:bg-neutral-900 transition-all text-gray-800 dark:text-neutral-200 placeholder:text-gray-400 dark:text-neutral-500"
            />
          </div>
          
          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
            {workflowCategories.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                  selectedCategory === category 
                    ? "bg-gray-900 dark:bg-gray-100 text-white dark:text-black" 
                    : "bg-gray-50 dark:bg-neutral-900 text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:bg-neutral-800"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content section */}
      <div className="flex-1 overflow-y-auto p-8 bg-[#FAFAFA] dark:bg-neutral-900">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredWorkflows.length > 0 ? (
            filteredWorkflows.map(workflow => {
              const Icon = workflow.icon;
              return (
                <div 
                  key={workflow.id} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.click()}} 
                  onClick={() => { setSelectedWorkflow(workflow); resetRun(); }}
                  className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800/80 rounded-2xl p-6 hover:shadow-md transition-all cursor-pointer group flex flex-col h-full"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${workflow.bg} ${workflow.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[12px] font-medium bg-gray-50 dark:bg-neutral-900 text-gray-600 dark:text-neutral-400 border border-gray-100 dark:border-neutral-800">
                      {workflow.category}
                    </span>
                  </div>
                  
                  <h3 className="text-[16px] font-semibold text-gray-900 dark:text-neutral-100 mb-2 leading-tight group-hover:text-blue-600 transition-colors">
                    {workflow.title}
                  </h3>
                  
                  <p className="text-[14px] text-gray-500 dark:text-neutral-400 mb-6 flex-1">
                    {workflow.description}
                  </p>
                  
                  <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-neutral-800 mt-auto">
                    <div className="text-[13px] font-medium text-gray-500 dark:text-neutral-400">
                      {workflow.category}
                    </div>
                    <div className="flex items-center gap-1 text-[13px] font-semibold text-gray-900 dark:text-neutral-100 opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0 transform">
                      Prepare <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full py-12 text-center text-gray-500 dark:text-neutral-400">
              <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-neutral-800 flex items-center justify-center mx-auto mb-3">
                <Search className="w-6 h-6 text-gray-400 dark:text-neutral-500" />
              </div>
              <p className="text-[15px] font-medium text-gray-900 dark:text-neutral-100 mb-1">No workflows found</p>
              <p className="text-[14px]">Try adjusting your search or category filters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Run Workflow Modal */}
      {selectedWorkflow && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-0">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => { setSelectedWorkflow(null); resetRun(); }} />
          <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-neutral-800">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedWorkflow.bg} ${selectedWorkflow.color}`}>
                  <selectedWorkflow.icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-neutral-100">{selectedWorkflow.title}</h2>
                  <p className="text-[14px] text-gray-500 dark:text-neutral-400">{selectedWorkflow.category}</p>
                </div>
              </div>
              <button 
                onClick={() => { setSelectedWorkflow(null); resetRun(); }}
                className="p-2 text-gray-400 dark:text-neutral-500 hover:text-gray-900 dark:text-neutral-100 hover:bg-gray-100 dark:bg-neutral-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="grid gap-4 text-sm">
                <p>{selectedWorkflow.description}</p>
                <label>Supporting files (optional)<input className="block w-full mt-2" multiple type="file" onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>
                <label>Instructions<textarea value={focus} onChange={e=>setFocus(e.target.value)} className="block w-full p-3 rounded-xl border mt-2" placeholder="What should the review focus on?"/></label>
                <button className="bg-black text-white p-3 rounded-full" onClick={()=>{
            const [uid,workspace]=JSON.parse(scope),key=JSON.stringify([uid,workspace,"activity"]);
            try{const activity=JSON.stringify([{id:crypto.randomUUID(),date:new Date().toLocaleString(),name:selectedWorkflow.title,note:"Opened for review"},...JSON.parse(localStorage.getItem(key)||"[]")].slice(0,200));localStorage.setItem(key,activity);pushScoped(key,activity)}catch{ /* Drafting works without local history. */ }
            prepareChat([selectedWorkflow.title,selectedWorkflow.description,focus].filter(Boolean).join("\n"),files)
          }}>Review in chat</button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Create Workflow Modal */}
      {isCreateModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-0">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsCreateModalOpen(false)} />
          <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-neutral-800">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-neutral-100">Create Workflow</h2>
                <p className="text-[14px] text-gray-500 dark:text-neutral-400">Design a new automated task.</p>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 text-gray-400 dark:text-neutral-500 hover:text-gray-900 dark:text-neutral-100 hover:bg-gray-100 dark:bg-neutral-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-gray-700 dark:text-neutral-300 mb-1">Workflow Name</label>
                  <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Due Diligence Extractor" className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-800 rounded-lg text-[14px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-gray-700 dark:text-neutral-300 mb-1">Description</label>
                  <textarea rows={3} value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Describe what this workflow does..." className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-800 rounded-lg text-[14px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all custom-scrollbar"></textarea>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-gray-700 dark:text-neutral-300 mb-1">Category</label>
                  <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-800 rounded-lg text-[14px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all">
                    {workflowCategories.filter(c => c !== "All").map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-900 flex justify-end gap-3">
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-neutral-300 rounded-lg text-[14px] font-medium hover:bg-gray-50 dark:bg-neutral-900 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreate}
                disabled={!newTitle.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-[14px] font-medium hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
