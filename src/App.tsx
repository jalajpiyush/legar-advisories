import {setHistoryScope} from "./lib/history";
import {getActiveWorkspace} from "./lib/workspaces";
import {pullSettingsFromCloud,pullWorkspacesFromCloud} from "./lib/cloudStore";
import "./pages/desk.css";
import {Blocks as BlocksIcon} from "lucide-react";
import React, { useState, Suspense } from 'react';
import type { PageId } from './components/Sidebar';
// Speed: workspace/public pages load on demand; landing stays instant.
const WorkspaceFiles = React.lazy(() => import('./pages/WorkspaceFiles').then(m => ({ default: m.WorkspaceFiles })));
const DeadlineDesk = React.lazy(() => import('./pages/DeadlineDesk').then(m => ({ default: m.DeadlineDesk })));
const Sidebar = React.lazy(() => import('./components/Sidebar').then(m => ({ default: m.Sidebar })));
const Cases = React.lazy(() => import('./pages/Cases').then(m => ({ default: m.Cases })));
const LegalResearch = React.lazy(() => import('./pages/LegalResearch').then(m => ({ default: m.LegalResearch })));
const Generator = React.lazy(() => import('./pages/Generator').then(m => ({ default: m.Generator })));
const Dashboard = React.lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Billing = React.lazy(() => import('./pages/Billing').then(m => ({ default: m.Billing })));
const PublicFrame = React.lazy(() => import('./pages/SiteMenu').then(m => ({ default: m.PublicFrame })));
const DocumentAnalysis = React.lazy(() => import('./pages/DocumentAnalysis').then(m => ({ default: m.DocumentAnalysis })));
const History = React.lazy(() => import('./pages/History').then(m => ({ default: m.History })));
const Workflows = React.lazy(() => import('./pages/Workflows').then(m => ({ default: m.Workflows })));
const Guidance = React.lazy(() => import('./pages/Guidance').then(m => ({ default: m.Guidance })));
const Help = React.lazy(() => import('./pages/Help').then(m => ({ default: m.Help })));
const Create = React.lazy(() => import('./pages/Create').then(m => ({ default: m.Create })));
const SharedThreads = React.lazy(() => import('./pages/SharedThreads').then(m => ({ default: m.SharedThreads })));
const Tips = React.lazy(() => import('./pages/Tips').then(m => ({ default: m.Tips })));
const Options = React.lazy(() => import('./pages/Options').then(m => ({ default: m.Options })));
const ContactSales = React.lazy(() => import('./pages/ContactSales').then(m => ({ default: m.ContactSales })));
const Terms = React.lazy(() => import('./pages/LegalPages').then(m => ({ default: m.Terms })));
const Privacy = React.lazy(() => import('./pages/LegalPages').then(m => ({ default: m.Privacy })));
const Disclaimer = React.lazy(() => import('./pages/LegalPages').then(m => ({ default: m.Disclaimer })));
const CommandPalette = React.lazy(() => import('./components/CommandPalette').then(m => ({ default: m.CommandPalette })));
const Integrations = React.lazy(() => import('./pages/Integrations').then(m => ({ default: m.Integrations })));
const IntegrationDialog = React.lazy(() => import('./pages/Integrations').then(m => ({ default: m.IntegrationDialog })));


import {resource} from "./pages/Resources";
import { Landing } from './pages/Landing';


import { CookieBanner } from './components/Footer';
import { AnnouncementPopup } from './components/AnnouncementPopup';

import { updatePageSEO } from './lib/seo';
import { startAnalytics, auth, logout, onAuthStateChanged, User } from './lib/auth';
import { Menu, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from "motion/react";
import Hammer from 'hammerjs';

const workspaceRoutes = new Set(["vault","vault-statements","vault-delta","vault-supply","library","history","shared-threads","workflows","guidance","knowledge","help","compliance","cases","create","generator","tips","options"]);
export default function App() {
 const [draft,setDraft]=useState<{title:string,content:string,tool?:number;when?:string}|undefined>(undefined)

  const [currentPage, _setCurrentPage] = useState<PageId | "landing" | "contact-sales" | "terms" | "privacy" | "disclaimer">(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
      if(path.startsWith("workspace/")&&workspaceRoutes.has(path.slice(10)))return path.slice(10) as PageId;
      if(path==="integrations") return "integrations";
      if (resource || !path) return "landing";
      if (path === "terms") return "terms";
      if (path === "privacy" || path === "privacy-policy") return "privacy";
      if (path === "disclaimer") return "disclaimer";
      if (path === "contact" || path === "contact-sales") return "contact-sales";
      if (path === "pricing" || path === "billing") return "billing";
      if (path === "legal-research" || path === "research") return "research";
      if (path === "document-analysis") return "document-analysis";
      if (path === "compliance") return "compliance";
      if (path === "generator") return "generator";
      if (path === "dashboard") return "dashboard";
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

  const [currentChatId, setCurrentChatId] = useState<string | null>(() => localStorage.getItem("currentChatId"));

  React.useEffect(() => {
    document.body.dataset.page=currentPage
    window.scrollTo(0,0)
    if(currentPage!=="integrations")setDraft(undefined)
    if(!resource)updatePageSEO(currentPage);else document.title=resource[0]+" | Legal Advisories";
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
      if(e.detail?.fresh)setCurrentChatId(null);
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
      const theme = localStorage.getItem("legal_advisories_theme") || "Light";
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
      if(user){void pullSettingsFromCloud();void pullWorkspacesFromCloud();}
      setCurrentUser(user);
      if (user && currentPage === "landing" && !resource && !location.hash) {
        setCurrentPage("dashboard");
      } else if (!user && currentPage !== "integrations" && currentPage !== "landing" && currentPage !== "contact-sales" && currentPage !== "terms" && currentPage !== "privacy" && currentPage !== "disclaimer") {
        setCurrentPage("landing");
      }
    });
    return () => unsubscribe();
  }, [currentPage]);

  if(currentPage==="landing")return <><Landing onEnter={()=>setCurrentPage("dashboard")}/><AnnouncementPopup/></>
  const home=()=>location.assign("/")
  if(currentPage==="integrations")return <Suspense fallback={null}><PublicFrame><Integrations back={home}/></PublicFrame></Suspense>
  if(currentPage==="contact-sales")return <Suspense fallback={null}><PublicFrame><ContactSales onBack={home}/></PublicFrame></Suspense>
  if(currentPage==="terms")return <Suspense fallback={null}><PublicFrame><Terms onBack={home}/></PublicFrame></Suspense>
  if(currentPage==="privacy")return <Suspense fallback={null}><PublicFrame><Privacy onBack={home}/></PublicFrame></Suspense>
  if(currentPage==="disclaimer")return <Suspense fallback={null}><PublicFrame><Disclaimer onBack={home}/></PublicFrame></Suspense>

  if(!currentUser)return <div role="status" className="grid h-dvh place-items-center">Opening workspace…</div>;
  const scope=JSON.stringify([currentUser.uid,workspace,currentPage.split("-")[0]]);
  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return (
          <Dashboard 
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
        return <DocumentAnalysis />;
      case "history":
        return <History onResume={(id) => { setCurrentChatId(id); setCurrentPage("dashboard"); }} />;
      case "shared-threads":
        return <SharedThreads />;
      case "workflows":
        return <Workflows key={scope} scope={scope}/>;
      case "billing":
        return <Billing />;
      case "guidance":
        return <Guidance />;

      case "help":
        return <Help />;
      case "research": return <LegalResearch key={scope} scope={scope}/>;
      case "compliance": return <DeadlineDesk key={scope} scope={scope}/>;
      case "cases": return <Cases />;
      case "create":
        return <Create />;
      case "generator":
        return <Generator />;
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
    switch (currentPage) {
      case "dashboard": return "Assistant";
      case "vault": return "Vault";
      case "vault-statements": return "Vault";
      case "vault-delta": return "Vault";
      case "vault-supply": return "Vault";
      case "workflows": return "Workflows";
      case "billing": return "Billing & Subscriptions";
      case "history": return "History";
      case "shared-threads": return "Share a chat";
      case "library": return "Library";
      case "document-analysis": return "Document Analysis";
      case "knowledge": return "Knowledge Bases";
      case "guidance": return "Guidance";
      case "help": return "Help & Support";
      case "research": return "AI Legal Research";
      case "cases": return "My Cases";
      case "compliance": return "Compliance Manager";
      case "generator": return "Contract Generator";
      case "create": return "Create New";
      case "tips": return "Tips";
      case "options": return "Settings";
      default: return "Legal Advisories";
    }
  };

  return (
    <Suspense fallback={<div role="status" className="grid h-dvh place-items-center">Opening workspace…</div>}>
    <div data-chat={currentPage==="dashboard"} className="flex h-[100dvh] bg-[#F9F9FA] dark:bg-neutral-950 text-gray-900 dark:text-neutral-100 overflow-hidden font-sans selection:bg-blue-100 selection:text-blue-900" style={{ perspective: '1200px' }}>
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
        <div className="workspace-top">
          <button aria-label="Toggle navigation" onClick={()=>setIsSidebarOpen(!isSidebarOpen)}><Menu size={17}/></button>
          <span>{currentPage==="dashboard" ? "✦  Legal Advisories" : getPageTitle()}</span>
          {currentPage==="dashboard" && <button title="Chat history" onClick={()=>setCurrentPage("history")}><ChatClock size={17}/></button>}
          <button onClick={()=>currentPage==="dashboard"?window.dispatchEvent(new Event("chat-apps")):setDraft({title:"",content:""})}><BlocksIcon size={16}/> Apps</button>
        </div>
        <div className={`flex-1 ${currentPage === 'dashboard' ? 'overflow-hidden' : 'overflow-y-auto'} z-10 relative custom-scrollbar flex flex-col`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage+workspace+currentUser.uid}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 flex flex-col min-h-full h-full"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </div>
        <CookieBanner onAccept={startAnalytics} />
        <AnnouncementPopup />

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
        <CommandPalette onNavigate={setCurrentPage} />
        <IntegrationDialog draft={draft} close={()=>setDraft(undefined)}/>
      </main>
    </div>
    </Suspense>
  );
}