import {lawLabel,type ApplicableLaw} from "../lib/applicableLaw";
import {printDraft} from "../lib/courtLayout"
import "./studio.css";
import remarkGfm from "remark-gfm";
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
  applicableLaw?: ApplicableLaw;
  title: string;
  content: string;
  type?: string;
  createdAt?: string;
}

interface DocumentStudioPanelProps {
  document: DocumentStudioItem;
  isOpen: boolean;
  onClose: () => void;
  rename?: (title:string)=>void;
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

// A document keeps the jurisdiction recorded when it was drafted, not whatever
// country the workspace happens to select later. No default India terms.
export function studioClauses(law?:ApplicableLaw){
 const label=law?lawLabel(law):"[GOVERNING JURISDICTION]";
 const generic=BOILERPLATE_CLAUSES.filter(c=>["confidentiality","force_majeure","indemnity"].includes(c.id));
 return [
  {id:"jurisdiction",title:"Governing law",category:"Standard",summary:"Proposed governing law; confirm forum and local requirements.",clause:"\n\n### GOVERNING LAW\nThe parties propose "+label+" as the governing law of this agreement, subject to confirmation of the applicable legal requirements. [DISPUTE FORUM – TO BE AGREED]."},
  {id:"disputes",title:"Dispute resolution",category:"Dispute",summary:"Negotiation and agreed dispute process; local review required.",clause:"\n\n### DISPUTE RESOLUTION\nThe parties agree to seek resolution through good-faith discussions. [AGREED DISPUTE RESOLUTION PROCESS AND FORUM – TO BE CONFIRMED]."},
  {id:"severability",title:"Severability",category:"Standard",summary:"Proposed severability term for local review.",clause:"\n\n### SEVERABILITY\nIf any provision cannot be enforced under the governing law, the parties intend the remaining provisions to continue to the extent permitted. [LOCAL REVIEW REQUIRED]."},
  ...generic
 ];
}

export function DocumentStudioPanel({
  document,
  isOpen,
  onClose,
  onUpdateContent,rename,
}: DocumentStudioPanelProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'preview' | 'redline' | 'edit'>('edit');
  const [content, setContent] = useState(document.content);
  const [docTitle, setDocTitle] = useState(document.title || 'Drafted Legal Instrument');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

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

  }, [document.content]);

  // Extract bracketed placeholders e.g. [PARTY NAME], [AMOUNT]
  const detectedPlaceholders = useMemo(() => {
    const matches = content.match(/\[[^\]\n]{1,100}\]/g) || [];
    return Array.from(new Set(matches));
  }, [content]);

  // Placeholders filled count
  const filledPlaceholdersCount = useMemo(() => {
    return detectedPlaceholders.filter(ph => placeholderValues[ph] && placeholderValues[ph].trim().length > 0).length;
  }, [detectedPlaceholders, placeholderValues]);

  // Extract statutory citations
  const citationMatches = useMemo(() => {
    if(document.applicableLaw?.country!=="IN")return [];
    return content.match(/(?:Section|Sec\.|Order|Article|Art\.)\s+\d+[\w\s()\-–,.]*(?:BNS|BNSS|IPC|CrPC|CPC|Negotiable Instruments Act|NI Act|Contract Act|Transfer of Property Act|TPA|Constitution|Arbitration)/gi) || [];
  }, [content,document.applicableLaw?.country]);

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

  const [menu,showMenu]=useState<"tools"|"export"|null>(null)
  const bar=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!menu)return
    const outside=(e:PointerEvent)=>{if(!bar.current?.contains(e.target as Node))showMenu(null)}
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape")showMenu(null)}
    window.addEventListener("pointerdown",outside)
    window.addEventListener("keydown",escape)
    return ()=>{window.removeEventListener("pointerdown",outside);window.removeEventListener("keydown",escape)}
  },[menu])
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
    const newValues:Record<string,string>={...placeholderValues};
    detectedPlaceholders.forEach(ph=>{
      if(!newValues[ph])newValues[ph]="[DEMO ONLY – replace with actual "+ph.slice(1,-1)+"]";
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

  const [court,setCourt]=useState(true)
  const [notice,notify]=useState("")
  const printSettings={court,fontFamily,fontSize,lineSpacing,pageMargin}
  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      notify("");await exportToPDF(docTitle,content,printSettings);
    } catch (e) {
      notify("PDF unavailable. Choose Export → Print and save as PDF.")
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
    void printDraft(docTitle,content,printSettings);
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
    return studioClauses(document.applicableLaw).filter(c => {
      const matchCat = clauseCategory === 'All' || c.category.toLowerCase() === clauseCategory.toLowerCase();
      const matchQuery = !clauseSearch.trim() || 
        c.title.toLowerCase().includes(clauseSearch.toLowerCase()) || 
        c.summary.toLowerCase().includes(clauseSearch.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [clauseCategory, clauseSearch,document.applicableLaw]);


  const tools=[
    {name:"Fill blanks",icon:FileCheck,open:showPlaceholderAssistant},
    {name:"Insert clause",icon:BookmarkPlus,open:showClauseMenu},
    {name:"Page settings",icon:Sliders,open:showTypographySettings},
    {name:"Find and replace",icon:Search,open:showFindReplace}
  ]
  function selectTool(index:number){
    setShowPlaceholderAssistant(index===0&&!showPlaceholderAssistant)
    setShowClauseMenu(index===1&&!showClauseMenu)
    setShowTypographySettings(index===2&&!showTypographySettings)
    setShowFindReplace(index===3&&!showFindReplace)
    showMenu(null)
  }
  return <div className="paper-studio" data-expanded={isFullscreen}>
    <div ref={bar} className="paper-bar">
      <div className="paper-row">
        <img src="/favicon.svg" alt="Legal Advisories" className="studio-logo"/>
        <div className="paper-name">
          <small>Document Studio</small>
          {isEditingTitle?<input autoFocus aria-label="Document title" value={docTitle} onChange={e=>{setDocTitle(e.target.value);rename?.(e.target.value)}} onBlur={()=>setIsEditingTitle(false)} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur()}}/>:
          <button title="Rename document" onClick={()=>setIsEditingTitle(true)}><span>{docTitle||"Untitled draft"}</span><Edit3 size={12}/></button>}
        </div>
        <button className="paper-export" disabled={isExporting} aria-expanded={menu==="export"} onClick={()=>showMenu(menu==="export"?null:"export")}>{isExporting?"Exporting…":"Export"}<ChevronDown size={14}/></button>
        <button className="paper-expand" title={isFullscreen?"Exit fullscreen":"Fullscreen Studio"} onClick={()=>{showMenu(null);setIsFullscreen(!isFullscreen)}}>{isFullscreen?<Minimize2 size={16}/>:<Maximize2 size={16}/>}</button>
        <button title="Close Document Studio" onClick={onClose}><X size={18}/></button>
      </div>
      <div className="paper-row paper-tabs">
        {(["edit","preview","redline"] as const).map((mode,i)=><button key={mode} aria-pressed={viewMode===mode} onClick={()=>{selectTool(-1);setViewMode(mode);showMenu(null)}}>{["Edit","Preview","Review"][i]}</button>)}
        <button className="paper-tools" aria-expanded={menu==="tools"} onClick={()=>showMenu(menu==="tools"?null:"tools")}><Sliders size={14}/>Tools{detectedPlaceholders.length>0?" · "+detectedPlaceholders.length:""}</button>
      </div>
      {menu&&<div className={"paper-menu "+menu}>
        {menu==="tools"?tools.map(({name,icon:Icon,open},i)=><button key={name} aria-pressed={open} onClick={()=>selectTool(i)}><Icon size={15}/>{name}{i===0?" ("+detectedPlaceholders.length+")":""}</button>):<>
          <label className="paper-profile">PDF and print layout<select value={court?"court":"review"} onChange={e=>setCourt(e.target.value==="court")}><option value="court">Court · Delhi A4</option><option value="review">Branded review</option></select>
          <small>{court?"14 pt · 1.5 spacing · 40 mm sides. Confirm registry rules.":"Uses your page settings."}</small></label>
          <button onClick={()=>{showMenu(null);handleExportPDF()}}><Download size={15}/>Download PDF</button><small className="paper-hint">Rendered on the workspace server</small>
          <button onClick={()=>{showMenu(null);handleExportDocx()}}><FileText size={15}/>Download Word</button>
          <button onClick={()=>{showMenu(null);handlePrint()}}><Printer size={15}/>Print locally</button>
          <button onClick={handleCopy}><Copy size={15}/>{copied?"Copied":"Copy text"}</button>
        </>}
      </div>}
    </div>
    {notice&&<button role="alert" className="paper-hint" onClick={()=>notify("")}>{notice} ×</button>}
    {viewMode==="edit"&&<div className="paper-format" role="toolbar" aria-label="Formatting">
            {/* Bold */}
            <button
              onClick={() => applyFormatting('**', '**', 'bold text')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 font-bold transition-colors cursor-pointer"
              title="Bold (**text**)"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>

            {/* Italic */}
            <button
              onClick={() => applyFormatting('*', '*', 'italic text')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 italic transition-colors cursor-pointer"
              title="Italic (*text*)"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            {/* Heading 1 (Court Title) */}
            <button
              onClick={() => applyFormatting('\n# ', '\n', 'IN THE COURT OF...')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 font-serif font-bold transition-colors cursor-pointer flex items-center gap-0.5"
              title="Heading 1: Title / Court Forum Header (# Title)"
            >
              <Heading1 className="w-3.5 h-3.5" />
            </button>

            {/* Heading 2 (Parties / Cause Title) */}
            <button
              onClick={() => applyFormatting('\n## ', '\n', 'MEMO OF PARTIES')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 font-serif font-bold transition-colors cursor-pointer flex items-center gap-0.5"
              title="Heading 2: Memo of Parties / Section Title (## Title)"
            >
              <Heading2 className="w-3.5 h-3.5" />
            </button>

            {/* Heading 3 (Clause / Ground) */}
            <button
              onClick={() => applyFormatting('\n### ', '\n', 'CLAUSE TITLE')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 font-serif font-bold transition-colors cursor-pointer flex items-center gap-0.5"
              title="Heading 3: Sub-clause (### Title)"
            >
              <Heading3 className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-neutral-200 mx-1" />

            {/* Numbered Grounds / Averments list */}
            <button
              onClick={() => applyFormatting('\n1. ', '', 'That the Complainant is a reputable company...')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer"
              title="Numbered Averment (1. Paragraph)"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>

            {/* Bullet List */}
            <button
              onClick={() => applyFormatting('\n- ', '', 'List item')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer"
              title="Bullet Item (- Item)"
            >
              <List className="w-3.5 h-3.5" />
            </button>

            {/* Blockquote / Statutory Citation */}
            <button
              onClick={() => applyFormatting('\n> ', '', 'Cited statutory provision or judicial precedent here...')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer"
              title="Judicial Precedent / Quoted Citation (> Quote)"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>

            {/* Table Inserter */}
            <button
              onClick={() => applyFormatting('\n\n| Sl. No. | Particulars / Cheque No. | Date | Amount (INR) |\n|---|---|---|---|\n| 1 | Cheque #102934 | 15/09/2025 | Rs. 15,00,000/- |\n\n', '', '')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer flex items-center gap-1"
              title="Insert Legal Schedule / Cheque Table"
            >
              <Table className="w-3.5 h-3.5" />
              <span className="hidden lg:inline text-[11px]">Table</span>
            </button>

            {/* Horizontal Line / Divider */}
            <button
              onClick={() => applyFormatting('\n\n---\n\n', '', '')}
              className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer"
              title="Divider Line (---)"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            {/* Insert Custom Blank Token */}
            <button
              onClick={() => applyFormatting('[', ']', 'FIELD_NAME')}
              className="px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors font-mono font-medium text-[11px] cursor-pointer"
              title="Insert bracketed blank [FIELD]"
            >
              <span className="blank-label">+ [Blank]</span><Plus size={15} className="blank-icon"/>
            </button>
</div>}
      {/* ─────────────────────────────────────────────────────────────────────────────
          3. DRAWER: INTERACTIVE FILL-IN ASSISTANT (Fill Blanks)
         ───────────────────────────────────────────────────────────────────────────── */}
      {showPlaceholderAssistant && (
        <div className="border-b border-amber-300/80 bg-gradient-to-b from-amber-50/95 to-amber-50/80 p-4 sm:p-5 transition-all shadow-sm">
          <div className="max-w-[820px] mx-auto">
            
            {/* Header & Progress Indicator Bar */}
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-amber-200/80">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-2xs">
                  <FileCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                    Interactive Fill-in Assistant
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-amber-800 font-mono mt-0.5">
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
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-200/80 hover:bg-amber-300/80 text-amber-900 transition-colors cursor-pointer border border-amber-300/60 shadow-2xs"
                  title="Populate test legal values"
                >
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  Auto-fill Sample Data
                </button>
                <button 
                  onClick={() => setShowPlaceholderAssistant(false)}
                  className="p-1 rounded-lg text-amber-800 hover:text-amber-950 hover:bg-amber-200/50 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {detectedPlaceholders.length === 0 ? (
              <div className="py-4 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <p className="text-xs font-semibold text-neutral-800">
                  All Placeholders Resolved
                </p>
                <p className="text-[11.5px] text-neutral-500 mt-0.5">
                  Review the draft before exporting.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-amber-900">
                  Enter details below. Your inputs will update everywhere this placeholder appears in the draft:
                </p>

                {/* Grid of Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {detectedPlaceholders.map((ph, idx) => (
                    <div 
                      key={idx} 
                      className="flex flex-col gap-1 bg-white p-2.5 rounded-xl border border-amber-200 shadow-2xs hover:border-amber-400 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <label className="text-[10.5px] font-mono font-bold text-amber-900 truncate">
                          {ph}
                        </label>
                        {placeholderValues[ph] && placeholderValues[ph].trim() ? (
                          <span className="text-[10px] font-mono text-emerald-600 flex items-center gap-0.5 font-semibold">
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
                        className="w-full text-xs px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-900 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  ))}
                </div>

                {/* Action Bar at bottom of drawer */}
                <div className="flex items-center justify-between pt-2 border-t border-amber-200/80">
                  <button
                    onClick={() => setPlaceholderValues({})}
                    className="px-3 py-1.5 text-xs text-neutral-600 hover:text-red-600 transition-colors cursor-pointer"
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
        <div className="border-b border-blue-300/80 bg-gradient-to-b from-blue-50/95 to-blue-50/80 p-4 sm:p-5 transition-all shadow-sm">
          <div className="max-w-[840px] mx-auto">
            
            {/* Drawer Title & Close Bar */}
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-blue-200/80">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-2xs">
                  <Bookmark className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                    {document.applicableLaw?lawLabel(document.applicableLaw):"Jurisdiction not recorded"} · Draft clause templates
                  </h3>
                  <p className="text-[11px] text-blue-800">
                    Review the selected clause and local requirements before use. Templates are not verified law.
                  </p>
                </div>
              </div>

              <button 
                onClick={() => setShowClauseMenu(false)}
                className="p-1 rounded-lg text-blue-800 hover:text-blue-950 hover:bg-blue-200/50 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Tabs Bar & Search Box */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
              {/* Category Filter Pills */}
              <div className="flex items-center flex-wrap gap-1 p-0.5 bg-white rounded-xl border border-blue-200/80 shadow-2xs">
                {['All', 'Standard', 'Dispute', 'Protective', 'Notice', 'Pleadings'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setClauseCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      clauseCategory === cat
                        ? 'bg-blue-600 text-white shadow-2xs font-semibold'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Clause Search Input */}
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-blue-200/80 text-xs w-full sm:w-60 shadow-2xs">
                <Search className="w-3.5 h-3.5 text-blue-500" />
                <input
                  type="text"
                  placeholder="Filter clauses..."
                  value={clauseSearch}
                  onChange={(e) => setClauseSearch(e.target.value)}
                  className="w-full bg-transparent outline-none text-neutral-900 text-xs"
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
                        ? 'bg-emerald-50 border-emerald-400'
                        : 'bg-white border-blue-200/80 hover:border-blue-400 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[12px] font-bold text-neutral-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {item.title}
                      </span>
                      <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
                        {item.category}
                      </span>
                    </div>
                    
                    <p className="text-[11px] text-neutral-500 line-clamp-2 leading-relaxed mb-2">
                      {item.summary}
                    </p>

                    <div className="flex items-center justify-between text-[10.5px] pt-1.5 border-t border-neutral-100">
                      <span className="text-neutral-400 font-mono">
                        {item.clause.length} chars
                      </span>
                      <span className={`font-semibold flex items-center gap-1 ${
                        isRecentlyInserted 
                          ? 'text-emerald-600' 
                          : 'text-blue-600 group-hover:translate-x-0.5 transition-transform'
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
        <div className="border-b border-neutral-200 bg-white/95 p-4 transition-all shadow-sm">
          <div className="max-w-[840px] mx-auto space-y-3.5">
            
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200/80">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-neutral-700" />
                <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                  Review copy settings
                </h3>
              </div>
              <button 
                onClick={() => setShowTypographySettings(false)}
                className="p-1 rounded-lg text-neutral-500 hover:text-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              
              <label>Type size<select className="block mt-2 p-2" value={fontSize} onChange={e=>setFontSize(e.target.value as typeof fontSize)}><option value="sm">11 pt</option><option value="base">12 pt</option><option value="lg">14 pt</option></select></label>
              {/* 1. Font Family Segmented Bar */}
              <div className="space-y-1.5">
                <label className="font-semibold text-neutral-700 block">
                  Font
                </label>
                <div className="flex flex-col gap-1 p-1 bg-neutral-100 rounded-xl border border-neutral-200">
                  <button
                    onClick={() => setFontFamily('serif')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      fontFamily === 'serif' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span className="font-serif">Source Serif</span>
                    {fontFamily === 'serif' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setFontFamily('sans')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      fontFamily === 'sans' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span className="font-sans">Modern Sans (Inter)</span>
                    {fontFamily === 'sans' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setFontFamily('mono')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      fontFamily === 'mono' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span className="font-mono">Legal Monospace</span>
                    {fontFamily === 'mono' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                </div>
              </div>

              {/* 2. Line Spacing Bar */}
              <div className="space-y-1.5">
                <label className="font-semibold text-neutral-700 block">
                  Line spacing
                </label>
                <div className="flex flex-col gap-1 p-1 bg-neutral-100 rounded-xl border border-neutral-200">
                  <button
                    onClick={() => setLineSpacing('normal')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      lineSpacing === 'normal' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span>1.15x Standard</span>
                    {lineSpacing === 'normal' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setLineSpacing('relaxed')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      lineSpacing === 'relaxed' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span>1.5×</span>
                    {lineSpacing === 'relaxed' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setLineSpacing('double')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      lineSpacing === 'double' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span>2.0x (Pleading)</span>
                    {lineSpacing === 'double' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                </div>
              </div>

              {/* 3. Margins Bar */}
              <div className="space-y-1.5">
                <label className="font-semibold text-neutral-700 block">
                  Sheet Margins:
                </label>
                <div className="flex flex-col gap-1 p-1 bg-neutral-100 rounded-xl border border-neutral-200">
                  <button
                    onClick={() => setPageMargin('compact')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      pageMargin === 'compact' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span>Compact (0.75 in)</span>
                    {pageMargin === 'compact' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setPageMargin('normal')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      pageMargin === 'normal' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                    }`}
                  >
                    <span>Wide</span>
                    {pageMargin === 'normal' && <Check className="w-3 h-3 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => setPageMargin('wide')}
                    className={`px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between ${
                      pageMargin === 'wide' ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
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
                  <label className="font-semibold text-neutral-700 block">
                    Canvas Reading Zoom ({zoomLevel}%):
                  </label>
                  <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl border border-neutral-200">
                    <button
                      onClick={handleZoomOut}
                      className="p-1.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-700 cursor-pointer shadow-2xs"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="flex-1 text-center font-mono font-bold text-neutral-800">
                      {zoomLevel}%
                    </span>
                    <button
                      onClick={handleZoomIn}
                      className="p-1.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-700 cursor-pointer shadow-2xs"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleResetZoom}
                      className="p-1.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-500 cursor-pointer shadow-2xs"
                      title="Reset 100%"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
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
        <div className="border-b border-neutral-200 bg-neutral-50/95 p-3 transition-all shadow-sm">
          <div className="max-w-[820px] mx-auto flex flex-wrap items-center gap-2 text-xs">
            
            {/* Search Input */}
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px] bg-white px-3 py-1.5 rounded-xl border border-neutral-200 shadow-2xs">
              <Search className="w-3.5 h-3.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Find in draft..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleFindReplaceAll(); }}
                className="w-full bg-transparent outline-none text-neutral-900 text-xs"
              />
              {searchQuery && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-500">
                  {searchMatchCount} found
                </span>
              )}
            </div>

            {/* Replace Input */}
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px] bg-white px-3 py-1.5 rounded-xl border border-neutral-200 shadow-2xs">
              <Replace className="w-3.5 h-3.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Replace with..."
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleFindReplaceAll(); }}
                className="w-full bg-transparent outline-none text-neutral-900 text-xs"
              />
            </div>

            {/* Match Case Toggle Button */}
            <button
              onClick={() => setMatchCase(!matchCase)}
              className={`px-2.5 py-1.5 rounded-xl font-mono text-xs border transition-colors cursor-pointer ${
                matchCase 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white border-neutral-200 text-neutral-600'
              }`}
              title="Match Case Sensitivity (Aa)"
            >
              Aa
            </button>

            {/* Replace All Button */}
            <button
              onClick={handleFindReplaceAll}
              disabled={!searchQuery.trim()}
              className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-40 shadow-xs"
            >
              Replace All
            </button>

            {replaceFeedback && (
              <span className="text-[11px] font-mono text-emerald-600 font-semibold animate-pulse">
                {replaceFeedback}
              </span>
            )}

            <button
              onClick={() => setShowFindReplace(false)}
              className="p-1 rounded-lg text-neutral-500 hover:text-neutral-800 cursor-pointer ml-auto"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

<div className="paper-canvas">
        <div 
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
          className={`studio-sheet max-w-[780px] mx-auto bg-white border border-neutral-300/90 shadow-lg rounded-xl min-h-[85vh] ${marginClass} relative ${fontClass} ${leadingClass} ${sizeClass} text-neutral-900 print:border-none print:shadow-none print:p-0 transition-transform duration-150`}
        >
          {/* VIEW MODE 1: COURT COPY / PREVIEW */}
          {viewMode === 'preview' ? (
            <div className="prose prose-neutral max-w-none relative z-10">
              <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml
                components={{img:()=>null,
                  h1: ({ children }) => (
                    <h1 className="text-xl sm:text-2xl font-serif font-bold text-center border-b border-neutral-200 pb-3 mb-6 tracking-wide uppercase text-neutral-900">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-lg font-serif font-semibold mt-6 mb-3 text-neutral-900 border-b border-neutral-100 pb-1">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-base font-serif font-semibold mt-4 mb-2 text-neutral-900">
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
                                className="inline-flex items-center gap-1 bg-amber-100/80 hover:bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded-md font-mono text-[12px] border border-amber-300 font-semibold cursor-pointer transition-colors shadow-2xs"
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
              <div className="review-card p-3.5 border rounded-xl text-xs font-sans flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-2xs">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block text-blue-950">
                      Document review
                    </strong>
                    <span className="text-[11.5px] text-blue-800">
                      Check highlighted references and complete any blanks.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="px-2 py-1 rounded-md bg-white border border-blue-200 font-semibold text-amber-700">
                    {detectedPlaceholders.length} blanks
                  </span>
                  <span className="px-2 py-1 rounded-md bg-white border border-blue-200 font-semibold text-blue-700">
                    {citationMatches.length} statutes
                  </span>
                </div>
              </div>

              {/* Redline Audit Stream */}
              <div className="prose prose-neutral max-w-none font-serif">
                {content.split('\n\n').map((para, pIdx) => {
                  return (
                    <div 
                      key={pIdx} 
                      className="mb-4 p-3 rounded-xl hover:bg-neutral-50 transition-colors border-l-2 border-transparent hover:border-blue-500"
                    >
                      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml
                        components={{img:()=>null,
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
                                          className="bg-amber-100 hover:bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded-md font-mono text-[12px] border border-amber-300 font-bold underline decoration-amber-500 cursor-pointer shadow-2xs"
                                        >
                                          {seg}
                                        </button>
                                      );
                                    }
                                    if (/^(?:Section|Sec\.|Order|Article|Art\.)/i.test(seg.trim())) {
                                      return (
                                        <span 
                                          key={sIdx} 
                                          className="bg-blue-100 text-blue-900 px-1.5 py-0.5 rounded-md font-mono text-[12px] border border-blue-300 font-semibold inline-flex items-center gap-1 shadow-2xs"
                                        >
                                          <Scale className="w-3 h-3 text-blue-600" />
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
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                aria-label="Document text" className="w-full min-h-[65vh] bg-neutral-50 border border-neutral-200 rounded-xl p-4 font-mono text-[13px] leading-relaxed text-neutral-900 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y shadow-inner"
                placeholder="Draft or edit your legal instrument text..."
              />
            </div>
          )}


        </div>

    </div>
    <div className="paper-status"><span>Draft · Export to save</span><span>{wordCount} {wordCount===1?"word":"words"} · {estimatedPages} {estimatedPages===1?"page":"pages"}</span></div>
  </div>
}
