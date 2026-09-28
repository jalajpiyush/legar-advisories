import React, { useState, useEffect } from 'react';
import { Footer } from '../components/Footer';
import { 
  ChevronDown, ArrowRight, Paperclip, Building2, Sparkles, 
  SlidersHorizontal, Search, MessageSquare, MoreHorizontal, 
  Plus, X, Edit3, ArrowUp, Menu, Scale, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthModal } from '../components/AuthModal';
import { cn } from '../lib/utils';

export function Landing({ onEnter, onContactSales }: { onEnter: () => void; onContactSales?: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogin = () => setIsAuthOpen(true);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 font-sans selection:bg-neutral-800 selection:text-white overflow-x-hidden">
      {/* Top Banner */}
      <div className="bg-black text-white text-[11px] sm:text-[13px] py-2 px-4 flex justify-center items-center gap-1.5 font-medium tracking-wide border-b border-white/10 z-50 relative flex-wrap text-center">
        <span>Legal Advisories Agents execute legal intelligence and drafting workflows end-to-end</span>
        <a href="#talk-terms" className="underline underline-offset-4 hover:text-gray-300 ml-1 transition-colors">
          Learn more
        </a>
      </div>

      {/* Sticky Navbar */}
      <nav 
        className={cn(
          "sticky top-0 left-0 right-0 z-40 transition-all duration-200 border-b",
          scrolled 
            ? "bg-black/90 backdrop-blur-md border-white/15 py-3 shadow-lg" 
            : "bg-black/80 backdrop-blur-sm border-transparent py-3.5 md:py-5"
        )}
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-12 flex items-center justify-between">
          <div className="flex items-center gap-6 lg:gap-10">
            {/* Logo */}
            <div 
              className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group select-none" 
              onClick={onEnter}
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 bg-neutral-900 border border-white/20 rounded flex items-center justify-center shrink-0 group-hover:border-white/50 transition-colors shadow-xs">
                <span className="text-white font-serif text-[18px] sm:text-[20px] font-bold leading-none" style={{ fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif' }}>L</span>
              </div>
              <div className="text-[17px] sm:text-[21px] font-serif tracking-tight text-white leading-tight font-medium">
                Legal Advisories
              </div>
            </div>
            
            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-white/90">
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'platform' ? null : 'platform')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Platform <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'platform' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-black dark:text-neutral-100 border border-gray-100 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'platform' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5">
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Legal Drafting</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Document Automation</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Knowledge Management</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Compliance Engine</a>
                    <div className="border-t border-gray-100 dark:border-neutral-800 my-1"></div>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Overview</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Agents</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Vault</a>
                  </div>
                </div>
              </div>
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'solutions' ? null : 'solutions')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Solutions <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'solutions' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-black dark:text-neutral-100 border border-gray-100 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'solutions' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5">
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Case Management</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Contract Drafting</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Due Diligence</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Legal Analytics</a>
                  </div>
                </div>
              </div>
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'customers' ? null : 'customers')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Customers <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'customers' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-black dark:text-neutral-100 border border-gray-100 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'customers' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5">
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Law Firms</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">In-House Teams</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Government</a>
                  </div>
                </div>
              </div>
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'security' ? null : 'security')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Security <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'security' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-black dark:text-neutral-100 border border-gray-100 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'security' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5">
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">SOC 2 Compliance</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Data Privacy</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Infrastructure</a>
                  </div>
                </div>
              </div>
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'resources' ? null : 'resources')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Resources <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'resources' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-black dark:text-neutral-100 border border-gray-100 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'resources' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5">
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Documentation</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Legal Research Blog</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); handleLogin(); }} className="text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Webinars</a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button 
              className="px-3 py-1.5 sm:px-4 sm:py-2 border border-white/30 text-white rounded text-[13px] sm:text-[14px] font-medium hover:bg-white/10 transition-colors cursor-pointer"
              onClick={handleLogin}
            >
              Login
            </button>
            <button 
              className="px-3 py-1.5 sm:px-5 sm:py-2 bg-white dark:bg-white text-black dark:text-black rounded text-[12px] sm:text-[14px] font-medium hover:bg-neutral-100 transition-colors whitespace-nowrap shadow-xs cursor-pointer" 
              onClick={(e) => { e.preventDefault(); if (onContactSales) onContactSales(); else onEnter(); }}
            >
              Request Demo
            </button>
            
            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-white/90 hover:text-white hover:bg-white/10 rounded transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden border-t border-white/10 bg-neutral-950/98 backdrop-blur-2xl px-5 py-6 text-white overflow-hidden shadow-2xl"
            >
              <div className="flex flex-col gap-4">
                <div className="border-b border-white/10 pb-3">
                  <div className="text-xs uppercase tracking-wider text-neutral-400 font-semibold mb-2">Platform</div>
                  <div className="grid grid-cols-2 gap-2 text-sm text-neutral-200">
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">Legal Drafting</button>
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">Document Automation</button>
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">Knowledge Vault</button>
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">Compliance Engine</button>
                  </div>
                </div>

                <div className="border-b border-white/10 pb-3">
                  <div className="text-xs uppercase tracking-wider text-neutral-400 font-semibold mb-2">Solutions</div>
                  <div className="grid grid-cols-2 gap-2 text-sm text-neutral-200">
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">Law Firms</button>
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">In-House Teams</button>
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">Contract Review</button>
                    <button onClick={handleLogin} className="text-left py-1 hover:text-white">Due Diligence</button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button 
                    onClick={onEnter} 
                    className="w-full py-2.5 bg-white text-black text-sm font-medium rounded text-center shadow-xs"
                  >
                    Open Platform Workspace
                  </button>
                  <button 
                    onClick={() => { setMobileMenuOpen(false); if (onContactSales) onContactSales(); }} 
                    className="w-full py-2.5 border border-white/30 text-white text-sm font-medium rounded text-center hover:bg-white/10 transition-colors"
                  >
                    Contact Enterprise Sales
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <div className="relative min-h-[85vh] sm:min-h-[90vh] pt-20 sm:pt-28 pb-16 sm:pb-24 flex flex-col items-center justify-center bg-black overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          <img 
            src="https://images.unsplash.com/photo-1551836022-d5d88e9218df?q=80&w=2070&auto=format&fit=crop"
            alt="Legal professional"
            className="w-full h-full object-cover object-center opacity-[0.80]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        </div>

        <div className="max-w-[1400px] mx-auto px-5 sm:px-6 md:px-12 relative z-10 w-full flex flex-col justify-between h-full py-12 sm:py-20 pb-8">
          
          <div className="max-w-2xl mt-4 sm:mt-12 md:mt-16">
            <motion.h1 
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="text-[2.75rem] sm:text-[4rem] md:text-[5.5rem] font-serif text-white leading-[1.05] tracking-tight mb-6 sm:mb-8"
            >
              Practice Made Perfect
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
              className="text-[17px] sm:text-[21px] md:text-[24px] text-white/90 font-light leading-[1.4] mb-8 sm:mb-12 max-w-xl"
            >
              Today's top law firms and in-house legal teams trust Legal Advisories to elevate their craft, accelerate diligence, and navigate multi-jurisdiction complexity.
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
              className="flex flex-wrap items-center gap-3 sm:gap-4"
            >
              <button 
                className="bg-white text-black text-[14px] sm:text-[16px] font-medium px-6 sm:px-8 py-3 sm:py-3.5 rounded hover:bg-neutral-100 transition-colors shadow-sm cursor-pointer" 
                onClick={(e) => { e.preventDefault(); if (onContactSales) onContactSales(); else onEnter(); }}
              >
                Request a Demo
              </button>
              <button 
                className="border border-white/30 text-white text-[14px] sm:text-[16px] font-medium px-6 sm:px-8 py-3 sm:py-3.5 rounded hover:bg-white/10 transition-colors cursor-pointer" 
                onClick={onEnter}
              >
                Explore Workspace
              </button>
            </motion.div>
          </div>

        </div>
      </div>

      {/* Prompt UI Section */}
      <div className="bg-[#FAFAFA] dark:bg-neutral-900/90 py-16 sm:py-20 border-b border-gray-100 dark:border-neutral-800">
        <div className="max-w-[1000px] mx-auto px-4 sm:px-6">
          <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-200 dark:border-neutral-800 p-2 sm:p-2.5 overflow-hidden mx-auto">
             <div className="bg-[#F9FAFB] dark:bg-neutral-800/80 rounded-lg p-5 sm:p-8 border border-gray-100 dark:border-neutral-700/80">
               <p className="text-[17px] sm:text-[20px] leading-relaxed text-[#1F1F1F] dark:text-neutral-100 mb-8 sm:mb-12 font-medium">
                 I represent Acme Corp in the attached lawsuit. Research the strongest pieces of evidence in my client's favor and draft an email that summarizes key allegations and highlights the strongest pieces of evidence in our defense.
               </p>
               <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                 <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
                   <button className="flex items-center gap-2 text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-neutral-100 transition-colors text-[14px] sm:text-[15px] font-medium">
                     <Paperclip className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /> Files
                   </button>
                   
                   <button className="flex items-center gap-2 text-gray-900 dark:text-neutral-100 transition-colors text-[14px] sm:text-[15px] font-medium bg-white dark:bg-neutral-800 px-3 py-1.5 rounded-md shadow-xs border border-gray-200 dark:border-neutral-700">
                     <Building2 className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /> Sources
                   </button>
                   <button className="flex items-center gap-2 text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-neutral-100 transition-colors text-[14px] sm:text-[15px] font-medium">
                     <Sparkles className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /> Improve
                   </button>
                 </div>
                 <div className="flex items-center gap-3 self-end sm:self-auto">
                    <button className="text-gray-400 dark:text-neutral-400 hover:text-gray-600 dark:hover:text-neutral-200 transition-colors p-2" aria-label="Filters">
                      <SlidersHorizontal className="w-5 h-5" />
                    </button>
                    <button onClick={onEnter} className="bg-black dark:bg-white text-white dark:text-black p-2.5 sm:p-3 rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shadow-md cursor-pointer" aria-label="Execute prompt">
                      <ArrowRight className="w-5 h-5" />
                    </button>
                 </div>
               </div>
             </div>
             <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-3 px-2 pb-2">
               <button onClick={onEnter} className="flex items-center gap-2 text-[13px] sm:text-[14px] font-medium border border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-neutral-300 px-4 py-1.5 rounded-full hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors shadow-xs">
                 <div className="w-3.5 h-3.5 bg-red-600 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 bg-white dark:bg-neutral-900 rounded-full"></div>
                 </div>
                 Ask Legal Advisories® <span className="text-gray-400 dark:text-neutral-500 font-light ml-1">+</span>
               </button>
               <button onClick={onEnter} className="flex items-center gap-2 text-[13px] sm:text-[14px] font-medium border border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-neutral-300 px-4 py-1.5 rounded-full hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors shadow-xs">
                 <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold">m</div>
                 iManage Integration <span className="text-gray-400 dark:text-neutral-500 font-light ml-1">+</span>
               </button>
             </div>
          </div>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="bg-white dark:bg-neutral-950 py-16 sm:py-24 text-center transition-colors">
        <motion.h2 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="text-[2.5rem] sm:text-[3rem] md:text-[3.5rem] font-serif text-[#1F1F1F] dark:text-white mb-4 sm:mb-6 tracking-tight px-4"
        >
          Legal Advisories for Enterprise.
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
          className="text-[18px] sm:text-[20px] md:text-[24px] text-[#1F1F1F] dark:text-neutral-300 max-w-3xl mx-auto font-sans font-medium mb-16 sm:mb-24 leading-snug px-6"
        >
          Our platform reviews, analyses, and finalises contracts in the{" "}
          <br className="hidden md:block" />
          time it takes to finish this sentence.
        </motion.p>

        {/* Talk Terms Section */}
        <motion.div 
          id="talk-terms" 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row items-center gap-12 lg:gap-16 text-left mb-20 sm:mb-28"
        >
          <div className="flex-1">
            <h3 className="text-[2.25rem] sm:text-[2.75rem] md:text-[3rem] font-serif text-[#1F1F1F] dark:text-white mb-4 sm:mb-6 tracking-tight">
              Talk Terms.
            </h3>
            <p className="text-[19px] sm:text-[22px] md:text-[24px] text-[#1F1F1F] dark:text-neutral-200 font-medium leading-[1.3] mb-5">
              Talk to Legal Advisories about your documents in{" "}
              <br className="hidden md:block" />
              searchable conversations.
            </p>
            <p className="text-[16px] sm:text-[18px] text-[#4A4A4A] dark:text-neutral-400 leading-[1.6]">
              Our Chat features let you hash out the fine print with Legal Advisories{" "}
              <br className="hidden md:block" />
              and teammates in one secure, searchable thread — so{" "}
              <br className="hidden md:block" />
              questions, clarifications, and lightbulb moments about{" "}
              <br className="hidden md:block" />
              your documents never get lost in your inbox again.
            </p>
          </div>
          
          {/* Mock Chat UI */}
          <div className="flex-1 w-full bg-[#F5F3ED] dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden text-sm">
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 dark:border-neutral-800 bg-transparent">
              <div className="flex items-center gap-2 text-gray-700 dark:text-neutral-200 font-medium">
                New Chat <Edit3 className="w-3.5 h-3.5 ml-1" />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-800 px-2.5 py-1 rounded-full border border-gray-200 dark:border-neutral-700 text-[12px] sm:text-[13px] text-gray-600 dark:text-neutral-300">
                  124 Documents <Plus className="w-3.5 h-3.5 ml-0.5" />
                </div>
                <div className="flex -space-x-1.5">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-blue-100 border-2 border-[#F5F3ED] dark:border-neutral-900 overflow-hidden"><img src="https://ui-avatars.com/api/?name=User&background=random" alt="User" /></div>
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-green-100 border-2 border-[#F5F3ED] dark:border-neutral-900 overflow-hidden"><img src="https://ui-avatars.com/api/?name=Admin&background=random" alt="Admin" /></div>
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white dark:bg-neutral-800 border-2 border-[#F5F3ED] dark:border-neutral-900 flex items-center justify-center text-[10px] text-gray-500 dark:text-neutral-400 font-medium">+4</div>
                </div>
                <button className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full ml-1" aria-label="Close chat"><X className="w-4 h-4 text-gray-500 dark:text-neutral-400" /></button>
              </div>
            </div>
            
            {/* Chat Body */}
            <div className="p-5 sm:p-6 space-y-4 sm:space-y-5">
              {/* AI Msg */}
              <div className="flex gap-3 sm:gap-4 items-start">
                <div className="w-7 h-7 rounded-full bg-[#2A2A2A] dark:bg-neutral-700 flex items-center justify-center shrink-0 text-white mt-1">
                  <span className="text-[13px] font-bold leading-none select-none font-serif">L</span>
                </div>
                <div className="space-y-2 flex-1">
                  <div className="bg-white dark:bg-neutral-800 p-3 rounded-xl rounded-tl-xs text-gray-800 dark:text-neutral-100 shadow-xs inline-block border border-gray-100 dark:border-neutral-700 text-[13px]">
                    Great, let's chat about the new documents you shared.
                  </div>
                </div>
              </div>

              {/* User Msg */}
              <div className="flex justify-end gap-2.5 sm:gap-3">
                 <div className="bg-[#EAE8E2] dark:bg-neutral-800 p-3 rounded-xl rounded-tr-xs text-gray-800 dark:text-neutral-100 inline-block border border-transparent dark:border-neutral-700 text-[13px]">
                    What are the different laws that govern each contract?
                 </div>
                 <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-neutral-700 shrink-0 overflow-hidden"><img src="https://ui-avatars.com/api/?name=User&background=random" alt="User avatar" /></div>
              </div>

              {/* AI Msg */}
              <div className="flex gap-3 sm:gap-4 items-start">
                <div className="w-7 h-7 rounded-full bg-[#2A2A2A] dark:bg-neutral-700 flex items-center justify-center shrink-0 text-white mt-1">
                  <span className="text-[13px] font-bold leading-none select-none font-serif">L</span>
                </div>
                <div className="flex-1">
                  <div className="bg-white dark:bg-neutral-800 p-3.5 sm:p-4 rounded-xl rounded-tl-xs text-[#1F1F1F] dark:text-neutral-100 shadow-xs inline-block border border-gray-100 dark:border-neutral-700 text-[13px] leading-relaxed">
                    There are 84 jurisdictions specified in the documents. Top governing bodies:<br/>
                    • United Kingdom (56) <span className="inline-block px-1 bg-gray-100 dark:bg-neutral-700 rounded text-[10px] text-gray-500 dark:text-neutral-300">Law Ref #1</span><br/>
                    • United States of America (24) <span className="inline-block px-1 bg-gray-100 dark:bg-neutral-700 rounded text-[10px] text-gray-500 dark:text-neutral-300">Delaware / NY</span><br/>
                    • France (20) & Germany (14) <span className="inline-block px-1 bg-gray-100 dark:bg-neutral-700 rounded text-[10px] text-gray-500 dark:text-neutral-300">Civil Code</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Chat Input */}
            <div className="p-3 sm:p-4 bg-transparent border-t border-gray-200 dark:border-neutral-800">
              <div className="bg-white dark:bg-neutral-800 rounded-full p-1.5 sm:p-2 flex items-center shadow-xs border border-gray-200 dark:border-neutral-700">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gray-200 dark:bg-neutral-700 ml-1 overflow-hidden shrink-0"><img src="https://ui-avatars.com/api/?name=User&background=random" alt="Avatar" /></div>
                <input 
                  type="text" 
                  placeholder="Chat with Legal Advisories..." 
                  className="flex-1 bg-transparent px-3 outline-none text-[13px] sm:text-[14px] text-gray-700 dark:text-neutral-200 placeholder:text-gray-400 dark:placeholder:text-neutral-500 min-w-0" 
                />
                <div className="flex items-center gap-1.5 mr-1 shrink-0">
                  <button className="px-3 py-1 bg-[#1F1F1F] dark:bg-white text-white dark:text-black text-[12px] font-medium rounded-full hover:bg-black dark:hover:bg-neutral-100 transition-colors">
                    Ask
                  </button>
                  <button className="hidden sm:inline-flex px-3 py-1 bg-white dark:bg-neutral-700 text-gray-500 dark:text-neutral-300 text-[12px] font-medium rounded-full border border-gray-200 dark:border-neutral-600 hover:bg-gray-50 dark:hover:bg-neutral-600 transition-colors">
                    Research
                  </button>
                  <button className="w-7 h-7 bg-[#1F1F1F] dark:bg-white text-white dark:text-black rounded-full flex items-center justify-center hover:bg-black dark:hover:bg-neutral-100 transition-colors" aria-label="Send">
                    <ArrowUp className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Workspaces Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row-reverse items-center gap-12 lg:gap-16 text-left"
        >
          <div className="flex-1">
            <h3 className="text-[2.25rem] sm:text-[2.75rem] md:text-[3rem] font-serif text-[#1F1F1F] dark:text-white mb-4 sm:mb-6 tracking-tight">
              Room for many more.
            </h3>
            <p className="text-[19px] sm:text-[22px] md:text-[24px] text-[#1F1F1F] dark:text-neutral-200 font-medium leading-[1.3] mb-5">
              One workspace, all your moving parts —{" "}
              <br className="hidden md:block" />
              synced, searchable, and secure.
            </p>
            <p className="text-[16px] sm:text-[18px] text-[#4A4A4A] dark:text-neutral-400 leading-[1.6]">
              Built for legal teams who demand rigorous order — Workspaces{" "}
              <br className="hidden md:block" />
              combines structure with flexibility so zero critical obligations{" "}
              <br className="hidden md:block" />
              fall through the cracks during filings or transactions.
            </p>
          </div>
          
          {/* Mock Workspaces UI */}
          <div className="flex-1 w-full bg-[#FAF9F5] dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden p-5 sm:p-6 font-sans">
             {/* Header */}
             <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
               <h4 className="text-[20px] sm:text-[24px] font-serif text-gray-900 dark:text-neutral-100">Workspaces</h4>
               <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                 <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-full text-[12px] text-gray-600 dark:text-neutral-300 shadow-xs shrink-0">
                   <Search className="w-3.5 h-3.5" /> Search
                 </button>
                 <button className="px-3 py-1.5 bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-full text-[12px] font-medium text-gray-700 dark:text-neutral-300 shadow-xs shrink-0">
                   Create Table
                 </button>
                 <button className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-full text-[12px] font-medium text-gray-700 dark:text-neutral-300 shadow-xs shrink-0">
                   <MessageSquare className="w-3.5 h-3.5" /> Chat
                 </button>
               </div>
             </div>

             {/* Templates */}
             <div className="mb-6">
               <div className="flex items-center justify-between mb-3">
                 <div className="text-[12px] sm:text-[13px] text-gray-500 dark:text-neutral-400 font-medium">Prompt Set Templates</div>
                 <span className="text-[11px] font-bold text-gray-900 dark:text-neutral-200 cursor-pointer hover:underline">View All</span>
               </div>
               <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                 <div className="bg-[#EBE7DF] dark:bg-neutral-800 p-3.5 rounded-xl min-w-[170px] sm:min-w-[190px] flex-1 flex flex-col justify-between h-[100px] border border-transparent dark:border-neutral-700 shrink-0">
                   <div className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 leading-snug">M&A Due Diligence</div>
                   <div className="flex items-center justify-between text-[11px]">
                     <span className="flex items-center gap-1 text-orange-600 font-medium"><Sparkles className="w-3 h-3 fill-current" /> 20 Prompts</span>
                     <div className="w-5 h-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center font-bold text-[9px]">TL</div>
                   </div>
                 </div>
                 <div className="bg-[#EBE7DF] dark:bg-neutral-800 p-3.5 rounded-xl min-w-[170px] sm:min-w-[190px] flex-1 flex flex-col justify-between h-[100px] border border-transparent dark:border-neutral-700 shrink-0">
                   <div className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 leading-snug">GV Legal Analysis</div>
                   <div className="flex items-center justify-between text-[11px]">
                     <span className="flex items-center gap-1 text-orange-600 font-medium"><Sparkles className="w-3 h-3 fill-current" /> 16 Prompts</span>
                     <div className="w-5 h-5 rounded-full bg-blue-200 overflow-hidden"><img src="https://ui-avatars.com/api/?name=T&background=random" alt="T" /></div>
                   </div>
                 </div>
                 <div className="bg-[#EBE7DF] dark:bg-neutral-800 p-3.5 rounded-xl min-w-[170px] sm:min-w-[190px] flex-1 flex flex-col justify-between h-[100px] border border-transparent dark:border-neutral-700 shrink-0">
                   <div className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 leading-snug">Vendor Summary Report</div>
                   <div className="flex items-center justify-between text-[11px]">
                     <span className="flex items-center gap-1 text-orange-600 font-medium"><Sparkles className="w-3 h-3 fill-current" /> 12 Prompts</span>
                     <div className="w-5 h-5 rounded-full bg-gray-200 dark:bg-neutral-700 flex items-center justify-center text-gray-600 dark:text-neutral-300"><Building2 className="w-3 h-3" /></div>
                   </div>
                 </div>
               </div>
             </div>

             {/* Active Workspaces List */}
             <div>
               <div className="text-[12px] sm:text-[13px] text-gray-500 dark:text-neutral-400 font-medium mb-2.5">Active Workspace Streams</div>
               <div className="space-y-1">
                 <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-neutral-800 gap-2">
                   <div className="flex items-center gap-2.5 min-w-0">
                     <Sparkles className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                     <span className="text-[12px] sm:text-[13px] font-medium text-gray-900 dark:text-neutral-100 truncate">Side Letter Summary</span>
                     <span className="text-[10px] text-gray-400 dark:text-neutral-500 shrink-0 hidden sm:inline">Just now</span>
                   </div>
                   <div className="flex items-center gap-2 shrink-0">
                     <span className="text-[11px] text-gray-400 dark:text-neutral-500 hidden sm:inline">Building... 24%</span>
                     <button className="px-2.5 py-0.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded text-[11px] font-medium shadow-xs">Pause</button>
                     <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                   </div>
                 </div>
                 
                 <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-neutral-800 gap-2">
                   <div className="flex items-center gap-2.5 min-w-0">
                     <Sparkles className="w-3.5 h-3.5 text-orange-500 fill-current shrink-0" />
                     <span className="text-[12px] sm:text-[13px] font-medium text-gray-900 dark:text-neutral-100 truncate">LPA Analysis Matrix</span>
                     <span className="text-[10px] text-gray-400 dark:text-neutral-500 shrink-0 hidden sm:inline">5h ago</span>
                   </div>
                   <div className="flex items-center gap-2 shrink-0">
                     <button className="px-2.5 py-0.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded text-[11px] font-medium shadow-xs">View Matrix</button>
                     <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                   </div>
                 </div>
               </div>
             </div>
          </div>
        </motion.div>
      </div>

      {/* Impact & Performance Metrics Section */}
      <section className="bg-neutral-50 dark:bg-neutral-900/60 border-y border-neutral-200/80 dark:border-neutral-800 py-16 sm:py-24 transition-colors">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mb-3">
              <span className="w-2 h-2 rounded-full bg-blue-600 inline-block"></span>
              Proven Measurable Impact
            </div>
            <h3 className="text-3xl sm:text-4xl md:text-5xl font-serif text-[#1F1F1F] dark:text-white tracking-tight leading-tight">
              Built for speed. Calibrated for legal rigor.
            </h3>
            <p className="mt-3.5 text-base sm:text-lg text-neutral-600 dark:text-neutral-400 font-light leading-relaxed">
              Empowering law firms, general counsels, and enterprise compliance divisions across complex global workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Metric 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 sm:p-8 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="text-4xl sm:text-5xl md:text-6xl font-serif text-[#1F1F1F] dark:text-white tracking-tight mb-2">
                  80%
                </div>
                <div className="text-base sm:text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
                  Faster Contract Review
                </div>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed font-normal">
                  Reduces initial intake, clause risk evaluation, and markups from multi-hour drafting cycles to streamlined minutes.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800 text-[11px] sm:text-xs text-neutral-400 flex items-center justify-between">
                <span>Enterprise legal benchmark</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-medium">4.8x efficiency</span>
              </div>
            </motion.div>

            {/* Metric 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 sm:p-8 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="text-4xl sm:text-5xl md:text-6xl font-serif text-[#1F1F1F] dark:text-white tracking-tight mb-2">
                  500k+
                </div>
                <div className="text-base sm:text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
                  Legal Documents Analyzed
                </div>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed font-normal">
                  Synthesized across NDAs, commercial agreements, regulatory dockets, court records, and diligence dataroom vaults.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800 text-[11px] sm:text-xs text-neutral-400 flex items-center justify-between">
                <span>Continuous data ingestion</span>
                <span className="font-mono text-blue-600 dark:text-blue-400 font-medium">99.8% extraction</span>
              </div>
            </motion.div>

            {/* Metric 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 sm:p-8 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="text-4xl sm:text-5xl md:text-6xl font-serif text-[#1F1F1F] dark:text-white tracking-tight mb-2">
                  24/7
                </div>
                <div className="text-base sm:text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
                  Global Coverage
                </div>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed font-normal">
                  Continuous statutory harmonization spanning 84+ jurisdictions, GDPR/CCPA thresholds, and cross-border obligations.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800 text-[11px] sm:text-xs text-neutral-400 flex items-center justify-between">
                <span>Multi-jurisdictional AI</span>
                <span className="font-mono text-purple-600 dark:text-purple-400 font-medium">84 Jurisdictions</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Editorial Regulatory & Compliance Notice (Replacing jarring yellow warning) */}
      <section className="bg-white dark:bg-neutral-950 py-12 sm:py-16 transition-colors">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6">
          <div className="bg-[#FAF9F6] dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800/80 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
            <div className="flex items-start gap-4 flex-1">
              <div className="w-10 h-10 rounded-xl bg-neutral-900 dark:bg-neutral-800 text-white flex items-center justify-center shrink-0 mt-0.5 border border-neutral-700/50">
                <Scale className="w-5 h-5 text-neutral-200" />
              </div>
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                    Professional Legal Notice & Advisory Scope
                  </span>
                  <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-neutral-400"></span>
                  <span className="text-xs text-neutral-400 dark:text-neutral-500">Notice for Legal Professionals</span>
                </div>
                <p className="text-[13px] sm:text-[14px] text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  Legal Advisories is an advanced legal intelligence and document assistance platform engineered for research, drafting, and regulatory synthesis. Content provided does not constitute formal legal representation and does not create an advocate-client relationship. All findings, citations, and draft instruments should be independently reviewed by licensed counsel.
                </p>
              </div>
            </div>
            
            <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-neutral-200 dark:border-neutral-800">
              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('navigate', { detail: 'disclaimer' }));
                }}
                className="w-full sm:w-auto px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-700 rounded-lg transition-colors shadow-xs whitespace-nowrap text-center cursor-pointer"
              >
                Review Full Disclaimer
              </button>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Enterprise SOC-2 Aligned</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <Footer onNavigate={(page) => {
        if (page === 'terms') window.dispatchEvent(new CustomEvent('navigate', { detail: 'terms' }));
        else if (page === 'privacy') window.dispatchEvent(new CustomEvent('navigate', { detail: 'privacy' }));
        else if (page === 'disclaimer') window.dispatchEvent(new CustomEvent('navigate', { detail: 'disclaimer' }));
      }} />
    </div>
  );
}
