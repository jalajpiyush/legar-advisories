import React from 'react';
import { 
  FileText, Scale, ShieldCheck, Receipt, ArrowUpRight, 
  Sparkles, BookOpen, Clock, Compass, FileCheck
} from 'lucide-react';
import { motion } from 'motion/react';

interface ExecutiveLegalCockpitProps {
  userName?: string;
  onSelectPrompt: (promptText: string) => void;
}

export function ExecutiveLegalCockpit({
  userName,
  onSelectPrompt,
}: ExecutiveLegalCockpitProps) {
  const workflows = [
    {
      title: 'Draft Legal Notice',
      description: 'Formal demand for non-payment of rent, outstanding dues, or contract breach.',
      icon: FileText,
      badge: 'Drafting',
      prompt: 'Draft a formal Legal Notice for recovery of unpaid rent and property handover under Indian Law.',
    },
    {
      title: 'BNS & BNSS Code Lookup',
      description: 'Verify new criminal codes (2023), compare IPC/CrPC counterparts, and check bailability.',
      icon: Scale,
      badge: 'Statutory Research',
      prompt: 'Explain the legal provisions of Section 318 of Bharatiya Nyaya Sanhita (BNS) regarding Cheating and its CrPC/IPC equivalent.',
    },
    {
      title: 'Contract Audit & Review',
      description: 'Audit clauses for indemnification, unilateral termination, and jurisdiction risks.',
      icon: ShieldCheck,
      badge: 'Risk Analysis',
      prompt: 'Review standard commercial agreement clauses and identify top 5 risk areas in indemnity and dispute resolution under Indian Law.',
    },
    {
      title: 'Cheque Bounce (Sec 138)',
      description: 'Check 30-day statutory notice compliance and cause of action roadmap under NI Act.',
      icon: Receipt,
      badge: 'Recovery Roadmap',
      prompt: 'Explain the complete step-by-step legal procedure for dishonour of cheque under Section 138 of Negotiable Instruments Act with all statutory timelines.',
    },
  ];

  const quickStatutes = [
    { label: 'Sec 138 NI Act (Cheque)', query: 'Explain Section 138 NI Act requirements and notice period' },
    { label: 'BNS Sec 318 (Cheating)', query: 'Explain Section 318 BNS 2023 on cheating and punishment' },
    { label: 'Sec 73 Contract Act (Damages)', query: 'What are the rules for compensation for breach under Section 73 Indian Contract Act?' },
    { label: 'Order 37 CPC (Summary Suit)', query: 'How does a Summary Suit under Order 37 of CPC work for debt recovery?' },
  ];

  return (
    <div className="w-full max-w-[840px] mx-auto px-4 py-6 sm:py-10 space-y-8 animate-in fade-in duration-300">
      {/* Editorial Hero Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-neutral-500 dark:text-neutral-400">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
          <span>Institutional Legal Intelligence</span>
          <span aria-hidden="true">·</span>
          <span>Indian Jurisdiction</span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
          Legal Advisories Studio
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 max-w-xl mx-auto font-normal">
          AI-assisted legal research, statutory interpretation (BNS/BNSS), and contract drafting for modern legal practice.
        </p>
      </div>

      {/* 4 Executive Workflow Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {workflows.map((wf, idx) => {
          const Icon = wf.icon;
          return (
            <motion.div
              key={idx}
              whileHover={{ y: -2 }}
              transition={{ duration: 0.15 }}
              onClick={() => onSelectPrompt(wf.prompt)}
              className="group p-4 sm:p-5 rounded-xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300 dark:hover:border-neutral-700 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  {/* Unboxed Metadata Text instead of candy pills */}
                  <div className="flex items-center gap-1 text-[11px] font-mono text-neutral-400 dark:text-neutral-500 group-hover:text-neutral-600 dark:group-hover:text-neutral-300 transition-colors">
                    <span>{wf.badge}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </div>

                <h3 className="text-[15px] font-semibold text-neutral-900 dark:text-neutral-100 mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {wf.title}
                </h3>
                <p className="text-[13px] text-neutral-500 dark:text-neutral-400 leading-relaxed font-normal">
                  {wf.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center gap-1.5 text-xs font-medium text-neutral-400 dark:text-neutral-500 group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors">
                <span>Start workflow</span>
                <span aria-hidden="true">→</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Statutory Queries */}
      <div className="space-y-2.5 pt-2">
        <div className="flex items-center justify-between text-xs font-medium text-neutral-400 dark:text-neutral-500">
          <span className="flex items-center gap-1.5 font-mono">
            <Compass className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>High-Frequency Statutory Lookups</span>
          </span>
          <span className="text-[11px]">Click to launch</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickStatutes.map((item, i) => (
            <button
              key={i}
              onClick={() => onSelectPrompt(item.query)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/70 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer shadow-2xs"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
