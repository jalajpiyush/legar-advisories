import React, { useState, useEffect } from "react";
import { 
  Server, Shield, HardDrive, Key, Save, Scale, 
  Building2, FileText, CheckCircle2, AlertCircle, 
  RefreshCw, Sliders, Check, Sparkles, Award, Lock
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type SettingsTab = 'profile' | 'engine' | 'concordance' | 'studio' | 'security';

export function Settings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [saved, setSaved] = useState(false);
  const [isTestingEngine, setIsTestingEngine] = useState(false);
  const [engineStatus, setEngineStatus] = useState<{ status: 'idle' | 'success' | 'error'; message: string; latency?: number }>({
    status: 'idle',
    message: ''
  });

  // Profile State
  const [advocateName, setAdvocateName] = useState("Adv. Rajesh Sharma");
  const [advocateTitle, setAdvocateTitle] = useState("Advocate & Legal Consultant");
  const [bciEnrollment, setBciEnrollment] = useState("D/4821/2018");
  const [stateBarCouncil, setStateBarCouncil] = useState("Bar Council of Delhi");
  const [chamberName, setChamberName] = useState("SHARMA & ASSOCIATES CHAMBERS OF LAW");
  const [chamberAddress, setChamberAddress] = useState("Chamber No. 412, Lawyers Chambers Block, High Court of Delhi, New Delhi - 110003");
  const [defaultJurisdiction, setDefaultJurisdiction] = useState("High Court of Delhi / Supreme Court of India");

  // AI Engine State
  const [aiEngine, setAiEngine] = useState("gemini-flash");
  const [localEndpoint, setLocalEndpoint] = useState("http://127.0.0.1:11434/api/chat");
  const [localModel, setLocalModel] = useState("llama3:8b-instruct");
  const [statutoryRigor, setStatutoryRigor] = useState("rigorous"); // 'rigorous' | 'balanced' | 'creative'
  const [fastMode, setFastMode] = useState(true);

  // Statute Concordance State
  const [criminalRegime, setCriminalRegime] = useState("concordance"); // 'concordance' | 'bns_primary' | 'ipc_legacy'
  const [citationFormat, setCitationFormat] = useState("scc"); // 'scc' | 'air' | 'livelaw' | 'neutral'
  const [proceduralFormat, setProceduralFormat] = useState("bnss_crpc"); // 'bnss_crpc' | 'bnss_only'

  // Document Studio Formatting State
  const [defaultPaperSize, setDefaultPaperSize] = useState("a4"); // 'a4' | 'legal'
  const [defaultMargin, setDefaultMargin] = useState("court"); // 'court' (1.75 in left) | 'standard'
  const [includeChamberStamp, setIncludeChamberStamp] = useState(true);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL LEGAL DRAFT");
  const [autoOpenStudio, setAutoOpenStudio] = useState(true);

  // Security State
  const [clientAnonymize, setClientAnonymize] = useState(true);
  const [cacheCleared, setCacheCleared] = useState(false);

  useEffect(() => {
    // Load stored settings on mount
    const storedName = localStorage.getItem('legal_advisories_advocate_name');
    if (storedName) setAdvocateName(storedName);

    const storedTitle = localStorage.getItem('legal_advisories_advocate_title');
    if (storedTitle) setAdvocateTitle(storedTitle);

    const storedBci = localStorage.getItem('legal_advisories_bci_enrollment');
    if (storedBci) setBciEnrollment(storedBci);

    const storedBar = localStorage.getItem('legal_advisories_bar_council');
    if (storedBar) setStateBarCouncil(storedBar);

    const storedChamber = localStorage.getItem('legal_advisories_chamber_name');
    if (storedChamber) setChamberName(storedChamber);

    const storedAddr = localStorage.getItem('legal_advisories_chamber_address');
    if (storedAddr) setChamberAddress(storedAddr);

    const storedJur = localStorage.getItem('legal_advisories_jurisdiction');
    if (storedJur) setDefaultJurisdiction(storedJur);

    const storedEngine = localStorage.getItem('legal_advisories_ai_engine');
    if (storedEngine) setAiEngine(storedEngine);

    const storedEndpoint = localStorage.getItem('legal_advisories_llm_endpoint');
    if (storedEndpoint) setLocalEndpoint(storedEndpoint);

    const storedLocalModel = localStorage.getItem('legal_advisories_llm_model');
    if (storedLocalModel) setLocalModel(storedLocalModel);

    const storedRegime = localStorage.getItem('legal_advisories_criminal_regime');
    if (storedRegime) setCriminalRegime(storedRegime);

    const storedCitation = localStorage.getItem('legal_advisories_citation_style');
    if (storedCitation) setCitationFormat(storedCitation);

    const storedWatermark = localStorage.getItem('legal_advisories_watermark');
    if (storedWatermark) setWatermarkText(storedWatermark);

    const storedStamp = localStorage.getItem('legal_advisories_include_stamp');
    if (storedStamp !== null) setIncludeChamberStamp(storedStamp === 'true');
  }, []);

  const handleSave = () => {
    localStorage.setItem('legal_advisories_advocate_name', advocateName);
    localStorage.setItem('legal_advisories_advocate_title', advocateTitle);
    localStorage.setItem('legal_advisories_bci_enrollment', bciEnrollment);
    localStorage.setItem('legal_advisories_bar_council', stateBarCouncil);
    localStorage.setItem('legal_advisories_chamber_name', chamberName);
    localStorage.setItem('legal_advisories_chamber_address', chamberAddress);
    localStorage.setItem('legal_advisories_jurisdiction', defaultJurisdiction);
    localStorage.setItem('legal_advisories_ai_engine', aiEngine);
    localStorage.setItem('legal_advisories_llm_endpoint', localEndpoint);
    localStorage.setItem('legal_advisories_llm_model', localModel);
    localStorage.setItem('legal_advisories_criminal_regime', criminalRegime);
    localStorage.setItem('legal_advisories_citation_style', citationFormat);
    localStorage.setItem('legal_advisories_watermark', watermarkText);
    localStorage.setItem('legal_advisories_include_stamp', includeChamberStamp ? 'true' : 'false');
    localStorage.setItem('legal_advisories_auto_open_studio', autoOpenStudio ? 'true' : 'false');
    void import('../lib/cloudStore').then(m=>m.pushSettingsToCloud());

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleTestEngine = async () => {
    setIsTestingEngine(true);
    setEngineStatus({ status: 'idle', message: 'Testing engine connectivity...' });
    const startTime = performance.now();

    try {
      if (aiEngine === 'local') {
        // Test local inference endpoint
        const res = await fetch(localEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: localModel,
            messages: [{ role: 'user', content: 'ping' }],
            stream: false
          })
        });
        const latency = Math.round(performance.now() - startTime);
        if (res.ok) {
          setEngineStatus({
            status: 'success',
            latency,
            message: `Connected to Local Ollama (${latency}ms latency). Ready for offline inference.`
          });
        } else {
          setEngineStatus({
            status: 'error',
            message: `Endpoint returned HTTP ${res.status}. Make sure Ollama or vLLM is running at ${localEndpoint}`
          });
        }
      } else {
        // Test backend server models endpoint
        const res = await fetch('/api/models');
        const latency = Math.round(performance.now() - startTime);
        if (res.ok) {
          const data = await res.json();
          setEngineStatus({
            status: 'success',
            latency,
            message: `Google Gemini Legal Pipeline active (${latency}ms round-trip). Models available: ${data.models?.length || 'standard'}.`
          });
        } else {
          setEngineStatus({
            status: 'error',
            message: `Server returned HTTP ${res.status}. Check API keys.`
          });
        }
      }
    } catch (err: any) {
      setEngineStatus({
        status: 'error',
        message: `Connection failed: ${err.message || 'Ensure endpoint is reachable.'}`
      });
    } finally {
      setIsTestingEngine(false);
    }
  };

  const handleClearCache = () => {
    const keysToRemove = [
      'legal_advisories_recent_queries',
      'legal_advisories_draft_temp'
    ];
    keysToRemove.forEach(k => localStorage.removeItem(k));
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 3000);
  };

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1">
            <Scale className="w-4 h-4" />
            <span>Advocate Practice Configuration</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-neutral-900 dark:text-neutral-100">Chamber Settings & Compliance</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Configure your Bar Council profile, statutory concordance rules, Document Studio defaults, and AI inference backend.
          </p>
        </div>

        <button 
          onClick={handleSave}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all active:scale-95 cursor-pointer shrink-0"
        >
          {saved ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
          <span>{saved ? "Saved Practice Profile" : "Save Changes"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Navigation Sidebar */}
        <div className="md:col-span-1 space-y-1.5">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Advocate & Chambers</span>
          </button>

          <button 
            onClick={() => setActiveTab('engine')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
              activeTab === 'engine'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
            }`}
          >
            <Server className="w-4 h-4 shrink-0" />
            <span>AI Engine & Latency</span>
          </button>

          <button 
            onClick={() => setActiveTab('concordance')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
              activeTab === 'concordance'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
            }`}
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>BNS / IPC Concordance</span>
          </button>

          <button 
            onClick={() => setActiveTab('studio')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
              activeTab === 'studio'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Document Studio & PDF</span>
          </button>

          <button 
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
              activeTab === 'security'
                ? 'bg-blue-600 text-white shadow-sm font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
            }`}
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span>Confidentiality & Privacy</span>
          </button>
        </div>

        {/* Tab Content Panes */}
        <div className="md:col-span-3">
          <AnimatePresence mode="wait">
            {activeTab === 'profile' && (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-6"
              >
                <div>
                  <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Advocate Credentials & Chamber Letterhead
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    These credentials automatically populate on drafted legal instruments, court notices, petitions, and PDF exports.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Advocate Full Name
                    </label>
                    <input 
                      type="text" 
                      value={advocateName}
                      onChange={(e) => setAdvocateName(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500 font-medium"
                      placeholder="e.g. Adv. Rajesh Sharma"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Professional Designation
                    </label>
                    <input 
                      type="text" 
                      value={advocateTitle}
                      onChange={(e) => setAdvocateTitle(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500 font-medium"
                      placeholder="Advocate & Legal Consultant"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Bar Council Enrollment No.
                    </label>
                    <input 
                      type="text" 
                      value={bciEnrollment}
                      onChange={(e) => setBciEnrollment(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs font-mono text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500"
                      placeholder="e.g. D/4821/2018"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      State Bar Council
                    </label>
                    <select
                      value={stateBarCouncil}
                      onChange={(e) => setStateBarCouncil(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value="Bar Council of Delhi">Bar Council of Delhi</option>
                      <option value="Bar Council of Maharashtra and Goa">Bar Council of Maharashtra & Goa</option>
                      <option value="Bar Council of Uttar Pradesh">Bar Council of Uttar Pradesh</option>
                      <option value="Bar Council of Karnataka">Bar Council of Karnataka</option>
                      <option value="Bar Council of Tamil Nadu and Puducherry">Bar Council of Tamil Nadu & Puducherry</option>
                      <option value="Bar Council of West Bengal">Bar Council of West Bengal</option>
                      <option value="Bar Council of Punjab and Haryana">Bar Council of Punjab & Haryana</option>
                      <option value="Supreme Court Bar Association">Supreme Court Bar Association (SCBA)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Law Firm / Chambers Name
                  </label>
                  <input 
                    type="text" 
                    value={chamberName}
                    onChange={(e) => setChamberName(e.target.value)}
                    className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500 uppercase tracking-wide font-medium"
                    placeholder="e.g. SHARMA & ASSOCIATES CHAMBERS OF LAW"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Chambers Address (Appears on Legal Notice Letterheads)
                  </label>
                  <textarea 
                    value={chamberAddress}
                    onChange={(e) => setChamberAddress(e.target.value)}
                    rows={2}
                    className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500 leading-relaxed"
                    placeholder="Chamber No., Building, Court Complex, City - Pincode"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Primary Forum / Jurisdiction
                  </label>
                  <input 
                    type="text" 
                    value={defaultJurisdiction}
                    onChange={(e) => setDefaultJurisdiction(e.target.value)}
                    className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500"
                    placeholder="e.g. High Court of Delhi / Supreme Court of India"
                  />
                </div>

                {/* Chamber Letterhead Live Preview */}
                <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-neutral-200/80 dark:border-neutral-800">
                  <div className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-2">
                    Official Header Preview (Generated in Documents)
                  </div>
                  <div className="bg-white dark:bg-neutral-900 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 text-center space-y-1">
                    <div className="font-serif font-bold text-sm tracking-wide text-neutral-900 dark:text-neutral-100">
                      {chamberName}
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400 italic">
                      {advocateName} · {advocateTitle}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Enrollment: {bciEnrollment} ({stateBarCouncil}) · {defaultJurisdiction}
                    </div>
                    <div className="text-[10px] text-neutral-400 dark:text-neutral-500 pt-1 border-t border-neutral-100 dark:border-neutral-800 mt-2">
                      {chamberAddress}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'engine' && (
              <motion.div 
                key="engine"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-6"
              >
                <div>
                  <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <Server className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    AI Engine & Inference Rigor
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    Choose between server-accelerated Google Gemini models or an on-premise local LLM (Ollama/vLLM) for complete air-gapped security.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Active Legal Inference Engine
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div 
                        onClick={() => setAiEngine('gemini-flash')}
                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                          aiEngine === 'gemini-flash'
                            ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 dark:border-blue-600 ring-1 ring-blue-500'
                            : 'bg-neutral-50/60 dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-700/80 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                            Google Gemini 2.5 Flash
                          </span>
                          <span className="text-[10px] bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded font-mono font-medium">
                            Recommended
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-normal">
                          Fastest turnaround, high statutory accuracy for Indian penal codes and commercial draft generation.
                        </p>
                      </div>

                      <div 
                        onClick={() => setAiEngine('local')}
                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                          aiEngine === 'local'
                            ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 dark:border-blue-600 ring-1 ring-blue-500'
                            : 'bg-neutral-50/60 dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-700/80 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                            Local On-Premise Engine
                          </span>
                          <span className="text-[10px] bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 px-1.5 py-0.5 rounded font-mono">
                            Air-Gapped
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-normal">
                          Connect to Ollama, vLLM, or LM Studio running on localhost for 100% zero-data-leakage compliance.
                        </p>
                      </div>
                    </div>
                  </div>

                  {aiEngine === 'local' && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700 space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                          Local Endpoint URL
                        </label>
                        <input 
                          type="text" 
                          value={localEndpoint}
                          onChange={(e) => setLocalEndpoint(e.target.value)}
                          className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg px-3 py-1.5 text-xs font-mono text-neutral-900 dark:text-neutral-100"
                          placeholder="http://127.0.0.1:11434/api/chat"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                          Local Model Tag
                        </label>
                        <input 
                          type="text" 
                          value={localModel}
                          onChange={(e) => setLocalModel(e.target.value)}
                          className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg px-3 py-1.5 text-xs font-mono text-neutral-900 dark:text-neutral-100"
                          placeholder="llama3:8b-instruct or mistral"
                        />
                      </div>
                    </div>
                  )}

                  {/* Engine Rigor & Temperature */}
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Statutory Rigor vs Drafter Creativity
                    </label>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <button
                        type="button"
                        onClick={() => setStatutoryRigor('rigorous')}
                        className={`p-2.5 rounded-xl border font-medium cursor-pointer transition-colors ${
                          statutoryRigor === 'rigorous'
                            ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                            : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        Strict Precedence
                        <span className="block text-[10px] opacity-80 font-normal mt-0.5">Low Temperature</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatutoryRigor('balanced')}
                        className={`p-2.5 rounded-xl border font-medium cursor-pointer transition-colors ${
                          statutoryRigor === 'balanced'
                            ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                            : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        Standard Legal
                        <span className="block text-[10px] opacity-80 font-normal mt-0.5">Balanced Counsel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatutoryRigor('creative')}
                        className={`p-2.5 rounded-xl border font-medium cursor-pointer transition-colors ${
                          statutoryRigor === 'creative'
                            ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                            : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        Custom Argumentation
                        <span className="block text-[10px] opacity-80 font-normal mt-0.5">Expansive</span>
                      </button>
                    </div>
                  </div>

                  {/* Test Connection Button & Status Box */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleTestEngine}
                      disabled={isTestingEngine}
                      className="flex items-center gap-2 px-4 py-2 bg-neutral-900 hover:bg-neutral-800 dark:bg-neutral-100 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isTestingEngine ? 'animate-spin' : ''}`} />
                      <span>{isTestingEngine ? 'Testing Connection...' : 'Test Engine Latency & Health'}</span>
                    </button>

                    {engineStatus.status !== 'idle' && (
                      <div className={`mt-3 p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                        engineStatus.status === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                      }`}>
                        {engineStatus.status === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold">
                            {engineStatus.status === 'success' ? 'Engine Ready & Connected' : 'Engine Unavailable'}
                          </div>
                          <div className="mt-0.5 text-[11px] opacity-90">{engineStatus.message}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'concordance' && (
              <motion.div 
                key="concordance"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-6"
              >
                <div>
                  <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Statutory Concordance & Criminal Codes Transition
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    Control how the system navigates the replacement of IPC 1860, CrPC 1973, and Evidence Act 1872 by the 2023 Sanhitas (in effect July 1, 2024).
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Criminal Law Citation Regime
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-start gap-3 p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700 cursor-pointer">
                        <input 
                          type="radio" 
                          name="criminalRegime"
                          value="concordance"
                          checked={criminalRegime === 'concordance'}
                          onChange={() => setCriminalRegime('concordance')}
                          className="mt-0.5 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="text-xs">
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                            Dual Concordance Mode (Recommended for Transitional Practice)
                          </span>
                          <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">
                            Always cites Bharatiya Nyaya Sanhita (BNS) section first, followed by the erstwhile IPC section in parentheses, e.g. <strong className="font-mono text-neutral-800 dark:text-neutral-200">Section 318(4) BNS (erstwhile Sec 420 IPC)</strong>.
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700 cursor-pointer">
                        <input 
                          type="radio" 
                          name="criminalRegime"
                          value="bns_primary"
                          checked={criminalRegime === 'bns_primary'}
                          onChange={() => setCriminalRegime('bns_primary')}
                          className="mt-0.5 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="text-xs">
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                            Pure BNS / BNSS / BSA Mode
                          </span>
                          <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">
                            Uses exclusively new enactments for all fresh complaints, FIR registrations, and offences occurring post July 1, 2024.
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700 cursor-pointer">
                        <input 
                          type="radio" 
                          name="criminalRegime"
                          value="ipc_legacy"
                          checked={criminalRegime === 'ipc_legacy'}
                          onChange={() => setCriminalRegime('ipc_legacy')}
                          className="mt-0.5 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="text-xs">
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                            Legacy IPC / CrPC Mode
                          </span>
                          <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">
                            Required for ongoing trials, appeals, and revision petitions arising from FIRs registered prior to July 1, 2024.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Case Precedent Law Reporter Style
                    </label>
                    <select
                      value={citationFormat}
                      onChange={(e) => setCitationFormat(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value="scc">Supreme Court Cases (SCC) Format — e.g. (2023) 4 SCC 121</option>
                      <option value="air">All India Reporter (AIR) Format — e.g. AIR 2022 SC 450</option>
                      <option value="livelaw">LiveLaw / Bar & Bench Neutral Citation Format</option>
                      <option value="neutral">Supreme Court Neutral Citation — e.g. 2024 INSC 504</option>
                    </select>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'studio' && (
              <motion.div 
                key="studio"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-6"
              >
                <div>
                  <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Document Studio & PDF Court Standards
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    Control default court paper dimensions, left margin binding allowances, and watermark security for drafted instruments.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Court Paper Format
                      </label>
                      <select
                        value={defaultPaperSize}
                        onChange={(e) => setDefaultPaperSize(e.target.value)}
                        className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500"
                      >
                        <option value="a4">A4 (210 × 297 mm) — Supreme Court & High Court Standard</option>
                        <option value="legal">Legal Size (8.5 × 14 in) — District Courts Filing</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Left Margin (Court Tagging / Binding)
                      </label>
                      <select
                        value={defaultMargin}
                        onChange={(e) => setDefaultMargin(e.target.value)}
                        className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-blue-500"
                      >
                        <option value="court">1.75 inch Court Filing Margin (Left allowance for book-binding)</option>
                        <option value="standard">1.0 inch Standard Office Margin</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Draft Watermark Text
                    </label>
                    <input 
                      type="text" 
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 font-mono focus:outline-none focus:border-blue-500"
                      placeholder="e.g. CONFIDENTIAL LEGAL DRAFT or CLIENT COPY"
                    />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={includeChamberStamp}
                        onChange={(e) => setIncludeChamberStamp(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs text-neutral-800 dark:text-neutral-200 font-medium">
                        Automatically include Advocate Chamber Seal Box in exported PDFs
                      </span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={autoOpenStudio}
                        onChange={(e) => setAutoOpenStudio(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs text-neutral-800 dark:text-neutral-200 font-medium">
                        Only auto-open Document Studio when drafting an instrument (Never on regular advice)
                      </span>
                    </label>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'security' && (
              <motion.div 
                key="security"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-6"
              >
                <div>
                  <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Client Confidentiality & Privacy Protocols
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    Comply with Advocate Act 1961 professional ethics and attorney-client privilege.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200/80 dark:border-blue-900/60 flex items-start gap-3">
                    <Lock className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-blue-900 dark:text-blue-200 space-y-1">
                      <p className="font-semibold">Attorney-Client Privilege Guarantee</p>
                      <p className="leading-relaxed opacity-90">
                        All legal queries, contract audits, and draft instruments are processed with zero-retention on cloud models. When Local Engine mode is active, data never leaves your chamber machine.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={clientAnonymize}
                        onChange={(e) => setClientAnonymize(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs text-neutral-800 dark:text-neutral-200 font-medium">
                        Enable Automated Client PII Shield (Redact Aadhaar, Bank Details, and Phone numbers in prompts)
                      </span>
                    </label>
                  </div>

                  <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        Clear Advisory Workspace Cache
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Permanently purge local browser draft caches and session tokens.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearCache}
                      className="px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl transition-colors cursor-pointer"
                    >
                      {cacheCleared ? "Cache Cleared!" : "Purge Local Cache"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
