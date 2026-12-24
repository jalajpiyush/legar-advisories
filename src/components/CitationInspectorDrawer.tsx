import React from 'react';
import { X, ExternalLink, Copy, Check, Scale, BookOpen, Clock, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface CitationData {
  act: string;
  section: string;
  title: string;
  summary: string;
  keyIngredients?: string[];
  punishmentOrRemedy?: string;
  limitation?: string;
  bailable?: string;
  cognizable?: string;
  landmarkCase?: string;
}

interface CitationInspectorDrawerProps {
  isOpen: boolean;
  citation: CitationData | null;
  onClose: () => void;
  onAskFollowUp?: (query: string) => void;
}

export function CitationInspectorDrawer({
  isOpen,
  citation,
  onClose,
  onAskFollowUp,
}: CitationInspectorDrawerProps) {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen || !citation) return null;

  const handleCopyCitation = () => {
    const text = `${citation.section}, ${citation.act} - ${citation.title}\n${citation.summary}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
        <div className="fixed inset-0" onClick={onClose} />
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="relative z-10 w-full max-w-md h-full bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 shadow-2xl flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-5 border-b border-neutral-100 dark:border-neutral-800 flex items-start justify-between bg-neutral-50/60 dark:bg-neutral-900/60">
            <div className="space-y-1 pr-4">
              <div className="flex items-center gap-2 text-[12px] font-mono text-neutral-500 dark:text-neutral-400">
                <Scale className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Statutory reference</span>
              </div>
              <h2 className="text-lg font-serif font-bold text-neutral-900 dark:text-neutral-100 leading-snug">
                {citation.section}
              </h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 font-medium">
                {citation.act}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title="Close inspector"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-[14px]">
            <p className="text-sm">This summary comes from the local reference library. Check the section and any amendments in <a className="underline" href="https://www.indiacode.nic.in/" target="_blank" rel="noopener noreferrer">India Code ↗</a>.</p>
            <div>
              <span className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 tracking-wider uppercase block mb-1">
                Headnote & Provision
              </span>
              <p className="text-neutral-900 dark:text-neutral-100 font-medium leading-relaxed bg-neutral-50 dark:bg-neutral-800/50 p-3 rounded-xl border border-neutral-100 dark:border-neutral-800">
                {citation.title}
              </p>
            </div>

            {/* Core Legal Meaning */}
            <div>
              <span className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 tracking-wider uppercase block mb-1.5">
                Statutory Summary & Analysis
              </span>
              <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {citation.summary}
              </p>
            </div>

            {/* Classification Metadata Grid */}
            <div className="grid grid-cols-2 gap-3 py-1">
              {citation.limitation && (
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center gap-1.5 text-neutral-400 dark:text-neutral-500 text-[11px] font-medium mb-1">
                    <Clock className="w-3 h-3" />
                    <span>Limitation Period</span>
                  </div>
                  <div className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
                    {citation.limitation}
                  </div>
                </div>
              )}

              {citation.punishmentOrRemedy && (
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center gap-1.5 text-neutral-400 dark:text-neutral-500 text-[11px] font-medium mb-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>Remedy / Penalty</span>
                  </div>
                  <div className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
                    {citation.punishmentOrRemedy}
                  </div>
                </div>
              )}

              {citation.cognizable && (
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-neutral-100 dark:border-neutral-800">
                  <span className="text-neutral-400 dark:text-neutral-500 text-[11px] font-medium block mb-1">
                    Cognizability
                  </span>
                  <div className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
                    {citation.cognizable}
                  </div>
                </div>
              )}

              {citation.bailable && (
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-neutral-100 dark:border-neutral-800">
                  <span className="text-neutral-400 dark:text-neutral-500 text-[11px] font-medium block mb-1">
                    Bail Status
                  </span>
                  <div className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
                    {citation.bailable}
                  </div>
                </div>
              )}
            </div>

            {/* Key Ingredients */}
            {citation.keyIngredients && citation.keyIngredients.length > 0 && (
              <div>
                <span className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 tracking-wider uppercase block mb-2">
                  Essential Ingredients to Prove
                </span>
                <ul className="space-y-1.5">
                  {citation.keyIngredients.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-[13px] text-neutral-700 dark:text-neutral-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Landmark Case Precedent */}
            {citation.landmarkCase && (
              <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/30">
                <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-[11px] font-semibold uppercase tracking-wider mb-1">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Key Judicial Precedent</span>
                </div>
                <p className="text-[13px] font-serif italic text-neutral-900 dark:text-neutral-100">
                  {citation.landmarkCase}
                </p>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 flex items-center justify-between gap-3">
            <button
              onClick={handleCopyCitation}
              className="flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium text-neutral-700 dark:text-neutral-300 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors cursor-pointer shadow-sm"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Citation'}</span>
            </button>

            {onAskFollowUp && (
              <button
                onClick={() => {
                  onAskFollowUp(`How does ${citation.section} of ${citation.act} apply to my specific factual situation?`);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <span>Apply to Matter</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
