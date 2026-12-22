import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, File, FileImage, Download, Search, AlertTriangle, Check, Loader2, ListPlus, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { auth } from '../lib/auth';
import { extractFileText } from '../lib/fileText';
import { exportToWord, exportToPDF, exportToText } from '../lib/exportUtils';
import { pullCloud, pushCloud } from '../lib/cloudStore';
import { motion } from "motion/react";


export function DocumentAnalysis() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [docId, setDocId] = useState<number | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [clauses, setClauses] = useState<string[]>([]);
  const [risks, setRisks] = useState<string[]>([]);
  const [explanations, setExplanations] = useState<{term: string, explanation: string}[]>([]);
  const [improvements, setImprovements] = useState<string[]>([]);
  
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [failure,setFailure]=useState("");
  const [progress,setProgress]=useState("");
  const [keyPoints,setKeyPoints]=useState<string[]>([]);
  const [parties,setParties]=useState<string[]>([]);
  const [draftKind,setDraftKind]=useState('Legal Notice');
  const [draft,setDraft]=useState('');
  const [drafting,setDrafting]=useState(false);
  const [savedDocs,setSavedDocs]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{ const raw=await pullCloud('document-analyses'); if(raw){ try{ const list=JSON.parse(raw); if(Array.isArray(list)) setSavedDocs(list);}catch{} } })(); },[]);
  const saveToAccount=(entry:any)=>{ setSavedDocs(prev=>{ const list=[entry,...prev.filter((x:any)=>x.id!==entry.id)].slice(0,20); pushCloud('document-analyses',JSON.stringify(list)); return list; }); };
  const restoreSaved=(e:any)=>{ setFile({name:e.name} as File); setDocId(e.id); setSummary(e.summary||''); setClauses(e.clauses||[]); setRisks(e.risks||[]); setExplanations(e.explanations||[]); setImprovements(e.improvements||[]); setKeyPoints(e.keyPoints||[]); setParties(e.parties||[]); setExcerpt(e.excerpt||''); setDraft(e.draft||''); setFailure(''); };
  const [excerpt,setExcerpt]=useState("");
  const [truncated,setTruncated]=useState(false);
  const analyze = async (selected?:File) => {
    if(!selected||uploading)return;
    if(selected.size>10*1024*1024){setFailure("Please choose a file under 10 MB.");return}
    setFailure("");setExcerpt("");setAnswer("");setDocId(null);setQuestion("");setDraft("");
    setFile(selected); setUploading(true); setAnalyzing(true); setProgress("Reading your document…");
    try {
      const extracted = await extractFileText(selected, setProgress);
      if(!extracted.text.trim() && !extracted.images.length) throw new Error("No readable text was found in this file. Please upload a clearer scan or a text-based PDF.");
      setProgress(extracted.kind==='scanned-pdf' ? "Scanned PDF detected — reading pages and analysing…" : "Analysing with Legal Advisories…");
      const token = await auth.currentUser?.getIdToken();
      if(!token) throw new Error("Please sign in first, so your analysis is saved to your account.");
      const res = await fetch('/api/legal-docs/upload', {
        method: 'POST',
        headers: { 'Content-Type':'application/json', "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ name: extracted.name, text: extracted.text, images: extracted.images, truncated: extracted.truncated })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to analyze document");
      if(!data.summary) throw new Error("No analysis returned");
      setExcerpt(data.excerpt||extracted.text); setTruncated(Boolean(data.truncated));
      setDocId(data.document_id); setSummary(data.summary || 'Summary generated.');
      setClauses(data.clauses || []); setRisks(data.risks || []);
      setExplanations(data.explanations || []); setImprovements(data.improvements || []);
      setKeyPoints(data.key_points || []); setParties(data.parties_dates_amounts || []);
      saveToAccount({ id:data.document_id, name:selected.name, at:Date.now(), summary:data.summary, clauses:data.clauses||[], risks:data.risks||[], explanations:data.explanations||[], improvements:data.improvements||[], keyPoints:data.key_points||[], parties:data.parties_dates_amounts||[], excerpt:(data.excerpt||extracted.text||'').slice(0,30000), draft:'' });
    } catch (err:any) {
      console.error(err); setFile(null);
      setFailure(err?.message || "No analysis was generated. Please check the file and try again.");
    } finally { setUploading(false); setAnalyzing(false); setProgress(""); }
  };

  const handleDraft = async () => {
    if(!excerpt || drafting) return;
    setDrafting(true); setFailure("");
    try{
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/legal-docs/draft',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify({kind:draftKind,excerpt})});
      const data = await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(data.error||'Draft could not be created.');
      setDraft(data.draft||data.content||'');
      if(docId) saveToAccount({id:docId,name:file?.name||'document',at:Date.now(),summary,clauses,risks,explanations,improvements,keyPoints,parties,excerpt:excerpt.slice(0,30000),draft:data.draft||''});
    }catch(e:any){ setFailure(e?.message||'Draft could not be created. Please retry.'); }
    finally{ setDrafting(false); }
  };

  const handleAsk = async () => {
    if (!question.trim() || !docId) return;
    setAsking(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/legal-docs/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ document_id: docId, excerpt, question })
      });
      if (!res.ok) {
        throw new Error(`Server responded with status ${res.status}`);
      }
      const data = await res.json();
      setAnswer(data.answer);
    } catch (err) {
      console.error(err);
      setAnswer("No answer was generated. Please retry when the service is available.");
    } finally {
      setAsking(false);
    }
  };

  const handleExport = (type: 'md') => {
    if (!docId) return;
    
    let report = `# Document Analysis Report\n\n`;
    report += `## Summary\n${summary}\n\n`;
    
    report += `## Important Clauses\n`;
    clauses.forEach(c => report += `- ${c}\n`);
    report += `\n`;
    
    report += `## Risk Detection\n`;
    risks.forEach(r => report += `- ${r}\n`);
    report += `\n`;
    
    report += `## Legal Explanations\n`;
    explanations.forEach(e => report += `- **${e.term}**: ${e.explanation}\n`);
    report += `\n`;
    
    report += `## Suggested Improvements\n`;
    improvements.forEach(i => report += `- ${i}\n`);
    
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis_report.${type}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-neutral-900 relative">
      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-gray-50/80 to-transparent pointer-events-none" />
      
      <div className="flex-1 overflow-y-auto px-6 py-8 relative z-10 custom-scrollbar">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <motion.h1 layoutId="page-title" className="text-2xl font-bold text-gray-900 dark:text-neutral-100 tracking-tight">Document Analysis</motion.h1>
            <p className="text-gray-500 dark:text-neutral-400 mt-1">Upload a PDF, Word document or photo. We read it, explain it, answer questions, convert it and draft from it.</p>
          </div>

          <div className="bg-amber-50/80 border border-amber-200/60 rounded-xl p-4 flex gap-3 items-start">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-900 leading-relaxed">
              <strong>Legal Advisories provides informational content only.</strong> It is not a substitute for advice from a qualified lawyer. Always consult a legal professional before making important decisions based on this analysis.
            </p>
          </div>

          {failure && <p role="alert">{failure}</p>}
          {file && truncated && <p role="status">Analysis and answers cover only the first {excerpt.length.toLocaleString()} characters.</p>}
          {savedDocs.length>0 && !file && (
            <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-5 shadow-sm">
              <h4 className="text-sm font-bold uppercase tracking-wider mb-3">Saved in Your Account</h4>
              <div className="space-y-2">{savedDocs.map((e:any)=>(<button key={e.id} onClick={()=>restoreSaved(e)} className="w-full text-left flex justify-between gap-3 bg-gray-50 dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 rounded-lg px-4 py-3 text-sm hover:border-gray-300"><span className="font-medium truncate">{e.name}</span><span className="text-gray-500 shrink-0">{new Date(e.at).toLocaleDateString('en-IN')}</span></button>))}</div>
            </div>
          )}
          {!file ? (
            <div 
              className="border-2 border-dashed border-gray-200 dark:border-neutral-800 rounded-xl p-12 flex flex-col items-center justify-center bg-gray-50 dark:bg-neutral-900/50 hover:bg-gray-50 dark:bg-neutral-900 hover:border-gray-300 dark:border-neutral-700 transition-colors cursor-pointer group"
              role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" ")fileInputRef.current?.click()}}
              onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();analyze(e.dataTransfer.files[0])}}
              onClick={() => fileInputRef.current?.click()}
            >
              <input type="file" ref={fileInputRef} onChange={e=>analyze(e.target.files?.[0])} className="hidden" accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.txt,.md" />
              <div className="w-16 h-16 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-105 transition-transform shadow-sm">
                <Upload className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-neutral-100">Upload document</h3>
              <p className="text-gray-500 dark:text-neutral-400 mt-2 text-center max-w-sm">Drag and drop or click to upload a PDF, Word (.docx) or photo. Scanned PDFs and photos are read automatically.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-neutral-100">{file.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-neutral-400">
                        {analyzing ? (
                          <span className="flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> {progress || "Processing document…"}</span>
                        ) : (
                          <span className="flex items-center gap-2 text-green-600"><Check className="w-3 h-3" /> Analysis complete</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleExport('md')} disabled={analyzing} className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:bg-neutral-700 text-gray-700 dark:text-neutral-300 font-medium rounded-lg text-sm flex items-center gap-2 transition-colors disabled:opacity-50">
                      <Download className="w-4 h-4" /> Download Report
                    </button>
                  </div>
                </div>

                {!analyzing && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-100 dark:border-neutral-800">
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-neutral-100 uppercase tracking-wider mb-3">AI Summary</h4>
                        <div className="prose prose-sm text-gray-700 dark:text-neutral-300 leading-relaxed bg-gray-50 dark:bg-neutral-900 p-4 rounded-lg">
                          <ReactMarkdown>{summary}</ReactMarkdown>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-neutral-100 uppercase tracking-wider mb-3">Extracted Clauses</h4>
                        <ul className="space-y-2">
                          {clauses.map((c, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-neutral-300 bg-gray-50 dark:bg-neutral-900 p-3 rounded-lg border border-gray-100 dark:border-neutral-800">
                              <ListPlus className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {explanations.length > 0 && (
                        <div>
                          <h4 className="text-sm font-bold text-gray-900 dark:text-neutral-100 uppercase tracking-wider mb-3">Legal Language Explained</h4>
                          <ul className="space-y-2">
                            {explanations.map((e, i) => (
                              <li key={i} className="text-sm text-gray-700 dark:text-neutral-300 bg-gray-50 dark:bg-neutral-900 p-3 rounded-lg border border-gray-100 dark:border-neutral-800">
                                <strong>{e.term}</strong>: {e.explanation}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {improvements.length > 0 && (
                        <div>
                          <h4 className="text-sm font-bold text-gray-900 dark:text-neutral-100 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-green-500" />
                            Suggested Improvements
                          </h4>
                          <ul className="space-y-2">
                            {improvements.map((imp, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-green-900 bg-green-50 p-3 rounded-lg border border-green-100">
                                <Sparkles className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                                <span>{imp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-neutral-100 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                          Risk Detection
                        </h4>
                        <ul className="space-y-2">
                          {risks.map((r, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-amber-900 bg-amber-50 p-3 rounded-lg border border-amber-100">
                              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-sm">
                        <div className="p-4 bg-gray-50 dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800">
                          <h4 className="text-sm font-bold text-gray-900 dark:text-neutral-100">Ask Document</h4>
                        </div>
                        <div className="p-4 space-y-4">
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              value={question}
                              onChange={e => setQuestion(e.target.value)}
                              placeholder="E.g. What is the governing law?"
                              className="flex-1 min-w-0 bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 transition-colors"
                            />
                            <button 
                              aria-label="Ask about document" onClick={handleAsk}
                              disabled={!question.trim() || asking}
                              className="bg-black dark:bg-white text-white dark:text-black px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors flex items-center gap-2 disabled:opacity-50"
                            >
                              {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            </button>
                          </div>
                          {answer && (
                            <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg">
                              <p className="text-sm text-blue-900 font-medium mb-1">Answer</p>
                              <div className="text-sm text-blue-800 prose prose-sm"><ReactMarkdown>{answer}</ReactMarkdown></div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {!analyzing && summary && (
                <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-6 shadow-sm space-y-5">
                  {(keyPoints.length>0||parties.length>0)&&(<div className="grid md:grid-cols-2 gap-6">
                    {keyPoints.length>0&&<div><h4 className="text-sm font-bold uppercase tracking-wider mb-3">Key Points</h4><ul className="space-y-2">{keyPoints.map((k,i)=><li key={i} className="text-sm bg-gray-50 dark:bg-neutral-900 p-3 rounded-lg border border-gray-100 dark:border-neutral-800">{k}</li>)}</ul></div>}
                    {parties.length>0&&<div><h4 className="text-sm font-bold uppercase tracking-wider mb-3">Parties, Dates & Amounts</h4><ul className="space-y-2">{parties.map((k,i)=><li key={i} className="text-sm bg-gray-50 dark:bg-neutral-900 p-3 rounded-lg border border-gray-100 dark:border-neutral-800">{k}</li>)}</ul></div>}
                  </div>)}
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider mb-3">Convert & Download</h4>
                    <div className="flex flex-wrap gap-2">
                      <button disabled={!excerpt} onClick={()=>exportToWord((file?.name||'document').replace(/\.[^.]+$/,''), excerpt)} className="px-4 py-2 bg-black text-white rounded-full text-sm font-medium disabled:opacity-50">PDF to Word (.docx)</button>
                      <button disabled={!excerpt} onClick={()=>exportToText((file?.name||'document').replace(/\.[^.]+$/,''), excerpt)} className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 rounded-full text-sm font-medium disabled:opacity-50">Download Text</button>
                      <button onClick={()=>exportToPDF('Document Analysis Report', `# Document Analysis Report\n\n## Summary\n${summary}\n\n## Key Points\n${keyPoints.map(k=>'- '+k).join('\n')}\n\n## Parties, Dates and Amounts\n${parties.map(k=>'- '+k).join('\n')}\n\n## Important Clauses\n${clauses.map(k=>'- '+k).join('\n')}\n\n## Risks\n${risks.map(k=>'- '+k).join('\n')}`, {signature:false})} className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 rounded-full text-sm font-medium">Analysis as Professional PDF</button>
                    </div>
                    {!excerpt&&<p className="text-xs text-gray-500 mt-2">Converted text will appear here once the document is read.</p>}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider mb-3">Draft From This Document</h4>
                    <div className="flex flex-wrap gap-2 items-center">
                      <select value={draftKind} onChange={e=>setDraftKind(e.target.value)} className="bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-full px-4 py-2 text-sm">
                        {['Legal Notice','Reply to Notice','Improved Agreement','Application','Affidavit','Agreement'].map(k=><option key={k}>{k}</option>)}
                      </select>
                      <button disabled={!excerpt||drafting} onClick={handleDraft} className="px-4 py-2 bg-black text-white rounded-full text-sm font-medium disabled:opacity-50 flex items-center gap-2">{drafting?<Loader2 className="w-4 h-4 animate-spin"/>:null}{drafting?'Drafting…':'Create Draft'}</button>
                    </div>
                    {draft&&(<div className="mt-4 space-y-3">
                      <textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={16} className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-4 text-sm leading-relaxed outline-none" />
                      <div className="flex flex-wrap gap-2">
                        <button onClick={()=>exportToPDF(draftKind,draft)} className="px-4 py-2 bg-black text-white rounded-full text-sm font-medium">Download Professional PDF</button>
                        <button onClick={()=>exportToWord(draftKind,draft)} className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 rounded-full text-sm font-medium">Download Word</button>
                        <button onClick={()=>{ if(docId) saveToAccount({id:docId,name:file?.name||'document',at:Date.now(),summary,clauses,risks,explanations,improvements,keyPoints,parties,excerpt:excerpt.slice(0,30000),draft}); }} className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 rounded-full text-sm font-medium">Save to My Account</button>
                      </div>
                    </div>)}
                  </div>
                  <p className="text-xs text-gray-500">Saved to your account — sign out and sign in again and this analysis will still be here.</p>
                </div>
              )}
              <div className="flex justify-center">
                <button 
                  onClick={() => { setFile(null); setDocId(null); setSummary(''); setClauses([]); setRisks([]); setExplanations([]); setImprovements([]); setAnswer(''); setQuestion(''); }}
                  className="text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:text-neutral-100 text-sm font-medium transition-colors"
                >
                  Analyze another document
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
