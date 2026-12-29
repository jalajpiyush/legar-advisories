import {ApplicableLawPicker,useApplicableLaw} from "../components/ApplicableLaw";
import {Sources} from "../components/Sources";
import {lawLabel} from "../lib/applicableLaw";
import type {Evidence} from "../lib/evidence";
import React, { useEffect, useState } from 'react';
import { pushScoped, syncScopedList } from '../lib/cloudStore';
import { Search, BookOpen, Scale, FileText, Bookmark, Bell, FileDown, Loader2, Sparkles, ChevronRight, Library } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { auth } from '../lib/auth';
import { motion } from "motion/react";

export function LegalResearch({scope,uid,workspace}:{scope:string;uid:string;workspace:string}) {
  const [law,setLaw,autoLaw]=useApplicableLaw(uid,workspace);
  const [sources,setSources]=useState<Evidence[]>([]);
  const [resultLaw,setResultLaw]=useState("");
  const [reports,remember]=useState<{query:string;result:string;sources?:Evidence[];law?:string}[]>(()=>{try{return JSON.parse(localStorage.getItem(scope)||"[]")}catch{return []}});
  const [failure,warn]=useState("");
  useEffect(()=>{void syncScopedList<{query:string;result:string}>(scope,remember,r=>r.result)},[scope]);
  function save(){
    if(!result)return;
    const next=[{query,result,sources,law:resultLaw},...reports.filter(r=>r.result!==result)];
    try{localStorage.setItem(scope,JSON.stringify(next));pushScoped(scope,JSON.stringify(next));remember(next)}catch{warn("Could not save in browser storage.")}
  }
  const [activeTab, setActiveTab] = useState<'ai' | 'acts' | 'cases' | 'updates'>('ai');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    warn("");setIsLoading(true);
    setResult(null);setSources([]);setResultLaw(lawLabel(law));
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ query,applicableLaw:law })
      });
      
      if (res.ok) {
        const data = await res.json();
        if(!data.result)throw Error();setResult(data.result);setSources(data.sources||[]);
      } else {
        const data=await res.json().catch(()=>({}));warn(data.error||"Research unavailable. Please retry later.");
      }
    } catch (err) {
      console.error(err);
      warn("Could not reach the research service.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-[#f9f9fa] dark:bg-neutral-950 overflow-hidden">
      {/* Header */}
      <div className="flex-none bg-white dark:bg-neutral-900 border-b border-neutral-200 px-6 py-4 dark:bg-neutral-900 dark:border-neutral-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 max-w-7xl mx-auto w-full">
          <div>
            <motion.h1 layoutId="page-title" className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2">
              <Scale className="h-6 w-6 text-[var(--ink)]" />
              Legal Advisories Research
            </motion.h1>
            <motion.p layoutId="page-description" className="mt-1 text-sm text-neutral-500">Research public legal sources for the selected jurisdiction. Review cited authorities independently; do not enter personal or confidential details.</motion.p>
          </div>
          
          <div className="flex flex-wrap bg-neutral-100 p-1 rounded-lg dark:bg-neutral-800">
            <button
              onClick={() => setActiveTab('ai')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'ai' ? 'bg-white dark:bg-neutral-900 text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-white' : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'}`}
            >
              <Sparkles className="h-4 w-4" /> Research
            </button>
            <button
              onClick={() => setActiveTab('acts')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'acts' ? 'bg-white dark:bg-neutral-900 text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-white' : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'}`}
            >
              <BookOpen className="h-4 w-4" /> Bare Acts
            </button>
            <button
              onClick={() => setActiveTab('cases')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'cases' ? 'bg-white dark:bg-neutral-900 text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-white' : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'}`}
            >
              <Library className="h-4 w-4" /> Case Laws
            </button>
            <button
              onClick={() => setActiveTab('updates')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'updates' ? 'bg-white dark:bg-neutral-900 text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-white' : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'}`}
            >
              <Bell className="h-4 w-4" /> Updates
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto w-full h-full">
          {activeTab === 'ai' && (
            <div className="flex flex-col h-full gap-6 lg:flex-row">
              {/* Search Panel */}
              <div className="w-full lg:w-1/3 flex flex-col gap-4">
                <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-200 shadow-sm dark:bg-neutral-900 dark:border-neutral-800">
                  <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Research Query</h2>
                  <form onSubmit={handleResearch} className="flex flex-col gap-4">
                    <textarea
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="E.g., Can an employer terminate an employee without notice under Indian labor laws?"
                      className="w-full h-32 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-900 outline-none focus:border-[var(--ink)] focus:ring-1 focus:ring-[var(--ink)] dark:border-neutral-800 dark:bg-neutral-950 dark:text-white resize-none"
                    />
                    <button
                      type="submit"
                      disabled={isLoading || !query.trim()}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                      Generate Research Report
                    </button>
                  </form>
                </div>
                
                <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-200 shadow-sm dark:bg-neutral-900 dark:border-neutral-800 flex-1">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-3 flex items-center gap-2">
                    <Bookmark className="h-4 w-4 text-[var(--ink)]" />
                    Saved Research
                  </h3>
                  {reports.length>0 ? reports.map((r,i)=><button className="block py-2 text-left" key={i} onClick={()=>{setQuery(r.query);setResult(r.result);setSources(r.sources||[]);setResultLaw(r.law||"Previous research");warn("")}}>{r.query}</button>) : <div className="flex flex-col items-center justify-center h-40 text-center">
                    <FileText className="h-8 w-8 text-neutral-300 mb-2" />
                    <p className="text-sm text-neutral-500">No saved reports yet.</p>
                  </div>}
                </div>
              </div>

              {/* Report Panel */}
              <div className="w-full lg:w-2/3 flex flex-col">
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 shadow-sm dark:bg-neutral-900 dark:border-neutral-800 flex-1 flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b border-neutral-100 p-4 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50">
                    <h2 className="font-medium text-neutral-900 dark:text-white flex items-center gap-2">
                      <FileText className="h-5 w-5 text-neutral-400" />
                      Research Report
                    </h2>
                    {result && <button onClick={save}>Save report</button>}
                    {result && (
                      <button onClick={handlePrint} className="flex items-center gap-1.5 text-sm font-medium text-[var(--ink)] hover:text-[#b5986c] transition-colors bg-[var(--ink)]/10 px-3 py-1.5 rounded-lg">
                        <FileDown className="h-4 w-4" /> Export PDF
                      </button>
                    )}
                  </div>
                  <div className="p-6 md:p-8 overflow-y-auto flex-1 print:p-0">
                    {failure && <p role="alert">{failure}</p>}
                    {!failure && !result && !isLoading && (
                      <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                        <div className="w-16 h-16 bg-[var(--ink)]/10 rounded-2xl flex items-center justify-center mb-4">
                          <Scale className="h-8 w-8 text-[var(--ink)]" />
                        </div>
                        <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Smart Legal Research</h3>
                        <p className="text-sm text-neutral-500">
                          Enter your legal query on the left. Legal Advisories will analyze facts, find applicable laws, cite landmark judgments, and provide a structured conclusion.
                        </p>
                      </div>
                    )}
                    
                    {isLoading && (
                      <div className="h-full flex flex-col items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-[var(--ink)] mb-4" />
                        <p className="text-sm font-medium text-neutral-600 animate-pulse">Analyzing laws and judgments...</p>
                      </div>
                    )}

                    {result && (
                      <div className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-serif prose-headings:text-[var(--ink)] prose-h2:border-b prose-h2:border-neutral-100 prose-h2:pb-2">
                        <p>{resultLaw}</p><ReactMarkdown>{result}</ReactMarkdown><Sources sources={sources} requested/>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab!=="ai" && <div className="desk-card">
            <h2>{activeTab==="acts"?"Bare Acts":activeTab==="cases"?"Case law":"Legal updates"}</h2>
            <p>Search the official source in a new tab.</p>
            <a className="underline" target="_blank" rel="noopener noreferrer" href={activeTab==="acts"?"https://www.indiacode.nic.in/":activeTab==="cases"?"https://www.sci.gov.in/":"https://egazette.gov.in/"}>{activeTab==="acts"?"India Code":activeTab==="cases"?"Supreme Court of India":"Gazette of India"} ↗</a>
          </div>}
        </div>
      </div>
    </div>
  );
}
