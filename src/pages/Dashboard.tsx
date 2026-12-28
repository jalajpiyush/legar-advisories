import {ApplicableLawPicker,useApplicableLaw} from "../components/ApplicableLaw";
import {ApplicableLaw,lawContext,lawLabel} from "../lib/applicableLaw";
import {FilePreview} from "../components/FilePreview"
import {readChat} from "../lib/readChat"
import {Credits} from '../components/FeedbackButtons'

import {AnswerText} from '../components/AnswerText'
import {FilePenLine, CalendarClock, Send as SendIcon, ChevronRight as NextTask, Columns2, MoreHorizontal} from 'lucide-react'
import {createPortal as toolPortal} from "react-dom";
import {SkillLibrary} from "../components/SkillLibrary";
import {AccountPanel} from "../components/AccountPanel";
import {Sources} from "../components/Sources";
import {Evidence} from "../lib/evidence";
import {getActiveWorkspace} from "../lib/workspaces";
import {updateChat,getHistory} from "../lib/history";
import "./tools.css";
import {chatSeed} from "../lib/chatSeed";
import {AppPicker,destinations,matchingApps,reviewDraft} from "../components/ChatApps";
import {Blocks as AppsIcon, Paperclip, FileSearch, Mail} from "lucide-react";
import "./chat.css";
import "./workspace-polish.css";
import "./simple-chat.css";
import {ArrowUp as SendArrow,SlidersHorizontal, BrainCircuit, LoaderCircle as Busy} from "lucide-react";
import {Mark as ChatMark} from "../components/AppMarks";
import {exportToWord as saveChatWord} from "../lib/exportUtils";
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Folder, Briefcase, Plus, Search, ChevronDown, AlertTriangle,
  Settings2, Wand2, Globe, Building2, 
  ChevronRight, FileText, Activity, Users, Bot, User, Check, Mic, AudioLines, VenetianMask, X, Scale,
  ArrowUpRight, BookOpen, ShieldCheck, Sparkles, Copy, Volume2, VolumeX
} from "lucide-react";
import { ExportMenu } from '../components/ExportMenu';
import { DynamicForm } from '../components/DynamicForm';
import { FeedbackButtons } from '../components/FeedbackButtons';
import { DocumentStudioPanel, DocumentStudioItem } from '../components/DocumentStudioPanel';
import { CitationInspectorDrawer, CitationData } from '../components/CitationInspectorDrawer';
import { extractCitationsFromContent } from '../lib/statutoryKnowledge';
import ReactMarkdown from "react-markdown";

import { addHistoryItem, updateHistoryItemMessages, getHistoryItem, ChatMessage } from "../lib/history";
import { sendEmailVerification, auth } from '../lib/auth';
import { useLiveVoice } from '../hooks/useLiveVoice';

import Hammer from 'hammerjs';

export function isExplicitDraftingRequest(userPrompt?: string, selectedRole?: string): boolean {
  if (selectedRole === 'drafting') return true;
  if (!userPrompt) return false;
  const p = userPrompt.toLowerCase().trim();
  const hasDraftVerb = /\b(draft|drafting|prepare|formulate|generate|write|compose|create)\b/i.test(p);
  const hasInstrumentNoun = /\b(notice|agreement|contract|deed|affidavit|petition|mou|power of attorney|poa|plaint|written statement|vakalatnama|indemnity bond|relinquishment|will|lease|nda)\b/i.test(p);
  return hasDraftVerb && hasInstrumentNoun;
}

export function isEnactedLegalDraft(content: string): boolean {
  if (!content || content.length < 250) return false;

  // Conversational markers that indicate this is chat / advice / Q&A, NOT a draft instrument
  const conversationalMarkers = [
    /^(?:Here is an explanation|Under Indian law|In India|To answer your question|Based on your query|Section \d+ of the (?:IPC|BNS|NI Act|CrPC|BNSS) provides that)/i,
    /^(?:Here are the key points|Summary:|Key Takeaways:|In conclusion|Please note that you should consult)/i,
    /(?:consult an advocate|for legal advice only|as per legal precedents|the court held that)/i
  ];
  
  const hasConversationalPreamble = conversationalMarkers.some(re => re.test(content.slice(0, 300)));

  // Formal legal instrument structural signatures
  const formalInstrumentHeader = /^(?:#+\s*|\*\*)(?:LEGAL DEMAND NOTICE|NOTICE UNDER SECTION|IN THE COURT OF|BEFORE THE HON'BLE|THIS DEED OF|THIS (?:COMMERCIAL )?AGREEMENT|NON-DISCLOSURE AGREEMENT|EMPLOYMENT AGREEMENT|AFFIDAVIT OF|MEMORANDUM OF UNDERSTANDING|POWER OF ATTORNEY|SPECIAL POWER OF ATTORNEY|INDEMNITY BOND|RELINQUISHMENT DEED|SALE DEED|LEASE AGREEMENT|RENT AGREEMENT)/im.test(content);

  const formalLegalRecitals = /(?:IN WITNESS WHEREOF|NOW THIS DEED WITNESSETH|NOW THEREFORE THIS AGREEMENT WITNESSETH|WHEREAS(?:,|\s+the\s+)|AND WHEREAS|BETWEEN[\s\S]{1,120}AND|PARTY OF THE FIRST PART|PARTY OF THE SECOND PART|HEREINAFTER REFERRED TO AS|VERIFICATION\s*\n|DEPONENT\s*\n|ADVOCATE FOR THE CLAIMANT|ADVOCATE FOR THE PETITIONER|SERVED THROUGH COUNSEL)/i.test(content);

  if (formalInstrumentHeader && formalLegalRecitals) return true;
  if (formalLegalRecitals && !hasConversationalPreamble) return true;
  return false;
}

export function parseLegalDocument(content: string, userPrompt?: string, selectedRole?: string): { 
  isLegalDoc: boolean; 
  isDraft: boolean; 
  title: string; 
  cleanContent: string; 
} {
  if (!content) return { isLegalDoc: false, isDraft: false, title: '', cleanContent: '' };
  let cleanContent = content;
  const formMatch = content.match(/```json\n([\s\S]*?)\n```/);
  if (formMatch) {
    try {
      const parsed = JSON.parse(formMatch[1]);
      if (parsed.type === 'dynamic_form') {
        cleanContent = content.replace(formMatch[0], '').trim();
      }
    } catch(e) {}
  }

  // Look for header title like # LEGAL NOTICE or **LEGAL NOTICE**
  const titleMatch = cleanContent.match(/^(?:#+|\*\*|###)\s*(.+?)(?:\*\*|$)/m);
  let title = titleMatch ? titleMatch[1].replace(/[*#]/g, '').trim() : '';
  
  if (!title || title.length < 5) {
    if (/notice/i.test(cleanContent)) title = 'Legal Demand Notice';
    else if (/agreement/i.test(cleanContent)) title = 'Legal Agreement Draft';
    else if (/affidavit/i.test(cleanContent)) title = 'Legal Affidavit Draft';
    else if (/contract/i.test(cleanContent)) title = 'Commercial Contract Draft';
    else title = 'Drafted Legal Instrument';
  }

  // Document Studio ONLY triggers when user is explicitly drafting or when output is an enacted legal draft
  const isDraft = isExplicitDraftingRequest(userPrompt, selectedRole) || isEnactedLegalDraft(cleanContent);
  const isLegalDoc = isDraft;

  return { isLegalDoc, isDraft, title, cleanContent };
}

const isDocumentContent = (content: string) => {
  return parseLegalDocument(content).isLegalDoc;
};

import {suggest} from "../lib/reviewPlan"
export function Dashboard({ bar, workspace,
  currentChatId, 
  onChatIdChange, 
  user,
  audienceMode: propAudienceMode,
  onAudienceModeChange
}: { 
  workspace:string, bar?: HTMLDivElement|null,
  currentChatId?: string | null, 
  onChatIdChange?: (id: string | null) => void, 
  user?: any,
  audienceMode?: "user" | "lawyer",
  onAudienceModeChange?: (mode: "user" | "lawyer") => void
}) {
  const [internalAudienceMode, setInternalAudienceMode] = useState<"user" | "lawyer">(() => {
    return (localStorage.getItem("legal_advisories_audience_mode") as "user" | "lawyer") || "user";
  });
  const audienceMode = propAudienceMode || internalAudienceMode;

  useEffect(() => {
    const handleAudienceChange = (e: any) => {
      if (e.detail && (e.detail === "user" || e.detail === "lawyer")) {
        setInternalAudienceMode(e.detail);
      }
    };
    window.addEventListener("audience-mode-changed", handleAudienceChange);
    return () => window.removeEventListener("audience-mode-changed", handleAudienceChange);
  }, []);

  const handleAudienceModeChange = (mode: "user" | "lawyer") => {
    setInternalAudienceMode(mode);
    localStorage.setItem("legal_advisories_audience_mode", mode);
    window.dispatchEvent(new CustomEvent("audience-mode-changed", { detail: mode }));
    if (onAudienceModeChange) onAudienceModeChange(mode);
  };

  const [applicableLaw,setApplicableLaw,autoLaw]=useApplicableLaw(user?.uid,workspace);
  const [verificationSent, setVerificationSent] = useState(false);
  const [isIncognito, setIsIncognito] = useState(false);
  const chatRole = 'general';
  const geminiModel = 'auto';
  
  // Document Studio & Citation Drawer State
  const [activeStudioDoc, setActiveStudioDoc] = useState<DocumentStudioItem | null>(null);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [activeCitation, setActiveCitation] = useState<CitationData | null>(null);
  const [isCitationDrawerOpen, setIsCitationDrawerOpen] = useState(false);
  const [splitRatio, setSplitRatio] = useState<number>(50); // percentage for chat pane
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // ChatGPT-style 2-way talking & audio speech
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleSpeak = (text: string, idx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    // Clean markdown symbols for natural voice articulation
    const clean = text
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[*#_`\[\]]/g, '')
      .trim();
    const utterance = new SpeechSynthesisUtterance(clean);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.includes('IN') || v.lang.includes('en-GB') || v.lang.includes('en-US')) || voices[0];
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.rate = 1.05;
    utterance.onend = () => setSpeakingIdx(null);
    utterance.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopyMessage = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newRatio = ((e.clientX - rect.left) / rect.width) * 100;
      if (newRatio >= 30 && newRatio <= 70) {
        setSplitRatio(newRatio);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const [isRecording, setIsRecording] = useState(false);
  const [knowledgeSuggestions, setKnowledgeSuggestions] = useState<{concepts: string[], precedents: string[], templates: string[]}>({concepts: [], precedents: [], templates: []});
  
  
  const { isVoiceMode, voiceState, startVoiceMode, stopVoiceMode } = useLiveVoice();
  
  const recognitionRef = useRef<any>(null);
  const isLoadingRef = useRef(false);
  const promptRef = useRef("");
  const isVoiceModeRef = useRef(false);
  useEffect(() => { isVoiceModeRef.current = isVoiceMode; }, [isVoiceMode]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleRecording = async () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); stream.getTracks().forEach(t => t.stop());
    } catch (err) {
      alert("Microphone permission is required.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // Optimized for Indian English & Hinglish accents

    recognition.onstart = () => console.log("[MIC] started");
    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        setPrompt(prev => prev + (prev ? " " : "") + finalTranscript);
      }
    };
    recognition.onend = () => {
      console.log("[MIC] ended");
      setIsRecording(false);
    };
    recognition.onerror = (event: any) => {
      console.error("[MIC] error", event.error);
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const toggleVoiceMode = () => {
    if (isVoiceMode) {
      stopVoiceMode();
    } else {
      let initialContext = "You are a bilingual voice assistant fluent in both English and Hinglish (Hindi-English mix). Use a respectful, conversational tone. "+lawContext(applicableLaw);
      if (uploadedFiles && uploadedFiles.length > 0) {
        initialContext += "User uploaded documents: " + uploadedFiles.map(f => f.name).join(", ");
      }
      startVoiceMode(initialContext);
    }
  };

  const handleResendVerification = async () => {
    if (auth.currentUser) {
      try {
        await sendEmailVerification(auth.currentUser);
        setVerificationSent(true);
      } catch (err) {
        console.error(err);
      }
    }
  };
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const inbound=useRef(!!chatSeed.current);
  React.useEffect(()=>{
    if(chatSeed.current){
      setPrompt(chatSeed.current.prompt);
      setUploadedFiles(chatSeed.current.files);
      chatSeed.current=null;
    }
  },[]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newFiles: File[] = [];
      for (let i = 0; i < files.length; i++) {
        newFiles.push(files[i]);
      }
      setUploadedFiles(prev => [...prev, ...newFiles]);
      
      e.target.value = '';
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const newFiles: File[] = [];
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        newFiles.push(e.dataTransfer.files[i]);
      }
      setUploadedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const [prompt, setPrompt] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  useEffect(() => { promptRef.current = prompt; }, [prompt]);
  React.useLayoutEffect(() => {
    const field = textareaRef.current;
    if (!field) return;
    const fit = () => {
      field.style.height = "auto";
      field.style.height = Math.min(field.scrollHeight, 200) + "px";
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(field.parentElement!, {box:"border-box"});
    return () => observer.disconnect();
  }, [prompt]);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => { isLoadingRef.current = isLoading; }, [isLoading]);
  const [freshReceipt,fresh]=useState<string>()
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', content: string, citations?: CitationData[] | any[], model?: string, displayText?:string, elapsed?:number, sources?:Evidence[], suggestions?:string, requested?:boolean, receipt?:string, roleName?: string, applicableLaw?:ApplicableLaw}[]>([]);

  const [matter,setMatter]=useState("");
  const [client,setClient]=useState("");
  const [mode,setMode]=useState("Standard");
  const [useWeb,web]=useState(true);
  const [tool,display]=useState<"connections"|"skills"|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    function show(e:Event){
      const name=(e as CustomEvent).detail;
      if(name==="connections"||name==="skills")display(name);
    }
    window.addEventListener("workspace-tool",show);
    return ()=>window.removeEventListener("workspace-tool",show);
  },[]);
  useEffect(()=>{if(tool)dialog.current?.showModal();else dialog.current?.close()},[tool]);
  useEffect(()=>{
    const sync=()=>{
      const chat=currentChatId&&getHistoryItem(currentChatId);
      if(chat){setClient(chat.client||"");setMatter(chat.matter||"")}
    };
    sync();window.addEventListener("history-updated",sync);
    return ()=>window.removeEventListener("history-updated",sync)
  },[currentChatId]);

  const [format,setFormat]=useState("");
  const [panel,setPanel]=useState("");
  useEffect(()=>{
    const close=(event:Event)=>{
      for(const menu of document.querySelectorAll<HTMLDetailsElement>('.conversation-tools[open],.reply-more[open]'))
        if(!menu.contains(event.target as Node)||(event as KeyboardEvent).key==='Escape')menu.open=false
    }
    document.addEventListener("pointerdown",close)
    document.addEventListener("keydown",close)
    return ()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",close)}
  },[])
  const [destination, selectDestination] = useState<number|null>(null);
  const [activeApp, highlightApp] = useState(0);
  const mention = prompt.match(/(?:^|\s)@([a-z]*)$/i);
  const matches = matchingApps(mention?.[1] || "");
  const pickApp = (id:number) => {
    selectDestination(id);
    setPanel("");
    setPrompt(prompt.replace(/(^|\s)@[a-z]*$/i,"$1"));
    textareaRef.current?.focus();
  };
  useEffect(()=>{
    const showApps = () => {
      highlightApp(0);
      setPanel("apps");
      textareaRef.current?.focus();
    };
    window.addEventListener("chat-apps",showApps);
    return ()=>window.removeEventListener("chat-apps",showApps);
  },[]);
  const panelRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const close=(e:PointerEvent)=>{if(!panelRef.current?.contains(e.target as Node) && !textareaRef.current?.contains(e.target as Node))setPanel("")};
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape")setPanel("")};
    document.addEventListener("pointerdown",close);
    document.addEventListener("keydown",escape);
    return ()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape)};
  },[]);

  useEffect(() => {
    if (chatHistory.length === 0 && user?.uid) {
      auth.currentUser?.getIdToken().then(token => {
        fetch('/api/suggestions', {
          headers: { 'Authorization': `Bearer ${token || ''}` }
        })
        .then(res => res.json())
        .then(data => {
           if (data && (data.templates || data.precedents)) {
               const strings = (value: any) => Array.isArray(value) ? value.filter((v: any) => typeof v === 'string') : [];
               setKnowledgeSuggestions({ concepts: strings(data.concepts), templates: strings(data.templates), precedents: strings(data.precedents) });
           }
        })
        .catch(err => console.error("Failed to load knowledge graph", err));
      }).catch(console.error);
    }
  }, [chatHistory.length, user?.uid]);

  const pendingChat = useRef<AbortController | null>(null);
  const [partial,streamText]=useState("");
  const [chatError,setChatError]=useState("");
  const cancelChat = () => {
    streamText("");setChatError("");
    pendingChat.current?.abort();
    pendingChat.current = null;
    setIsLoading(false);
  };
  useEffect(()=>()=>{pendingChat.current?.abort();pendingChat.current=null},[]);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);
  
  const [showIncognitoToast, setShowIncognitoToast] = useState<{show: boolean, active: boolean}>({ show: false, active: false });
  const toastRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (showIncognitoToast.show && toastRef.current) {
      const mc = new Hammer(toastRef.current, {
        recognizers: [
          [Hammer.Swipe, { direction: Hammer.DIRECTION_HORIZONTAL }]
        ]
      });

      mc.on('swipeleft', () => {
        setShowIncognitoToast(prev => ({ ...prev, show: false }));
      });
      mc.on('swiperight', () => {
        setShowIncognitoToast(prev => ({ ...prev, show: false }));
      });

      return () => mc.destroy();
    }
  }, [showIncognitoToast.show]);


  useEffect(() => {
    if (currentChatId) {
      if(currentChatId===currentHistoryId)return;
      setIsStudioOpen(false);setActiveStudioDoc(null);fresh(undefined);
      setIsIncognito(false);
      cancelChat();
      selectDestination(null);setPanel("");setFormat("");setMode("Standard");web(true);setPrompt("");setUploadedFiles([]);
      const item = getHistoryItem(currentChatId);
      if (item && item.messages) {
        setChatHistory((Array.isArray(item.messages) ? item.messages : []).filter((m: any) => m && typeof m.content === 'string') as any[]);
        setCurrentHistoryId(currentChatId);
      }
    } else {
      setChatHistory([]);
      setCurrentHistoryId(null);
    }
    
    // Auto-focus the textarea when a chat is opened or resumed
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 100);
  }, [currentChatId]);

  const draftKey = JSON.stringify(["chatDraft",user?.uid,workspace,currentChatId]);
  const exitPrivate=()=>{
    if(mode!=="Local only")return true;
    if(!window.confirm("Leave local-only mode? This clears the current conversation and draft before switching providers."))return false
    handleNewChat();setIsIncognito(false);return true
  }
  const restoredKey = useRef("");
  useEffect(()=>{
    restoredKey.current=draftKey;
    if(inbound.current){inbound.current=false;return}
    try {const saved=sessionStorage.getItem(draftKey);if(saved)setPrompt(saved)} catch {}
  },[draftKey]);
  useEffect(()=>{
    if(!user?.uid || isLoading || restoredKey.current!==draftKey) return;
    const timer=setTimeout(()=>{
      try {
        if(!prompt||isIncognito||mode==="Local only") sessionStorage.removeItem(draftKey);
        else sessionStorage.setItem(draftKey,prompt);
      } catch {}
    },180);
    return ()=>clearTimeout(timer)
  },[prompt,isLoading,isIncognito,mode,draftKey]);
  const handleNewChat = () => {
    fresh(undefined);setActiveStudioDoc(null);setIsStudioOpen(false);
    cancelChat();
    selectDestination(null);setMatter("");setClient("");setMode("Standard");web(true); setPanel(""); setFormat("");
    setChatHistory([]);
    setCurrentHistoryId(null);
    setPrompt("");
    setUploadedFiles([]);
    if (onChatIdChange) onChatIdChange(null);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.style.height = 'auto';
      }
    }, 50);
  };

  useEffect(() => {
    const handleStartNewChat = () => {
      handleNewChat();
    };
    window.addEventListener('start-new-chat', handleStartNewChat);

    const handleUseTemplate = (e: any) => {
      if (e.detail?.prompt) {
        setPrompt(e.detail.prompt);
        setTimeout(() => {
          textareaRef.current?.focus();
        }, 100);
      }
    };
    window.addEventListener('use-template', handleUseTemplate);

    const pendingPrompt = localStorage.getItem('pending_template_prompt');
    if (pendingPrompt) {
      localStorage.removeItem('pending_template_prompt');
      setPrompt(pendingPrompt);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
    }

    return () => {
      window.removeEventListener('start-new-chat', handleStartNewChat);
      window.removeEventListener('use-template', handleUseTemplate);
    };
  }, [onChatIdChange]);

  useEffect(() => {
    const stream=messagesEndRef.current?.parentElement;
    if(!stream)return;
    const answer=stream.querySelectorAll<HTMLElement>(".chat-meta");
    const latest=answer[answer.length-1]?.parentElement;
    if(chatHistory.at(-1)?.role==="model" && latest){
      stream.scrollTop+=Math.max(0,Math.min(latest.getBoundingClientRect().top-stream.getBoundingClientRect().top-16, latest.getBoundingClientRect().bottom-stream.getBoundingClientRect().bottom+10));
    } else stream.scrollTop=stream.scrollHeight;
  }, [chatHistory]);
  const handleAskLegalAdvisories = async (overridePrompt?: string | React.MouseEvent | any) => {
    const started=performance.now();setPanel("");
    const isEvent = overridePrompt && typeof overridePrompt === 'object' && 'preventDefault' in overridePrompt;
    const currentPromptText = typeof overridePrompt === 'string' 
      ? overridePrompt 
      : (prompt && prompt.trim() ? prompt : promptRef.current);
    
    if ((!currentPromptText.trim() && uploadedFiles.length === 0) || isLoadingRef.current) return;

    if (isVoiceModeRef.current) {
       console.log("[CHAT] request started for Voice Mode");
    }

    const requestLaw=applicableLaw;
    const currentPrompt = currentPromptText || "Please review the attached file(s).";
    const currentFiles = [...uploadedFiles];
    const requestWeb=useWeb&&!isIncognito&&mode!=="Local only"&&mode!=="Ask my files"&&!currentFiles.length;
    
    const controller = new AbortController();
    pendingChat.current = controller;
    streamText("");setChatError("");
    const timeoutId = setTimeout(() => controller.abort(), requestWeb ? 85000 : 40000);
    setIsLoading(true);

    try {
      const fileDataPromises = currentFiles.map(file => {
        return new Promise<{mimeType: string, data: string, name: string}>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const result = e.target?.result as string;
            const base64Data = result.split(',')[1];
            resolve({
              mimeType: file.type || 'application/octet-stream',
              data: base64Data,
              name: file.name
            });
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });

      const fileParts = await Promise.all(fileDataPromises);
      if(controller.signal.aborted)throw Error("Request stopped");
      
      let finalContent = currentPrompt;
      if(destination!==null && destination<5){
        const kind=destination<2?"email body":destination<4?"calendar event description":"document";
        finalContent+="\n\nFormat the response as "+kind+" for "+destinations[destination]+". Return only the draft. Do not claim it was sent or saved.";
      }
      if(matter.trim()) finalContent+="\n\nMatter: "+matter.trim();
      const modes:Record<string,string>={"Quick answer":"Answer in a few sentences.","Deep research":"Research date "+new Date().toISOString().slice(0,10)+". Identify jurisdiction, statutes and precise provisions, judgments with court and decision date, source links, exact supporting passages, opposing authorities and missing information. Mark unsupported claims as unverified. Never fabricate citations.","Draft":"Draft for legal review. Mark missing facts in brackets.","Review":"Identify risks and cite exact passages.","Compare":"Compare both files clause by clause and quote both versions.","Ask my files":"Use only the supplied files. Quote evidence or say when it is missing."}
      if(mode==="Compare"&&currentFiles.length<2)throw Error("Attach at least two files to compare.")
      if(mode==="Ask my files"&&!currentFiles.length)throw Error("Attach a file to use this mode.")
      if(modes[mode])finalContent+="\n"+modes[mode]
      if(format) finalContent+="\nResponse style: "+format;
      if (currentFiles.length > 0) {
        finalContent += "\n\n" + currentFiles.map(f => `[Attached File: ${f.name}]`).join("\n");
      }
      const userMessage = { role: 'user' as const, content: finalContent, displayText: currentPrompt + currentFiles.map(f=>'\n'+f.name).join('') };
      setChatHistory(prev => [...prev, userMessage]);
      setPrompt("");
      setUploadedFiles([]);

      // Get token with 1.5s timeout so Firebase never hangs the request
      let token: string | undefined = undefined;
      try {
        if (auth.currentUser) {
          token=await auth.currentUser.getIdToken();
        }
      } catch (e) {
        // Continue even if token retrieval fails
      }

      if(controller.signal.aborted)throw Error("Request stopped");


      const res = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          messages: [...chatHistory.map(({role,content,displayText})=>({role,content:displayText||content})), userMessage],
          stream:true,incognito: isIncognito, useWeb:requestWeb,
          files: fileParts,
          role: chatRole,
          applicableLaw:requestLaw,
          localOnly:mode==='Local only',
          practiceSettings: {
            jurisdiction: lawLabel(requestLaw),
            criminalRegime: localStorage.getItem('legal_advisories_criminal_regime') || 'concordance',
            citationStyle: localStorage.getItem('legal_advisories_citation_style') || 'formal'
          }
        })
      });


      if(pendingChat.current!==controller)return;
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with status ${res.status}`);
      }

      const data = await readChat(res,text=>{if(pendingChat.current===controller)streamText(text)});
      if(pendingChat.current!==controller)return;
      window.dispatchEvent(new Event("credits"));const aiContent = data.message?.content || data.reply;
      if(!aiContent)throw new Error("No response was generated.");
      if(destination!==null && (data.message?.content || data.reply)){
        const subject = destination<2 ? aiContent.match(/^Subject:\s*([^\n]+)\n+/i) : null;
        reviewDraft(destination,subject?.[1] || matter.trim() || "Legal Advisories",subject ? aiContent.slice(subject[0].length) : aiContent);
        selectDestination(null);
      }
      const modelUsed = data.message?.model || (geminiModel === 'auto' ? 'gemini-3.1-flash-lite' : geminiModel);
      const roleName = data.message?.roleName || 'Legal Advisories Counsel';
      
      // Automatic Legal Document detection for split-screen studio
      // CRITICAL: Document Studio only auto-opens when drafting an instrument, not for everyday conversations
      const parsedDoc = parseLegalDocument(aiContent, currentPrompt, chatRole);
      if (parsedDoc.isDraft && destination===null) {
        setActiveStudioDoc({ id:String(chatHistory.length+1),title: parsedDoc.title, content: parsedDoc.cleanContent, applicableLaw:requestLaw });
        if (window.innerWidth >= 1024) {
          setIsStudioOpen(true);
        }
      }

      // Structured Indian statutory citation extraction
      const extractedCitations = requestLaw.country==="IN"&&!requestWeb&&!roleName.startsWith("General guidance")?extractCitationsFromContent(aiContent):[];
      const modelMsg = { 
        role: 'model' as const, 
        content: aiContent, 
        citations: extractedCitations,
        applicableLaw:requestLaw,
        sources:data.message?.sources||[],suggestions:data.message?.suggestions,requested:requestWeb&&!roleName.startsWith("General guidance"),
        model: modelUsed,
        elapsed: performance.now()-started,
        receipt:data.message?.receipt, roleName: roleName
      };

      try{sessionStorage.removeItem(draftKey)}catch{}
      const complete=[...chatHistory,userMessage,modelMsg];
      fresh(modelMsg.receipt);setChatHistory(complete);
      if(!isIncognito){
        if(currentHistoryId) updateHistoryItemMessages(currentHistoryId,complete);
        else {
          const title=currentPrompt.trim()||currentFiles[0]?.name||"New chat";
          const id=addHistoryItem(title.slice(0,50)+(title.length>50?"…":""),"Chat",complete,{client:client.trim(),matter:matter.trim()});
          setCurrentHistoryId(id);onChatIdChange?.(id);
        }
      }
    } catch (error: any) {
      if(pendingChat.current!==controller)return;
      setPrompt(currentPrompt);setUploadedFiles(currentFiles);setChatHistory(chatHistory);
      setChatError(controller.signal.aborted?"The response timed out. Your draft is ready to retry.":error instanceof TypeError?"Couldn’t reach the server. Check your connection and retry.":error?.message||"Unable to send. Please retry.");
    } finally {
      clearTimeout(timeoutId);
      if(pendingChat.current===controller){pendingChat.current=null;setIsLoading(false)}
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };
  
  const firstName = user?.displayName && user.displayName.trim().toLowerCase() !== 'legal advisories' ? user.displayName.split(' ')[0] : 'there';

  return (
    <div 
      ref={containerRef}
      className={`flex flex-1 ${
        isStudioOpen && activeStudioDoc 
          ? 'w-full h-full flex-col lg:flex-row overflow-hidden' 
          : 'flex-col items-center mx-auto h-full w-full overflow-hidden'
      } relative transition-colors ${
        isDragging ? 'bg-blue-50/50 rounded-2xl ring-2 ring-blue-400 ring-inset' : ''
      }`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[200] flex flex-col items-center justify-center bg-blue-50/80 backdrop-blur-sm rounded-2xl ring-4 ring-blue-500 ring-inset"
          >
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-full shadow-xl mb-4">
              <svg className="w-12 h-12 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-blue-900">Drop files to upload</h2>
            <p className="text-blue-700 mt-2 font-medium">Add documents to your context</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Incognito Toast Notification */}
      <AnimatePresence>
        {showIncognitoToast.show && (
          <motion.div 
            ref={toastRef}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
            className={`absolute top-4 sm:top-5 left-1/2 -translate-x-1/2 z-[100] flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl shadow-xl border text-left w-[92%] max-w-[430px] backdrop-blur-md transition-colors ${
              showIncognitoToast.active 
                ? 'bg-neutral-900/95 dark:bg-neutral-900/95 text-white border-neutral-800 shadow-[0_12px_40px_rgba(0,0,0,0.25)]' 
                : 'bg-white/95 dark:bg-neutral-900/95 text-neutral-900 dark:text-neutral-100 border-neutral-200 dark:border-neutral-800 shadow-[0_12px_40px_rgba(0,0,0,0.08)]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                showIncognitoToast.active 
                  ? 'bg-white/10 text-white' 
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
              }`}>
                <VenetianMask className="w-4 h-4" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-[13.5px] leading-tight">
                  Incognito mode {showIncognitoToast.active ? 'enabled' : 'disabled'}
                </span>
                <span className={`text-[12px] truncate leading-normal mt-0.5 ${
                  showIncognitoToast.active 
                    ? 'text-neutral-300' 
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}>
                  {showIncognitoToast.active 
                    ? 'History paused · AI providers still process requests' 
                    : 'Standard mode · Chats saved to your private history'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowIncognitoToast(prev => ({ ...prev, show: false }))}
              className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                showIncognitoToast.active
                  ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                  : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              title="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Left Pane: Advisory Chat Container */}
      <div 
        style={isStudioOpen && activeStudioDoc ? { width: `calc(${splitRatio}% - 4px)` } : undefined}
        className={`simple-pane chat-pane flex flex-1 flex-col items-center h-full overflow-y-auto ${
          isStudioOpen && activeStudioDoc 
            ? 'px-4 lg:px-6 pt-20 md:pt-14 pb-6 min-w-0 w-full relative' 
            : 'pt-24 [@media(max-height:500px)]:pt-16 md:pt-16 px-4 md:px-8 w-full pb-6 relative'
        }`}
      >
        {bar&&toolPortal(<ApplicableLawPicker value={applicableLaw} onChange={setApplicableLaw} onAuto={autoLaw}/>,bar)}
        {bar&&toolPortal(<details className="conversation-tools" onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node))e.currentTarget.open=false}} onKeyDown={e=>{if(e.key==="Escape")e.currentTarget.open=false}}>
          <summary title="Chat options" aria-label="Chat options">{isIncognito?<VenetianMask size={17}/>:<MoreHorizontal size={17}/>}</summary>
          <div className="inline-tools">
          <Credits/>
          <button onClick={()=>window.dispatchEvent(new Event('command-menu'))}><Search size={15}/>Search workspace</button>
          {activeStudioDoc && (
            <button
              onClick={() => setIsStudioOpen(!isStudioOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all border shadow-sm cursor-pointer ${
                isStudioOpen 
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                  : 'bg-white dark:bg-neutral-900 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/60 hover:bg-blue-50 dark:hover:bg-blue-950/40'
              }`}
              title="Toggle Document Studio side-by-side viewer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isStudioOpen ? 'Studio Open' : 'Document Studio'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}

        {isIncognito && (
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/60 px-2.5 py-1 rounded-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            History paused
          </span>
        )}
        {chatHistory.length > 0 && (
          <ExportMenu 
            title="Legal Advisories — Conversation Export" 
            content={chatHistory.map(msg => `**${msg.role === 'user' ? 'User' : 'Legal Advisories'}**

${msg.content}`).join('\n\n---\n\n')} 
            buttonVariant="outline"
          />
        )}
        <button
          onClick={() => {
            const newState = !isIncognito;
            setIsIncognito(newState);
            setShowIncognitoToast({ show: true, active: newState });
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
            toastTimerRef.current = setTimeout(() => setShowIncognitoToast(prev => ({ ...prev, show: false })), 4000);
            
            handleNewChat();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all border shadow-2xs cursor-pointer ${
            isIncognito 
              ? 'bg-neutral-900 dark:bg-neutral-800 text-white border-neutral-900 dark:border-neutral-700 shadow-md ring-2 ring-neutral-400/20' 
              : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100'
          }`}
          aria-pressed={isIncognito} aria-label="Incognito" title={isIncognito ? "Incognito mode active. Chat history will not be saved." : "Switch to Incognito mode"}
        >
          <VenetianMask className="w-4 h-4" />
          <span className="hidden sm:inline">Incognito</span>
        </button>
      </div></details>,bar)}

      {!chatHistory.length&&<section className="welcome-chat">
        <div><img src="/favicon.svg?v=original" alt=""/>Legal Advisories</div>
        <p>Hi {firstName}. I am your personal lawyer from Legal Advisories. Tell me your matter freely, your words will go nowhere else. How can I help you today?</p>
        <div className="starter-list">
          {([
            [FilePenLine,"Draft an engagement letter","From a few facts, in your own words.","Help me draft an engagement letter. Ask about the parties, scope, fees and jurisdiction first."],
            [FileSearch,"Summarize a document","Upload a contract, order or filing and get the key points.","Summarize the attached document, flag obligations and deadlines, and cite the relevant passages."],
            [SendIcon,"Draft a client update","Where the matter stands, ready for your review.","Draft a concise client update. Ask me about progress, next steps and dates first."],
            [CalendarClock,"List this week’s deadlines","Find upcoming dates in your matter notes.","Identify this week’s deadlines in the notes I provide. Ask for missing dates and sources. "]
          ] as const).map(([Icon,title,hint,text])=><button key={title} onClick={()=>{
            setPrompt(previous=>previous?previous+"\n"+text:text);
            textareaRef.current?.focus();
            if(Icon===FileSearch&&!uploadedFiles.length)fileInputRef.current?.click();
          }}><Icon size={15}/><span>{title}<small>{hint}</small></span><NextTask size={15}/></button>)}
        </div>
      </section>}
      {/* ChatGPT-style Conversation Stream */}
      {chatHistory.length > 0 && (
        <div className="chat-stream w-full max-w-[800px] mb-8 space-y-7">
          {chatHistory.map((msg, idx) => {
            const docInfo = parseLegalDocument(msg.content);
            const citations = msg.requested||msg.applicableLaw&&msg.applicableLaw.country!=="IN" ? [] : (msg.citations && msg.citations.length > 0) 
              ? msg.citations 
              : extractCitationsFromContent(msg.content);

            if (msg.role === 'user') {
              return (
                <div key={idx} className="flex justify-end w-full">
                  <div className="max-w-[85%] sm:max-w-[75%] bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-3xl px-5 py-3.5 text-[15px] sm:text-[16px] leading-relaxed shadow-2xs break-words">
                    <div className="whitespace-pre-wrap">{msg.displayText||msg.content}</div>
                  </div>
                </div>
              );
            }

            // Model / Assistant Response (Seamless ChatGPT layout - no box card!)
            return (
              <div key={idx} className="w-full space-y-3 text-left">
                {/* Header identity */}
                <div className="chat-meta"><BrainCircuit size={15}/> {msg.applicableLaw&&<span>{lawLabel(msg.applicableLaw)}</span>} {msg.elapsed!=null && <span>Responded in {(msg.elapsed/1000).toFixed(1)}s</span>}</div>

                {/* Drafted Legal Instrument Banner (if detected) */}
                {docInfo.isLegalDoc && (
                  <div className="flex items-center justify-between p-3.5 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200 dark:border-neutral-700/80 shadow-2xs">
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-100 dark:border-blue-900/50">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                          {docInfo.title}
                        </div>
                        <div className="text-[11.5px] font-mono text-neutral-400 dark:text-neutral-500">
                          Drafted instrument · Ready for side-by-side editing & export
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStudioDoc(prev=>prev?.id===String(idx)?prev:{ id:String(idx),title: docInfo.title, content: docInfo.cleanContent, applicableLaw:msg.applicableLaw });
                        setIsStudioOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
                    >
                      <span>Open in Studio</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Markdown text body */}
                <div className="text-[15px] sm:text-[16px] prose prose-neutral max-w-none prose-p:leading-relaxed dark:prose-invert">
                  {(() => {
                    const formMatch = msg.content.match(/```json\n([\s\S]*?)\n```/);
                    let formSchema = null;
                    let textContent = msg.content;
                    if (formMatch) {
                      try {
                        const parsed = JSON.parse(formMatch[1]);
                        if (parsed.type === 'dynamic_form') {
                          formSchema = parsed;
                          textContent = msg.content.replace(formMatch[0], '');
                        }
                      } catch (e) {}
                    }
                    
                    return (
                      <div className="flex flex-col lg:flex-row gap-6 w-full">
                        <div className="flex-1">
                          <AnswerText text={textContent} fresh={!!msg.receipt && msg.receipt===freshReceipt && idx===chatHistory.length-1}/>
                        </div>
                        {formSchema && (
                          <div className="w-full lg:w-80 shrink-0">
                            <DynamicForm 
                              schema={formSchema} 
                              disabled={idx !== chatHistory.length - 1}
                              onSubmit={(data) => handleAskLegalAdvisories(data)} 
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <Sources sources={msg.sources} requested={msg.requested&&!msg.roleName?.startsWith("General guidance")} suggestions={msg.suggestions}/>
                {!!citations?.length&&<small>Statutes mentioned · Check the current text before relying on them.</small>}
                {citations && citations.length > 0 && (
                  <div className="pt-2">
                    <div className="flex flex-wrap gap-1.5">
                      {citations.map((c: any, cIdx: number) => (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => {
                            setActiveCitation(c);
                            setIsCitationDrawerOpen(true);
                          }}
                          className="inline-flex items-center gap-2 px-2.5 py-1 text-[12px] font-medium bg-neutral-100 dark:bg-neutral-800/80 hover:bg-neutral-200 dark:hover:bg-neutral-700 border border-neutral-200/80 dark:border-neutral-700/80 rounded-lg text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer group shadow-2xs"
                          title={`Inspect ${c.section} details`}
                        >
                          <span className="font-semibold text-blue-600 dark:text-blue-400">{c.section}</span>
                          <span className="text-neutral-300 dark:text-neutral-600">·</span>
                          <span className="truncate max-w-[170px] text-neutral-600 dark:text-neutral-400">{c.act}</span>
                          <ArrowUpRight className="w-3 h-3 text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ChatGPT-style Action Toolbar (Copy, Read Aloud / Talk, Feedback, Studio View) */}
                <div className="reply-tools">
                <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800/70 text-neutral-400">
                  <div className="flex items-center gap-1">
                    {/* Copy button */}
                    <button
                      onClick={() => handleCopyMessage(msg.content, idx)}
                      className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors cursor-pointer"
                      title={copiedIdx === idx ? "Copied!" : "Copy message"}
                    >
                      {copiedIdx === idx ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>

                    {/* Read Aloud / Talk button (2-Way Talking) */}
                    <button
                      onClick={() => handleSpeak(msg.content, idx)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        speakingIdx === idx 
                          ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 animate-pulse' 
                          : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                      title={speakingIdx === idx ? "Stop speaking" : "Listen (Read Aloud)"}
                    >
                      {speakingIdx === idx ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>

                    {/* Thumbs up / down feedback */}
                    {msg.model==="guide"&&<small>General guidance · verify locally</small>}{msg.model==="safety"&&<small>Emergency guidance · free</small>}{msg.model==="intake"&&<small>Intake guidance · free</small>}{msg.model==="local-qwen"&&<small>Local AI draft · verify facts and dates</small>}<FeedbackButtons receipt={msg.receipt} />

                  </div>

                  {docInfo.isLegalDoc && (
                    <ExportMenu title={docInfo.title} content={docInfo.cleanContent} />
                  )}
                </div>

                  {msg.roleName&&msg.model!=="safety"&&<details className="reply-more"><summary aria-label="More response options"><MoreHorizontal size={16}/></summary>
                {msg.roleName && msg.model!=="safety" && <div className="chat-actions">
                  <button title="Edit in Studio" onClick={()=>{setActiveStudioDoc(prev=>prev?.id===String(idx)?prev:{id:String(idx),title:docInfo.isLegalDoc?docInfo.title:"Response draft",content:docInfo.cleanContent||msg.content,applicableLaw:msg.applicableLaw});setIsStudioOpen(true)}}><FileText size={15}/><span>Edit in Studio</span></button>
                  <button title="Download Word" onClick={()=>saveChatWord("Legal Advisories",msg.content)}><ChatMark id={4}/><span>Download Word</span></button>
                  <button title="Use in apps" onClick={()=>window.dispatchEvent(new CustomEvent("navigate",{detail:{page:"integrations",draft:{title:"Legal Advisories",content:msg.content}}}))}><ChatMark id={0}/><ChatMark id={1}/><span>Use in apps</span></button>
                </div>}
                  {idx===chatHistory.length-1&&<div className="revise-actions">{["Make it shorter","Explain in more detail","Simplify the language","Try another answer to my previous question"].map((text,i)=><button key={text} onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");setPrompt(text);textareaRef.current?.focus()}}>{i===3?"Regenerate":text}</button>)}</div>}
                  </details>}
                </div>
              </div>
            );
          })}

          {isLoading&&partial&&<div className="text-[15px] sm:text-[16px] prose prose-neutral max-w-none prose-p:leading-relaxed dark:prose-invert"><AnswerText text={partial} fresh={false} streaming/></div>}
          {isLoading && !partial && <div role="status" className="chat-meta thinking"><i/><i/><i/>Preparing your response…</div>}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Main Prompt Container */}
      <div className="chat-dock w-full mt-auto shrink-0">
        {toolPortal(<dialog ref={dialog} className="desk-dialog" aria-label={tool==="skills"?"Skills library":"Connected accounts"} onCancel={()=>display(null)}>
          <button className="tool-close" aria-label="Close tools" onClick={()=>display(null)}><X size={17}/></button>
          {tool==="skills"&&<SkillLibrary scope={JSON.stringify([user?.uid,getActiveWorkspace().id,"skills"])} apply={text=>{
            setPrompt(value=>[value,text].filter(Boolean).join("\n\n"));display(null);requestAnimationFrame(()=>textareaRef.current?.focus());
          }}/>}
          <div hidden={tool!=="connections"}><AccountPanel active={tool==="connections"} attach={file=>{setUploadedFiles(old=>[...old,file]);display(null)}}/></div>
        </dialog>,document.body)}
        {mode!=="Standard"&&<button className="active-mode" onClick={()=>{if(exitPrivate()){setMode("Standard");web(true)}}}>{mode} ×</button>}
        {chatError&&<div className="send-notice" role="alert"><span>{chatError}</span><button onClick={()=>{setChatError("");textareaRef.current?.focus()}} aria-label="Dismiss error"><X size={16}/></button></div>}
        <div className="chat-box dark:bg-neutral-950 border border-gray-200 dark:border-neutral-800/80 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col relative focus-within:ring-2 focus-within:ring-gray-200 dark:ring-neutral-800 dark:focus-within:ring-neutral-700 transition-all shadow-[0_2px_12px_rgb(0,0,0,0.02)]">
          {uploadedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {uploadedFiles.map((file, index) => (
                <div key={file.name+file.lastModified+index} className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-neutral-900 text-gray-700 dark:text-neutral-300 border border-gray-200 dark:border-neutral-800 shadow-sm rounded-lg text-[13px] font-medium">
                  <FileText className="w-4 h-4 text-blue-500" />
                  <FilePreview file={file}/>
                  <button aria-label={"Remove "+file.name} onClick={() => removeFile(index)} className="hover:bg-gray-100 dark:bg-neutral-800 p-0.5 rounded-md ml-1 text-gray-400 dark:text-neutral-500 hover:text-gray-600 dark:text-neutral-400 transition-colors">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
          {useWeb&&!isIncognito&&!uploadedFiles.length&&mode!=="Local only"&&mode!=="Ask my files"&&<button title="Search official sources for the selected law; avoid confidential details." className="web-token" onClick={()=>{web(false);if(mode==="Deep research")setMode("Standard")}}>Official legal research on ×</button>}
          {destination!==null && <div className="selected-destination">
            <button className="app-token" onClick={()=>selectDestination(null)} title="Remove selected app"><ChatMark id={destination}/>{destinations[destination]}<X size={13}/></button>
            {prompt.trim() && !uploadedFiles.length
              ? <button className="use-text" onClick={()=>reviewDraft(destination,matter.trim()||"Legal Advisories",prompt)} title="Review your text without sending it to AI">Use my text <ArrowUpRight size={14}/></button>
              : <small>Review after reply</small>}
          </div>}
          <textarea 
            ref={textareaRef}
            value={prompt}
            aria-label="Chat message"
            onChange={(e) => {
              const typed=e.target.value;
              const token=typed.match(/(^|\s)@([a-z]+)\s$/i);
              if(token){
                const ids=matchingApps(token[2]);
                if(ids.length===1){
                  selectDestination(ids[0]);
                  setPrompt(typed.slice(0,-token[2].length-2));
                  setPanel("");return;
                }
              }
              setPrompt(typed);
              highlightApp(0);
              setPanel(/(^|\s)@[a-z]*$/i.test(e.target.value)?"apps":"");
            }}
            onKeyDown={(e) => {
              if(e.nativeEvent.isComposing)return;
              if(panel==="apps" && matches.length){
                if(e.key==="ArrowDown"||e.key==="ArrowUp"){
                  e.preventDefault();highlightApp((activeApp+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length);return;
                }
                if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();pickApp(matches[activeApp]??matches[0]);return;}
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleAskLegalAdvisories();
              }
            }}
            placeholder={destination===null?"Ask anything":"Describe what to prepare for "+destinations[destination]+"…"}
            className="w-full bg-transparent resize-none outline-none text-gray-800 dark:text-neutral-200 placeholder:text-gray-400 dark:text-neutral-500 dark:placeholder:text-neutral-500 dark:text-neutral-500 text-[15px] sm:text-[16px] leading-relaxed font-medium overflow-y-auto"
            style={{ minHeight: '24px', maxHeight: '200px' }}
            disabled={isLoading}
            rows={1}
          />
          
          <div ref={panelRef} className="flex items-end sm:items-center justify-between w-full mt-2 pt-1">
            {/* Left side tools */}
            <div className="flex items-center gap-1 sm:gap-2 text-gray-500 dark:text-neutral-400">
              <div className="relative shrink-0">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="w-0 h-0 opacity-0 absolute overflow-hidden pointer-events-none" 
                  multiple 
                  onChange={handleFileUpload} 
                />
                <button onClick={()=>setPanel(panel==="add"?"":"add")} title="Add" aria-label="Add" aria-expanded={panel==="add"} className="chat-style"><Plus size={18}/></button>
              </div>
              {panel==="add"&&<div className="chat-pop add-menu">
                 <button onClick={()=>{setPanel("");fileInputRef.current?.click()}}><Paperclip size={16}/>Attach files</button>
                 <button onClick={()=>{highlightApp(0);setPanel("apps");textareaRef.current?.focus()}}><AppsIcon size={16}/>Choose app</button>
                 <button onClick={()=>{setPanel("");display("skills")}}><Sparkles size={16}/>Skills</button>
                 <button onClick={()=>{setPanel("");toggleVoiceMode()}}><AudioLines size={16}/>Voice assistant</button>
              </div>}
              {panel==="apps" && <AppPicker query={mention?.[1]||""} active={activeApp} tools={name=>{setPanel("");display(name)}} choose={pickApp} close={()=>setPanel("")}/>}
              <button title="Matter name" className="matter-btn" aria-expanded={panel==="matter"} onClick={()=>{setPanel(panel==="matter"?"":"matter")}}><Folder size={16}/><span>{matter.trim()||client.trim()||"Select matter"}</span><ChevronDown size={13}/></button>
              {panel==="matter" && <form className="chat-pop" onSubmit={e=>{
                e.preventDefault();const data=new FormData(e.currentTarget);
                const labels={client:String(data.get("client")).trim(),matter:String(data.get("matter")).trim()};
                setClient(labels.client);setMatter(labels.matter);
                if(currentHistoryId&&!isIncognito)updateChat(currentHistoryId,labels);
                setPanel("");
              }}>
                <label>Matter name<input name="matter" autoFocus defaultValue={matter} maxLength={100} list="known-matters" placeholder="Enter a matter name"/></label>
                <label>Client<input name="client" defaultValue={client} maxLength={80} list="known-clients" placeholder="Client or organization"/></label>
                {(["client","matter"] as const).map(key=><datalist id={"known-"+key+"s"} key={key}>{[...new Set(getHistory().map(t=>t[key]).filter(Boolean))].map(n=><option value={n} key={n}/>)}</datalist>)}
                <small>Client is a local label. Matter name is included in your next messages.</small>
                <button type="button" onClick={e=>{const form=e.currentTarget.form!;form.querySelectorAll("input").forEach(i=>i.value="")}}>Clear</button><button>Done</button>
              </form>}
              {panel==="format" && <div className="chat-pop right-0">
                {mode==="Standard" && suggest(prompt) && <small>Suggested mode · {suggest(prompt)}</small>}
                <label>Working mode<select value={mode} onChange={e=>{if(e.target.value==="Tasker"){window.dispatchEvent(new CustomEvent("navigate",{detail:"tasker"}));return}
                  if(!exitPrivate())return
                  setMode(e.target.value);web(!["Local only","Ask my files","Review","Compare"].includes(e.target.value))
                  if(e.target.value==="Local only"){setIsIncognito(true);try{sessionStorage.removeItem(draftKey)}catch{}}}}>{["Standard","Quick answer","Deep research","Draft","Review","Compare","Ask my files","Tasker","Local only"].map(m=><option value={m} key={m}>{m==="Local only"?"Private · local only":m}</option>)}</select></label>
                <button disabled={["Local only","Ask my files","Deep research"].includes(mode)} aria-pressed={useWeb} onClick={()=>web(!useWeb)}>Web sources {useWeb?"on":"off"}</button>
                <small>Official legal research may send anonymized legal search queries to OpenAI. Do not enter confidential details while research is on. Attached files, incognito and local-only chats do not auto-search.</small><hr/>Response style
                {["","Concise","Detailed","Checklist"].map(v=><button key={v} aria-pressed={format===v} onClick={()=>{setFormat(v);setPanel("")}}>{v||"Default"}</button>)}
              </div>}
            </div>

            {/* Right side tools */}
            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <button className="chat-style" title="Response style" aria-pressed={!!format} onClick={()=>{setPanel(panel==="format"?"":"format")}}><SlidersHorizontal size={16}/></button>
              <button 
                type="button" 
                onClick={toggleRecording}
                className={`w-8 h-8 sm:w-9 sm:h-9 ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'hover:bg-gray-200 dark:bg-neutral-700/60 dark:hover:bg-neutral-700/60 text-gray-700 dark:text-neutral-300'} rounded-full flex items-center justify-center transition-colors`}
                title="Voice dictate"
              >
                <Mic className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>
              <button 
                onClick={handleAskLegalAdvisories}
                disabled={isLoading || (!prompt.trim() && uploadedFiles.length === 0)}
                aria-label="Send message" className="chat-send">
                {isLoading?<Busy className="animate-spin" size={17}/>:<SendArrow size={19}/>}
              </button>
            </div>
          </div>
        </div>

        
        {/* Knowledge Graph Suggestions */}
        {chatHistory.length === 0 && (knowledgeSuggestions.templates?.length > 0 || knowledgeSuggestions.precedents?.length > 0) && (
          <div className="hidden sm:flex flex-col items-center justify-center mt-4 w-full">
            <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">Relevant Instruments & Precedents</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {knowledgeSuggestions.templates?.slice(0, 3).map(template => (
                 <button key={template} onClick={() => setPrompt(`Draft a ${template}`)} className="px-3 py-1.5 bg-neutral-50 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 text-[12px] font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shadow-2xs">
                    📄 {template}
                 </button>
              ))}
              {knowledgeSuggestions.precedents?.slice(0, 3).map(prec => (
                 <button key={prec} onClick={() => setPrompt(`What is the relevance of ${prec}?`)} className="px-3 py-1.5 bg-neutral-50 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 text-[12px] font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shadow-2xs">
                    ⚖️ {prec}
                 </button>
              ))}
            </div>
          </div>
        )}

      </div>
      {/* End of Left Pane (Advisory Chat Container) */}
      </div>

      {/* Draggable Split Resizer (Desktop) */}
      {isStudioOpen && activeStudioDoc && (
        <div 
          onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}
          className={`hidden lg:flex w-2 hover:w-2 active:w-2 bg-neutral-200/70 dark:bg-neutral-800/80 hover:bg-blue-500 active:bg-blue-600 cursor-col-resize items-center justify-center transition-colors relative z-30 select-none group shrink-0 ${isResizing ? 'bg-blue-600' : ''}`}
          title="Drag to resize Document Studio split"
        >
          <div className="w-0.5 h-8 rounded-full bg-neutral-400 dark:bg-neutral-600 group-hover:bg-white" />
        </div>
      )}

      {/* Right Pane: Document Studio Panel (Split-Screen) */}
      {isStudioOpen && activeStudioDoc && (
        <div 
          style={{ width: `calc(${100 - splitRatio}% - 4px)` }}
          className="studio-host fixed inset-0 z-40 lg:relative lg:inset-auto w-full h-full shrink-0 border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
        >
          <DocumentStudioPanel
            key={activeStudioDoc.id} document={activeStudioDoc}
            rename={title=>setActiveStudioDoc(prev=>prev?{...prev,title}:null)}
            isOpen={isStudioOpen}
            onClose={() => setIsStudioOpen(false)}
            onUpdateContent={(newContent) => {
              setActiveStudioDoc(prev => prev ? { ...prev, content: newContent } : null);
            }}
          />
        </div>
      )}

      {/* Statutory Citation Inspector Drawer */}
      <CitationInspectorDrawer
        isOpen={isCitationDrawerOpen}
        citation={activeCitation}
        onClose={() => setIsCitationDrawerOpen(false)}
        onAskFollowUp={(query) => {
          setPrompt(query);
          textareaRef.current?.focus();
        }}
      />

        {/* Voice Mode Overlay */}
        <AnimatePresence>
          {isVoiceMode && (
            <motion.div 
              initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
              animate={{ opacity: 1, backdropFilter: 'blur(24px)' }}
              exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
              className="fixed inset-0 bg-white dark:bg-neutral-900/60 z-[200] flex flex-col items-center justify-center p-6"
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ type: "spring", bounce: 0.4, duration: 0.6 }}
                className="max-w-2xl w-full flex flex-col items-center"
              >
                <div className="mb-16 text-center space-y-3">
                   <motion.h2 
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: 0.1 }}
                     className="text-3xl sm:text-4xl font-serif text-gray-900 dark:text-neutral-100 tracking-tight"
                   >
                     Voice Assistant
                   </motion.h2>
                   <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300">
                     <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                     <span>English &amp; Hinglish (हिंदी / English)</span>
                   </div>
                   <motion.p 
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: 0.2 }}
                     className="text-lg text-gray-500 dark:text-neutral-400 font-medium"
                   >
                     {voiceState === 'listening' ? 'Listening... Speak in English or Hinglish' :
                      voiceState === 'speaking' ? 'Speaking...' :
                      voiceState === 'error' ? 'An error occurred' : 'Tap to speak'}
                   </motion.p>
                </div>

                <div className="relative flex items-center justify-center mb-16 h-40 w-40">
                  {/* Glowing Aura */}
                  <AnimatePresence>
                    {(voiceState === 'listening' || voiceState === 'speaking') && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        className="absolute inset-[-40%]"
                      >
                         <div className="absolute inset-0 bg-gradient-to-tr from-rose-400 via-fuchsia-500 to-indigo-500 rounded-full mix-blend-multiply filter blur-2xl opacity-70 animate-pulse" style={{ animationDuration: '3s' }}></div>
                         <div className="absolute inset-0 bg-gradient-to-bl from-amber-300 via-orange-500 to-rose-500 rounded-full mix-blend-multiply filter blur-2xl opacity-70 animate-pulse" style={{ animationDuration: '4s', animationDelay: '1s' }}></div>
                         <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 rounded-full mix-blend-multiply filter blur-2xl opacity-70 animate-pulse" style={{ animationDuration: '3.5s', animationDelay: '2s' }}></div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  
                  <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={toggleVoiceMode} aria-label="End voice session"
                    className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-500 ${
                      voiceState === 'error' ? 'bg-red-500' :
                      'bg-black/90 backdrop-blur-xl border border-white/10'
                    }`}
                  >
                    {voiceState === 'speaking' ? (
                      <div className="flex items-center gap-1.5 h-8">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <motion.div
                            key={i}
                            animate={{ 
                              height: ["20%", "100%", "20%"] 
                            }}
                            transition={{
                              duration: 0.8,
                              repeat: Infinity,
                              ease: "easeInOut",
                              delay: i * 0.1
                            }}
                            className="w-1.5 bg-white dark:bg-neutral-900 rounded-full"
                          />
                        ))}
                      </div>
                    ) : (
                      <AudioLines className={`w-10 h-10 ${voiceState === 'listening' ? 'opacity-100 animate-pulse' : 'opacity-60'}`} />
                    )}
                  </motion.button>
                </div>
                
                <div className="text-center min-h-[120px] w-full max-w-xl px-6">
                   <AnimatePresence mode="wait">
                     <motion.p 
                       key={prompt || 'empty'}
                       initial={{ opacity: 0, y: 10 }}
                       animate={{ opacity: 1, y: 0 }}
                       exit={{ opacity: 0, y: -10 }}
                       className="text-2xl sm:text-3xl text-gray-800 dark:text-neutral-200 font-medium leading-tight tracking-tight"
                     >
                       {prompt || (voiceState === 'listening' ? "..." : "")}
                     </motion.p>
                   </AnimatePresence>
                   
                   <AnimatePresence>
                     {voiceState === 'speaking' && chatHistory.length > 0 && chatHistory[chatHistory.length - 1].role === 'model' && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="mt-6 p-6 bg-white dark:bg-neutral-900/50 rounded-2xl border border-gray-200 dark:border-neutral-800/50 backdrop-blur-sm shadow-sm"
                        >
                          <p className="text-lg text-gray-600 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                            {chatHistory[chatHistory.length - 1].content.replace(/[#*_]/g, '')}
                          </p>
                        </motion.div>
                     )}
                   </AnimatePresence>
                </div>

                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-16"
                >
                  <button 
                    onClick={toggleVoiceMode}
                    className="px-8 py-3.5 bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-200 text-white dark:text-black rounded-full font-semibold transition-all shadow-[0_4px_14px_0_rgba(0,0,0,0.2)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.23)] hover:-translate-y-0.5"
                  >
                    End Voice Mode
                  </button>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

    </div>
  );

}
