import React, { useState, useEffect } from 'react';
import { 
  ChevronDown, Search, MessageSquare, MoreHorizontal, 
  Plus, X, Edit3, ArrowUp, Menu, AlertTriangle, Sparkles, Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthModal } from '../components/AuthModal';
import { cn } from '../lib/utils';
import { useSiteSettings } from '../lib/siteSettings';

export function Landing({ onEnter, onContactSales }: { onEnter: () => void; onContactSales?: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogin = () => setIsAuthOpen(true);
  const siteSettings = useSiteSettings();
  const siteName = siteSettings.site?.name?.trim() || 'Legal Advisories';
  const heroOfferText = siteSettings.content?.heroOfferText?.trim();
  const faqItems = (siteSettings.content?.faq || []).filter((f: any) => f?.q?.trim() || f?.a?.trim());
  const testimonialItems = (siteSettings.content?.testimonials || []).filter((t: any) => t?.text?.trim() || t?.name?.trim());
  const landingSocial = siteSettings.content?.social || ({} as any);
  const socialLinks = [
    { label: 'Twitter', url: landingSocial.twitter },
    { label: 'LinkedIn', url: landingSocial.linkedin },
    { label: 'Instagram', url: landingSocial.instagram },
    { label: 'YouTube', url: landingSocial.youtube },
  ].filter((l) => typeof l.url === 'string' && l.url.trim());

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 font-sans selection:bg-neutral-800 selection:text-white overflow-x-hidden text-neutral-900 dark:text-neutral-100">
      
      {/* ─────────────────────────────────────────────────────────────────────────────
          1. TOP ANNOUNCEMENT BANNER (Screenshot 2)
         ───────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-black text-white text-[12px] sm:text-[13px] py-2 px-4 flex justify-center items-center gap-1.5 font-normal tracking-wide z-50 relative flex-wrap text-center border-b border-white/10">
        <span>Legal Advisories Agents execute legal work end-to-end</span>
        <a 
          href="#talk-terms" 
          className="underline underline-offset-4 hover:text-gray-300 ml-1 transition-colors font-medium"
        >
          Learn more
        </a>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────────
          2. STICKY NAVBAR (Screenshot 2)
         ───────────────────────────────────────────────────────────────────────────── */}
      <nav 
        className={cn(
          "sticky top-0 left-0 right-0 z-40 transition-all duration-200 bg-[#1F1F1F] dark:bg-neutral-900 border-b border-white/10 text-white",
          scrolled ? "py-3 shadow-md" : "py-4 md:py-4.5"
        )}
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-10 flex items-center justify-between">
          <div className="flex items-center gap-7 lg:gap-10">
            {/* Logo */}
            <div 
              className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group select-none" 
              onClick={onEnter}
            >
              <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 bg-black border border-white/20 rounded flex items-center justify-center shrink-0 shadow-xs">
                <span className="text-white font-serif text-[18px] sm:text-[19px] font-bold leading-none select-none" style={{ fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif' }}>
                  {siteSettings.site?.logoText?.trim() || 'L'}
                </span>
              </div>
              <div className="text-[18px] sm:text-[21px] font-serif tracking-tight text-white leading-tight font-medium">
                {siteName}
              </div>
            </div>
            
            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-6 xl:gap-8 text-[14px] font-normal text-white/90">
              {/* Platform */}
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'platform' ? null : 'platform')}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Platform <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'platform' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'platform' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5 text-sm">
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Legal Drafting</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Document Automation</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Knowledge Vault</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Compliance Engine</button>
                  </div>
                </div>
              </div>

              {/* Solutions */}
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'solutions' ? null : 'solutions')}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Solutions <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'solutions' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'solutions' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5 text-sm">
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Law Firms</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">In-House Teams</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Contract Diligence</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Due Diligence Tables</button>
                  </div>
                </div>
              </div>

              {/* Customers */}
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'customers' ? null : 'customers')}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Customers <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'customers' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'customers' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5 text-sm">
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Top Law Firms</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Corporate Enterprises</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">General Counsels</button>
                  </div>
                </div>
              </div>

              {/* Security */}
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'security' ? null : 'security')}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Security <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'security' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'security' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5 text-sm">
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">SOC 2 Type II</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">GDPR &amp; CCPA Compliance</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Zero-Retention Confidentiality</button>
                  </div>
                </div>
              </div>

              {/* Resources */}
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'resources' ? null : 'resources')}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Resources <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'resources' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'resources' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5 text-sm">
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Statutory Precedents</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Indian Law Gazette</button>
                    <button onClick={onEnter} className="text-left font-medium hover:text-blue-600 transition-colors">Contract Templates</button>
                  </div>
                </div>
              </div>

              {/* Company */}
              <div className="relative group">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === 'company' ? null : 'company')}
                  className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer py-1"
                >
                  Company <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", activeDropdown === 'company' && "rotate-180")} />
                </button>
                <div className={cn(
                  "absolute top-full left-0 mt-2 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-xl p-4 w-56 z-50 transition-all duration-200",
                  activeDropdown === 'company' ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0"
                )}>
                  <div className="flex flex-col gap-2.5 text-sm">
                    <button onClick={() => { if (onContactSales) onContactSales(); }} className="text-left font-medium hover:text-blue-600 transition-colors">About Us</button>
                    <button onClick={() => { if (onContactSales) onContactSales(); }} className="text-left font-medium hover:text-blue-600 transition-colors">Careers</button>
                    <button onClick={() => { if (onContactSales) onContactSales(); }} className="text-left font-medium hover:text-blue-600 transition-colors">Contact</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons (Screenshot 2: Login + Request a Demo) */}
          <div className="flex items-center gap-3">
            <button 
              className="px-4 py-2 border border-white/40 text-white rounded text-[14px] font-medium hover:bg-white/10 transition-colors cursor-pointer"
              onClick={handleLogin}
            >
              Login
            </button>
            <button 
              className="px-5 py-2 bg-white text-black rounded text-[14px] font-medium hover:bg-neutral-100 transition-colors whitespace-nowrap shadow-xs cursor-pointer" 
              onClick={(e) => { e.preventDefault(); if (onContactSales) onContactSales(); else onEnter(); }}
            >
              Request a Demo
            </button>
            
            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-white hover:bg-white/10 rounded transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden border-t border-white/10 bg-[#1F1F1F] px-5 py-5 text-white overflow-hidden shadow-2xl"
            >
              <div className="flex flex-col gap-3 text-sm">
                <button onClick={onEnter} className="text-left py-2 border-b border-white/10">Platform</button>
                <button onClick={onEnter} className="text-left py-2 border-b border-white/10">Solutions</button>
                <button onClick={onEnter} className="text-left py-2 border-b border-white/10">Customers</button>
                <button onClick={onEnter} className="text-left py-2 border-b border-white/10">Security</button>
                <button onClick={onEnter} className="text-left py-2 border-b border-white/10">Resources</button>
                <button onClick={() => { if (onContactSales) onContactSales(); }} className="text-left py-2 border-b border-white/10">Company</button>
                <div className="flex gap-2 pt-2">
                  <button onClick={handleLogin} className="flex-1 py-2 text-center border border-white/30 rounded">Login</button>
                  <button onClick={(e) => { e.preventDefault(); if (onContactSales) onContactSales(); else onEnter(); }} className="flex-1 py-2 text-center bg-white text-black font-medium rounded">Request a Demo</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ─────────────────────────────────────────────────────────────────────────────
          3. HERO SECTION (Screenshot 2)
             - Background: Lawyer photo with brick wall
             - Headline: "Practice Made Perfect"
             - Subtitle: "Today's top law firms and in-house legal teams trust Legal Advisories to elevate their craft and navigate complexity."
             - Button: "Request a Demo"
         ───────────────────────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[82vh] md:min-h-[88vh] flex items-center bg-black overflow-hidden">
        {/* Background photo */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          <img 
            src="https://images.unsplash.com/photo-1551836022-d5d88e9218df?q=80&w=2070&auto=format&fit=crop"
            alt="Practice Made Perfect"
            className="w-full h-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
        </div>

        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 md:px-12 relative z-10 w-full py-16 sm:py-24">
          <div className="max-w-3xl">
            {heroOfferText && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 backdrop-blur px-4 py-1.5 text-[13px] sm:text-sm font-medium text-white mb-6">
                <Sparkles className="w-4 h-4" />
                {heroOfferText}
              </div>
            )}
            <h1 className="text-[2.75rem] sm:text-[4.25rem] md:text-[5.5rem] font-serif text-white leading-[1.05] tracking-tight mb-6 font-normal">
              Practice Made<br />Perfect
            </h1>
            
            <p className="text-[17px] sm:text-[21px] md:text-[23px] text-white/95 font-light leading-[1.4] mb-8 sm:mb-10 max-w-2xl">
              Today's top law firms and in-house legal teams trust Legal Advisories to elevate their craft and navigate complexity.
            </p>
            
            <div>
              <button 
                className="bg-white text-black text-[15px] sm:text-[16px] font-medium px-7 sm:px-8 py-3.5 rounded hover:bg-neutral-100 transition-colors shadow-sm cursor-pointer" 
                onClick={(e) => { e.preventDefault(); if (onContactSales) onContactSales(); else onEnter(); }}
              >
                Request a Demo
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────────────
          4. ENTERPRISE HEADLINE SECTION (Screenshot 7)
             - "Legal Advisories for Enterprise."
             - "Our Legal Advisories platform reviews, analyses, and finalises contracts in the time it takes to finish this sentence."
         ───────────────────────────────────────────────────────────────────────────── */}
      <section className="bg-white dark:bg-neutral-950 py-16 sm:py-24 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <h2 className="text-[2.5rem] sm:text-[3.25rem] md:text-[4rem] font-serif text-[#1F1F1F] dark:text-white mb-5 tracking-tight font-normal">
            Legal Advisories for Enterprise.
          </h2>
          <p className="text-[18px] sm:text-[22px] md:text-[24px] text-neutral-800 dark:text-neutral-200 font-sans font-normal leading-relaxed max-w-2xl mx-auto">
            Our Legal Advisories platform reviews, analyses, and finalises<br className="hidden sm:block" />
            contracts in the<br className="hidden sm:block" />
            time it takes to finish this sentence.
          </p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────────────
          5. TALK TERMS SECTION (Screenshot 6 & 4)
             - Left: Talk Terms copy
             - Right: Interactive Mock Chat Preview with exact messages from screenshots
         ───────────────────────────────────────────────────────────────────────────── */}
      <section id="talk-terms" className="bg-white dark:bg-neutral-950 pb-20 sm:pb-28">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          
          {/* Left Text Column */}
          <div className="flex-1 text-left">
            <h3 className="text-[2.5rem] sm:text-[3.25rem] md:text-[3.75rem] font-serif text-[#1F1F1F] dark:text-white mb-6 tracking-tight font-normal">
              Talk Terms.
            </h3>
            <p className="text-[20px] sm:text-[24px] md:text-[26px] text-[#1F1F1F] dark:text-neutral-100 font-normal leading-[1.3] mb-6">
              Talk to Legal Advisories about your documents<br className="hidden md:block" />
              in<br className="hidden md:block" />
              searchable conversations.
            </p>
            <p className="text-[16px] sm:text-[18px] text-[#4A4A4A] dark:text-neutral-400 leading-[1.65] max-w-xl">
              Our Chat features let you hash out the fine print with Legal Advisories and teammates in one secure, searchable thread — so questions, clarifications, and lightbulb moments about your documents never get lost in your inbox again.
            </p>
          </div>
          
          {/* Right Chat Preview UI (Screenshot 6 & 4) */}
          <div className="flex-1 w-full max-w-[600px] bg-[#F6F5F0] dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden text-sm">
            
            {/* Chat Top Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200/80 dark:border-neutral-800 bg-transparent">
              <div className="flex items-center gap-2 text-gray-800 dark:text-neutral-200 font-medium text-[14px]">
                New Chat <Edit3 className="w-3.5 h-3.5 text-gray-500 ml-0.5" />
              </div>
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-800 px-3 py-1 rounded-full border border-gray-200 dark:border-neutral-700 text-[12.5px] text-gray-700 dark:text-neutral-300 font-medium shadow-2xs">
                  124 Documents <Plus className="w-3.5 h-3.5 ml-0.5 text-gray-500" />
                </div>
                <div className="flex items-center -space-x-1.5">
                  <div className="w-6 h-6 rounded-full bg-[#EA580C] text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#F6F5F0] dark:border-neutral-900">
                    US
                  </div>
                  <div className="w-6 h-6 rounded-full bg-neutral-800 text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#F6F5F0] dark:border-neutral-900">
                    AD
                  </div>
                  <div className="w-6 h-6 rounded-full bg-white dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 text-[9px] font-bold flex items-center justify-center border-2 border-[#F6F5F0] dark:border-neutral-900 shadow-2xs">
                    +4
                  </div>
                </div>
                <button className="text-gray-400 hover:text-gray-600 dark:hover:text-neutral-200 ml-1" aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            {/* Chat Messages Body */}
            <div className="p-5 sm:p-6 space-y-4 sm:space-y-4.5 max-h-[460px] overflow-y-auto custom-scrollbar">
              
              {/* Message 1: Bot */}
              <div className="flex gap-3 items-start">
                <div className="w-7 h-7 rounded-full bg-[#1F1F1F] dark:bg-neutral-800 text-white flex items-center justify-center shrink-0 font-serif text-[13px] font-bold mt-0.5 shadow-xs">
                  L
                </div>
                <div className="bg-white dark:bg-neutral-800 px-4 py-2.5 rounded-2xl rounded-tl-xs text-gray-800 dark:text-neutral-100 shadow-2xs border border-gray-100 dark:border-neutral-700 text-[13.5px]">
                  Great, let's chat about the new documents you shared.
                </div>
              </div>

              {/* Message 2: Bot */}
              <div className="flex gap-3 items-start pl-10">
                <div className="bg-white dark:bg-neutral-800 px-4 py-2.5 rounded-2xl text-gray-800 dark:text-neutral-100 shadow-2xs border border-gray-100 dark:border-neutral-700 text-[13.5px]">
                  How can I help?
                </div>
              </div>

              {/* Message 3: User */}
              <div className="flex justify-end gap-2.5 items-start">
                <div className="bg-[#E7E5DE] dark:bg-neutral-800 px-4 py-2.5 rounded-2xl rounded-tr-xs text-gray-800 dark:text-neutral-100 text-[13.5px]">
                  What are the different laws that govern each contract?
                </div>
                <div className="w-7 h-7 rounded-full bg-[#EA580C] text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  US
                </div>
              </div>

              {/* Message 4: Bot (Jurisdictions breakdown) */}
              <div className="flex gap-3 items-start">
                <div className="w-7 h-7 rounded-full bg-[#1F1F1F] dark:bg-neutral-800 text-white flex items-center justify-center shrink-0 font-serif text-[13px] font-bold mt-0.5 shadow-xs">
                  L
                </div>
                <div className="bg-white dark:bg-neutral-800 p-4 rounded-2xl rounded-tl-xs text-gray-800 dark:text-neutral-100 shadow-2xs border border-gray-100 dark:border-neutral-700 text-[13px] leading-relaxed flex-1">
                  <p className="mb-2">There are 84 jurisdictions specified in the documents. Here are the top 5:</p>
                  <div className="space-y-1 text-[12.5px] text-gray-700 dark:text-neutral-300">
                    <div>United Kingdom (56) <span className="inline-block px-1.5 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px] ml-1">1</span></div>
                    <div>United States of America (24) <span className="inline-block px-1 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px] ml-1">2</span> <span className="inline-block px-1 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px]">3</span> <span className="inline-block px-1 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px]">4</span></div>
                    <div>France (20) <span className="inline-block px-1 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px] ml-1">4</span></div>
                    <div>Germany (14) <span className="inline-block px-1 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px] ml-1">5</span> <span className="inline-block px-1 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px]">6</span></div>
                    <div>Singapore (8) <span className="inline-block px-1 py-0.2 bg-gray-100 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400 rounded text-[10px] ml-1">7</span></div>
                  </div>
                </div>
              </div>

              {/* Message 5: User (Screenshot 4) */}
              <div className="flex justify-end gap-2.5 items-start">
                <div className="bg-[#E7E5DE] dark:bg-neutral-800 px-4 py-2.5 rounded-2xl rounded-tr-xs text-gray-800 dark:text-neutral-100 text-[13.5px] max-w-[85%] text-right">
                  Are there certain jurisdictions known for data regulations that could cause issues?
                </div>
                <div className="w-7 h-7 rounded-full bg-[#EA580C] text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  US
                </div>
              </div>

              {/* Message 6: Bot (GDPR / CCPA explanation from Screenshot 4) */}
              <div className="flex gap-3 items-start">
                <div className="w-7 h-7 rounded-full bg-[#1F1F1F] dark:bg-neutral-800 text-white flex items-center justify-center shrink-0 font-serif text-[13px] font-bold mt-0.5 shadow-xs">
                  L
                </div>
                <div className="bg-white dark:bg-neutral-800 p-4 rounded-2xl rounded-tl-xs text-gray-800 dark:text-neutral-100 shadow-2xs border border-gray-100 dark:border-neutral-700 text-[13px] leading-relaxed flex-1">
                  Laws like the EU's General Data Protection Regulation (GDPR) and the California Consumer Privacy Act (CCPA) have "extraterritorial" scope. This means if you collect or process personal data of EU residents, even if your company is based in the US or Asia, you may still be subject to GDPR. Similarly, the CCPA/CPRA can apply to businesses outside California if they process California residents' data and meet certain thresholds.
                </div>
              </div>

            </div>

            {/* Chat Input Bar (Screenshot 4) */}
            <div className="p-3 sm:p-4 bg-transparent border-t border-gray-200/80 dark:border-neutral-800">
              <div className="bg-white dark:bg-neutral-800 rounded-full p-1.5 flex items-center shadow-xs border border-gray-200 dark:border-neutral-700">
                <div className="w-7 h-7 rounded-full bg-[#EA580C] text-white text-[10px] font-bold flex items-center justify-center shrink-0 ml-1">
                  US
                </div>
                <input 
                  type="text" 
                  placeholder="Chat with Legal Advisories..." 
                  className="flex-1 bg-transparent px-3 outline-none text-[13px] sm:text-[14px] text-gray-700 dark:text-neutral-200 placeholder:text-gray-400 dark:placeholder:text-neutral-500 min-w-0" 
                  onClick={onEnter}
                  readOnly
                />
                <div className="flex items-center gap-1.5 mr-1 shrink-0">
                  <button 
                    onClick={onEnter}
                    className="px-3.5 py-1.5 bg-[#1F1F1F] dark:bg-white text-white dark:text-black text-[12px] font-medium rounded-full hover:bg-black dark:hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    Ask
                  </button>
                  <button 
                    onClick={onEnter}
                    className="px-3.5 py-1.5 bg-white dark:bg-neutral-700 text-gray-600 dark:text-neutral-300 text-[12px] font-medium rounded-full border border-gray-200 dark:border-neutral-600 hover:bg-gray-50 dark:hover:bg-neutral-600 transition-colors cursor-pointer"
                  >
                    Research
                  </button>
                  <button 
                    onClick={onEnter}
                    className="w-7 h-7 bg-[#1F1F1F] dark:bg-white text-white dark:text-black rounded-full flex items-center justify-center hover:bg-black dark:hover:bg-neutral-100 transition-colors cursor-pointer shadow-xs" 
                    aria-label="Send"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────────────
          6. WORKSPACES SECTION (Screenshot 8 & 3)
             - Left: Workspaces Card with Templates & Active Streams
             - Right: "Room for many more." Copy
         ───────────────────────────────────────────────────────────────────────────── */}
      <section className="bg-white dark:bg-neutral-950 pb-20 sm:pb-28">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          
          {/* Left: Mock Workspaces UI (Screenshot 8 & 3) */}
          <div className="flex-1 w-full max-w-[620px] bg-[#FAF9F5] dark:bg-neutral-900 rounded-2xl border border-gray-200 dark:border-neutral-800 shadow-sm p-6 sm:p-7 font-sans">
            
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <h4 className="text-[24px] sm:text-[26px] font-serif text-gray-900 dark:text-neutral-100 font-normal">
                Workspaces
              </h4>
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-full text-[12px] text-gray-600 dark:text-neutral-300 shadow-2xs font-medium">
                  <Search className="w-3.5 h-3.5" /> Search
                </button>
                <button className="px-3 py-1.5 bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-full text-[12px] font-medium text-gray-700 dark:text-neutral-300 shadow-2xs">
                  Create Table
                </button>
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-full text-[12px] font-medium text-gray-700 dark:text-neutral-300 shadow-2xs">
                  <MessageSquare className="w-3.5 h-3.5" /> Chat
                </button>
              </div>
            </div>

            {/* Prompt Set Templates */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <div className="text-[12.5px] text-gray-500 dark:text-neutral-400 font-normal">
                  Start with a Prompt Set Template
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-gray-900 dark:text-neutral-200 cursor-pointer hover:underline">
                  <span>&lt;&gt;</span>
                  <span>View All</span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Template 1 */}
                <div className="bg-[#EBE7DF] dark:bg-neutral-800 p-3.5 rounded-xl flex flex-col justify-between h-[96px] border border-transparent dark:border-neutral-700">
                  <div className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 leading-snug">
                    M&amp;A Due Diligence
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 text-[#EA580C] font-semibold">
                      <Sparkles className="w-3 h-3 fill-current" /> 20 Prompts
                    </span>
                    <div className="w-5 h-5 rounded-full bg-[#86EFAC] text-[#14532D] flex items-center justify-center font-bold text-[9px]">
                      TL
                    </div>
                  </div>
                </div>

                {/* Template 2 */}
                <div className="bg-[#EBE7DF] dark:bg-neutral-800 p-3.5 rounded-xl flex flex-col justify-between h-[96px] border border-transparent dark:border-neutral-700">
                  <div className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 leading-snug">
                    Tom's GV Legal Analysis
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 text-[#EA580C] font-semibold">
                      <Sparkles className="w-3 h-3 fill-current" /> 20 Prompts
                    </span>
                    <div className="w-5 h-5 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-bold text-[9px]">
                      T
                    </div>
                  </div>
                </div>

                {/* Template 3 */}
                <div className="bg-[#EBE7DF] dark:bg-neutral-800 p-3.5 rounded-xl flex flex-col justify-between h-[96px] border border-transparent dark:border-neutral-700">
                  <div className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 leading-snug">
                    Vendor Agreement Summary Report
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 text-[#EA580C] font-semibold">
                      <Sparkles className="w-3 h-3 fill-current" /> 20 Prompts
                    </span>
                    <div className="w-5 h-5 rounded-full bg-gray-300 dark:bg-neutral-700 flex items-center justify-center text-gray-700 dark:text-neutral-300">
                      <Building2 className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Workspaces List (Screenshot 8 & 3) */}
            <div>
              <div className="text-[12px] text-gray-500 dark:text-neutral-400 font-normal mb-2">
                Active Workspaces
              </div>
              <div className="space-y-1">
                
                {/* Row 1 */}
                <div className="flex items-center justify-between py-2 border-b border-gray-200/80 dark:border-neutral-800 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                    <span className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 truncate">Side Letter Summary</span>
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500 shrink-0">Just now</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500">Building Table... 24%</span>
                    <button className="px-2.5 py-0.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded text-[11px] font-medium shadow-2xs">
                      Pause
                    </button>
                    <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                  </div>
                </div>
                
                {/* Row 2 */}
                <div className="flex items-center justify-between py-2 border-b border-gray-200/80 dark:border-neutral-800 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                    <span className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 truncate">M&amp;A Diligence Table</span>
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500 shrink-0">1h ago</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500">12 Prompts</span>
                    <button className="px-2.5 py-0.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded text-[11px] font-medium shadow-2xs">
                      Build Table
                    </button>
                    <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                  </div>
                </div>

                {/* Row 3 */}
                <div className="flex items-center justify-between py-2 border-b border-gray-200/80 dark:border-neutral-800 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-[#EA580C] fill-current shrink-0" />
                    <span className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 truncate">LPA Summary</span>
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500 shrink-0">5h ago</span>
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500 shrink-0">20 Prompts</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button className="flex items-center gap-1 px-2.5 py-0.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded text-[11px] font-medium shadow-2xs">
                      <MessageSquare className="w-3 h-3 text-gray-400" /> Chat with Results
                    </button>
                    <button className="px-2.5 py-0.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded text-[11px] font-medium shadow-2xs">
                      View Results
                    </button>
                    <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                  </div>
                </div>

                {/* Row 4 */}
                <div className="flex items-center justify-between py-2 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MessageSquare className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="text-[13px] font-medium text-gray-900 dark:text-neutral-100 truncate">Chat – LPA Analysis</span>
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500 shrink-0">Yesterday</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button className="px-2.5 py-0.5 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded text-[11px] font-medium shadow-2xs">
                      View Chat
                    </button>
                    <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* Right: Room for many more Text Column (Screenshot 8) */}
          <div className="flex-1 text-left">
            <h3 className="text-[2.5rem] sm:text-[3.25rem] md:text-[3.75rem] font-serif text-[#1F1F1F] dark:text-white mb-6 tracking-tight font-normal">
              Room for many more.
            </h3>
            <p className="text-[20px] sm:text-[24px] md:text-[26px] text-[#1F1F1F] dark:text-neutral-100 font-normal leading-[1.3] mb-6">
              One workspace, all your moving parts —<br className="hidden md:block" />
              synced, searchable, and secure.
            </p>
            <p className="text-[16px] sm:text-[18px] text-[#4A4A4A] dark:text-neutral-400 leading-[1.65] max-w-xl">
              Built for legal teams who hate chaos — Workspaces combines structure with flexibility so nothing falls through the cracks.
            </p>
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────────────
          7. IMPACT STATS SECTION (Screenshot 9)
             - 80% Faster review
             - 500k+ Docs processed
             - 24/7 Global coverage
         ───────────────────────────────────────────────────────────────────────────── */}
      <section className="bg-white dark:bg-neutral-950 py-16 sm:py-24 border-t border-gray-100 dark:border-neutral-900">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 text-center">
            
            {/* Stat 1 */}
            <div>
              <div className="text-[3.5rem] sm:text-[4.5rem] md:text-[5.5rem] font-serif text-[#1F1F1F] dark:text-white tracking-tight leading-none mb-3 font-normal">
                80%
              </div>
              <div className="text-[17px] sm:text-[19px] text-[#1F1F1F] dark:text-neutral-200 font-normal">
                Faster review
              </div>
            </div>

            {/* Stat 2 */}
            <div>
              <div className="text-[3.5rem] sm:text-[4.5rem] md:text-[5.5rem] font-serif text-[#1F1F1F] dark:text-white tracking-tight leading-none mb-3 font-normal">
                500k+
              </div>
              <div className="text-[17px] sm:text-[19px] text-[#1F1F1F] dark:text-neutral-200 font-normal">
                Docs processed
              </div>
            </div>

            {/* Stat 3 */}
            <div>
              <div className="text-[3.5rem] sm:text-[4.5rem] md:text-[5.5rem] font-serif text-[#1F1F1F] dark:text-white tracking-tight leading-none mb-3 font-normal">
                24/7
              </div>
              <div className="text-[17px] sm:text-[19px] text-[#1F1F1F] dark:text-neutral-200 font-normal">
                Global coverage
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────────────
          8. REGULATORY DISCLAIMER CARD (Screenshot 10)
             - Yellow/Amber notice card
         ───────────────────────────────────────────────────────────────────────────── */}
      <section className="bg-white dark:bg-neutral-950 pb-16 sm:pb-20">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="border border-amber-300/80 bg-[#FEFCE8] dark:bg-amber-950/20 dark:border-amber-900/60 rounded-2xl p-5 sm:p-6 flex items-start gap-3.5 text-left text-neutral-800 dark:text-neutral-200 shadow-2xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
            <p className="text-[13px] sm:text-[14px] leading-relaxed text-[#78350F] dark:text-amber-200">
              <strong className="font-semibold text-[#78350F] dark:text-amber-100">Legal Advisories is an advanced legal research and document assistance platform.</strong> It provides informational and educational content only and is not a substitute for advice from a qualified lawyer. Using this platform does not create an advocate-client relationship. Always consult a licensed legal professional before making important legal decisions.
            </p>
          </div>
        </div>
      </section>

      {testimonialItems.length > 0 && (
        <section className="bg-white dark:bg-neutral-950 pb-16 sm:pb-20">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
            <h2 className="text-[2rem] sm:text-[2.75rem] font-serif text-[#1F1F1F] dark:text-white mb-8 tracking-tight font-normal text-center">
              What our users say
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonialItems.map((t: any, i: number) => (
                <figure key={i} className="border border-gray-200 dark:border-neutral-800 rounded-2xl p-6 bg-white dark:bg-neutral-900 text-left">
                  {t.text && <blockquote className="text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300">{t.text}</blockquote>}
                  {(t.name || t.role) && (
                    <figcaption className="mt-4">
                      {t.name && <div className="text-sm font-semibold text-gray-900 dark:text-white">{t.name}</div>}
                      {t.role && <div className="text-[13px] text-gray-500 dark:text-neutral-400">{t.role}</div>}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {faqItems.length > 0 && (
        <section className="bg-white dark:bg-neutral-950 pb-16 sm:pb-20">
          <div className="max-w-3xl mx-auto px-5 sm:px-8">
            <h2 className="text-[2rem] sm:text-[2.75rem] font-serif text-[#1F1F1F] dark:text-white mb-8 tracking-tight font-normal text-center">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-gray-200 dark:divide-neutral-800 border-y border-gray-200 dark:border-neutral-800">
              {faqItems.map((f: any, i: number) => (
                <div key={i} className="py-5 text-left">
                  {f.q && <h3 className="text-[16px] font-semibold text-gray-900 dark:text-white">{f.q}</h3>}
                  {f.a && <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">{f.a}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          9. FOOTER (Screenshot 10)
             - Left: Legal Advisories, Address, Copyright
             - Middle: Legal links (Terms, Privacy, Legal Disclaimer)
             - Right: Support (Contact Us)
         ───────────────────────────────────────────────────────────────────────────── */}
      <footer className="bg-white dark:bg-neutral-950 border-t border-gray-100 dark:border-neutral-900 py-12 sm:py-16 text-left">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-8">
            
            {/* Col 1 & 2: Branding & Address */}
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-[17px] font-bold text-gray-900 dark:text-white">
                {siteName}
              </h3>
              <p className="text-[14px] text-gray-600 dark:text-neutral-400 max-w-sm">
                An advanced legal research and document assistance platform.
              </p>
              <div className="text-[13px] text-gray-500 dark:text-neutral-500 space-y-1 pt-2">
                <p>Powered by {siteName}</p>
                <p>© 2026 {siteName} Inc. All rights reserved.</p>
                <p>Rajeev Gandhi Nagar, Farrukhabad, Uttar Pradesh, India 209625</p>
              </div>
            </div>

            {/* Col 3: Legal Links */}
            <div>
              <h4 className="text-[14px] font-bold text-gray-900 dark:text-white mb-3">
                Legal
              </h4>
              <ul className="space-y-2.5 text-[14px] text-gray-600 dark:text-neutral-400">
                <li>
                  <button 
                    onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'terms' }))} 
                    className="hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'privacy' }))} 
                    className="hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'disclaimer' }))} 
                    className="hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Legal Disclaimer
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 4: Support */}
            <div>
              <h4 className="text-[14px] font-bold text-gray-900 dark:text-white mb-3">
                Support
              </h4>
              <ul className="space-y-2.5 text-[14px] text-gray-600 dark:text-neutral-400">
                <li>
                  <button 
                    onClick={() => { if (onContactSales) onContactSales(); }} 
                    className="hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
                {socialLinks.map((l) => (
                  <li key={l.label}>
                    <a href={l.url} target="_blank" rel="noopener noreferrer" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        </div>
      </footer>

      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </div>
  );
}
