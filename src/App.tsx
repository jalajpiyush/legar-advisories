import {LegalUpdates,LegalUpdateBell} from "./pages/LegalUpdates"
import {Tasker,TaskBell} from "./pages/Tasker"
import {Practice,pages} from "./pages/Practice"
import "./pages/chat.css"
import "./pages/workspace-polish.css"
import "./pages/simple-chat.css"

import {DeadlineWatch} from './pages/DeadlineDesk'
import {Search as SearchIcon} from 'lucide-react'
import {getHistoryItem,setHistoryScope} from "./lib/history";
import {getActiveWorkspace} from "./lib/workspaces";
import {WorkspaceFiles} from "./pages/WorkspaceFiles";
import {DeadlineDesk} from "./pages/DeadlineDesk";
import "./pages/desk.css";
import {Blocks as BlocksIcon} from "lucide-react";
import {History as ChatClock} from "lucide-react";
import React, { useState } from 'react';
import { Sidebar, PageId } from './components/Sidebar';

import {PublicFrame} from "./pages/SiteMenu";
import {resource} from "./pages/Resources";
import { Landing } from './pages/Landing';


import { ContactSales } from './pages/ContactSales';
import { Terms, Privacy, Disclaimer } from './pages/LegalPages';
import { CookieBanner } from './components/Footer';

import { updatePageSEO } from './lib/seo';
import { startAnalytics, auth, logout, onAuthStateChanged, User } from './lib/auth';
import { Menu, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from "motion/react";
import Hammer from 'hammerjs';
import { CommandPalette } from './components/CommandPalette';
import { ErrorBoundary } from './components/ErrorBoundary';

import {Integrations,IntegrationDialog} from './pages/Integrations'
const DocumentDesk = React.lazy(async()=>({default:(await import('./pages/DocumentDesk')).DocumentDesk}));
const Cases = React.lazy(async()=>({default:(await import('./pages/Cases')).Cases}));
const LegalResearch = React.lazy(async()=>({default:(await import('./pages/LegalResearch')).LegalResearch}));
const Generator = React.lazy(async()=>({default:(await import('./pages/Generator')).Generator}));
const Dashboard = React.lazy(async()=>({default:(await import('./pages/Dashboard')).Dashboard}));
const Billing = React.lazy(async()=>({default:(await import('./pages/Billing')).Billing}));
const DocumentAnalysis = React.lazy(async()=>({default:(await import('./pages/DocumentAnalysis')).DocumentAnalysis}));
const History = React.lazy(async()=>({default:(await import('./pages/History')).History}));
const Workflows = React.lazy(async()=>({default:(await import('./pages/Workflows')).Workflows}));
const Guidance = React.lazy(async()=>({default:(await import('./pages/Guidance')).Guidance}));
const Help = React.lazy(async()=>({default:(await import('./pages/Help')).Help}));
const Create = React.lazy(async()=>({default:(await import('./pages/Create')).Create}));
const SharedThreads = React.lazy(async()=>({default:(await import('./pages/SharedThreads')).SharedThreads}));
const Tips = React.lazy(async()=>({default:(await import('./pages/Tips')).Tips}));
const Options = React.lazy(async()=>({default:(await import('./pages/Options')).Options}));

const Admin=React.lazy(async()=>({default:(await import('./pages/Admin')).Admin}))
const workspaceRoutes = new Set([...Object.keys(pages),"legal-updates","tasker","workflowtemplates","admin","desk" ,"vault","vault-statements","vault-delta","vault-supply","library","history","shared-threads","workflows","guidance","knowledge","help","compliance","cases","create","generator","tips","options"]);
export default function App() {
 const [draft,setDraft]=useState<{title:string,content:string,tool?:number;when?:string}|undefined>(undefined)

  const [currentPage, _setCurrentPage] = useState<PageId | "landing" | "contact-sales" | "terms" | "privacy" | "disclaimer" | "not-found">(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
      if(path.startsWith("workspace/")&&workspaceRoutes.has(path.slice(10)))return path.slice(10) as PageId;
      if(path==="integrations") return "integrations";
      if (resource || !path) return "landing";
      if (path === "terms" || path === "terms-of-service") return "terms";
      if (path === "privacy" || path === "privacy-policy") return "privacy";
      if (path === "disclaimer" || path === "legal-disclaimer") return "disclaimer";
      if (path === "contact" || path === "contact-sales") return "contact-sales";
      if (path === "pricing" || path === "billing") return "billing";
      if (path === "legal-research" || path === "research") return "research";
      if (path === "document-analysis") return "document-analysis";
      if (path === "compliance") return "compliance";
      if (path === "generator") return "generator";
      if (path === "dashboard") return "dashboard";
      if (["login","signup","dpa","cookies","status","legal-updates"].includes(path)) return "landing";
      if (path) return "not-found";
    }
    return (localStorage.getItem("currentPage") as any) || "landing";
  });

  const pageHistoryRef = React.useRef<string[]>([
    (localStorage.getItem("currentPage") as any) || "landing"
  ]);
  const historyIndexRef = React.useRef(0);
  const currentPageRef = React.useRef(currentPage);
  currentPageRef.current = currentPage;

  const setCurrentPage = React.useCallback((page: any) => {
    let newPage = typeof page === 'function' ? page(currentPageRef.current) : page;
    if (newPage !== currentPageRef.current) {
       const newHistory = pageHistoryRef.current.slice(0, historyIndexRef.current + 1);
       newHistory.push(newPage);
       pageHistoryRef.current = newHistory;
       historyIndexRef.current = newHistory.length - 1;
       _setCurrentPage(newPage);
    }
  }, []);

  const navigateBack = React.useCallback(() => {
    if (historyIndexRef.current > 0) {
      historyIndexRef.current -= 1;
      _setCurrentPage(pageHistoryRef.current[historyIndexRef.current] as any);
    }
  }, []);

  const navigateForward = React.useCallback(() => {
    if (historyIndexRef.current < pageHistoryRef.current.length - 1) {
      historyIndexRef.current += 1;
      _setCurrentPage(pageHistoryRef.current[historyIndexRef.current] as any);
    }
  }, []);

  const [,refreshTitle]=useState(0);
  React.useEffect(()=>{
    const refresh=()=>refreshTitle(n=>n+1);
    window.addEventListener("history-updated",refresh);
    return ()=>window.removeEventListener("history-updated",refresh);
  },[]);
  const [caseTarget,targetCase]=useState<string>()
  const [currentChatId, setCurrentChatId] = useState<string | null>(() => localStorage.getItem("currentChatId"));

  React.useEffect(() => {
    document.body.dataset.page=currentPage
    window.scrollTo(0,0)
    if(currentPage!=="integrations")setDraft(undefined)
    if(!resource)updatePageSEO(currentPage);else document.title=resource[0]+" – Legal Advisories";
    if (currentPage !== "integrations" && currentPage !== "landing" && currentPage !== "contact-sales" && currentPage !== "terms" && currentPage !== "privacy" && currentPage !== "disclaimer") {
      localStorage.setItem("currentPage", currentPage);
    }

    if (typeof window !== "undefined") {
      const publicPathMap: Record<string, string> = {
        dashboard:"/dashboard", landing: "/", integrations:"/integrations",
        "contact-sales": "/contact",
        terms: "/terms",
        privacy: "/privacy-policy",
        disclaimer: "/disclaimer",
        research: "/legal-research",
        "document-analysis": "/document-analysis",
        billing: "/pricing",
      };
      const targetPath = resource && currentPage==="landing"?undefined:workspaceRoutes.has(currentPage)?"/workspace/"+currentPage:publicPathMap[currentPage];
      if (!targetPath && window.location.pathname==="/integrations")window.history.replaceState({}, "", "/dashboard");
      if (targetPath && window.location.pathname !== targetPath) {
        window.history.replaceState({ page: currentPage }, "", targetPath);
      }
    }
  }, [currentPage]);

  const [chatBar,mountBar]=useState<HTMLDivElement|null>(null)
  const [compareMode,setCompareMode]=useState(false)
  const [deskQuery,setDeskQuery]=useState("")
  const [isSidebarOpen, setIsSidebarOpen] = useState(typeof window !== 'undefined' ? window.innerWidth >= 768 : true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [workspace,setWorkspace]=useState(()=>getActiveWorkspace().id);
  React.useEffect(()=>{
    const update=()=>{setHistoryScope(currentUser?.uid,getActiveWorkspace().id);setWorkspace(getActiveWorkspace().id);setCurrentChatId(null)};
    window.addEventListener("workspace-changed",update);
    return ()=>window.removeEventListener("workspace-changed",update);
  },[currentUser]);

  React.useEffect(()=>{
    const media=matchMedia("(min-width:768px)");
    const update=()=>setIsSidebarOpen(media.matches);
    media.addEventListener("change",update);
    return ()=>media.removeEventListener("change",update);
  },[]);
  const [userUpdateTrigger, setUserUpdateTrigger] = useState(0);
  const [audienceMode, setAudienceMode] = useState<"user" | "lawyer">(() => {
    return (localStorage.getItem("legal_advisories_audience_mode") as "user" | "lawyer") || "user";
  });

  const handleAudienceModeChange = (mode: "user" | "lawyer") => {
    setAudienceMode(mode);
    localStorage.setItem("legal_advisories_audience_mode", mode);
    void import("./lib/cloudStore").then(m=>m.pushSettingsToCloud()).catch(()=>{});
    window.dispatchEvent(new CustomEvent("audience-mode-changed", { detail: mode }));
  };

  React.useEffect(() => {
    const handleAudienceEvent = (e: any) => {
      if (e.detail && (e.detail === "user" || e.detail === "lawyer")) {
        setAudienceMode(e.detail);
      }
    };
    window.addEventListener("audience-mode-changed", handleAudienceEvent);
    return () => window.removeEventListener("audience-mode-changed", handleAudienceEvent);
  }, []);

  const [is3DMode, setIs3DMode] = useState(false);
  const mainRef = React.useRef<HTMLElement>(null);
  const [swipeIndicator, setSwipeIndicator] = useState<'left' | 'right' | null>(null);
  const indicatorTimeoutRef = React.useRef<any>(null);

  const triggerIndicator = React.useCallback((direction: 'left' | 'right') => {
    setSwipeIndicator(direction);
    if (indicatorTimeoutRef.current) clearTimeout(indicatorTimeoutRef.current);
    indicatorTimeoutRef.current = setTimeout(() => setSwipeIndicator(null), 600);
  }, []);

  React.useEffect(() => {
    if (mainRef.current && currentPage !== 'landing' && currentPage !== 'contact-sales') {
      const mc = new Hammer(mainRef.current);
      mc.get('swipe').set({ direction: Hammer.DIRECTION_ALL });
      
      const swipe3 = new Hammer.Swipe({ event: 'swipe3', pointers: 3, direction: Hammer.DIRECTION_HORIZONTAL });
      mc.add(swipe3);

      mc.on('swipeup', () => {
        setIs3DMode(true);
        setTimeout(() => setIs3DMode(false), 800);
      });
      
      mc.on('swipedown', () => {
        setIs3DMode(false);
      });

      mc.on('swiperight', () => {
        setIsSidebarOpen(true);
        triggerIndicator('right');
      });
      
      mc.on('swipeleft', () => {
        setIsSidebarOpen(false);
        triggerIndicator('left');
      });

      mc.on('swipe3right', () => {
        navigateBack();
        triggerIndicator('right');
      });

      mc.on('swipe3left', () => {
        navigateForward();
        triggerIndicator('left');
      });

      return () => {
        mc.destroy();
      };
    }
  }, [currentPage, navigateBack, navigateForward, triggerIndicator]);

  React.useEffect(() => {
    if (currentChatId) {
      localStorage.setItem("currentChatId", currentChatId);
    } else {
      localStorage.removeItem("currentChatId");
    }
  }, [currentChatId]);

  React.useEffect(() => {
    const handleStartNewChat = () => {
      setCurrentChatId(null);
      setCurrentPage("dashboard");
    };
    window.addEventListener('start-new-chat', handleStartNewChat);
    return () => window.removeEventListener('start-new-chat', handleStartNewChat);
  }, [setCurrentPage]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey || e.altKey) && (e.key === 'n' || e.key === 'N')) {
        const activeTag = document.activeElement?.tagName?.toLowerCase();
        if (e.altKey || (activeTag !== 'input' && activeTag !== 'textarea')) {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('start-new-chat'));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);


  React.useEffect(() => {
    const handleNavigate = (e: any) => {
      const page = typeof e.detail === "string" ? e.detail : e.detail.page;
      setCompareMode(!!e.detail?.compare);setDeskQuery("");targetCase(e.detail?.caseId);if(e.detail?.fresh)setCurrentChatId(null);
      if(page==="integrations" && e.detail.draft){setDraft(e.detail.draft);return}
      if (page === 'appearance') {
        localStorage.setItem("legal_advisories_settings_tab", "appearance");
        setCurrentPage("options");
      } else {
        setCurrentPage(page);
      }
    };
    window.addEventListener('navigate', handleNavigate);
    
    // Initialize theme
    const applySavedTheme = () => {
      const theme = localStorage.getItem("legal_advisories_theme") || "Dark";
      if (theme === "Dark") {
        document.documentElement.classList.add("dark");
      } else if (theme === "Light") {
        document.documentElement.classList.remove("dark");
      } else {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
    };
    applySavedTheme();

    const handleThemeChanged = (e: any) => {
      const newTheme = e.detail;
      if (newTheme === "Dark") {
        document.documentElement.classList.add("dark");
      } else if (newTheme === "Light") {
        document.documentElement.classList.remove("dark");
      } else {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
    };
    window.addEventListener('theme-changed', handleThemeChanged);
    
    // Listen for OS theme changes if System / System Default
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      const currentTheme = localStorage.getItem("legal_advisories_theme");
      if (currentTheme === "System" || currentTheme === "System Default") {
        if (e.matches) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    
    return () => {
      window.removeEventListener('navigate', handleNavigate);
      window.removeEventListener('theme-changed', handleThemeChanged);
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setHistoryScope(user?.uid,getActiveWorkspace().id);
      setCurrentUser(user);
      if(!user&&currentPage==="admin"){location.replace("/login?next=admin");return}
      if (user && currentPage === "landing"  && !resource && !location.hash) {
        setCurrentPage("dashboard");
      } else if (!user && currentPage !== "integrations" && currentPage !== "landing" && currentPage !== "contact-sales" && currentPage !== "terms" && currentPage !== "privacy" && currentPage !== "disclaimer") {
        setCurrentPage("landing");
      }
    });
    return () => unsubscribe();
  }, [currentPage]);

  // Login par account settings + workspaces pull karo (cloudStore taiyaar tha
  // par App kabhi bulata hi nahi tha, isliye settings doosre device par
  // wapas nahi aati thi). Pull ke baad ownership claim hota hai.
  const cloudPulledFor = React.useRef("");
  React.useEffect(()=>{
    const uid = currentUser?.uid;
    if(!uid || cloudPulledFor.current===uid) return;
    cloudPulledFor.current = uid;
    void import("./lib/cloudStore").then(async (m)=>{
      try {
        await Promise.all([m.pullSettingsFromCloud(), m.pullWorkspacesFromCloud()]);
      } finally {
        await m.claimCloudOwnership();
      }
      const theme = localStorage.getItem("legal_advisories_theme");
      if(theme) window.dispatchEvent(new CustomEvent("theme-changed",{detail:theme}));
      const audience = localStorage.getItem("legal_advisories_audience_mode");
      if(audience==="user"||audience==="lawyer")
        window.dispatchEvent(new CustomEvent("audience-mode-changed",{detail:audience}));
    }).catch(()=>{ cloudPulledFor.current=""; });
  },[currentUser?.uid]);

  React.useEffect(()=>{if(currentPage!=="desk"){setCompareMode(false);setDeskQuery("")}},[currentPage])
  const [gate,gateState]=React.useState({uid:"",message:""})
  React.useEffect(()=>{
    if(!import.meta.env.PROD||!currentUser)return
    const controller=new AbortController()
    currentUser.getIdToken().then(token=>fetch("/api/session",{headers:{Authorization:"Bearer "+token},signal:controller.signal})).then(async res=>{
      const allowed=res.ok&&(await res.json()).allowed===true
      if(!controller.signal.aborted)gateState({uid:currentUser.uid,message:allowed?"":res.status===403?"This workspace is invite-only. Ask your administrator for access.":"Could not verify your access. Please sign in again."})
    }).catch(()=>{if(!controller.signal.aborted)gateState({uid:currentUser.uid,message:"Connection unavailable. Please retry."})})
    return ()=>controller.abort()
  },[currentUser])
  if(currentPage==="landing")return <Landing onEnter={()=>setCurrentPage("dashboard")}/>
  const home=()=>location.assign("/")
  if(currentPage==="integrations")return <PublicFrame><Integrations back={home}/></PublicFrame>
  if(currentPage==="contact-sales")return <PublicFrame><ContactSales onBack={home}/></PublicFrame>
  if(currentPage==="terms")return <PublicFrame><Terms onBack={home}/></PublicFrame>
  if(currentPage==="privacy")return <PublicFrame><Privacy onBack={home}/></PublicFrame>
  if(currentPage==="disclaimer")return <PublicFrame><Disclaimer onBack={home}/></PublicFrame>
  if(currentPage==="not-found")return <PublicFrame><main className="grid min-h-[60dvh] place-items-center p-6 text-center"><section className="space-y-4"><h1 className="text-3xl font-serif">Page not found</h1><p className="text-sm opacity-70">This page does not exist on Legal Advisories.</p><button className="underline" onClick={home}>Go to homepage</button></section></main></PublicFrame>

  if(!currentUser)return <div role="status" className="grid h-dvh place-items-center">Opening workspace…</div>;
  if(import.meta.env.PROD&&(gate.uid!==currentUser.uid||gate.message))return <main className="grid min-h-dvh place-items-center bg-neutral-950 text-stone-100 p-6"><section className="max-w-md space-y-5"><h1 className="text-2xl">Legal Advisories</h1><p role="status">{gate.uid!==currentUser.uid?"Checking access…":gate.message}</p><button className="underline mr-6" onClick={()=>location.reload()}>Retry</button><button onClick={()=>logout()}>Sign out</button></section></main>
  const scope=JSON.stringify([currentUser.uid,workspace,currentPage.split("-")[0]]);
  const currentTitle=currentPage==="dashboard"&&currentChatId?getHistoryItem(currentChatId)?.title:null;
  const find=(query:string)=>{setCompareMode(false);setDeskQuery(query);setCurrentPage("desk");if(window.innerWidth<768)setIsSidebarOpen(false)}
  const renderPage = () => {
    if(Object.hasOwn(pages,currentPage))return <Practice key={scope} scope={scope} page={currentPage as keyof typeof pages} go={setCurrentPage}/>;
    switch (currentPage) {
      case "dashboard":
        return (
          <Dashboard workspace={workspace} bar={chatBar} 
            currentChatId={currentChatId} 
            onChatIdChange={setCurrentChatId} 
            user={currentUser} 
            audienceMode={audienceMode}
            onAudienceModeChange={handleAudienceModeChange}
          />
        );
      case "vault": case "vault-statements": case "vault-delta": case "vault-supply":
      case "library": case "knowledge":
        return <WorkspaceFiles key={scope} scope={scope} page={currentPage}/>;
      case "document-analysis":
        return <DocumentAnalysis key={scope} uid={currentUser.uid} workspace={workspace}/>;
      case "history":
        return <History onResume={(id) => { setCurrentChatId(id); setCurrentPage("dashboard"); }} />;
      case "shared-threads":
        return <SharedThreads />;
      case "workflowtemplates": return <Workflows key="templates" templates scope={JSON.stringify([currentUser.uid,workspace,"workflows"])}/>;
      case "workflows":
        return <Workflows key={scope} scope={scope}/>;
      case "billing":
        return <Billing />;
      case "guidance":
        return <Guidance />;

      case "help":
        return <Help />;
      case "research": return <LegalResearch key={scope} scope={scope} uid={currentUser.uid} workspace={workspace}/>;
      case "compliance": return <DeadlineDesk key={scope} scope={scope}/>;
      case "admin":return <Admin/>;
      case "legal-updates": return <LegalUpdates uid={currentUser.uid} workspace={workspace}/>;
      case "tasker": return <Tasker go={setCurrentPage}/>;
      case "desk": return <DocumentDesk compareMode={compareMode} initialQuery={deskQuery} uid={currentUser.uid} workspace={workspace} resume={id=>{setCurrentChatId(id);setCurrentPage("dashboard")}}/>;
      case "cases": return <Cases target={caseTarget} />;
      case "create":
        return <Create />;
      case "generator":
        return <Generator key={scope} uid={currentUser.uid} workspace={workspace}/>;
      case "tips":
        return <Tips />;
      case "options":
        return <Options user={currentUser} onUpdate={() => setUserUpdateTrigger(v => v + 1)} />;
      default:
        return (
          <div className="flex-1 h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="w-12 h-12 border border-gray-200 dark:border-neutral-800 rounded-xl bg-gray-50 dark:bg-neutral-900 mx-auto flex items-center justify-center">
                <span className="text-gray-400 dark:text-neutral-500 text-xl">🚧</span>
              </div>
              <h2 className="text-xl font-medium text-gray-900 dark:text-neutral-100">Module Initializing</h2>
              <p className="text-sm text-gray-500 dark:text-neutral-400 max-w-sm mx-auto">This node of the Legal Advisories architecture is currently being built or is offline.</p>
            </div>
          </div>
        );
    }
  };

  const getPageTitle = () => {
    if(Object.hasOwn(pages,currentPage))return pages[currentPage as keyof typeof pages];
    switch (currentPage) {
      case "dashboard": return "Your lawyer";
      case "vault": return "Vault";
      case "vault-statements": return "Vault Statements";
      case "vault-delta": return "Vault Delta";
      case "vault-supply": return "Vault Supply Agreements";
      case "workflowtemplates": return "Workflow templates";
      case "workflows": return "Workflows";
      case "billing": return "Billing & Subscriptions";
      case "history": return "History";
      case "shared-threads": return "Share a chat";
      case "library": return "Documents";
      case "document-analysis": return "Document Analysis";
      case "knowledge": return "Knowledge Bases";
      case "guidance": return "Guidance";
      case "help": return "Help & Support";
      case "research": return "Research";
      case "admin":return "Administration";
      case "legal-updates":return "Legal updates";
      case "tasker":return "Tasker";
      case "desk":return "Document desk";
      case "cases": return "Matters";
      case "compliance": return "Court deadlines";
      case "generator": return "Contract Generator";
      case "create": return "Templates";
      case "tips": return "Tips";
      case "options": return "Settings";
      default: return "Legal Advisories";
    }
  };

  return (
    <div data-chat="true" className={"flex h-[100dvh] bg-[#F9F9FA] dark:bg-neutral-950 text-gray-900 dark:text-neutral-100 overflow-hidden font-sans selection:bg-blue-100 selection:text-blue-900"} style={{ perspective: '1200px' }}>
      <Sidebar 
        currentPage={currentPage} 
        onPageChange={setCurrentPage}
        currentChatId={currentChatId}
        onChatSelect={(id) => { setCurrentChatId(id); setCurrentPage("dashboard"); }} 
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        onLogout={logout}
        user={currentUser}
        key={`sidebar-${userUpdateTrigger}-${workspace}-${currentUser.uid}`}
      />
      
      <main 
        data-workspace={currentPage} ref={mainRef}
        className={`flex-1 flex flex-col min-w-0 bg-white dark:bg-neutral-950 relative overflow-hidden shadow-[-4px_0_24px_rgb(0,0,0,0.02)] dark:shadow-none border-l dark:border-neutral-800 border-transparent transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] transform-origin-bottom ${is3DMode ? 'scale-[0.93] -translate-y-4 rotate-x-[4deg] rounded-[2rem] shadow-2xl overflow-visible ring-1 ring-gray-200 dark:ring-neutral-800' : ''}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <TaskBell key={currentUser.uid} open={()=>setCurrentPage("tasker")}/>
        <DeadlineWatch key={workspace+currentUser.uid} scope={JSON.stringify([currentUser.uid,workspace,"compliance"])}/>
        <div className="workspace-top">
          <button aria-label="Toggle navigation" aria-expanded={isSidebarOpen} onClick={()=>setIsSidebarOpen(!isSidebarOpen)}><Menu size={17}/></button>
          <LegalUpdateBell key={currentUser.uid} open={()=>setCurrentPage("legal-updates")}/>
          <span title={currentTitle||undefined}>{currentPage==="dashboard" ? currentTitle||"New chat" : getPageTitle()}</span>
          {currentPage==="dashboard"?<>
            <div ref={mountBar} className="bar-tools"/>
            <button title="Chat history" aria-label="Chat history" onClick={()=>setCurrentPage("history")}><ChatClock size={17}/></button>
          </>:<>
            <button aria-label="Search workspace" onClick={()=>find("")}><SearchIcon size={16}/></button>
            <button onClick={()=>setCurrentPage("connections")}><BlocksIcon size={16}/> Apps</button>
          </>}
        </div>
        <div className={`flex-1 ${currentPage === 'dashboard' ? 'overflow-hidden' : 'overflow-y-auto'} z-10 relative custom-scrollbar flex flex-col`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage+workspace+currentUser.uid}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 flex flex-col min-h-full h-full"
            >
              <ErrorBoundary resetKey={currentPage} fullScreen={false}><React.Suspense fallback={<p role="status" className="p-6">Opening workspace…</p>}>{renderPage()}</React.Suspense></ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </div>
        <CookieBanner onAccept={startAnalytics} />

        <AnimatePresence>
          {swipeIndicator && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, x: swipeIndicator === 'left' ? 20 : -20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.8, x: swipeIndicator === 'left' ? -20 : 20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={`absolute top-1/2 -translate-y-1/2 z-[100] pointer-events-none flex items-center justify-center w-24 h-24 rounded-full bg-black/5 dark:bg-white/5 backdrop-blur-sm ${
                swipeIndicator === 'left' ? 'right-8' : 'left-8'
              }`}
            >
              {swipeIndicator === 'left' ? (
                <ChevronLeft className="w-12 h-12 text-gray-400 dark:text-neutral-500 opacity-50" />
              ) : (
                <ChevronRight className="w-12 h-12 text-gray-400 dark:text-neutral-500 opacity-50" />
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <CommandPalette find={find} onNavigate={setCurrentPage} />
        <IntegrationDialog draft={draft} close={()=>setDraft(undefined)}/>
      </main>
    </div>
  );
}

