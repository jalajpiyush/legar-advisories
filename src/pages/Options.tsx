import React, { useState, useEffect } from 'react';
import { 
  Settings, User, Bell, Shield, Key, Database, Globe, Monitor, CreditCard, 
  Sun, Scale, Building2, Sparkles, ShieldCheck, Check, CheckCircle2, 
  Printer, BookOpen, AlertCircle, Stamp, Lock, FileText, ChevronRight
} from 'lucide-react';
import { User as FirebaseUser, db } from '../lib/auth';
import { doc, getDoc, collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { motion } from "motion/react";
import { Billing } from "./Billing";

// Purane fake defaults: agar ye exact value pehle save ho chuki hai to use
// asli data nahi maante — khaali dikhao taaki user apna sahi detail bhare.
const savedOrEmpty = (key: string, fake: string) => {
  const v = localStorage.getItem(key);
  return v && v !== fake ? v : "";
};

const optionTabs = [
  { id: "legal", label: "Practice & Jurisdiction", icon: Scale },
  { id: "letterhead", label: "Letterhead & Watermark", icon: Building2 },
  { id: "engine", label: "AI Rigor & Guardrails", icon: Sparkles },
  { id: "appearance", label: "Appearance", icon: Sun },
  { id: "privacy", label: "Privilege & Security", icon: Shield },
  { id: "account", label: "Advocate Profile", icon: User },
  { id: "notifications", label: "Alerts & Notifications", icon: Bell },
  { id: "overview", label: "Account Dashboard", icon: Monitor },
  { id: "plan", label: "Chambers Tier & Usage", icon: CreditCard },
];

interface OptionsProps { user?: FirebaseUser | null; onUpdate?: () => void; }

const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7"/></svg>
);

export function Options({ user, onUpdate }: OptionsProps) {
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem("legal_advisories_settings_tab") || "appearance";
  });
  const [dashboardData, setDashboardData] = useState<any>(null);

  React.useEffect(() => {
    const fetchDashboard = async () => {
      if (activeTab === 'overview' && user) {
        try {
          try {
            const token = await user.getIdToken();
            const res = await fetch("/api/user/plan-status", { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
              const data = await res.json();
              
              let savedDocs: any[] = [];
              try {
                const docsSnap = await getDocs(query(collection(db, 'documents'), where('userId', '==', user.uid), orderBy('created_at', 'desc'), limit(5)));
                savedDocs = docsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
              } catch(e) {}
              
              const isFree = !data.plan || data.plan === 'free' || data.plan === 'Free';
              setDashboardData({
                plan: isFree ? 'Free' : data.plan,
                usage: {
                  chat: isFree ? (data.usage?.chatUsedToday ?? data.usage?.chat ?? 0) : (data.usage?.chatUsedMonth ?? data.usage?.chat ?? 0),
                  doc: isFree ? (data.usage?.documentUsedToday ?? data.usage?.doc ?? 0) : (data.usage?.documentUsedMonth ?? data.usage?.doc ?? 0),
                },
                limits: {
                  chat: data.limits?.chatLimit ?? data.limits?.chat ?? -1,
                  doc: data.limits?.docLimit ?? data.limits?.doc ?? -1,
                },
                billingHistory: Array.isArray(data.history) ? data.history.slice(0, 5) : [],
                savedDocs
              });
            } else {
               console.error("Failed to fetch profile");
            }
          } catch(e) {
             console.error("Error fetching profile", e);
          }
        } catch (err) {
          console.error('Error fetching dashboard data:', err);
        }
      }
    };
    fetchDashboard();
  }, [activeTab, user]);

  const [planType, setPlanType] = useState<"personal" | "business">("personal");
  const [firstName, setFirstName] = useState(user?.displayName?.split(" ")[0] || "");
  const [lastName, setLastName] = useState(user?.displayName?.split(" ").slice(1).join(" ") || "");
  const [email, setEmail] = useState(user?.email || "");
  const [theme, setTheme] = useState<"System" | "Light" | "Dark">(() => {
    const saved = localStorage.getItem("legal_advisories_theme");
    if (saved === "Light") return "Light";
    if (saved === "Dark") return "Dark";
    if (saved === "System" || saved === "System Default") return "System";
    return "Light";
  });
  
  const applyTheme = (newTheme: "System" | "Light" | "Dark") => {
    setTheme(newTheme);
    localStorage.setItem("legal_advisories_theme", newTheme);
    
    let isDark = false;
    if (newTheme === "Dark") {
      isDark = true;
    } else if (newTheme === "Light") {
      isDark = false;
    } else {
      isDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    
    if (isDark) {
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-theme", "dark");
      document.body.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.setAttribute("data-theme", "light");
      document.body.classList.remove("dark");
    }
    
    window.dispatchEvent(new CustomEvent('theme-changed', { detail: newTheme }));
  };

  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      const current = localStorage.getItem("legal_advisories_theme");
      if (current === "System" || current === "System Default") {
        if (e.matches) {
          document.documentElement.classList.add("dark");
          document.documentElement.setAttribute("data-theme", "dark");
          document.body.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
          document.documentElement.setAttribute("data-theme", "light");
          document.body.classList.remove("dark");
        }
      }
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSaveChanges = async () => {
    const { auth, updateProfile } = await import('../lib/auth');
    const currentUser = auth.currentUser;
    
    if (!currentUser) return;
    
    setIsSaving(true);
    setSaveMessage(null);
    
    try {
      const fullName = `${firstName} ${lastName}`.trim();
      
      await updateProfile(currentUser, {
        displayName: fullName
      });
      
      if (onUpdate) onUpdate();
      
      setSaveMessage({ type: 'success', text: 'Profile updated successfully!' });
      
      // Auto-hide message after 3 seconds
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err: any) {
      console.error("Error updating profile:", err);
      setSaveMessage({ type: 'error', text: err.message || 'Failed to update profile' });
    } finally {
      setIsSaving(false);
    }
  };

  React.useEffect(() => {
    if (user) {
      setFirstName(user.displayName?.split(" ")[0] || "");
      setLastName(user.displayName?.split(" ").slice(1).join(" ") || "");
      setEmail(user.email || "");
    }
  }, [user]);

  // Legal Practice & Jurisdiction Settings
  const [jurisdiction, setJurisdiction] = useState(() => 
    localStorage.getItem("legal_advisories_jurisdiction") || "Supreme Court of India"
  );
  const [criminalRegime, setCriminalRegime] = useState(() => 
    localStorage.getItem("legal_advisories_criminal_regime") || "dual"
  );
  const [citationStyle, setCitationStyle] = useState(() => 
    localStorage.getItem("legal_advisories_citation_style") || "scc"
  );
  const [barCouncil, setBarCouncil] = useState(() => 
    localStorage.getItem("legal_advisories_bar_council") || ""
  );
  const [bciEnrollment, setBciEnrollment] = useState(() => 
    savedOrEmpty("legal_advisories_bci_enrollment", "D/1482/2018")
  );
  const [advocateTitle, setAdvocateTitle] = useState(() => 
    localStorage.getItem("legal_advisories_advocate_title") || ""
  );

  // Letterhead & Watermarking Settings
  const [chamberName, setChamberName] = useState(() => 
    savedOrEmpty("legal_advisories_chamber_name", "M. K. Sharma & Associates")
  );
  const [chamberAddress, setChamberAddress] = useState(() => 
    savedOrEmpty("legal_advisories_chamber_address", "Chamber No. 412, Lawyers' Chambers Block, High Court of Delhi, New Delhi - 110003")
  );
  const [chamberContact, setChamberContact] = useState(() => 
    savedOrEmpty("legal_advisories_chamber_contact", "+91 98110 24890 · chambers@delhibar.org")
  );
  const [watermarkText, setWatermarkText] = useState(() => 
    localStorage.getItem("legal_advisories_watermark") || "CONFIDENTIAL · ATTORNEY-CLIENT PRIVILEGED"
  );

  // AI Rigor & Guardrails
  const [strictStatutoryCheck, setStrictStatutoryCheck] = useState(() => 
    localStorage.getItem("legal_advisories_strict_statutory") !== "false"
  );
  const [piiRedaction, setPiiRedaction] = useState(() => 
    localStorage.getItem("legal_advisories_pii_redaction") !== "false"
  );
  const [courtFeeEstimator, setCourtFeeEstimator] = useState(() => 
    localStorage.getItem("legal_advisories_court_fee_estimator") !== "false"
  );
  const [reasoningDepth, setReasoningDepth] = useState(() => 
    localStorage.getItem("legal_advisories_reasoning_depth") || "deep"
  );
  const [legalSavedToast, setLegalSavedToast] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState(() => localStorage.getItem("legal_advisories_notify_email") !== "false");
  const [notifyPush, setNotifyPush] = useState(() => localStorage.getItem("legal_advisories_notify_push") === "true");
  const [notifyMarketing, setNotifyMarketing] = useState(() => localStorage.getItem("legal_advisories_notify_marketing") === "true");
  const [dataSharing, setDataSharing] = useState(() => localStorage.getItem("legal_advisories_data_sharing") === "true");
  const [privacyNotice, setPrivacyNotice] = useState("");
  const saveToggle = (key: string, value: boolean, setter: (v: boolean) => void) => {
    setter(value);
    localStorage.setItem(key, String(value));
    void import("../lib/cloudStore").then(m => m.pushSettingsToCloud());
  };

  const saveLegalSettings = () => {
    localStorage.setItem("legal_advisories_jurisdiction", jurisdiction);
    localStorage.setItem("legal_advisories_criminal_regime", criminalRegime);
    localStorage.setItem("legal_advisories_citation_style", citationStyle);
    localStorage.setItem("legal_advisories_bar_council", barCouncil);
    localStorage.setItem("legal_advisories_bci_enrollment", bciEnrollment);
    localStorage.setItem("legal_advisories_advocate_title", advocateTitle);
    localStorage.setItem("legal_advisories_chamber_name", chamberName);
    localStorage.setItem("legal_advisories_chamber_address", chamberAddress);
    localStorage.setItem("legal_advisories_chamber_contact", chamberContact);
    localStorage.setItem("legal_advisories_watermark", watermarkText);
    localStorage.setItem("legal_advisories_strict_statutory", String(strictStatutoryCheck));
    localStorage.setItem("legal_advisories_pii_redaction", String(piiRedaction));
    localStorage.setItem("legal_advisories_court_fee_estimator", String(courtFeeEstimator));
    localStorage.setItem("legal_advisories_reasoning_depth", reasoningDepth);
    void import("../lib/cloudStore").then(m=>m.pushSettingsToCloud());
    setLegalSavedToast(true);
    setTimeout(() => setLegalSavedToast(false), 2500);
  };

  return (
    <div className="flex flex-col h-full bg-[#f8f9fa] dark:bg-[#090a0d]  overflow-y-auto">
      <div className="max-w-[1100px] w-full mx-auto p-6 md:p-10 space-y-7">
        
        {/* Header section matching screenshot */}
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900 dark:text-neutral-100 tracking-tight">Settings</h1>
          <p className="text-[14px] text-gray-500 dark:text-neutral-400 mt-1">Manage your account preferences, subscription, and security.</p>
        </div>

        {/* Content section */}
        <div className="flex flex-col md:flex-row gap-8 items-start">
          
          {/* Sidebar Tabs */}
          <div className="w-full md:w-60 shrink-0 space-y-1.5">
            {optionTabs.map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    localStorage.setItem("legal_advisories_settings_tab", tab.id);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all text-left ${
                    isSelected
                      ? "bg-white dark:bg-[#16181f] text-blue-600 dark:text-blue-400 shadow-sm border border-gray-200 dark:border-neutral-700/60 font-semibold"
                      : "text-gray-600 dark:text-neutral-400 hover:bg-gray-200/60 dark:hover:bg-neutral-800/40 hover:text-gray-900 dark:hover:text-neutral-200 border border-transparent"
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isSelected ? "text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-neutral-500"}`} />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Card */}
          <div className="flex-1 w-full bg-white dark:bg-[#121316] border border-gray-200 dark:border-neutral-800/80 rounded-2xl p-6 sm:p-8 shadow-sm">
            {/* PRACTICE & JURISDICTION TAB */}
            {activeTab === "legal" && (
              <div className="space-y-6">
                <div className="border-b border-gray-100 dark:border-neutral-800/80 pb-5 flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-neutral-100 flex items-center gap-2.5">
                      <Scale className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      Practice & Court Jurisdiction
                    </h2>
                    <p className="text-[14px] text-gray-500 dark:text-neutral-400 mt-1">
                      Configure your primary court forum, statutory criminal regime, and citation standards.
                    </p>
                  </div>
                  <button
                    onClick={saveLegalSettings}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[13px] font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs"
                  >
                    {legalSavedToast ? <Check className="w-4 h-4 text-emerald-400" /> : null}
                    <span>{legalSavedToast ? 'Saved' : 'Save Changes'}</span>
                  </button>
                </div>

                {/* Primary Forum Selection */}
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-2">
                    Primary Forum / Jurisdiction
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      { id: "Supreme Court of India", label: "Supreme Court of India", code: "SCI · Apex Forum" },
                      { id: "High Court of Delhi", label: "High Court of Delhi", code: "DHC · Commercial Div" },
                      { id: "High Court of Bombay", label: "High Court of Bombay", code: "BHC · Principal Seat" },
                      { id: "High Court of Karnataka", label: "High Court of Karnataka", code: "KHC · Bengaluru" },
                      { id: "High Court of Allahabad", label: "High Court of Allahabad", code: "AHC · Prayagraj/Lucknow" },
                      { id: "NCLT / NCLAT", label: "NCLT & NCLAT", code: "Insolvency & Company Law" },
                      { id: "Consumer Commission", label: "Consumer Commission", code: "NCDRC · State Commissions" },
                      { id: "Debt Recovery Tribunal", label: "Debt Recovery Tribunal", code: "DRT / DRAT" },
                    ].map((forum) => {
                      const isSelected = jurisdiction === forum.id;
                      return (
                        <div
                          key={forum.id}
                          onClick={() => setJurisdiction(forum.id)}
                          className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                            isSelected
                              ? 'border-blue-600 dark:border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 shadow-xs'
                              : 'border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700 bg-gray-50/50 dark:bg-neutral-900/40'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[13px] font-semibold text-gray-900 dark:text-neutral-100">
                              {forum.label}
                            </span>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            )}
                          </div>
                          <span className="text-[11px] text-gray-500 dark:text-neutral-400 font-mono">
                            {forum.code}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Criminal Statutory Regime */}
                <div className="pt-4 border-t border-gray-100 dark:border-neutral-800">
                  <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                    Statutory Criminal Regime
                  </label>
                  <p className="text-[12px] text-gray-500 dark:text-neutral-400 mb-3">
                    Select how the AI handles the transition between old colonial codes and the Bharatiya Sanhitas (2023).
                  </p>
                  <div className="space-y-2">
                    {[
                      { 
                        id: 'dual', 
                        title: 'Concordance Dual-Mode (Recommended)', 
                        desc: 'Cites both Bharatiya Nyaya Sanhita (BNS 2023) and Indian Penal Code (IPC 1860) equivalents concurrently.' 
                      },
                      { 
                        id: 'bns', 
                        title: 'New Criminal Codes Only', 
                        desc: 'Strictly cites BNS 2023, BNSS 2023, and Bharatiya Sakshya Adhiniyam (BSA 2023).' 
                      },
                      { 
                        id: 'ipc', 
                        title: 'Legacy Codes Only (Prior to July 1, 2024)', 
                        desc: 'For pending criminal trials registered prior to July 2024 under IPC 1860 and CrPC 1973.' 
                      },
                    ].map((mode) => (
                      <label 
                        key={mode.id} 
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                          criminalRegime === mode.id
                            ? 'border-blue-600 dark:border-blue-500 bg-blue-50/30 dark:bg-blue-950/20'
                            : 'border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="criminalRegime"
                          checked={criminalRegime === mode.id}
                          onChange={() => setCriminalRegime(mode.id)}
                          className="mt-1 text-blue-600 focus:ring-blue-500"
                        />
                        <div>
                          <div className="text-[13px] font-semibold text-gray-900 dark:text-neutral-100">
                            {mode.title}
                          </div>
                          <div className="text-[12px] text-gray-500 dark:text-neutral-400 mt-0.5">
                            {mode.desc}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Citation Standard & Bar Council */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-neutral-800">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                      Legal Citation System
                    </label>
                    <select
                      value={citationStyle}
                      onChange={(e) => setCitationStyle(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-[13px] text-gray-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600"
                    >
                      <option value="scc">Supreme Court Cases (SCC) / AIR Format</option>
                      <option value="ili">Indian Law Institute (ILI) Standard</option>
                      <option value="bluebook">Bluebook 21st Edition (Uniform Style)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                      State Bar Council Affiliation
                    </label>
                    <select
                      value={barCouncil}
                      onChange={(e) => setBarCouncil(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-[13px] text-gray-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">Select Bar Council</option>
                      <option value="Bar Council of Delhi">Bar Council of Delhi (BCD)</option>
                      <option value="Bar Council of Maharashtra & Goa">Bar Council of Maharashtra & Goa</option>
                      <option value="Bar Council of Karnataka">Bar Council of Karnataka</option>
                      <option value="Bar Council of Uttar Pradesh">Bar Council of Uttar Pradesh</option>
                      <option value="Bar Council of Tamil Nadu">Bar Council of Tamil Nadu & Puducherry</option>
                      <option value="Bar Council of West Bengal">Bar Council of West Bengal</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                      BCI Enrollment Number
                    </label>
                    <input
                      type="text"
                      value={bciEnrollment}
                      onChange={(e) => setBciEnrollment(e.target.value)}
                      placeholder="e.g. D/1482/2018"
                      className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-[13px] font-mono text-gray-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                      Advocate Designation
                    </label>
                    <select
                      value={advocateTitle}
                      onChange={(e) => setAdvocateTitle(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-[13px] text-gray-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">Select designation</option>
                      <option value="Advocate-on-Record">Advocate-on-Record (AOR), Supreme Court</option>
                      <option value="Senior Advocate">Senior Advocate</option>
                      <option value="Advocate & Legal Consultant">Advocate & Legal Consultant</option>
                      <option value="Managing Partner">Managing Partner (Law Firm)</option>
                      <option value="General Counsel">General Counsel / In-House Legal</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* LETTERHEAD & WATERMARK STUDIO TAB */}
            {activeTab === "letterhead" && (
              <div className="space-y-6">
                <div className="border-b border-gray-100 dark:border-neutral-800/80 pb-5 flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-neutral-100 flex items-center gap-2.5">
                      <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      Chamber Letterhead & Document Studio Branding
                    </h2>
                    <p className="text-[14px] text-gray-500 dark:text-neutral-400 mt-1">
                      Customize how drafted notices, petitions, and contracts appear when exported or printed.
                    </p>
                  </div>
                  <button
                    onClick={saveLegalSettings}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[13px] font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs"
                  >
                    {legalSavedToast ? <Check className="w-4 h-4 text-emerald-400" /> : null}
                    <span>{legalSavedToast ? 'Saved' : 'Save Changes'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left: Inputs */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                        Chamber / Law Firm Name
                      </label>
                      <input
                        type="text"
                        value={chamberName}
                        onChange={(e) => setChamberName(e.target.value)}
                        placeholder="e.g. M. K. Sharma & Associates"
                        className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-[13px] font-serif text-gray-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                        Chambers Office Address
                      </label>
                      <textarea
                        rows={2}
                        value={chamberAddress}
                        onChange={(e) => setChamberAddress(e.target.value)}
                        placeholder="e.g. Chamber No. 412, Lawyers' Chambers Block, High Court of Delhi"
                        className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-[13px] text-gray-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                        Contact Details (Email & Phone)
                      </label>
                      <input
                        type="text"
                        value={chamberContact}
                        onChange={(e) => setChamberContact(e.target.value)}
                        placeholder="e.g. +91 98110 24890 · chambers@delhibar.org"
                        className="w-full bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-[13px] text-gray-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-1">
                        Document Studio Watermark
                      </label>
                      <div className="space-y-2">
                        {[
                          "CONFIDENTIAL · ATTORNEY-CLIENT PRIVILEGED",
                          "DRAFT · NOT FOR EXECUTION",
                          "OFFICIAL ADVOCATE WORK PRODUCT",
                          "INSPECTION COPY ONLY"
                        ].map((wm) => (
                          <div
                            key={wm}
                            onClick={() => setWatermarkText(wm)}
                            className={`px-3 py-2 rounded-lg border text-[12px] font-mono cursor-pointer transition-colors ${
                              watermarkText === wm
                                ? 'border-blue-600 dark:border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 font-semibold'
                                : 'border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700 text-gray-600 dark:text-neutral-400'
                            }`}
                          >
                            {wm}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Real-time Live Letterhead Preview */}
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-800 dark:text-neutral-200 mb-2">
                      Live Letterhead & Watermark Preview
                    </label>
                    <div className="relative aspect-[1/1.25] w-full bg-[#FAF9F5] dark:bg-[#0c0d10] border border-neutral-300 dark:border-neutral-800 rounded-xl p-6 shadow-md flex flex-col justify-between overflow-hidden">
                      {/* Diagonal Watermark */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                        <span className="text-[14px] sm:text-[16px] font-mono font-bold tracking-widest text-neutral-300/40 dark:text-neutral-700/30 transform -rotate-45 text-center px-4">
                          {watermarkText}
                        </span>
                      </div>

                      {/* Header */}
                      <div className="border-b border-neutral-300/70 dark:border-neutral-800 pb-3 text-center relative z-10">
                        <div className="text-[15px] font-serif font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wide">
                          {chamberName || 'CHAMBERS OF ADVOCATES'}
                        </div>
                        <div className="text-[10px] text-neutral-600 dark:text-neutral-400 font-serif italic mt-0.5">
                          {advocateTitle} · {barCouncil} ({bciEnrollment})
                        </div>
                        <div className="text-[9px] text-neutral-500 dark:text-neutral-500 font-mono mt-1">
                          {chamberAddress}
                        </div>
                        <div className="text-[9px] text-neutral-500 dark:text-neutral-500 font-mono">
                          {chamberContact}
                        </div>
                      </div>

                      {/* Body Sample */}
                      <div className="space-y-2 py-4 text-[10px] font-serif text-neutral-700 dark:text-neutral-300 leading-relaxed relative z-10">
                        <div className="flex justify-between font-mono text-[9px] text-neutral-400">
                          <span>REF: LA/ADV/2026/04</span>
                          <span>DATE: OCTOBER 14, 2026</span>
                        </div>
                        <div className="font-bold text-center text-[11px] underline mt-2">
                          LEGAL DEMAND NOTICE UNDER SECTION 138 OF NI ACT
                        </div>
                        <p className="indent-4 text-justify">
                          UNDER INSTRUCTIONS FROM AND ON BEHALF OF OUR CLIENT, WE HEREBY CALL UPON YOU TO DISCHARGE THE LIQUIDATED LIABILITY ARISING FROM CHEQUE NO. 849201...
                        </p>
                      </div>

                      {/* Footer */}
                      <div className="border-t border-neutral-200 dark:border-neutral-800 pt-2 flex justify-between items-center text-[9px] font-mono text-neutral-400 relative z-10">
                        <span>LEGAL ADVISORIES ENGINE</span>
                        <span>CONFIDENTIAL ATTORNEY DRAFT</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* AI RIGOR & GUARDRAILS TAB */}
            {activeTab === "engine" && (
              <div className="space-y-6">
                <div className="border-b border-gray-100 dark:border-neutral-800/80 pb-5 flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-neutral-100 flex items-center gap-2.5">
                      <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      AI Reasoning Rigor & Guardrails
                    </h2>
                    <p className="text-[14px] text-gray-500 dark:text-neutral-400 mt-1">
                      Enforce statutory verification depth, automated PII scrubbing, and court fee calculations.
                    </p>
                  </div>
                  <button
                    onClick={saveLegalSettings}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[13px] font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-xs"
                  >
                    {legalSavedToast ? <Check className="w-4 h-4 text-emerald-400" /> : null}
                    <span>{legalSavedToast ? 'Saved' : 'Save Changes'}</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Strict Statutory Cross-Check */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-neutral-800 bg-gray-50/40 dark:bg-neutral-900/30">
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <h3 className="text-[14px] font-semibold text-gray-900 dark:text-neutral-100">
                          Strict Statutory Bare-Act Verification
                        </h3>
                      </div>
                      <p className="text-[12px] text-gray-500 dark:text-neutral-400 mt-1 max-w-xl">
                        Mandates that every cited Indian statutory section is validated against verified bare-act tables before rendering citation cards.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={strictStatutoryCheck}
                        onChange={(e) => setStrictStatutoryCheck(e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-neutral-900 after:border-gray-300 dark:border-neutral-700 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {/* PII Redaction */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-neutral-800 bg-gray-50/40 dark:bg-neutral-900/30">
                    <div>
                      <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <h3 className="text-[14px] font-semibold text-gray-900 dark:text-neutral-100">
                          Client Data & PII Scrubbing (Aadhaar / PAN / Bank)
                        </h3>
                      </div>
                      <p className="text-[12px] text-gray-500 dark:text-neutral-400 mt-1 max-w-xl">
                        Automatically masks sensitive identification details (Aadhaar 12-digit, PAN numbers, bank accounts) when previewing or sharing drafts.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={piiRedaction}
                        onChange={(e) => setPiiRedaction(e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-neutral-900 after:border-gray-300 dark:border-neutral-700 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {/* Court Fee & Stamp Duty Estimator */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-neutral-800 bg-gray-50/40 dark:bg-neutral-900/30">
                    <div>
                      <div className="flex items-center gap-2">
                        <Stamp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <h3 className="text-[14px] font-semibold text-gray-900 dark:text-neutral-100">
                          Stamp Duty & Ad-Valorem Court Fee Estimator
                        </h3>
                      </div>
                      <p className="text-[12px] text-gray-500 dark:text-neutral-400 mt-1 max-w-xl">
                        Calculates indicative e-stamp duty rates (e.g. Article 5 Schedule 1-A) and Court Fees Act schedules for commercial agreements and plaints.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={courtFeeEstimator}
                        onChange={(e) => setCourtFeeEstimator(e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-neutral-900 after:border-gray-300 dark:border-neutral-700 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {/* Privilege & Retention Guarantee */}
                  <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-900 text-neutral-100 dark:bg-neutral-950">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[13px] font-semibold text-white">
                          Attorney-Client Privilege & Zero Retention Standard
                        </div>
                        <p className="text-[12px] text-neutral-400 mt-1 leading-relaxed">
                          All case records, notices, and client queries are encrypted in transit and at rest. Prompts and legal drafts are strictly excluded from AI model training datasets in compliance with Indian Evidence Act Section 126 & BCI Professional Ethics Rules.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "appearance" && (
              <div className="space-y-6">
                {/* Appearance Header */}
                <div className="border-b border-gray-100 dark:border-neutral-800/80 pb-5">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-neutral-100">Appearance</h2>
                  <p className="text-[14px] text-gray-500 dark:text-neutral-400 mt-1">Customize how Legal Advisories appears on your device.</p>
                </div>

                {/* 3 Theme Options container */}
                <div className="bg-[#f9fafb] dark:bg-[#0c0d10] border border-gray-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      
                      {/* 1. SYSTEM */}
                      <div 
                        onClick={() => applyTheme("System")}
                        className="flex flex-col items-center cursor-pointer group"
                      >
                        <div
                          className={`relative w-full aspect-[16/10] rounded-2xl overflow-hidden transition-all text-left ${
                            theme === "System"
                              ? "border-[2.5px] border-[#2563eb] ring-2 ring-blue-500/20 shadow-lg"
                              : "border border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700"
                          }`}
                        >
                          {/* Split screen: Left 50% Light, Right 50% Dark */}
                          <div className="w-full h-full flex">
                            {/* Left Half (Light) */}
                            <div className="w-1/2 h-full bg-white border-r border-gray-200 dark:border-neutral-800 p-2.5 flex flex-col justify-between">
                              <div>
                                {/* macOS Window dots */}
                                <div className="flex items-center gap-1 mb-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" />
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                                </div>
                                {/* Layout: Sidebar + Main */}
                                <div className="flex gap-2">
                                  <div className="w-[30%]">
                                    <div className="w-3.5 h-3.5 rounded-full bg-[#2563eb] mb-1.5" />
                                    <div className="h-1 w-full bg-[#dbeafe] rounded-full mb-1" />
                                    <div className="h-1 w-3/4 bg-[#e2e8f0] rounded-full mb-1.5" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-[#cbd5e1]" />
                                  </div>
                                  <div className="w-[70%]">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <div className="h-2 w-12 bg-[#0f172a] rounded-full" />
                                      <div className="h-1.5 w-3 bg-[#eff6ff] rounded" />
                                    </div>
                                    <div className="h-1 w-full bg-[#e2e8f0] rounded-full mb-1" />
                                    <div className="h-1 w-4/5 bg-[#e2e8f0] rounded-full" />
                                  </div>
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <div className="h-2.5 w-6 bg-[#2563eb] rounded-[3px]" />
                                <div className="h-2.5 w-5 border border-slate-200 bg-white rounded-[3px]" />
                              </div>
                            </div>

                            {/* Right Half (Dark) */}
                            <div className="w-1/2 h-full bg-[#111215] p-2.5 flex flex-col justify-between">
                              <div>
                                <div className="flex justify-end mb-2">
                                  <div className="h-1.5 w-8 bg-[#1e2028] rounded-full" />
                                </div>
                                {/* Layout: Sidebar + Main */}
                                <div className="flex gap-2">
                                  <div className="w-[30%]">
                                    <div className="w-3.5 h-3.5 rounded-full bg-[#2563eb] mb-1.5" />
                                    <div className="h-1 w-full bg-[#1e293b] rounded-full mb-1" />
                                    <div className="h-1 w-3/4 bg-[#1e2028] rounded-full mb-1.5" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-[#23252d]" />
                                  </div>
                                  <div className="w-[70%]">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <div className="h-2 w-12 bg-white rounded-full" />
                                      <div className="h-1.5 w-3 bg-[#1e2028] rounded" />
                                    </div>
                                    <div className="h-1 w-full bg-[#1e2028] rounded-full mb-1" />
                                    <div className="h-1 w-4/5 bg-[#1e2028] rounded-full" />
                                  </div>
                                </div>
                              </div>
                              <div className="flex gap-1 justify-end">
                                <div className="h-2.5 w-6 bg-[#2563eb] rounded-[3px]" />
                                <div className="h-2.5 w-5 border border-[#23252d] bg-[#16171d] rounded-[3px]" />
                              </div>
                            </div>
                          </div>

                          {/* Center "Auto" Pill Badge */}
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 bg-[#16171d] border border-neutral-700/90 rounded-full px-3 py-1 shadow-2xl flex items-center gap-1.5 pointer-events-none">
                            <Monitor className="w-3.5 h-3.5 text-neutral-300 stroke-[2.2]" />
                            <span className="text-[12px] font-semibold text-white tracking-wide">Auto</span>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-[14px] font-medium transition-colors">
                          {theme === "System" ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#2563eb]">
                              <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
                              System
                            </span>
                          ) : (
                            <span className="text-gray-600 dark:text-neutral-400 group-hover:text-gray-900 dark:group-hover:text-neutral-200">
                              System
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 2. LIGHT */}
                      <div 
                        onClick={() => applyTheme("Light")}
                        className="flex flex-col items-center cursor-pointer group"
                      >
                        <div
                          className={`relative w-full aspect-[16/10] rounded-2xl overflow-hidden transition-all text-left bg-white p-3 flex flex-col justify-between ${
                            theme === "Light"
                              ? "border-[2.5px] border-[#2563eb] ring-2 ring-blue-500/20 shadow-lg"
                              : "border border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700"
                          }`}
                        >
                          <div>
                            {/* Window dots & top bar */}
                            <div className="flex items-center justify-between mb-2.5">
                              <div className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-[#ef4444]" />
                                <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                                <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                              </div>
                              <div className="h-1.5 w-14 bg-[#e2e8f0] rounded-full" />
                            </div>

                            {/* Content mockup: sidebar + main */}
                            <div className="flex gap-2.5">
                              <div className="w-[28%]">
                                <div className="w-4 h-4 rounded-full bg-[#2563eb] mb-1.5" />
                                <div className="h-1.5 w-full bg-[#dbeafe] rounded-full mb-1" />
                                <div className="h-1.5 w-3/4 bg-[#e2e8f0] rounded-full mb-2" />
                                <div className="w-3.5 h-3.5 rounded-full bg-[#cbd5e1]" />
                              </div>
                              <div className="w-[72%]">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="h-2.5 w-16 bg-[#0f172a] rounded-full" />
                                  <div className="h-2 w-5 bg-[#eff6ff] rounded" />
                                </div>
                                <div className="h-1.5 w-full bg-[#e2e8f0] rounded-full mb-1" />
                                <div className="h-1.5 w-4/5 bg-[#e2e8f0] rounded-full mb-1" />
                                <div className="h-1.5 w-3/5 bg-[#e2e8f0] rounded-full" />
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-1.5">
                            <div className="h-3 w-8 bg-[#2563eb] rounded-md" />
                            <div className="h-3 w-7 border border-slate-200 bg-white rounded-md" />
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-[14px] font-medium transition-colors">
                          {theme === "Light" ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#2563eb]">
                              <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
                              Light
                            </span>
                          ) : (
                            <span className="text-gray-600 dark:text-neutral-400 group-hover:text-gray-900 dark:group-hover:text-neutral-200">
                              Light
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 3. DARK */}
                      <div 
                        onClick={() => applyTheme("Dark")}
                        className="flex flex-col items-center cursor-pointer group"
                      >
                        <div
                          className={`relative w-full aspect-[16/10] rounded-2xl overflow-hidden transition-all text-left bg-[#111215] p-3 flex flex-col justify-between ${
                            theme === "Dark"
                              ? "border-[2.5px] border-[#2563eb] ring-2 ring-blue-500/20 shadow-lg"
                              : "border border-gray-200 dark:border-neutral-800 hover:border-gray-300 dark:hover:border-neutral-700"
                          }`}
                        >
                          <div>
                            {/* Window dots & top bar */}
                            <div className="flex items-center justify-between mb-2.5">
                              <div className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-[#23252d]" />
                                <span className="w-2 h-2 rounded-full bg-[#23252d]" />
                                <span className="w-2 h-2 rounded-full bg-[#23252d]" />
                              </div>
                              <div className="h-1.5 w-14 bg-[#1e2028] rounded-full" />
                            </div>

                            {/* Content mockup: sidebar + main */}
                            <div className="flex gap-2.5">
                              <div className="w-[28%]">
                                <div className="w-4 h-4 rounded-full bg-[#2563eb] mb-1.5" />
                                <div className="h-1.5 w-full bg-[#1e293b] border border-[#3b82f6]/40 rounded-full mb-1" />
                                <div className="h-1.5 w-3/4 bg-[#1e2028] rounded-full mb-2" />
                                <div className="w-3.5 h-3.5 rounded-full bg-[#23252d]" />
                              </div>
                              <div className="w-[72%]">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="h-2.5 w-16 bg-white rounded-full" />
                                  <div className="h-2 w-5 bg-[#1e2028] rounded" />
                                </div>
                                <div className="h-1.5 w-full bg-[#1e2028] rounded-full mb-1" />
                                <div className="h-1.5 w-4/5 bg-[#1e2028] rounded-full mb-1" />
                                <div className="h-1.5 w-3/5 bg-[#1e2028] rounded-full" />
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-1.5">
                            <div className="h-3 w-8 bg-[#2563eb] rounded-md" />
                            <div className="h-3 w-7 border border-[#23252d] bg-[#16171d] rounded-md" />
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-[14px] font-medium transition-colors">
                          {theme === "Dark" ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#2563eb]">
                              <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
                              Dark
                            </span>
                          ) : (
                            <span className="text-gray-600 dark:text-neutral-400 group-hover:text-gray-900 dark:group-hover:text-neutral-200">
                              Dark
                            </span>
                          )}
                        </div>
                      </div>

                    </div>
                  </div>
              </div>
            )}
            {activeTab === "plan" && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-neutral-100 border-b border-gray-100 dark:border-neutral-800 pb-4">Chambers Tier &amp; Usage</h2>
                <Billing embedded />
              </div>
            )}

                        {activeTab === "overview" && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-neutral-100 border-b border-gray-100 dark:border-neutral-800 pb-4">Account Dashboard</h2>
                {dashboardData ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Current Plan & Usage */}
                    <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-5 shadow-sm">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 mb-4">Current Plan</h3>
                      <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">{dashboardData.plan}</div>
                      <button onClick={() => { setActiveTab('plan'); localStorage.setItem("legal_advisories_settings_tab", "plan"); }} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">Manage Subscription</button>
                    </div>

                    <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-5 shadow-sm">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 mb-4">
                        {dashboardData.plan === 'Free' ? "Today's Usage" : "Monthly Usage"}
                      </h3>
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600 dark:text-neutral-400">AI Chats</span>
                            <span className="font-medium text-gray-900 dark:text-neutral-100">
                              {dashboardData.usage?.chat || 0} / {!dashboardData.limits?.chat || dashboardData.limits.chat === -1 ? 'Unlimited' : dashboardData.limits.chat}
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-neutral-800 rounded-full h-2">
                            <div className="bg-blue-600 h-2 rounded-full" style={{ width: !dashboardData.limits?.chat || dashboardData.limits.chat === -1 ? '100%' : `${dashboardData.limits?.chat > 0 ? Math.min(((dashboardData.usage?.chat || 0) / dashboardData.limits.chat) * 100, 100) : 0}%` }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600 dark:text-neutral-400">Document Analyses</span>
                            <span className="font-medium text-gray-900 dark:text-neutral-100">
                              {dashboardData.usage?.doc || 0} / {!dashboardData.limits?.doc || dashboardData.limits.doc === -1 ? 'Unlimited' : dashboardData.limits.doc}
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-neutral-800 rounded-full h-2">
                            <div className="bg-blue-600 h-2 rounded-full" style={{ width: !dashboardData.limits?.doc || dashboardData.limits.doc === -1 ? '100%' : `${dashboardData.limits?.doc > 0 ? Math.min(((dashboardData.usage?.doc || 0) / dashboardData.limits.doc) * 100, 100) : 0}%` }}></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Payment History */}
                    <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-5 shadow-sm col-span-1 md:col-span-2">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 mb-4">Recent Payments</h3>
                      {dashboardData.billingHistory && dashboardData.billingHistory.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left text-gray-500 dark:text-neutral-400">
                            <thead className="text-xs text-gray-700 dark:text-neutral-300 uppercase bg-gray-50 dark:bg-neutral-800 border-b">
                              <tr>
                                <th className="px-4 py-3">Date</th>
                                <th className="px-4 py-3">Plan</th>
                                <th className="px-4 py-3">Amount</th>
                                <th className="px-4 py-3">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboardData.billingHistory.map((bill: any) => (
                                <tr key={bill.id} className="border-b">
                                  <td className="px-4 py-3">{new Date(bill.created_at).toLocaleDateString()}</td>
                                  <td className="px-4 py-3">{bill.plan}</td>
                                  <td className="px-4 py-3">₹{bill.amount}</td>
                                  <td className="px-4 py-3">
                                    <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">{bill.status}</span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-neutral-400">No payment history found.</p>
                      )}
                    </div>

                    {/* Saved Documents */}
                    <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-5 shadow-sm col-span-1 md:col-span-2">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-neutral-100 mb-4">Saved Documents</h3>
                      {dashboardData.savedDocs && dashboardData.savedDocs.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left text-gray-500 dark:text-neutral-400">
                            <thead className="text-xs text-gray-700 dark:text-neutral-300 uppercase bg-gray-50 dark:bg-neutral-800 border-b">
                              <tr>
                                <th className="px-4 py-3">Date</th>
                                <th className="px-4 py-3">Title</th>
                                <th className="px-4 py-3">Type</th>
                                <th className="px-4 py-3">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboardData.savedDocs.map((doc: any) => (
                                <tr key={doc.id} className="border-b">
                                  <td className="px-4 py-3">{new Date(doc.created_at).toLocaleDateString()}</td>
                                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-neutral-100">{doc.title || "Untitled Document"}</td>
                                  <td className="px-4 py-3">{doc.type || "Analysis"}</td>
                                  <td className="px-4 py-3">
                                    <button className="text-blue-600 hover:underline">View</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-neutral-400">No saved documents found.</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 dark:text-neutral-400">Loading dashboard...</div>
                )}
              </div>
            )}

            {activeTab === "account" && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-neutral-100 border-b border-gray-100 dark:border-neutral-800 pb-4">Account Profile</h2>
                
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-neutral-800 flex items-center justify-center text-gray-400 dark:text-neutral-500 text-2xl font-medium overflow-hidden">
                    {user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span aria-hidden="true">{((firstName || user?.email || "L").trim()[0] || "L").toUpperCase()}{((lastName || "").trim()[0] || "").toUpperCase()}</span>
                    )}
                  </div>
                  <div>
                    <button onClick={() => setSaveMessage({ type: 'error', text: 'Avatar yahan se badalna abhi available nahi hai. Google account ki photo apne aap dikhti hai.' })} className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 text-gray-800 dark:text-neutral-200 px-4 py-2 rounded-lg text-[13px] font-semibold hover:bg-gray-50 dark:bg-neutral-800 transition-colors shadow-sm mb-2">
                      Change Avatar
                    </button>
                    <p className="text-[12px] text-gray-500 dark:text-neutral-400">Photo na ho to naam ke initials dikhte hain.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
                  <div className="space-y-2">
                    <label className="text-[13px] font-medium text-gray-700 dark:text-neutral-300">First Name</label>
                    <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-800 rounded-lg text-[14px] outline-none focus:border-blue-500 transition-colors" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[13px] font-medium text-gray-700 dark:text-neutral-300">Last Name</label>
                    <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-800 rounded-lg text-[14px] outline-none focus:border-blue-500 transition-colors" />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-[13px] font-medium text-gray-700 dark:text-neutral-300">Email Address</label>
                    <input type="email" value={email} readOnly aria-readonly="true" title="Email yahan se nahi badalta" className="w-full px-3 py-2 border border-gray-200 dark:border-neutral-800 rounded-lg text-[14px] outline-none bg-gray-50 dark:bg-neutral-900 text-gray-500 dark:text-neutral-400 cursor-not-allowed" />
                    <p className="text-[12px] text-gray-500 dark:text-neutral-400">Login email yahan se nahi badalta. Badalna ho to support se sampark karein.</p>
                  </div>
                </div>

                <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  {saveMessage && (
                    <p className={`text-[13px] font-medium ${saveMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                      {saveMessage.text}
                    </p>
                  )}
                  <div className="flex-1" />
                  <button 
                    onClick={handleSaveChanges}
                    disabled={isSaving}
                    className="w-full sm:w-auto bg-black dark:bg-white text-white dark:text-black px-8 py-2.5 rounded-lg text-[14px] font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-all shadow-sm active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </div>
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-neutral-100 border-b border-gray-100 dark:border-neutral-800 pb-4">Notification Preferences</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-gray-50">
                    <div>
                      <h3 className="text-[14px] font-medium text-gray-900 dark:text-neutral-100">Email Notifications</h3>
                      <p className="text-[13px] text-gray-500 dark:text-neutral-400">Receive daily summaries and important alerts via email.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={notifyEmail} onChange={e => saveToggle("legal_advisories_notify_email", e.target.checked, setNotifyEmail)} />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-neutral-900 after:border-gray-300 dark:border-neutral-700 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-gray-50">
                    <div>
                      <h3 className="text-[14px] font-medium text-gray-900 dark:text-neutral-100">Push Notifications</h3>
                      <p className="text-[13px] text-gray-500 dark:text-neutral-400">Get real-time alerts in your browser.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={notifyPush} onChange={e => saveToggle("legal_advisories_notify_push", e.target.checked, setNotifyPush)} />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-neutral-900 after:border-gray-300 dark:border-neutral-700 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <h3 className="text-[14px] font-medium text-gray-900 dark:text-neutral-100">Marketing Emails</h3>
                      <p className="text-[13px] text-gray-500 dark:text-neutral-400">Receive offers, product updates, and news.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={notifyMarketing} onChange={e => saveToggle("legal_advisories_notify_marketing", e.target.checked, setNotifyMarketing)} />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-neutral-900 after:border-gray-300 dark:border-neutral-700 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "privacy" && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-neutral-100 border-b border-gray-100 dark:border-neutral-800 pb-4">Privacy & Security</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-gray-50">
                    <div>
                      <h3 className="text-[14px] font-medium text-gray-900 dark:text-neutral-100">Data Sharing</h3>
                      <p className="text-[13px] text-gray-500 dark:text-neutral-400">Allow anonymous data collection to improve the product.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={dataSharing} onChange={e => saveToggle("legal_advisories_data_sharing", e.target.checked, setDataSharing)} />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-neutral-900 after:border-gray-300 dark:border-neutral-700 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-gray-50">
                    <div>
                      <h3 className="text-[14px] font-medium text-gray-900 dark:text-neutral-100">Two-Factor Authentication (2FA)</h3>
                      <p className="text-[13px] text-gray-500 dark:text-neutral-400">Add an extra layer of security to your account.</p>
                    </div>
                    <button onClick={() => setPrivacyNotice("2FA abhi available nahi hai. Apne Google/email account par strong password aur wahan ka 2FA on rakhein.")} className="px-4 py-2 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-neutral-300 text-[13px] font-medium rounded-lg hover:bg-gray-50 dark:bg-neutral-800 transition-colors">
                      Enable 2FA
                    </button>
                  </div>
                  <div className="py-3">
                    <h3 className="text-[14px] font-medium text-red-600 mb-1">Danger Zone</h3>
                    <p className="text-[13px] text-gray-500 dark:text-neutral-400 mb-3">Permanently delete your account and all data.</p>
                    <button onClick={() => setPrivacyNotice("Account delete karne ke liye support se sampark karein: legaladvisoriesofficial@gmail.com — pehchan verify karke hum account aur data delete karenge.")} className="px-4 py-2 bg-red-50 text-red-600 border border-red-100 text-[13px] font-medium rounded-lg hover:bg-red-100 transition-colors">
                      Delete Account
                    </button>
                    {privacyNotice && <p role="status" className="text-[13px] text-gray-600 dark:text-neutral-300 mt-3">{privacyNotice}</p>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
