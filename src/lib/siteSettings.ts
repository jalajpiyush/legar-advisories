import { useEffect, useState } from 'react';
import { brandName, isDelAlphaHost } from './brand';

// Admin-controlled site settings (Admin Portal -> GET /api/site-settings).
// Defaults mirror the backend defaults exactly: every feature on, popup /
// banner / maintenance off, no extra content — so with no admin changes (or
// if the fetch fails) the website looks and behaves exactly as before.

export interface SiteFeatures {
  chat: boolean;
  voice: boolean;
  research: boolean;
  drafting: boolean;
  contractReview: boolean;
  documentAnalysis: boolean;
  cases: boolean;
  compliance: boolean;
  vault: boolean;
  workflows: boolean;
  knowledge: boolean;
  guidance: boolean;
  history: boolean;
  library: boolean;
  tips: boolean;
  sharedThreads: boolean;
  billing: boolean;
  contactSales: boolean;
}

export interface SiteSettings {
  announcement: {
    enabled: boolean;
    title: string;
    message: string;
    discountText: string;
    couponCode: string;
    ctaText: string;
    ctaUrl: string;
  };
  offerBanner: { enabled: boolean; text: string; couponCode: string };
  themeAccent: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  features: SiteFeatures;
  ai: Record<string, any>;
  content: {
    heroOfferText: string;
    supportEmail: string;
    salesEmail: string;
    social: { twitter: string; linkedin: string; instagram: string; youtube: string };
    faq: { q: string; a: string }[];
    testimonials: { name: string; role: string; text: string }[];
    legalExtra: { terms: string; privacy: string; disclaimer: string };
  };
  site: {
    name: string;
    logoText: string;
    defaultTheme: string;
    signupEnabled: boolean;
    googleLoginEnabled: boolean;
    emailLoginEnabled: boolean;
    maxUploadMB: number;
    allowedFileTypes: string;
  };
}

export const defaultSiteSettings: SiteSettings = {
  announcement: { enabled: false, title: '', message: '', discountText: '', couponCode: '', ctaText: '', ctaUrl: '' },
  offerBanner: { enabled: false, text: '', couponCode: '' },
  themeAccent: '',
  maintenanceMode: false,
  maintenanceMessage: '',
  features: {
    chat: true, voice: true, research: true, drafting: true, contractReview: true,
    documentAnalysis: true, cases: true, compliance: true, vault: true, workflows: true,
    knowledge: true, guidance: true, history: true, library: true, tips: true,
    sharedThreads: true, billing: true, contactSales: true,
  },
  ai: {},
  content: {
    heroOfferText: '',
    supportEmail: 'legaladvisoriesofficial@gmail.com',
    salesEmail: 'legaladvisoriesofficial@gmail.com',
    social: { twitter: '', linkedin: '', instagram: '', youtube: '' },
    faq: [],
    testimonials: [],
    legalExtra: { terms: '', privacy: '', disclaimer: '' },
  },
  site: {
    name: brandName,
    logoText: 'L',
    defaultTheme: 'system',
    signupEnabled: true,
    googleLoginEnabled: true,
    emailLoginEnabled: true,
    maxUploadMB: 10,
    allowedFileTypes: 'txt,md,csv,json,html,pdf,docx,png,jpg,jpeg',
  },
};

function mergeSettings(saved: any): SiteSettings {
  if (!saved || typeof saved !== 'object') return defaultSiteSettings;
  const d = defaultSiteSettings;
  const content = saved.content && typeof saved.content === 'object' ? saved.content : {};
  return {
    ...d,
    ...saved,
    announcement: { ...d.announcement, ...(saved.announcement || {}) },
    offerBanner: { ...d.offerBanner, ...(saved.offerBanner || {}) },
    features: { ...d.features, ...(saved.features || {}) },
    ai: { ...d.ai, ...(saved.ai || {}) },
    content: {
      ...d.content,
      ...content,
      social: { ...d.content.social, ...(content.social || {}) },
      legalExtra: { ...d.content.legalExtra, ...(content.legalExtra || {}) },
      faq: Array.isArray(content.faq) ? content.faq : [],
      testimonials: Array.isArray(content.testimonials) ? content.testimonials : [],
    },
    site: { ...d.site, ...(saved.site || {}), ...(isDelAlphaHost ? { name: brandName } : {}) },
  };
}

// Module-level cache: one fetch per page load, shared by every component.
let cached: SiteSettings = defaultSiteSettings;
let fetchPromise: Promise<SiteSettings> | null = null;
const listeners = new Set<(s: SiteSettings) => void>();

function loadSiteSettings(): Promise<SiteSettings> {
  if (!fetchPromise) {
    fetchPromise = fetch('/api/site-settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.settings) {
          cached = mergeSettings(data.settings);
          listeners.forEach((fn) => fn(cached));
        }
        return cached;
      })
      .catch(() => cached); // fail soft: defaults keep the UI exactly as-is
  }
  return fetchPromise;
}

export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(cached);
  useEffect(() => {
    listeners.add(setSettings);
    loadSiteSettings();
    // Pick up a value that arrived between render and effect.
    if (cached !== settings) setSettings(cached);
    return () => { listeners.delete(setSettings); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return settings;
}
