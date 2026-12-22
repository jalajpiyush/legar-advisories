import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Folder, Briefcase, Plus, Search, ChevronDown, AlertTriangle,
  Settings2, Wand2, Globe, Building2, 
  ChevronRight, FileText, Activity, Users, Bot, User, Check, Mic, AudioLines, VenetianMask, X, Scale,
  ArrowUpRight, BookOpen, ShieldCheck, Sparkles, Copy, Volume2, VolumeX, Square, RotateCcw, Pencil, Share2, Download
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
import { chatSeed } from '../lib/chatSeed';
import { extractFileText } from '../lib/fileText';
import { exportToPDF, exportToWord } from '../lib/exportUtils';
import { AppPicker, reviewDraft } from '../components/ChatApps';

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

export function Dashboard({ 
  currentChatId, 
  onChatIdChange, 
  user,
  audienceMode: propAudienceMode,
  onAudienceModeChange
}: { 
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

  const getFollowUpSuggestions = (content: string): string[] => {
    const c = content.toLowerCase();
    if (c.includes('138') || c.includes('cheque') || c.includes('dishonor') || c.includes('negotiable')) {
      return [
        "Draft the 15-Day Demand Notice for Cheque Dishonour",
        "Calculate the 30-day limitation deadline under Section 142",
        "What are the interim compensation rules under Section 143A?"
      ];
    }
    if (c.includes('bns') || c.includes('ipc') || c.includes('criminal') || c.includes('fir')) {
      return [
        "What are the bail provisions under BNSS 2023?",
        "How to file a zero-FIR under Section 173 BNSS?",
        "Compare penalties under IPC vs BNS 2023"
      ];
    }
    if (c.includes('agreement') || c.includes('contract') || c.includes('nda') || c.includes('lease')) {
      return [
        "Draft this complete agreement in Document Studio",
        "Add an Indian Arbitration & Dispute Resolution clause",
        "What is the applicable stamp duty and registration requirement?"
      ];
    }
    if (c.includes('divorce') || c.includes('maintenance') || c.includes('marriage')) {
      return [
        "What are the grounds for mutual consent divorce under Sec 13B?",
        "How is maintenance calculated under Section 125 / BNS?",
        "Draft a mutual settlement agreement outline"
      ];
    }
    return [
      "Draft a formal Legal Notice for this scenario",
      "What are the key court precedents from Supreme Court?",
      "What is the statutory limitation period under Limitation Act 1963?"
    ];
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
  
  
  const { isVoiceMode, voiceState, voiceStatus, lastQuestion, lastAnswer, startVoiceMode, stopVoiceMode } = useLiveVoice();
  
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
      let initialContext = "You are a bilingual voice assistant fluent in both English and Hinglish (Hindi-English mix). Address user respectfully as Sir. ";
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
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const sourcesRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newFiles: File[] = [];
      for (let i = 0; i < files.length; i++) {
        newFiles.push(files[i]);
      }
      setUploadedFiles(prev => [...prev, ...newFiles]);
      setSourcesOpen(false);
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
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  }, [prompt]);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => { isLoadingRef.current = isLoading; }, [isLoading]);
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', content: string, citations?: CitationData[] | any[], model?: string, roleName?: string}[]>([]);

  useEffect(() => {
    if (chatHistory.length === 0 && user?.uid) {
      auth.currentUser?.getIdToken().then(token => {
        fetch('/api/suggestions', {
          headers: { 'Authorization': `Bearer ${token || ''}` }
        })
        .then(res => res.json())
        .then(data => {
           if (data && (data.templates || data.precedents)) {
               setKnowledgeSuggestions(data);
           }
        })
        .catch(err => console.error("Failed to load knowledge graph", err));
      }).catch(console.error);
    }
  }, [chatHistory.length, user?.uid]);

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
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
      const item = getHistoryItem(currentChatId);
      if (item && item.messages) {
        setChatHistory(item.messages as any[]);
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

  const handleNewChat = () => {
    setChatHistory([]);
    setCurrentHistoryId(null);
    setPrompt("");
    setUploadedFiles([]);
    setSelectedTags([]);
    setIsDeepResearch(false);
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

    // chatSeed consume: templates/workflows/guidance/vault-attach/command
    // palette ka prompt+files yahan aata hai (mount par bhi, event par bhi).
    const consumeChatSeed = () => {
      const seed = chatSeed.current;
      if (!seed) return;
      chatSeed.current = null;
      if (seed.prompt) setPrompt(seed.prompt);
      if (seed.files && seed.files.length) setUploadedFiles(seed.files);
      setTimeout(() => { textareaRef.current?.focus(); }, 100);
    };
    consumeChatSeed();
    window.addEventListener('chat-seed', consumeChatSeed);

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
      window.removeEventListener('chat-seed', consumeChatSeed);
    };
  }, [onChatIdChange]);

  const [isVaultModalOpen, setIsVaultModalOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  useEffect(() => {
    const toggleApps = () => setAppsOpen(open => !open);
    window.addEventListener('chat-apps', toggleApps);
    return () => window.removeEventListener('chat-apps', toggleApps);
  }, []);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
  }, [chatHistory]);
  const [isKbModalOpen, setIsKbModalOpen] = useState(false);

  const [promptsOpen, setPromptsOpen] = useState(false);
  const promptsRef = useRef<HTMLDivElement>(null);
  
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const customizeRef = useRef<HTMLDivElement>(null);
  
  const [isDeepResearch, setIsDeepResearch] = useState(false);

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const getTagClass = (tag: string) => `flex items-center gap-1.5 text-[12px] font-medium border px-3 py-1.5 rounded-lg shadow-2xs transition-colors cursor-pointer ${selectedTags.includes(tag) ? 'border-neutral-900 dark:border-neutral-200 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700 hover:text-neutral-900 dark:hover:text-neutral-200'}`;
  const getTagSuffix = (tag: string) => <span className="opacity-60 text-[11px] font-mono ml-0.5">{selectedTags.includes(tag) ? '✓' : '+'}</span>;
  const getDropdownSourceClass = (tag: string, additionalClasses: string = "") => `w-full flex items-center px-3 py-2 rounded-lg transition-colors ${selectedTags.includes(tag) ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-semibold' : 'hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-medium'} ${additionalClasses}`;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sourcesRef.current && !sourcesRef.current.contains(event.target as Node)) {
        setSourcesOpen(false);
      }
      if (promptsRef.current && !promptsRef.current.contains(event.target as Node)) {
        setPromptsOpen(false);
      }
      if (customizeRef.current && !customizeRef.current.contains(event.target as Node)) {
        setCustomizeOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAskLegalAdvisories = async (overridePrompt?: string | React.MouseEvent | any) => {
    const isEvent = overridePrompt && typeof overridePrompt === 'object' && 'preventDefault' in overridePrompt;
    const currentPromptText = typeof overridePrompt === 'string' 
      ? overridePrompt 
      : (prompt && prompt.trim() ? prompt : promptRef.current);
    
    if ((!currentPromptText.trim() && uploadedFiles.length === 0) || isLoadingRef.current) return;

    if (isVoiceModeRef.current) {
       console.log("[CHAT] request started for Voice Mode");
    }

    const currentPrompt = currentPromptText || "Please review the attached file(s).";
    const currentFiles = [...uploadedFiles];
    
    setIsLoading(true);

    try {
      const fileParts = await Promise.all(currentFiles.map(async (file) => {
        try {
          const ex = await extractFileText(file);
          return { name: file.name, mimeType: file.type, text: ex.text, images: ex.images };
        } catch (e:any) {
          return { name: file.name, mimeType: file.type, text: `[This file could not be read: ${e?.message || 'unsupported format'}]`, images: [] as string[] };
        }
      }));

      let finalContent = currentPrompt;
      if (currentFiles.length > 0) {
        finalContent += "\n\n" + currentFiles.map(f => `[Attached File: ${f.name}]`).join("\n");
      }
      if (selectedTags.length > 0) {
        finalContent += "\n\n[Selected Sources: " + selectedTags.join(", ") + "]";
      }

      const userMessage = { role: 'user' as const, content: finalContent };
      setChatHistory(prev => [...prev, userMessage]);
      setPrompt("");
      setUploadedFiles([]);

      // Get token with 1.5s timeout so Firebase never hangs the request
      let token: string | undefined = undefined;
      try {
        if (auth.currentUser) {
          token = await Promise.race([
            auth.currentUser.getIdToken(),
            new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 8000))
          ]);
        }
      } catch (e) {
        // Continue even if token retrieval fails
      }

      const controller = new AbortController(); abortRef.current = controller;
      const timeoutId = setTimeout(() => controller.abort(), 120000);

      const res = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          messages: [...chatHistory, userMessage],
          files: fileParts,
          role: chatRole,
          stream: true,
          model: 'gemini-3.1-flash-lite',
          practiceSettings: {
            jurisdiction: localStorage.getItem('legal_advisories_jurisdiction') || 'Supreme Court of India',
            criminalRegime: localStorage.getItem('legal_advisories_criminal_regime') || 'concordance',
            citationStyle: localStorage.getItem('legal_advisories_citation_style') || 'formal'
          }
        })
      });
      clearTimeout(timeoutId);

      let hId = currentHistoryId;
      if (!isIncognito) {
        if (!hId) {
          hId = addHistoryItem(currentPrompt.substring(0, 50) + (currentPrompt.length > 50 ? "..." : ""), "Chat", [...chatHistory, userMessage]);
          setCurrentHistoryId(hId); if (onChatIdChange) onChatIdChange(hId);
        } else {
          updateHistoryItemMessages(hId, [...chatHistory, userMessage]);
        }
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with status ${res.status}`);
      }

      let aiContent = "";
      let modelUsed = res.headers.get('x-model') || (geminiModel === 'auto' ? 'gemini-3.1-flash-lite' : geminiModel);
      let roleName = 'Legal Advisories Counsel';
      const ctype = res.headers.get('content-type') || '';
      if (ctype.includes('text/plain') && res.body) {
        // Streaming: jawab ke tukde aate hi screen par dikhao
        setChatHistory(prev => [...prev, { role: 'model' as const, content: '' }]);
        const reader = res.body.getReader(); const dec = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          aiContent += dec.decode(value, { stream: true });
          const snapshot = aiContent;
          setChatHistory(prev => { const copy = [...prev]; copy[copy.length - 1] = { ...copy[copy.length - 1], content: snapshot }; return copy; });
        }
        if (!aiContent) throw new Error('Jawab khali aaya, dobara try karein.');
        // streaming wala placeholder hatao, neeche poora message citations ke saath lagega
        setChatHistory(prev => prev.slice(0, -1));
      } else {
        const data = await res.json();
        aiContent = data.message?.content || data.reply || "Error parsing response.";
        modelUsed = data.message?.model || modelUsed;
        roleName = data.message?.roleName || roleName;
      }
      
      // Automatic Legal Document detection for split-screen studio
      // CRITICAL: Document Studio only auto-opens when drafting an instrument, not for everyday conversations
      const parsedDoc = parseLegalDocument(aiContent, currentPrompt, chatRole);
      if (parsedDoc.isDraft) {
        setActiveStudioDoc({ title: parsedDoc.title, content: parsedDoc.cleanContent });
        if (window.innerWidth >= 1024) {
          setIsStudioOpen(true);
        }
      }

      // Structured Indian statutory citation extraction
      const extractedCitations = extractCitationsFromContent(aiContent);
      const modelMsg = { 
        role: 'model' as const, 
        content: aiContent, 
        citations: extractedCitations,
        model: modelUsed,
        roleName: roleName
      };

      setChatHistory(prev => {
        const newHistory = [...prev, modelMsg];
        if (!isIncognito) {
          setTimeout(() => { if (hId) updateHistoryItemMessages(hId, newHistory); }, 0);
        }
        return newHistory;
      });
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        setChatHistory(prev => [...prev, { role: 'model' as const, content: '_Stopped. You can edit your question or ask again._' }]);
        return;
      }
      console.error(error);
      const isNetworkError = error.message.includes("Load failed") || error.message.includes("Failed to fetch");
      const errorMsg = { 
        role: 'model' as const, 
        content: isNetworkError 
          ? `**Error:** Failed to connect to the server. The server might be restarting or updating. Please wait a few seconds and try again.\n\nDetails: ${error.message}`
          : `**Error:** Failed to connect to the Legal Advisories backend.\n\nDetails: ${error.message}` 
      };
      setChatHistory(prev => {
        const newHistory = [...prev, errorMsg];
        if (currentHistoryId && !isIncognito) {
          setTimeout(() => updateHistoryItemMessages(currentHistoryId, newHistory), 0);
        }
        return newHistory;
      });
    } finally {
      abortRef.current = null;
      setIsLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };
  
  const firstName = user?.displayName ? user.displayName.split(' ')[0] : 'there';

  return (
    <div 
      ref={containerRef}
      className={`flex flex-1 ${
        isStudioOpen && activeStudioDoc 
          ? 'w-full h-full flex-col lg:flex-row overflow-hidden' 
          : 'flex-col items-center max-w-[1020px] mx-auto h-full w-full overflow-hidden'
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
                    ? 'Private session · Chats will not be saved' 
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
        style={isStudioOpen && activeStudioDoc && typeof window !== 'undefined' && window.innerWidth >= 1024 ? { width: `calc(${splitRatio}% - 4px)` } : undefined}
        className={`flex flex-1 flex-col items-center h-full overflow-y-auto ${
          isStudioOpen && activeStudioDoc 
            ? 'px-4 lg:px-6 pt-20 md:pt-14 pb-6 min-w-0 w-full relative' 
            : 'pt-24 [@media(max-height:500px)]:pt-16 md:pt-16 px-4 md:px-8 w-full pb-6 relative'
        }`}
      >
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-40 flex items-center gap-2">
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

        <button
          id="dashboard-new-chat-btn"
          onClick={handleNewChat}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all border shadow-2xs bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 active:scale-95 cursor-pointer"
          title="Start a new chat (⌘N)"
        >
          <Plus className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
          <span className="hidden sm:inline">New Chat</span>
        </button>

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
            
            if (newState) {
              setChatHistory([]);
              setCurrentHistoryId(null);
              if (onChatIdChange) onChatIdChange(null);
            }
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all border shadow-2xs cursor-pointer ${
            isIncognito 
              ? 'bg-neutral-900 dark:bg-neutral-800 text-white border-neutral-900 dark:border-neutral-700 shadow-md ring-2 ring-neutral-400/20' 
              : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100'
          }`}
          title={isIncognito ? "Incognito mode active. Chat history will not be saved." : "Switch to Incognito mode"}
        >
          <VenetianMask className="w-4 h-4" />
          <span className="hidden sm:inline">Incognito</span>
        </button>
      </div>

      {/* ChatGPT-style Clean Zero-State Greeting */}
      {chatHistory.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center -mt-8 sm:-mt-12 w-full max-w-[800px] text-center px-4 my-auto">
          <div className="w-12 h-12 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center font-serif text-2xl font-bold mb-4 shadow-sm select-none">
            L
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif text-neutral-900 dark:text-neutral-100 tracking-tight font-normal mb-2.5">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm sm:text-base text-neutral-500 dark:text-neutral-400 max-w-lg">
            How can I assist your legal research, drafting, or advisory practice today?
          </p>
        </div>
      )}
      
      {/* ChatGPT-style Conversation Stream */}
      {chatHistory.length > 0 && (
        <div className="w-full max-w-[800px] mb-8 space-y-7">
          {chatHistory.map((msg, idx) => {
            const docInfo = parseLegalDocument(msg.content);
            const citations = (msg.citations && msg.citations.length > 0) 
              ? msg.citations 
              : extractCitationsFromContent(msg.content);

            if (msg.role === 'user') {
              return (
                <div key={idx} className="flex justify-end w-full">
                  <div className="max-w-[85%] sm:max-w-[75%] bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-3xl px-5 py-3.5 text-[15px] sm:text-[16px] leading-relaxed shadow-2xs break-words">
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              );
            }

            // Model / Assistant Response (Seamless ChatGPT layout - no box card!)
            return (
              <div key={idx} className="w-full space-y-3 text-left">
                {/* Header identity */}
                <div className="flex items-center gap-2.5 text-xs text-neutral-500 dark:text-neutral-400 font-medium select-none">
                  <div className="w-6 h-6 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center font-serif font-bold text-[12px] shadow-xs">
                    L
                  </div>
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">Legal Advisories</span>
                  <span className="text-neutral-300 dark:text-neutral-600">·</span>
                  <span className="text-neutral-500 dark:text-neutral-400 capitalize">{chatRole} Counsel</span>
                </div>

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
                        setActiveStudioDoc({ title: docInfo.title, content: docInfo.cleanContent });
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
                          <ReactMarkdown>{textContent}</ReactMarkdown>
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

                {/* Interactive Statutory Citations */}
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
                    <FeedbackButtons message={msg.content} />
                    <button onClick={async()=>{ const data={title:'Legal Advisories',text:msg.content}; if((navigator as any).share){ try{ await (navigator as any).share(data);}catch{} } else { await navigator.clipboard?.writeText(msg.content); } }} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors" title="Share answer"><Share2 className="w-4 h-4" /></button>
                    <button onClick={()=>exportToPDF('Legal Advisories Answer', msg.content, {signature:false})} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors" title="Download PDF"><Download className="w-4 h-4" /></button>
                    <button onClick={()=>exportToWord('Legal Advisories Answer', msg.content)} className="px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 text-xs font-medium transition-colors" title="Download Word">Word</button>
                    {idx === chatHistory.length - 1 && !isLoading && (<>
                      <button onClick={()=>{ const lastUser=[...chatHistory].reverse().find(m=>m.role==='user'); if(lastUser) handleAskLegalAdvisories(lastUser.content.replace(/\[Attached File:[^\]]+\]/g,'').trim()); }} className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 text-xs font-medium transition-colors" title="Regenerate answer"><RotateCcw className="w-3.5 h-3.5" /> Regenerate</button>
                      <button onClick={()=>{ const lastUser=[...chatHistory].reverse().find(m=>m.role==='user'); if(lastUser) setPrompt(lastUser.content.replace(/\[Attached File:[^\]]+\]/g,'').trim()); }} className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 text-xs font-medium transition-colors" title="Edit your question"><Pencil className="w-3.5 h-3.5" /> Edit question</button>
                    </>)}

                    {/* Studio View button */}
                    {docInfo.isLegalDoc && (
                      <button
                        onClick={() => {
                          setActiveStudioDoc({ title: docInfo.title, content: docInfo.cleanContent });
                          setIsStudioOpen(true);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>Studio View</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {docInfo.isLegalDoc && (
                    <ExportMenu title={docInfo.title} content={docInfo.cleanContent} />
                  )}
                </div>

                {/* 2-Way Conversational Follow-up Chips (Only on the latest assistant message) */}
                {idx === chatHistory.length - 1 && (
                  <div className="pt-3 space-y-1.5">
                    <div className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                      Suggested Next Steps
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {getFollowUpSuggestions(msg.content).map((suggestion, sIdx) => (
                        <button
                          key={sIdx}
                          onClick={() => handleAskLegalAdvisories(suggestion)}
                          className="text-xs px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-blue-500 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-all text-neutral-700 dark:text-neutral-300 shadow-2xs hover:shadow-xs cursor-pointer text-left"
                        >
                          💬 {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div ref={messagesEndRef} />

          {/* ChatGPT-style Loading State */}
          {isLoading && (
            <div className="w-full space-y-3 text-left">
              <div className="flex items-center gap-2.5 text-xs text-neutral-500 dark:text-neutral-400 font-medium select-none">
                <div className="w-6 h-6 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center font-serif font-bold text-[12px] shadow-xs">
                  L
                </div>
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">Legal Advisories</span>
                <span className="text-neutral-300 dark:text-neutral-600">·</span>
                <span className="text-neutral-500 dark:text-neutral-400">Thinking...</span><button onClick={()=>abortRef.current?.abort()} className="ml-2 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black text-white text-xs font-medium"><Square className="w-3 h-3" /> Stop</button>
              </div>
              <div className="flex items-center gap-1.5 py-1">
                <div className="w-2.5 h-2.5 bg-neutral-400 dark:bg-neutral-500 rounded-full animate-bounce"></div>
                <div className="w-2.5 h-2.5 bg-neutral-400 dark:bg-neutral-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                <div className="w-2.5 h-2.5 bg-neutral-400 dark:bg-neutral-500 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Prompt Container */}
      <div className="w-full max-w-[800px] mt-auto shrink-0">
        {/* Top actions */}
        {chatHistory.length === 0 && (
          <div className="flex items-center justify-center gap-4 md:gap-6 mb-3 px-1 text-[13px] md:text-[14px] font-semibold text-gray-900 dark:text-neutral-100 w-full">
            <div className="relative group shrink-0 snap-start">
              <button className="flex items-center gap-2 hover:text-gray-600 dark:text-neutral-400 transition-colors">
                <Folder className="w-[18px] h-[18px] opacity-80" /> Choose project
                <ChevronDown className="w-4 h-4 ml-1 opacity-50" />
              </button>
              <div className="absolute left-0 mt-2 w-56 bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-gray-100 dark:border-neutral-800 py-1.5 z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <div className="px-3 py-2 text-xs font-semibold text-gray-400 dark:text-neutral-500 uppercase tracking-wider">Recent Projects</div>
                <div className="px-4 py-2 text-[13px] text-gray-500 dark:text-neutral-400 italic">No recent projects</div>
                <div className="h-px bg-gray-100 dark:bg-neutral-800 my-1"></div>
                <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: { page: 'vault' } }))} className="w-full text-left px-4 py-2 text-[14px] font-medium text-blue-600 hover:bg-blue-50 transition-colors">+ Create New Project</button>
              </div>
            </div>
            
            <div className="relative group shrink-0 snap-start">
              <button className="flex items-center gap-2 hover:text-gray-600 dark:text-neutral-400 transition-colors">
                <Briefcase className="w-[18px] h-[18px] opacity-80" /> Set client matter
                <ChevronDown className="w-4 h-4 ml-1 opacity-50" />
              </button>
              <div className="absolute left-0 mt-2 w-56 bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-gray-100 dark:border-neutral-800 py-1.5 z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <div className="px-3 py-2 text-xs font-semibold text-gray-400 dark:text-neutral-500 uppercase tracking-wider">Active Matters</div>
                <div className="px-4 py-2 text-[13px] text-gray-500 dark:text-neutral-400 italic">No active matters</div>
                <div className="h-px bg-gray-100 dark:bg-neutral-800 my-1"></div>
                <button onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: { page: 'cases' } }))} className="w-full text-left px-4 py-2 text-[14px] font-medium text-blue-600 hover:bg-blue-50 transition-colors">View All Matters</button>
              </div>
            </div>
          </div>
        )}

        {/* Input area */}
        <div className="bg-[#f9f9fa] dark:bg-neutral-950 border border-gray-200 dark:border-neutral-800/80 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col relative focus-within:ring-2 focus-within:ring-gray-200 dark:ring-neutral-800 dark:focus-within:ring-neutral-700 transition-all shadow-[0_2px_12px_rgb(0,0,0,0.02)]">
          {appsOpen && (
            <AppPicker
              query=""
              active={-1}
              close={() => setAppsOpen(false)}
              choose={(id) => {
                setAppsOpen(false);
                const lastReply = [...chatHistory].reverse().find(m => m.role === 'model')?.content || '';
                const content = lastReply || prompt;
                const title = (content.split("\n").find(line => line.trim()) || 'Legal Advisories chat').replace(/[#*_]/g, '').trim().slice(0, 80);
                reviewDraft(id, title, content);
              }}
            />
          )}
          {uploadedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {uploadedFiles.map((file, index) => (
                <div key={index} className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-neutral-900 text-gray-700 dark:text-neutral-300 border border-gray-200 dark:border-neutral-800 shadow-sm rounded-lg text-[13px] font-medium">
                  <FileText className="w-4 h-4 text-blue-500" />
                  <span className="truncate max-w-[150px]">{file.name}</span>
                  <button onClick={() => removeFile(index)} className="hover:bg-gray-100 dark:bg-neutral-800 p-0.5 rounded-md ml-1 text-gray-400 dark:text-neutral-500 hover:text-gray-600 dark:text-neutral-400 transition-colors">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
          <textarea 
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleAskLegalAdvisories();
              }
            }}
            placeholder="Ask Legal Advisories anything..."
            className="w-full bg-transparent resize-none outline-none text-gray-800 dark:text-neutral-200 placeholder:text-gray-400 dark:text-neutral-500 dark:placeholder:text-neutral-500 dark:text-neutral-500 text-[15px] sm:text-[16px] leading-relaxed font-medium overflow-y-auto"
            style={{ minHeight: '24px', maxHeight: '200px' }}
            disabled={isLoading}
            rows={1}
          />
          
          <div className="flex items-end sm:items-center justify-between w-full mt-2 pt-1">
            {/* Left side tools */}
            <div className="flex items-center gap-1 sm:gap-2 text-gray-500 dark:text-neutral-400">
              <div className="relative shrink-0" ref={sourcesRef}>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="w-0 h-0 opacity-0 absolute overflow-hidden pointer-events-none" 
                  multiple 
                  onChange={handleFileUpload} 
                />
                <button 
                  onClick={() => setSourcesOpen(!sourcesOpen)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200 dark:bg-neutral-700/60 dark:hover:bg-neutral-700/60 text-gray-700 dark:text-neutral-300 transition-colors"
                  title="Add files"
                >
                  <Plus className="w-5 h-5" />
                </button>

                {/* Sources Dropdown */}
                {sourcesOpen && (
                  <div className="absolute bottom-full left-0 mb-2 w-[280px] bg-white dark:bg-neutral-900 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 dark:border-neutral-800 py-2 z-50 text-[14px] max-h-[60vh] overflow-y-auto">
                    <div className="px-1 py-1 border-b border-gray-100 dark:border-neutral-800 mb-1">
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 dark:bg-neutral-800 rounded-lg text-gray-800 dark:text-neutral-200 font-medium"
                      >
                        <Plus className="w-[18px] h-[18px] text-gray-500 dark:text-neutral-400" /> Upload files
                      </button>
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleTag('iManage'); }} className={getDropdownSourceClass('iManage', 'justify-between')}>
                        <div className="flex items-center gap-3">
                          <div className="w-[18px] h-[18px] bg-blue-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold">m</div>
                          Add from iManage
                        </div>
                        {selectedTags.includes('iManage') && <Check className="w-4 h-4 text-gray-900 dark:text-neutral-100" />}
                      </button>
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsVaultModalOpen(true); setSourcesOpen(false); }} className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 dark:bg-neutral-800 rounded-lg text-gray-800 dark:text-neutral-200 font-medium transition-colors">
                        <div className="flex items-center gap-3"><Folder className="w-[18px] h-[18px] text-gray-500 dark:text-neutral-400" /> Add from Vault project</div>
                        <ChevronRight className="w-[18px] h-[18px] text-gray-400 dark:text-neutral-500" />
                      </button>
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsKbModalOpen(true); setSourcesOpen(false); }} className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 dark:bg-neutral-800 rounded-lg text-gray-800 dark:text-neutral-200 font-medium transition-colors">
                        <div className="flex items-center gap-3"><FileText className="w-[18px] h-[18px] text-gray-500 dark:text-neutral-400" /> Add from Knowledge base</div>
                        <ChevronRight className="w-[18px] h-[18px] text-gray-400 dark:text-neutral-500" />
                      </button>
                    </div>
                    <div className="px-4 py-2 text-[12px] font-semibold text-gray-500 dark:text-neutral-400 mb-0.5">Sources</div>
                    <div className="px-1">
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleTag('Legal Advisories'); }} className={getDropdownSourceClass('Legal Advisories', 'justify-between')}>
                        <div className="flex items-center gap-3">
                          <div className="w-[18px] h-[18px] bg-red-600 rounded-full flex items-center justify-center"><div className="w-2 h-2 bg-white dark:bg-neutral-900 rounded-full"></div></div>
                          Legal Advisories
                        </div>
                        {selectedTags.includes('Legal Advisories') && <Check className="w-4 h-4 text-gray-900 dark:text-neutral-100" />}
                      </button>
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleTag('Web search'); }} className={getDropdownSourceClass('Web search', 'justify-between')}>
                        <div className="flex items-center gap-3">
                          <Globe className="w-[18px] h-[18px] text-blue-500" /> Web search
                        </div>
                        {selectedTags.includes('Web search') && <Check className="w-4 h-4 text-gray-900 dark:text-neutral-100" />}
                      </button>
                      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleTag('EDGAR'); }} className={getDropdownSourceClass('EDGAR', 'justify-between')}>
                        <div className="flex items-center gap-3">
                          <Building2 className="w-[18px] h-[18px] text-gray-500 dark:text-neutral-400" /> EDGAR
                        </div>
                        {selectedTags.includes('EDGAR') && <Check className="w-4 h-4 text-gray-900 dark:text-neutral-100" />}
                      </button>
                    </div>

                    <div className="sm:hidden px-1 border-t border-gray-100 dark:border-neutral-800 mt-1 pt-1">
                      <div className="px-4 py-2 text-[12px] font-semibold text-gray-500 dark:text-neutral-400 mb-0.5">Actions</div>
                      {chatHistory.length === 0 && (
                        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsDeepResearch(!isDeepResearch); setSourcesOpen(false); }} className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 dark:bg-neutral-800 rounded-lg text-gray-800 dark:text-neutral-200 font-medium transition-colors">
                          <div className="flex items-center gap-3"><Activity className={`w-[18px] h-[18px] ${isDeepResearch ? 'text-blue-600' : 'text-gray-500 dark:text-neutral-400'}`} /> <span className={isDeepResearch ? 'text-blue-600' : ''}>Deep research</span></div>
                          {isDeepResearch && <Check className="w-[18px] h-[18px] text-blue-600" />}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>


            </div>

            {/* Right side tools */}
            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <button 
                type="button" 
                onClick={toggleRecording}
                className={`w-8 h-8 sm:w-9 sm:h-9 ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'hover:bg-gray-200 dark:bg-neutral-700/60 dark:hover:bg-neutral-700/60 text-gray-700 dark:text-neutral-300'} rounded-full flex items-center justify-center transition-colors`}
                title="Voice dictate"
              >
                <Mic className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>
              <button 
                type="button" 
                onClick={toggleVoiceMode}
                className={`w-8 h-8 sm:w-9 sm:h-9 ${isVoiceMode ? 'bg-gradient-to-br from-red-500 via-yellow-400 to-green-500 animate-pulse shadow-lg' : 'hover:bg-gray-200 dark:bg-neutral-700/60 dark:hover:bg-neutral-700/60 text-gray-700 dark:text-neutral-300'} rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95`}
                title="Voice assistant mode"
              >
                <AudioLines className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${isVoiceMode ? 'text-white' : ''}`} />
              </button>
              <button 
                onClick={handleAskLegalAdvisories}
                disabled={isLoading || (!prompt.trim() && uploadedFiles.length === 0)}
                className="flex items-center justify-center gap-1 bg-black dark:bg-white text-white dark:text-black px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[13px] font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-all shadow-[0_2px_8px_rgba(0,0,0,0.12)] hover:shadow-md hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.98] disabled:opacity-50 ml-1"
              >
                {isLoading ? (
                  <div className="relative w-4 h-4 flex items-center justify-center shrink-0">
                    <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-yellow-400 to-green-500 rounded-full animate-spin"></div>
                    <div className="absolute w-2 h-2 bg-white dark:bg-neutral-900/80 rounded-full blur-[1px]"></div>
                  </div>
                ) : (
                  <div className="relative w-4 h-4 flex items-center justify-center shrink-0">
                    <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-yellow-400 to-green-500 rounded-full animate-ping opacity-30"></div>
                    <div className="absolute w-3 h-3 bg-gradient-to-br from-red-500 via-yellow-400 to-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(234,179,8,0.6)]"></div>
                    <div className="absolute w-2 h-2 bg-white dark:bg-neutral-900/80 rounded-full blur-[1px]"></div>
                  </div>
                )}
                <span className="hidden sm:inline">Ask</span>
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
        {/* Selected Sources Segmented Controls */}
        {chatHistory.length === 0 && (
          <>
            <div className="hidden sm:flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mt-4 sm:mt-5 text-[11px] sm:text-[12px]">
              <button type="button" onClick={(e) => { e.preventDefault(); toggleTag('iManage'); }} className={getTagClass('iManage')}>
                <div className="w-3.5 h-3.5 bg-blue-600 rounded-sm flex items-center justify-center text-[9px] text-white font-bold">m</div>
                iManage {getTagSuffix('iManage')}
              </button>
              <button type="button" onClick={(e) => { e.preventDefault(); toggleTag('Legal Advisories'); }} className={getTagClass('Legal Advisories')}>
                <div className="w-3.5 h-3.5 bg-red-600 rounded-sm flex items-center justify-center"><div className="w-1.5 h-1.5 bg-white dark:bg-neutral-900 rounded-full"></div></div>
                Legal Advisories {getTagSuffix('Legal Advisories')}
              </button>
              <button type="button" onClick={(e) => { e.preventDefault(); toggleTag('Web search'); }} className={getTagClass('Web search')}>
                <Globe className="w-3.5 h-3.5 text-blue-500" />
                Web search {getTagSuffix('Web search')}
              </button>
              <button type="button" onClick={(e) => { e.preventDefault(); toggleTag('EDGAR'); }} className={getTagClass('EDGAR')}>
                <Building2 className="w-3.5 h-3.5 text-gray-500 dark:text-neutral-400" />
                EDGAR {getTagSuffix('EDGAR')}
              </button>
              {selectedTags.filter(t => t.startsWith('Vault project:')).map(t => (
                <button key={t} onClick={() => toggleTag(t)} className={getTagClass(t)}>
                  <Folder className="w-3.5 h-3.5 text-gray-500 dark:text-neutral-400" />
                  {t.replace('Vault project: ', '')} {getTagSuffix(t)}
                </button>
              ))}
              {selectedTags.filter(t => t.startsWith('Knowledge base:')).map(t => (
                <button key={t} onClick={() => toggleTag(t)} className={getTagClass(t)}>
                  <FileText className="w-3.5 h-3.5 text-gray-500 dark:text-neutral-400" />
                  {t.replace('Knowledge base: ', '')} {getTagSuffix(t)}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Empty placeholder to keep chat input at bottom when history is empty */}
        {chatHistory.length === 0 && (
          <div className="flex-1" />
        )}

        {/* Vault Modal */}
        {isVaultModalOpen && (
          <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-[100]">
            <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-xl w-[min(400px,calc(100vw-2rem))] overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-gray-800 dark:text-neutral-200">Select Vault Project</h3>
                <button onClick={() => setIsVaultModalOpen(false)} className="text-gray-400 dark:text-neutral-500 hover:text-gray-600 dark:text-neutral-400">
                  <Plus className="w-5 h-5 rotate-45" />
                </button>
              </div>
              <div className="p-2 max-h-[300px] overflow-y-auto">
                {['Project Alpha (M&A)', 'Project Horizon (IP)', 'Project Phoenix (Litigation)', 'Project Titan (Compliance)'].map(proj => (
                  <button 
                    key={proj}
                    onClick={() => { 
                      if (!selectedTags.includes(`Vault project: ${proj}`)) {
                        setSelectedTags(prev => [...prev, `Vault project: ${proj}`]);
                      }
                      setIsVaultModalOpen(false); 
                    }}
                    className="w-full flex items-center justify-between text-left px-3 py-2.5 hover:bg-gray-50 dark:bg-neutral-800 rounded-lg text-gray-700 dark:text-neutral-300 font-medium transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Folder className="w-[18px] h-[18px] text-gray-400 dark:text-neutral-500" />
                      {proj}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Knowledge Base Modal */}
        {isKbModalOpen && (
          <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-[100]">
            <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-xl w-[min(400px,calc(100vw-2rem))] overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-gray-800 dark:text-neutral-200">Select Knowledge Base</h3>
                <button onClick={() => setIsKbModalOpen(false)} className="text-gray-400 dark:text-neutral-500 hover:text-gray-600 dark:text-neutral-400">
                  <Plus className="w-5 h-5 rotate-45" />
                </button>
              </div>
              <div className="p-2 max-h-[300px] overflow-y-auto">
                {['Contracts Playbook', 'Employment Law Guidelines', 'Tax Regulations 2024', 'Corporate Governance Memos'].map(kb => (
                  <button 
                    key={kb}
                    onClick={() => { 
                      if (!selectedTags.includes(`Knowledge base: ${kb}`)) {
                        setSelectedTags(prev => [...prev, `Knowledge base: ${kb}`]);
                      }
                      setIsKbModalOpen(false); 
                    }}
                    className="w-full flex items-center justify-between text-left px-3 py-2.5 hover:bg-gray-50 dark:bg-neutral-800 rounded-lg text-gray-700 dark:text-neutral-300 font-medium transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-[18px] h-[18px] text-gray-400 dark:text-neutral-500" />
                      {kb}
                    </div>
                  </button>
                ))}
              </div>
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
          style={typeof window !== 'undefined' && window.innerWidth >= 1024 ? { width: `calc(${100 - splitRatio}% - 4px)` } : undefined}
          className="fixed inset-0 z-40 lg:relative lg:inset-auto w-full h-full shrink-0 border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
        >
          <DocumentStudioPanel
            document={activeStudioDoc}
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
                     {voiceStatus || (voiceState === 'listening' ? 'Listening... Speak in English or Hinglish' :
                      voiceState === 'speaking' ? 'Speaking...' :
                      voiceState === 'error' ? 'An error occurred' : 'Tap to speak')}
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
                    onClick={toggleVoiceMode}
                    aria-label="Stop voice assistant"
                    title="Tap to stop"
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
                       key={lastQuestion || prompt || 'empty'}
                       initial={{ opacity: 0, y: 10 }}
                       animate={{ opacity: 1, y: 0 }}
                       exit={{ opacity: 0, y: -10 }}
                       className="text-2xl sm:text-3xl text-gray-800 dark:text-neutral-200 font-medium leading-tight tracking-tight"
                     >
                       {lastQuestion || prompt || (voiceState === 'listening' ? "..." : "")}
                     </motion.p>
                   </AnimatePresence>
                   
                   <AnimatePresence>
                     {(lastAnswer || (voiceState === 'speaking' && chatHistory.length > 0 && chatHistory[chatHistory.length - 1].role === 'model')) && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="mt-6 p-6 bg-white dark:bg-neutral-900/50 rounded-2xl border border-gray-200 dark:border-neutral-800/50 backdrop-blur-sm shadow-sm"
                        >
                          <p className="text-lg text-gray-600 dark:text-neutral-400 leading-relaxed max-h-48 overflow-y-auto">
                            {(lastAnswer || chatHistory[chatHistory.length - 1]?.content || '').replace(/[#*_]/g, '')}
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