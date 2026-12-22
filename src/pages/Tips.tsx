import React, { useState } from 'react';
import { Search, Lightbulb, ChevronRight, Zap, Target, BookOpen } from 'lucide-react';
import { motion } from "motion/react";

const tips = [
  { id: 1, title: "Optimize Your Prompts", category: "Best Practices", description: "Learn how to structure your prompts for more accurate and comprehensive legal analysis.", icon: Zap, color: "text-amber-500", bg: "bg-amber-50" },
  { id: 2, title: "Keyboard Shortcuts", category: "Productivity", description: "Speed up your workflow with these essential keyboard shortcuts for Legal Advisories.", icon: Target, color: "text-blue-500", bg: "bg-blue-50" },
  { id: 3, title: "Effective Document Comparison", category: "Review", description: "Discover the best techniques for comparing multiple versions of a contract.", icon: BookOpen, color: "text-purple-500", bg: "bg-purple-50" },
  { id: 4, title: "Customizing Workflows", category: "Advanced", description: "Adapt reusable prompts to match your firm's specific review protocols.", icon: Lightbulb, color: "text-emerald-500", bg: "bg-emerald-50" },
];

export function Tips() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTips = tips.filter(tip => 
    tip.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    tip.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 ">
      {/* Header section */}
      <div className="px-8 py-6 border-b border-gray-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <motion.h1 layoutId="page-title" className="text-2xl font-serif text-gray-900 dark:text-neutral-100 mb-1">Tips</motion.h1>
            <motion.p layoutId="page-description" className="text-[14px] text-gray-500 dark:text-neutral-400">Enhance your productivity with expert advice and best practices.</motion.p>
          </div>
        </div>

        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-gray-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text"
            placeholder="Search tips..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl text-[14px] outline-none focus:border-gray-300 dark:border-neutral-700 focus:bg-white dark:bg-neutral-900 transition-all text-gray-800 dark:text-neutral-200 placeholder:text-gray-400 dark:text-neutral-500"
          />
        </div>
      </div>

      {/* Content section */}
      <div className="flex-1 overflow-y-auto p-8 bg-[#FAFAFA] dark:bg-neutral-900">
        <div className="max-w-[1000px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredTips.length > 0 ? (
            filteredTips.map(tip => {
              const Icon = tip.icon;
              return (
                <div key={tip.id} className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800/80 rounded-xl p-5 hover:shadow-md hover:border-gray-300 dark:border-neutral-700 transition-all cursor-pointer group flex flex-col h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${tip.bg} ${tip.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[12px] font-medium bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-400">
                      {tip.category}
                    </span>
                  </div>
                  
                  <h3 className="font-semibold text-gray-900 dark:text-neutral-100 text-[16px] mb-2 group-hover:text-blue-600 transition-colors">
                    {tip.title}
                  </h3>
                  
                  <p className="text-[14px] text-gray-500 dark:text-neutral-400 mb-6 flex-1">
                    {tip.description}
                  </p>
                  
                  <details><summary className="text-sm cursor-pointer">Read tip</summary>
                    <p className="mt-3 text-sm">{[
                      "Include the jurisdiction, the intended reader, key dates and desired output format. Ask the assistant to flag missing information.",
                      "Use Shift + Enter for a new line. Type @ to select an app, use arrow keys to choose, then press Enter. Escape closes the picker.",
                      "Attach both versions and identify which is newer. Ask for a table of changes with section references, then verify them against the originals.",
                      "Open Workflows, choose Create workflow and enter reusable instructions. Add matter details before sending the prepared prompt."
                    ][tip.id-1]}</p>
                  </details>
                </div>
              );
            })
          ) : (
            <div className="col-span-full py-12 text-center text-gray-500 dark:text-neutral-400">
              <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-neutral-800 flex items-center justify-center mx-auto mb-3">
                <Lightbulb className="w-6 h-6 text-gray-400 dark:text-neutral-500" />
              </div>
              <p className="text-[15px] font-medium text-gray-900 dark:text-neutral-100 mb-1">No tips found</p>
              <p className="text-[14px]">Try adjusting your search query.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
