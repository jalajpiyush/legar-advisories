import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, Maximize2, Minimize2, Copy, Check, Download, Printer, 
  Edit3, Eye, FileText, ChevronRight, Hash, Sparkles,
  Stamp, ShieldCheck, Scale, Award, FileCode2,
  Search, Replace, Sliders, Type, Settings2, CornerDownLeft,
  AlertCircle, CheckCircle2, ChevronDown, RefreshCw, Plus,
  FileCheck, AlignLeft, Bookmark, Bold, Italic, Strikethrough,
  Heading1, Heading2, Heading3, List, ListOrdered, Quote, Table,
  Minus, ZoomIn, ZoomOut, RotateCcw, BookmarkPlus, Undo, Redo,
  Sparkle, Tag, Info, ArrowRight, CheckCheck
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { exportToPDF, exportToWord, exportToMarkdown, exportToText } from '../lib/exportUtils';

export interface DocumentStudioItem {
  id?: string;
  title: string;
  content: string;
  type?: string;
  createdAt?: string;
}

interface DocumentStudioPanelProps {
  document: DocumentStudioItem;
  isOpen: boolean;
  onClose: () => void;
  onUpdateContent?: (newContent: string) => void;
}

const BOILERPLATE_CLAUSES = [
  {
    id: 'jurisdiction',
    title: 'Jurisdiction & Governing Law',
    category: 'Standard',
    summary: 'Exclusive jurisdiction of competent courts in India.',
    clause: `\n\n### JURISDICTION & GOVERNING LAW\nThis instrument and all claims or disputes arising out of or in connection with it shall be governed by, and construed in accordance with, the laws of the Republic of India. The competent courts situated at [CITY/FORUM, e.g., New Delhi] shall have exclusive territorial and subject-matter jurisdiction to entertain and adjudicate any proceedings arising hereunder.`
  },
  {
    id: 'arbitration',
    title: 'Arbitration & Dispute Resolution',
    category: 'Dispute',
    summary: 'Binding arbitration under Arbitration & Conciliation Act, 1996.',
    clause: `\n\n### ARBITRATION & DISPUTE RESOLUTION\nAny dispute, controversy, or claim arising out of, or relating to, this instrument—including its execution, validity, interpretation, breach, or termination—shall be referred to and finally resolved by binding arbitration in accordance with the provisions of the Arbitration and Conciliation Act, 1996. The arbitral tribunal shall consist of a sole arbitrator appointed mutually by the parties. The seat and venue of arbitration shall be [CITY, e.g., New Delhi], and the language of the proceedings shall be English.`
  },
  {
    id: 'confidentiality',
    title: 'Confidentiality & Non-Disclosure',
    category: 'Protective',
    summary: 'Strict confidentiality obligations for non-public data.',
    clause: `\n\n### CONFIDENTIALITY OBLIGATIONS\nEach party undertakes to maintain strict confidentiality of all non-public, proprietary, financial, and operational information disclosed by the other party in connection with this instrument. Neither party shall disclose such proprietary material to any third party without prior written consent, except where required by mandatory operation of law or by an order of a competent judicial authority.`
  },
  {
    id: 'severability',
    title: 'Severability of Clauses',
    category: 'Standard',
    summary: 'Invalid provisions will not invalidate remaining terms.',
    clause: `\n\n### SEVERABILITY\nIf any provision or clause of this instrument is adjudicated to be illegal, invalid, or unenforceable under applicable Indian law, such provision shall be severed, and the remaining provisions of this instrument shall continue in full legal force and effect as if the severed provision had never formed part hereof.`
  },
  {
    id: 'force_majeure',
    title: 'Force Majeure',
    category: 'Standard',
    summary: 'Relief from liability during unforeseen catastrophic events.',
    clause: `\n\n### FORCE MAJEURE\nNeither party shall be held liable or in default for failure or delay in the performance of its contractual obligations where such failure results directly from causes beyond its reasonable control, including acts of God, extreme natural calamity, war, civil commotion, pandemic, epidemic, or restrictive statutory enactments.`
  },
  {
    id: 'sec138_demand',
    title: 'Sec 138 NI Act Statutory Demand',
    category: 'Notice',
    summary: '15-day statutory payment notice with BNS / NI Act penal warning.',
    clause: `\n\n### STATUTORY DEMAND & NOTICE PERIOD\nYou, the Noticee, are hereby called upon through this legal notice to remit and pay the full dishonoured amount of Rs. [AMOUNT]/- (Rupees [AMOUNT IN WORDS] only) to the Complainant within a period of 15 (fifteen) clear days from the date of receipt of this notice. Please take note that in the event of default or failure to pay the said amount within the stipulated 15 days, my client shall be constrained to institute criminal proceedings against you under Section 138 of the Negotiable Instruments Act, 1881 and Section 318 of the Bharatiya Nyaya Sanhita, 2023 in the competent Magistrate Court, entirely at your risk, cost, and legal consequences.`
  },
  {
    id: 'affidavit_verification',
    title: 'Affidavit Verification Clause',
    category: 'Pleadings',
    summary: 'Standard solemn affirmation and verification for affidavits & petitions.',
    clause: `\n\n### VERIFICATION\nI, [DEPONENT FULL NAME], son/daughter of [FATHER/SPOUSE NAME], aged about [AGE] years, residing at [FULL RESIDENTIAL ADDRESS], do hereby solemnly affirm and state on oath as under:\n1. That I am the Deponent / Petitioner in the accompanying matter and am fully conversant with the facts and circumstances of the case.\n2. That the statements made in paragraphs [1 to X] are true and correct to my personal knowledge, and statements in paragraphs [Y to Z] are based on legal records and legal advice received which I believe to be true.\n3. That no part of this affidavit is false and no material fact has been concealed therefrom.\n\nVerified at [PLACE, e.g., New Delhi] on this [DAY] day of [MONTH], 2025.\n\nDEPONENT`
  },
  {
    id: 'indemnity',
    title: 'Indemnity & Hold Harmless',
    category: 'Protective',
    summary: 'Full indemnification against losses, damages, claims, and costs.',
    clause: `\n\n### INDEMNIFICATION\nThe Second Party hereby unconditionally agrees to defend, indemnify, and hold harmless the First Party, its directors, officers, agents, and legal representatives from and against any and all claims, liabilities, losses, damages, penalties, and legal expenses (including reasonable advocate fees) arising out of or resulting from any breach of representation, warranty, or covenant contained in this instrument.`
  }
];

export function DocumentStudioPanel({
  document,
  isOpen,
  onClose,
  onUpdateContent,
}: DocumentStudioPanelProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'preview' | 'redline' | 'edit'>('preview');
  const [content, setContent] = useState(document.content);
  const [docTitle, setDocTitle] = useState(document.title || 'Drafted Legal Instrument');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSealStamped, setIsSealStamped] = useState(true);

  // Drawers & Tools
  const [showPlaceholderAssistant, setShowPlaceholderAssistant] = useState(false);
  const [showClauseMenu, setShowClauseMenu] = useState(false);
  const [showTypographySettings, setShowTypographySettings] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);

  // Boilerplate category & search state
  const [clauseCategory, setClauseCategory] = useState<string>('All');
  const [clauseSearch, setClauseSearch] = useState<string>('');
  const [lastInsertedClauseId, setLastInsertedClauseId] = useState<string | null>(null);

  // Typography & Canvas State
  const [fontFamily, setFontFamily] = useState<'serif' | 'sans' | 'mono'>('serif');
  const [lineSpacing, setLineSpacing] = useState<'normal' | 'relaxed' | 'double'>('relaxed');
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [pageMargin, setPageMargin] = useState<'compact' | 'normal' | 'wide'>('normal');
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  // Find & Replace State
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [replaceFeedback, setReplaceFeedback] = useState<string | null>(null);

  // Fill-in Placeholders State
  const [placeholderValues, setPlaceholderValues] = useState<{ [key: string]: string }>({});

  // Redline Audit Filter
  const [auditFilter, setAuditFilter] = useState<'all' | 'placeholders' | 'statutes'>('all');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync internal state when prop changes
  useEffect(() => {
    setContent(document.content);
    setDocTitle(document.title || 'Drafted Legal Instrument');
  }, [document.content, document.title]);

  // Extract bracketed placeholders e.g. [PARTY NAME], [AMOUNT]
  const detectedPlaceholders = useMemo(() => {
    const matches = content.match(/\[([A-Z0-9_\s\/\-\.,]+)\]/g) || [];
    return Array.from(new Set(matches));
  }, [content]);

  // Placeholders filled count
  const filledPlaceholdersCount = useMemo(() => {
    return detectedPlaceholders.filter(ph => placeholderValues[ph] && placeholderValues[ph].trim().length > 0).length;
  }, [detectedPlaceholders, placeholderValues]);

  // Extract statutory citations
  const citationMatches = useMemo(() => {
    return content.match(/(?:Section|Sec\.|Order|Article|Art\.)\s+\d+[\w\s()\-–,.]*(?:BNS|BNSS|IPC|CrPC|CPC|Negotiable Instruments Act|NI Act|Contract Act|Transfer of Property Act|TPA|Constitution|Arbitration)/gi) || [];
  }, [content]);

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const charCount = content.length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 380));

  // Find & replace search matches count
  const searchMatchCount = useMemo(() => {
    if (!searchQuery.trim()) return 0;
    try {
      const flags = matchCase ? 'g' : 'gi';
      const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = content.match(new RegExp(escaped, flags));
      return matches ? matches.length : 0;
    } catch {
      return 0;
    }
  }, [content, searchQuery, matchCase]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleContentChange = (newVal: string) => {
    setContent(newVal);
    if (onUpdateContent) onUpdateContent(newVal);
  };

  // Replace all placeholders with user entered values
  const handleApplyPlaceholders = () => {
    let updated = content;
    let appliedCount = 0;
    Object.entries(placeholderValues).forEach(([ph, val]) => {
      if (val && val.trim()) {
        updated = updated.split(ph).join(val.trim());
        appliedCount++;
      }
    });
    handleContentChange(updated);
    setShowPlaceholderAssistant(false);
  };

  // Quick fill sample data for demonstration / testing
  const handleAutofillDemoData = () => {
    const demoMap: Record<string, string> = {
      '[CITY]': 'New Delhi',
      '[CITY/FORUM, e.g., New Delhi]': 'New Delhi',
      '[PLACE, e.g., New Delhi]': 'New Delhi',
      '[FORUM]': 'High Court of Delhi',
      '[AMOUNT]': '15,00,000',
      '[AMOUNT IN WORDS]': 'Fifteen Lakhs',
      '[DEPONENT FULL NAME]': 'Shri Rajesh Kumar Sharma',
      '[FATHER/SPOUSE NAME]': 'Late Shri M. L. Sharma',
      '[AGE]': '48',
      '[FULL RESIDENTIAL ADDRESS]': 'B-4/12, Safdarjung Enclave, New Delhi - 110029',
      '[DAY]': '14th',
      '[MONTH]': 'October',
      '[NOTICEE NAME]': 'Vikas Aggarwal, Managing Director',
      '[CHEQUE NUMBER]': '004821',
      '[DATE]': '15th September 2025',
      '[BANK NAME]': 'State Bank of India, Parliament Street Branch'
    };

    const newValues: Record<string, string> = { ...placeholderValues };
    detectedPlaceholders.forEach(ph => {
      if (demoMap[ph]) {
        newValues[ph] = demoMap[ph];
      } else {
        // Generic smart fallback
        if (ph.toLowerCase().includes('name')) newValues[ph] = 'Shri Rajesh Sharma';
        else if (ph.toLowerCase().includes('amount')) newValues[ph] = '12,50,000';
        else if (ph.toLowerCase().includes('date')) newValues[ph] = new Date().toLocaleDateString('en-IN');
        else if (ph.toLowerCase().includes('court') || ph.toLowerCase().includes('forum')) newValues[ph] = 'District Court, Saket';
        else newValues[ph] = 'Customized Entry';
      }
    });
    setPlaceholderValues(newValues);
  };

  // Insert a boilerplate legal clause into content
  const handleInsertClause = (clauseObj: typeof BOILERPLATE_CLAUSES[0]) => {
    const updated = content + clauseObj.clause;
    handleContentChange(updated);
    setLastInsertedClauseId(clauseObj.id);
    setTimeout(() => setLastInsertedClauseId(null), 2500);
  };

  // Find and replace text
  const handleFindReplaceAll = () => {
    if (!searchQuery) return;
    try {
      const flags = matchCase ? 'g' : 'gi';
      const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, flags);
      const matches = content.match(regex);
      const count = matches ? matches.length : 0;
      if (count > 0) {
        const updated = content.replace(regex, replaceQuery);
        handleContentChange(updated);
        setReplaceFeedback(`Replaced ${count} occurrence${count > 1 ? 's' : ''}`);
      } else {
        setReplaceFeedback('No matches found');
      }
      setTimeout(() => setReplaceFeedback(null), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  // Formatting helpers for the markdown toolbar
  const applyFormatting = (prefix: string, suffix: string = '', placeholder: string = 'text') => {
    if (viewMode !== 'edit') {
      setViewMode('edit');
    }
    setTimeout(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selected = content.substring(start, end);
      const textToWrap = selected || placeholder;
      const replacement = `${prefix}${textToWrap}${suffix}`;

      const updated = content.substring(0, start) + replacement + content.substring(end);
      handleContentChange(updated);

      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(
          start + prefix.length,
          start + prefix.length + textToWrap.length
        );
      }, 50);
    }, 50);
  };

  // Dynamic credentials from settings or defaults
  const chamberName = localStorage.getItem('legal_advisories_chamber_name') || 'LEGAL ADVISORIES DRAFTING CHAMBER';
  const chamberAddress = localStorage.getItem('legal_advisories_chamber_address') || 'High Court Bar Association Chambers, New Delhi 110001';
  const advocateTitle = localStorage.getItem('legal_advisories_advocate_title') || 'Advocates & Legal Consultants';
  const jurisdiction = localStorage.getItem('legal_advisories_jurisdiction') || 'Supreme Court of India / High Court of Delhi';
  const barCouncil = localStorage.getItem('legal_advisories_bar_council') || 'Bar Council of Delhi';
  const bciEnrollment = localStorage.getItem('legal_advisories_bci_enrollment') || 'D/4821/2018';
  const watermarkText = localStorage.getItem('legal_advisories_watermark') || 'CONFIDENTIAL · ATTORNEY-CLIENT PRIVILEGED';

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      await exportToPDF(docTitle, content, {
        chamberName,
        advocateTitle,
        bciEnrollment,
        jurisdiction,
        watermark: watermarkText
      });
    } catch (e) {
      console.error('PDF Export Error:', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportDocx = async () => {
    try {
      setIsExporting(true);
      await exportToWord(docTitle, content);
    } catch (e) {
      console.error(e);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Zoom controls
  const handleZoomIn = () => setZoomLevel(prev => Math.min(140, prev + 10));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(75, prev - 10));
  const handleResetZoom = () => setZoomLevel(100);

  // Formatting classes
  const fontClass = fontFamily === 'serif' ? 'font-serif' : fontFamily === 'mono' ? 'font-mono' : 'font-sans';
  const leadingClass = lineSpacing === 'normal' ? 'leading-normal' : lineSpacing === 'double' ? 'leading-loose' : 'leading-relaxed';
  const sizeClass = fontSize === 'sm' ? 'text-[13.5px]' : fontSize === 'lg' ? 'text-[16.5px]' : 'text-[15px]';
  const marginClass = pageMargin === 'compact' ? 'p-6 sm:p-8' : pageMargin === 'wide' ? 'p-8 sm:p-14' : 'p-6 sm:p-10';

  // Filtered Boilerplates
  const filteredClauses = useMemo(() => {
    return BOILERPLATE_CLAUSES.filter(c => {
      const matchCat = clauseCategory === 'All' || c.category.toLowerCase() === clauseCategory.toLowerCase();
      const matchQuery = !clauseSearch.trim() || 
        c.title.toLowerCase().includes(clauseSearch.toLowerCase()) || 
        c.summary.toLowerCase().includes(clauseSearch.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [clauseCategory, clauseSearch]);

  return (
    <div 
      className={`h-full flex flex-col bg-[#F9F9FB] dark:bg-[#0B0D11] border-l border-neutral-200/90 dark:border-neutral-800 transition-all duration-200 shadow-2xl z-20 ${
        isFullscreen ? 'fixed inset-0 z-50' : 'relative w-full'
      }`}
    >
      {/* ─────────────────────────────────────────────────────────────────────────────
          1. PRIMARY STUDIO HEADER BAR (Judicial Workstation Navigation & Actions)
         ───────────────────────────────────────────────────────────────────────────── */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-neutral-200/90 dark:border-neutral-800/90 bg-white/95 dark:bg-[#11141A]/95 backdrop-blur-md flex flex-wrap items-center justify-between shrink-0 gap-2.5 z-20">
        
        {/* Left Section: Document Identity, Title & Quick Stats */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs border border-blue-500/30">
            <Scale className="w-4 h-4" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {isEditingTitle ? (
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  onBlur={() => setIsEditingTitle(false)}
                  onKeyDown={(e) => { if (e.key === 'Enter') setIsEditingTitle(false); }}
                  autoFocus
                  className="text-xs sm:text-[13px] font-semibold text-neutral-900 dark:text-neutral-100 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded border border-blue-500 outline-none w-48 sm:w-64"
                />
              ) : (
                <div 
                  onClick={() => setIsEditingTitle(true)}
                  className="group flex items-center gap-1.5 cursor-pointer max-w-[180px] sm:max-w-xs md:max-w-md"
                  title="Click to rename document title"
                >
                  <h2 className="text-xs sm:text-[13px] font-semibold text-neutral-900 dark:text-neutral-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {docTitle}
                  </h2>
                  <Edit3 className="w-3 h-3 text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>
              )}

              <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-mono font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                <Stamp className="w-3 h-3 text-neutral-500" />
                A4 Court Instrument
              </span>
            </div>

            {/* Document Metadata Bar */}
            <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 font-mono mt-0.5">
              <span>{wordCount} words</span>
              <span className="text-neutral-300 dark:text-neutral-700">·</span>
              <span>{estimatedPages} {estimatedPages === 1 ? 'page' : 'pages'}</span>
              
              {detectedPlaceholders.length > 0 && (
                <>
                  <span className="text-neutral-300 dark:text-neutral-700">·</span>
                  <button 
                    onClick={() => {
                      setShowPlaceholderAssistant(!showPlaceholderAssistant);
                      setShowClauseMenu(false);
                      setShowTypographySettings(false);
                      setShowFindReplace(false);
                    }}
                    className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium hover:underline cursor-pointer"
                    title={`${detectedPlaceholders.length} bracketed placeholders need details`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    <span>{detectedPlaceholders.length} blanks</span>
                  </button>
                </>
              )}

              {citationMatches.length > 0 && (
                <>
                  <span className="text-neutral-300 dark:text-neutral-700">·</span>
                  <span className="text-blue-600 dark:text-blue-400 font-medium hidden sm:inline">
                    {citationMatches.length} statutes
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Center & Right Section: View Mode Segmented Bar + Tools + Export Buttons */}
        <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 shrink-0">
          
          {/* VIEW MODE SEGMENTED CONTROL BAR */}
          <div className="flex items-center p-0.5 bg-neutral-100 dark:bg-neutral-800/90 rounded-xl border border-neutral-200/80 dark:border-neutral-700/60 shadow-2xs">
            <button
              onClick={() => setViewMode('preview')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
              title="Court Print & Formal Preview"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Court Copy</span>
            </button>

            <button
              onClick={() => setViewMode('redline')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                viewMode === 'redline'
                  ? 'bg-white dark:bg-neutral-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
              title="Statutory Audit, Citations & Blanks Inspector"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Audit</span>
            </button>

            <button
              onClick={() => setViewMode('edit')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                viewMode === 'edit'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
              title="Direct Live Drafting & Markdown Editor"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Draft</span>
            </button>
          </div>

          <div className="w-px h-5 bg-neutral-200 dark:border-neutral-800 mx-0.5 hidden sm:block" />

          {/* QUICK TOOLS ACTION BAR */}
          <div className="flex items-center gap-1">
            
            {/* Fill-in Placeholders Assistant Button */}
            <button
              onClick={() => {
                setShowPlaceholderAssistant(!showPlaceholderAssistant);
                setShowClauseMenu(false);
                setShowTypographySettings(false);
                setShowFindReplace(false);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                showPlaceholderAssistant
                  ? 'bg-amber-500 text-white border-amber-500 shadow-xs ring-2 ring-amber-400/30'
                  : detectedPlaceholders.length > 0
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800/80 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                  : 'bg-white dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700/50'
              }`}
              title="Interactive Fill-in Assistant for [PLACEHOLDERS]"
            >
              <FileCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden md:inline">Fill Blanks</span>
              {detectedPlaceholders.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-600 text-white font-mono font-bold">
                  {detectedPlaceholders.length}
                </span>
              )}
            </button>

            {/* Standard Legal Boilerplate Clauses Button */}
            <button
              onClick={() => {
                setShowClauseMenu(!showClauseMenu);
                setShowPlaceholderAssistant(false);
                setShowTypographySettings(false);
                setShowFindReplace(false);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                showClauseMenu
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs ring-2 ring-blue-400/30'
                  : 'bg-white dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700/50'
              }`}
              title="Insert standard Indian law boilerplate clauses"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span className="hidden md:inline">Clauses</span>
            </button>

            {/* Typography & Court Formatting Button */}
            <button
              onClick={() => {
                setShowTypographySettings(!showTypographySettings);
                setShowPlaceholderAssistant(false);
                setShowClauseMenu(false);
                setShowFindReplace(false);
              }}
              className={`p-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer active:scale-95 ${
                showTypographySettings
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-900 shadow-xs'
                  : 'bg-white dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700/50'
              }`}
              title="Typography, Margins, Zoom & Court Seal"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>

            {/* Find & Replace Button */}
            <button
              onClick={() => {
                setShowFindReplace(!showFindReplace);
                setShowPlaceholderAssistant(false);
                setShowClauseMenu(false);
                setShowTypographySettings(false);
              }}
              className={`p-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer active:scale-95 ${
                showFindReplace
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-900 shadow-xs'
                  : 'bg-white dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700/50'
              }`}
              title="Find & Replace Text"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="w-px h-5 bg-neutral-200 dark:border-neutral-800 mx-0.5 hidden sm:block" />

          {/* EXPORT ACTION BUTTONS */}
          <div className="flex items-center gap-1.5">
            {/* Primary PDF Export Button */}
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xs hover:shadow transition-all active:scale-95 cursor-pointer disabled:opacity-60 border border-blue-500/20"
              title="Download complete vector legal PDF with court margins and stamp"
            >
              {isExporting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>PDF</span>
            </button>

            {/* Word .docx Export Button */}
            <button
              onClick={handleExportDocx}
              disabled={isExporting}
              className="hidden md:flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700/50 transition-all cursor-pointer active:scale-95 shadow-2xs"
              title="Download Word (.docx) instrument"
            >
              <span>Word</span>
            </button>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              className="p-1.5 rounded-xl border border-neutral-200/80 dark:border-neutral-700/60 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all cursor-pointer active:scale-95"
              title="Print formal court copy"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            {/* Copy Button */}
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-xl border border-neutral-200/80 dark:border-neutral-700/60 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all cursor-pointer active:scale-95"
              title="Copy plain markdown text"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            {/* Fullscreen Button */}
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-xl text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Studio'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Close Studio Button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-neutral-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all cursor-pointer"
              title="Close Document Studio"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────────
          2. LEGAL DRAFTING TOOLBAR (When in Draft/Edit Mode or preview formatting)
         ───────────────────────────────────────────────────────────────────────────── */}
      {viewMode === 'edit' && (
        <div className="px-3 sm:px-4 py-2 border-b border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/90 dark:bg-[#12151C]/90 flex items-center justify-between overflow-x-auto text-xs shrink-0 gap-2">
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500 mr-1 select-none">
              FORMAT:
            </span>

            {/* Bold */}
            <button
              onClick={() => applyFormatting('**', '**', 'bold text')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold transition-colors cursor-pointer"
              title="Bold (**text**)"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>

            {/* Italic */}
            <button
              onClick={() => applyFormatting('*', '*', 'italic text')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 italic transition-colors cursor-pointer"
              title="Italic (*text*)"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            {/* Heading 1 (Court Title) */}
            <button
              onClick={() => applyFormatting('\n# ', '\n', 'IN THE COURT OF...')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-serif font-bold transition-colors cursor-pointer flex items-center gap-0.5"
              title="Heading 1: Title / Court Forum Header (# Title)"
            >
              <Heading1 className="w-3.5 h-3.5" />
            </button>

            {/* Heading 2 (Parties / Cause Title) */}
            <button
              onClick={() => applyFormatting('\n## ', '\n', 'MEMO OF PARTIES')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-serif font-bold transition-colors cursor-pointer flex items-center gap-0.5"
              title="Heading 2: Memo of Parties / Section Title (## Title)"
            >
              <Heading2 className="w-3.5 h-3.5" />
            </button>

            {/* Heading 3 (Clause / Ground) */}
            <button
              onClick={() => applyFormatting('\n### ', '\n', 'CLAUSE TITLE')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-serif font-bold transition-colors cursor-pointer flex items-center gap-0.5"
              title="Heading 3: Sub-clause (### Title)"
            >
              <Heading3 className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-neutral-200 dark:bg-neutral-700 mx-1" />

            {/* Numbered Grounds / Averments list */}
            <button
              onClick={() => applyFormatting('\n1. ', '', 'That the Complainant is a reputable company...')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
              title="Numbered Averment (1. Paragraph)"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>

            {/* Bullet List */}
            <button
              onClick={() => applyFormatting('\n- ', '', 'List item')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
              title="Bullet Item (- Item)"
            >
              <List className="w-3.5 h-3.5" />
            </button>

            {/* Blockquote / Statutory Citation */}
            <button
              onClick={() => applyFormatting('\n> ', '', 'Cited statutory provision or judicial precedent here...')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
              title="Judicial Precedent / Quoted Citation (> Quote)"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>

            {/* Table Inserter */}
            <button
              onClick={() => applyFormatting('\n\n| Sl. No. | Particulars / Cheque No. | Date | Amount (INR) |\n|---|---|---|---|\n| 1 | Cheque #102934 | 15/09/2025 | Rs. 15,00,000/- |\n\n', '', '')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer flex items-center gap-1"
              title="Insert Legal Schedule / Cheque Table"
            >
              <Table className="w-3.5 h-3.5" />
              <span className="hidden lg:inline text-[11px]">Table</span>
            </button>

            {/* Horizontal Line / Divider */}
            <button
              onClick={() => applyFormatting('\n\n---\n\n', '', '')}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
              title="Divider Line (---)"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            {/* Insert Custom Blank Token */}
            <button
              onClick={() => applyFormatting('[', ']', 'FIELD_NAME')}
              className="px-2 py-1 rounded-lg border border-amber-300 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 transition-colors font-mono font-medium text-[11px] cursor-pointer"
              title="Insert bracketed blank [FIELD]"
            >
              + [Blank]
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-neutral-500 font-mono shrink-0">
            <span>{charCount} chars</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Auto-synced</span>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          3. DRAWER: INTERACTIVE FILL-IN ASSISTANT (Fill Blanks)
         ───────────────────────────────────────────────────────────────────────────── */}
      {showPlaceholderAssistant && (
        <div className="border-b border-amber-300/80 dark:border-amber-900/60 bg-gradient-to-b from-amber-50/95 to-amber-50/80 dark:from-amber-950/60 dark:to-neutral-900/90 p-4 sm:p-5 transition-all shadow-sm">
          <div className="max-w-[820px] mx-auto">
            
            {/* Header & Progress Indicator Bar */}
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-amber-200/80 dark:border-amber-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-2xs">
                  <FileCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                    Interactive Fill-in Assistant
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-amber-800 dark:text-amber-300 font-mono mt-0.5">
                    <span>{filledPlaceholdersCount} of {detectedPlaceholders.length} fields filled</span>
                    <span>·</span>
                    <span className="font-semibold">
                      {detectedPlaceholders.length > 0 
                        ? Math.round((filledPlaceholdersCount / detectedPlaceholders.length) * 100) 
                        : 100}% Complete
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleAutofillDemoData}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-200/80 hover:bg-amber-300/80 dark:bg-amber-900/60 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-200 transition-colors cursor-pointer border border-amber-300/60 dark:border-amber-700/60 shadow-2xs"
                  title="Populate test legal values"
                >
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  Auto-fill Sample Data
                </button>
                <button 
                  onClick={() => setShowPlaceholderAssistant(false)}
                  className="p-1 rounded-lg text-amber-800 hover:text-amber-950 dark:text-amber-300 dark:hover:text-white hover:bg-amber-200/50 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {detectedPlaceholders.length === 0 ? (
              <div className="py-4 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  All Placeholders Resolved
                </p>
                <p className="text-[11.5px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Your draft contains no bracketed blanks. It is ready for court signing and vector export.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-amber-900 dark:text-amber-300">
                  Enter details below. Your inputs will update everywhere this placeholder appears in the draft:
                </p>

                {/* Grid of Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {detectedPlaceholders.map((ph, idx) => (
                    <div 
                      key={idx} 
                      className="flex flex-col gap-1 bg-white dark:bg-neutral-900 p-2.5 rounded-xl border border-amber-200 dark:border-amber-800/60 shadow-2xs hover:border-amber-400 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <label className="text-[10.5px] font-mono font-bold text-amber-900 dark:text-amber-300 truncate">
                          {ph}
                        </label>
                        {placeholderValues[ph] && placeholderValues[ph].trim() ? (
                          <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 font-semibold">
                            <Check className="w-3 h-3" /> Ready
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-neutral-400">Required</span>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder={`Value for ${ph}...`}
                        value={placeholderValues[ph] || ''}
                        onChange={(e) => setPlaceholderValues(prev => ({ ...prev, [ph]: e.target.value }))}
                        className="w-full text-xs px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  ))}
                </div>

                {/* Action Bar at bottom of drawer */}
                <div className="flex items-center justify-between pt-2 border-t border-amber-200/80 dark:border-amber-900/50">
                  <button
                    onClick={() => setPlaceholderValues({})}
                    className="px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    Clear All Values
                  </button>
                  
                  <button
                    onClick={handleApplyPlaceholders}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Apply {filledPlaceholdersCount} Values to Draft</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          4. DRAWER: STANDARD LEGAL BOILERPLATE CLAUSES
         ───────────────────────────────────────────────────────────────────────────── */}
      {showClauseMenu && (
        <div className="border-b border-blue-300/80 dark:border-blue-900/60 bg-gradient-to-b from-blue-50/95 to-blue-50/80 dark:from-blue-950/60 dark:to-neutral-900/90 p-4 sm:p-5 transition-all shadow-sm">
          <div className="max-w-[840px] mx-auto">
            
            {/* Drawer Title & Close Bar */}
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-blue-200/80 dark:border-blue-900/50">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-2xs">
                  <Bookmark className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-blue-950 dark:text-blue-200 uppercase tracking-wider">
                    Standard Indian Law Boilerplate Clauses & Precedents
                  </h3>
                  <p className="text-[11px] text-blue-800 dark:text-blue-300">
                    Click any clause card to append it directly into your drafted instrument.
                  </p>
                </div>
              </div>

              <button 
                onClick={() => setShowClauseMenu(false)}
                className="p-1 rounded-lg text-blue-800 hover:text-blue-950 dark:text-blue-300 dark:hover:text-white hover:bg-blue-200/50 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Tabs Bar & Search Box */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
              {/* Category Filter Pills */}
              <div className="flex items-center flex-wrap gap-1 p-0.5 bg-white dark:bg-neutral-900 rounded-xl border border-blue-200/80 dark:border-blue-900/50 shadow-2xs">
                {['All', 'Standard', 'Dispute', 'Protective', 'Notice', 'Pleadings'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setClauseCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      clauseCategory === cat
                        ? 'bg-blue-600 text-white shadow-2xs font-semibold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Clause Search Input */}
              <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-900 px-2.5 py-1 rounded-xl border border-blue-200/80 dark:border-blue-900/50 text-xs w-full sm:w-60 shadow-2xs">
                <Search className="w-3.5 h-3.5 text-blue-500" />
                <input
                  type="text"
                  placeholder="Filter clauses..."
                  value={clauseSearch}
                  onChange={(e) => setClauseSearch(e.target.value)}
                  className="w-full bg-transparent outline-none text-neutral-900 dark:text-neutral-100 text-xs"
                />
              </div>
            </div>

            {/* Clause Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
              {filteredClauses.map((item) => {
                const isRecentlyInserted = lastInsertedClauseId === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleInsertClause(item)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer group shadow-2xs ${
                      isRecentlyInserted
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-700'
                        : 'bg-white dark:bg-neutral-900 border-blue-200/80 dark:border-blue-900/40 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[12px] font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
                        {item.title}
                      </span>
                      <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                        {item.category}
                      </span>
                    </div>
                    
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed mb-2">
                      {item.summary}
                    </p>

                    <div className="flex items-center justify-between text-[10.5px] pt-1.5 border-t border-neutral-100 dark:border-neutral-800/80">
                      <span className="text-neutral-400 font-mono">
                        {item.clause.length} chars
                      </span>
                      <span className={`font-semibold flex items-center gap-1 ${
                        isRecentlyInserted 
                          ? 'text-emerald-600 dark:text-emerald-400' 
                          : 'text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform'
                      }`}>
                        {isRecentlyInserted ? (
                          <>
                            <Check className="w-3 h-3" /> Inserted
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" /> Append Clause
                          </>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          5. DRAWER: TYPOGRAPHY, MARGINS, ZOOM & CHAMBER SEAL SETTINGS
         ───────────────────────────────────────────────────────────────────────────── */}
      {showTypographySettings && (
        <div className="border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 p-4 transition-all shadow-sm">
          <div className="max-w-[840px] mx-auto space-y-3.5">
            
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200/80 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
                  Court Instrument Formatting & Rules Configuration
                </h3>
              </div>
              <button 
                onClick={() => setShowTypographySettings(false)}
                className="p-1 rounded-lg text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              
              {/* 1. Font Family Segmented Bar */}
              <div className="space-y-1.5">
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 block">
                  Court Font:
                </label>
                <div className="flex flex-col gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                  <button
                    onClick={() => setFontFamily('serif')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      fontFamily === 'serif' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span className="font-serif">Times Court Serif</span>
                    {fontFamily === 'serif' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setFontFamily('sans')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      fontFamily === 'sans' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span className="font-sans">Modern Sans (Inter)</span>
                    {fontFamily === 'sans' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setFontFamily('mono')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      fontFamily === 'mono' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span className="font-mono">Legal Monospace</span>
                    {fontFamily === 'mono' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                </div>
              </div>

              {/* 2. Line Spacing Bar */}
              <div className="space-y-1.5">
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 block">
                  Line Spacing (Court Rules):
                </label>
                <div className="flex flex-col gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                  <button
                    onClick={() => setLineSpacing('normal')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      lineSpacing === 'normal' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>1.15x Standard</span>
                    {lineSpacing === 'normal' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setLineSpacing('relaxed')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      lineSpacing === 'relaxed' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>1.5x (Court Rule)</span>
                    {lineSpacing === 'relaxed' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setLineSpacing('double')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      lineSpacing === 'double' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>2.0x (Pleading)</span>
                    {lineSpacing === 'double' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                </div>
              </div>

              {/* 3. Margins Bar */}
              <div className="space-y-1.5">
                <label className="font-semibold text-neutral-700 dark:text-neutral-300 block">
                  Sheet Margins:
                </label>
                <div className="flex flex-col gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                  <button
                    onClick={() => setPageMargin('compact')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      pageMargin === 'compact' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>Compact (0.75 in)</span>
                    {pageMargin === 'compact' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setPageMargin('normal')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      pageMargin === 'normal' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>Court Standard (1.5 in)</span>
                    {pageMargin === 'normal' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setPageMargin('wide')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      pageMargin === 'wide' ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs font-semibold' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>Wide Executive</span>
                    {pageMargin === 'wide' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                </div>
              </div>

              {/* 4. Canvas Zoom & Stamp Toggle */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300 block">
                    Canvas Reading Zoom ({zoomLevel}%):
                  </label>
                  <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                    <button
                      onClick={handleZoomOut}
                      className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer shadow-2xs"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="flex-1 text-center font-mono font-bold text-neutral-800 dark:text-neutral-200">
                      {zoomLevel}%
                    </span>
                    <button
                      onClick={handleZoomIn}
                      className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer shadow-2xs"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleResetZoom}
                      className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 cursor-pointer shadow-2xs"
                      title="Reset 100%"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2.5 p-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 cursor-pointer hover:bg-neutral-200/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={isSealStamped}
                      onChange={(e) => setIsSealStamped(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200 block">
                        Advocate Stamp & Seal
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">
                        BCI Verified Sign-off
                      </span>
                    </div>
                  </label>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          6. DRAWER: FIND & REPLACE BAR
         ───────────────────────────────────────────────────────────────────────────── */}
      {showFindReplace && (
        <div className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/95 dark:bg-neutral-900/95 p-3 transition-all shadow-sm">
          <div className="max-w-[820px] mx-auto flex flex-wrap items-center gap-2 text-xs">
            
            {/* Search Input */}
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px] bg-white dark:bg-neutral-800 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 shadow-2xs">
              <Search className="w-3.5 h-3.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Find in draft..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleFindReplaceAll(); }}
                className="w-full bg-transparent outline-none text-neutral-900 dark:text-neutral-100 text-xs"
              />
              {searchQuery && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-700 text-neutral-500">
                  {searchMatchCount} found
                </span>
              )}
            </div>

            {/* Replace Input */}
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px] bg-white dark:bg-neutral-800 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 shadow-2xs">
              <Replace className="w-3.5 h-3.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Replace with..."
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleFindReplaceAll(); }}
                className="w-full bg-transparent outline-none text-neutral-900 dark:text-neutral-100 text-xs"
              />
            </div>

            {/* Match Case Toggle Button */}
            <button
              onClick={() => setMatchCase(!matchCase)}
              className={`px-2.5 py-1.5 rounded-xl font-mono text-xs border transition-colors cursor-pointer ${
                matchCase 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600'
              }`}
              title="Match Case Sensitivity (Aa)"
            >
              Aa
            </button>

            {/* Replace All Button */}
            <button
              onClick={handleFindReplaceAll}
              disabled={!searchQuery.trim()}
              className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-900 rounded-xl font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-40 shadow-xs"
            >
              Replace All
            </button>

            {replaceFeedback && (
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold animate-pulse">
                {replaceFeedback}
              </span>
            )}

            <button
              onClick={() => setShowFindReplace(false)}
              className="p-1 rounded-lg text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer ml-auto"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          7. MAIN LEGAL DOCUMENT CANVAS (A4 Court Sheet & Institutional Styling)
         ───────────────────────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-6 md:p-8 bg-[#F2F2EF] dark:bg-[#07080A]">
        
        {/* A4 Document Top Header Ribbon Bar */}
        <div className="max-w-[780px] mx-auto mb-2.5 flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400 px-2 select-none">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-600" />
            <span className="font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
              COURT INSTRUMENT DRAFT · {jurisdiction.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span>PAGE 1 OF {estimatedPages}</span>
            <span className="text-neutral-300 dark:text-neutral-700">·</span>
            <span className="hidden sm:inline">HIGH COURT RULE 14 STANDARD</span>
          </div>
        </div>

        {/* Scalable A4 Court Sheet Container */}
        <div 
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
          className={`max-w-[780px] mx-auto bg-white dark:bg-[#111317] border border-neutral-300/90 dark:border-neutral-800 shadow-lg rounded-xl min-h-[85vh] ${marginClass} relative ${fontClass} ${leadingClass} ${sizeClass} text-neutral-900 dark:text-neutral-100 print:border-none print:shadow-none print:p-0 transition-transform duration-150`}
        >
          {/* Subtle Diagonal Privileged Watermark */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
            <span className="text-[20px] sm:text-[24px] font-mono font-bold tracking-[0.25em] text-neutral-300/30 dark:text-neutral-800/25 transform -rotate-30 text-center px-6 uppercase">
              {watermarkText}
            </span>
          </div>

          {/* Institutional Chamber Letterhead / Cause Header Bar */}
          <div className="border-b-2 border-neutral-200 dark:border-neutral-800 pb-4 mb-7 text-center relative z-10">
            <div className="text-[17px] sm:text-[18px] font-serif font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
              {chamberName}
            </div>
            <div className="text-[12px] font-serif italic text-neutral-600 dark:text-neutral-400 mt-0.5">
              {advocateTitle} · {jurisdiction}
            </div>
            <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {chamberAddress}
            </div>
            
            {/* Judicial Filing Sub-bar */}
            <div className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 mt-2.5 flex justify-between items-center pt-2 border-t border-neutral-100 dark:border-neutral-900">
              <span className="font-semibold text-neutral-700 dark:text-neutral-300">FORUM: {jurisdiction.toUpperCase()}</span>
              <span>DATE: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>

          {/* VIEW MODE 1: COURT COPY / PREVIEW */}
          {viewMode === 'preview' ? (
            <div className="prose prose-neutral dark:prose-invert max-w-none relative z-10">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-xl sm:text-2xl font-serif font-bold text-center border-b border-neutral-200 dark:border-neutral-800 pb-3 mb-6 tracking-wide uppercase text-neutral-900 dark:text-neutral-100">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-lg font-serif font-semibold mt-6 mb-3 text-neutral-900 dark:text-neutral-100 border-b border-neutral-100 dark:border-neutral-900 pb-1">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-base font-serif font-semibold mt-4 mb-2 text-neutral-900 dark:text-neutral-100">
                      {children}
                    </h3>
                  ),
                  p: ({ children }) => {
                    if (typeof children === 'string') {
                      const parts = children.split(/(\[.*?\])/g);
                      return (
                        <p className="mb-4 text-justify leading-relaxed">
                          {parts.map((p, i) =>
                            p.startsWith('[') && p.endsWith(']') ? (
                              <button
                                key={i}
                                type="button"
                                onClick={() => {
                                  setShowPlaceholderAssistant(true);
                                }}
                                className="inline-flex items-center gap-1 bg-amber-100/80 dark:bg-amber-950/70 hover:bg-amber-200 text-amber-900 dark:text-amber-200 px-1.5 py-0.5 rounded-md font-mono text-[12px] border border-amber-300 dark:border-amber-700 font-semibold cursor-pointer transition-colors shadow-2xs"
                                title="Click to fill in this placeholder"
                              >
                                <span>{p}</span>
                              </button>
                            ) : (
                              p
                            )
                          )}
                        </p>
                      );
                    }
                    return <p className="mb-4 text-justify leading-relaxed">{children}</p>;
                  }
                }}
              >
                {content}
              </ReactMarkdown>
            </div>
          ) : viewMode === 'redline' ? (
            /* VIEW MODE 2: STATUTORY AUDIT & REDLINE MODE */
            <div className="space-y-5 relative z-10">
              
              {/* Audit Summary Bar */}
              <div className="p-3.5 bg-blue-50/90 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/80 rounded-xl text-xs font-sans text-blue-950 dark:text-blue-200 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-2xs">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block text-blue-950 dark:text-blue-100">
                      Statutory Audit & Redline Inspector
                    </strong>
                    <span className="text-[11.5px] text-blue-800 dark:text-blue-300">
                      Review statutory citations, procedural compliance, and fill-in blanks.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="px-2 py-1 rounded-md bg-white dark:bg-blue-900/60 border border-blue-200 dark:border-blue-700 font-semibold text-amber-700 dark:text-amber-300">
                    {detectedPlaceholders.length} blanks
                  </span>
                  <span className="px-2 py-1 rounded-md bg-white dark:bg-blue-900/60 border border-blue-200 dark:border-blue-700 font-semibold text-blue-700 dark:text-blue-300">
                    {citationMatches.length} statutes
                  </span>
                </div>
              </div>

              {/* Redline Audit Stream */}
              <div className="prose prose-neutral dark:prose-invert max-w-none font-serif">
                {content.split('\n\n').map((para, pIdx) => {
                  return (
                    <div 
                      key={pIdx} 
                      className="mb-4 p-3 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors border-l-2 border-transparent hover:border-blue-500"
                    >
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => {
                            if (typeof children === 'string') {
                              const segments = children.split(/(\[.*?\]|(?:Section|Sec\.|Order|Article|Art\.)\s+\d+[\w\s()\-–,.]*(?:BNS|BNSS|IPC|CrPC|CPC|Negotiable Instruments Act|NI Act|Contract Act|Transfer of Property Act|TPA|Constitution)?)/gi);
                              return (
                                <p className="leading-relaxed text-justify">
                                  {segments.map((seg, sIdx) => {
                                    if (seg.startsWith('[') && seg.endsWith(']')) {
                                      return (
                                        <button
                                          key={sIdx}
                                          type="button"
                                          onClick={() => setShowPlaceholderAssistant(true)}
                                          className="bg-amber-100 dark:bg-amber-900/70 hover:bg-amber-200 text-amber-900 dark:text-amber-100 px-1.5 py-0.5 rounded-md font-mono text-[12px] border border-amber-300 dark:border-amber-700 font-bold underline decoration-amber-500 cursor-pointer shadow-2xs"
                                        >
                                          {seg}
                                        </button>
                                      );
                                    }
                                    if (/^(?:Section|Sec\.|Order|Article|Art\.)/i.test(seg.trim())) {
                                      return (
                                        <span 
                                          key={sIdx} 
                                          className="bg-blue-100 dark:bg-blue-950/90 text-blue-900 dark:text-blue-100 px-1.5 py-0.5 rounded-md font-mono text-[12px] border border-blue-300 dark:border-blue-700 font-semibold inline-flex items-center gap-1 shadow-2xs"
                                        >
                                          <Scale className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                          {seg}
                                        </span>
                                      );
                                    }
                                    return seg;
                                  })}
                                </p>
                              );
                            }
                            return <p>{children}</p>;
                          }
                        }}
                      >
                        {para}
                      </ReactMarkdown>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* VIEW MODE 3: DIRECT LIVE MARKDOWN EDITOR */
            <div className="flex flex-col h-full relative z-10">
              <div className="mb-2 p-2.5 bg-neutral-100 dark:bg-neutral-800/90 rounded-xl flex items-center justify-between text-xs font-sans text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700/60">
                <div className="flex items-center gap-2">
                  <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">Live Legal Instrument Markdown Editor</span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-[11px]">
                  <span className="text-neutral-500">{wordCount} words</span>
                  <span className="text-neutral-300 dark:text-neutral-600">·</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">Live Real-time Sync</span>
                </div>
              </div>
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                className="w-full min-h-[65vh] bg-neutral-50 dark:bg-[#0D0F13] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 font-mono text-[13px] leading-relaxed text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y shadow-inner"
                placeholder="Draft or edit your legal instrument text..."
              />
            </div>
          )}

          {/* ADVOCATE VERIFICATION SIGNATURE & CHAMBER SEAL STAMP */}
          {isSealStamped && (
            <div className="mt-12 pt-7 border-t-2 border-neutral-200 dark:border-neutral-800 relative z-10">
              <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
                
                {/* Chamber Seal Stamp */}
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-full border-2 border-dashed border-red-700/70 dark:border-red-500/60 p-1 flex flex-col items-center justify-center text-center rotate-[-6deg] select-none shadow-xs bg-red-50/30 dark:bg-red-950/20">
                    <Stamp className="w-5 h-5 text-red-700 dark:text-red-400 mb-0.5" />
                    <span className="text-[7.5px] font-mono font-bold tracking-tighter uppercase text-red-800 dark:text-red-300 leading-tight">
                      CHAMBER SEAL
                    </span>
                    <span className="text-[6.5px] font-mono text-red-700 dark:text-red-400">
                      VERIFIED · BCI
                    </span>
                  </div>

                  <div className="text-xs font-sans text-neutral-600 dark:text-neutral-400 space-y-0.5">
                    <div className="font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Authorized Legal Counsel: {advocateTitle}</span>
                    </div>
                    <p className="font-mono text-[11px] text-neutral-700 dark:text-neutral-300">
                      BCI Enrolment: <strong className="font-bold text-neutral-900 dark:text-neutral-100">{bciEnrollment}</strong> · {barCouncil}
                    </p>
                    <p className="font-mono text-[10px] text-neutral-400">
                      Tamper-evident verification · Authorized Instrument
                    </p>
                  </div>
                </div>

                {/* Execution Sign-off Line */}
                <div className="text-right w-full sm:w-auto font-serif">
                  <div className="w-48 border-b-2 border-neutral-400 dark:border-neutral-600 mb-2 ml-auto" />
                  <p className="font-bold text-xs text-neutral-900 dark:text-neutral-100 tracking-wide uppercase">
                    ADVOCATE FOR THE CLIENT
                  </p>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {chamberName}
                  </p>
                  <p className="text-[10px] font-mono text-neutral-400 mt-0.5">
                    Place: New Delhi / Forum Jurisdiction
                  </p>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Canvas Bottom Status Bar */}
        <div className="max-w-[780px] mx-auto mt-3 py-2 px-3 bg-white/80 dark:bg-neutral-900/80 rounded-xl border border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between text-[11px] font-mono text-neutral-500 select-none shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              BCI Rule 14 Compliant
            </span>
            <span>·</span>
            <span>UTF-8 Encoding</span>
          </div>

          <div className="flex items-center gap-3">
            <span>{charCount} Characters</span>
            <span>·</span>
            <span>{wordCount} Words</span>
            <span>·</span>
            <span>{estimatedPages} {estimatedPages === 1 ? 'Page' : 'Pages'}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
