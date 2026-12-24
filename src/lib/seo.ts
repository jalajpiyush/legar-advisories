// Dynamic SEO helper for Legal Advisories SPA
export interface PageSEO {
  title: string;
  description: string;
  canonical: string;
}

export const PAGE_SEO_MAP: Record<string, PageSEO> = {
  admin:{title:"Administration – Legal Advisories",description:"Manage workspace access and assistant settings.",canonical:"https://legaladvisories.in/workspace/admin"},
  desk:{title:"Document desk – Legal Advisories",description:"Search your workspace, compare drafts and review client documents.",canonical:"https://legaladvisories.in/workspace/desk"},
  integrations:{title:"Integrations – Legal Advisories",description:"Prepare email, calendar and Word drafts.",canonical:"https://legaladvisories.in/integrations"},
  landing: {
    title: "Legal Advisories – AI-Powered Legal Research & Document Analysis",
    description: "Legal Advisories provides AI-powered legal research, legal document analysis and access to Indian laws and legal information.",
    canonical: "https://legaladvisories.in/",
  },
  about: {
    title: "About Us – Legal Advisories",
    description: "Learn about Legal Advisories, our mission to empower legal professionals with AI-driven intelligence, and our engineering standards.",
    canonical: "https://legaladvisories.in/about",
  },
  contact: {
    title: "Contact Enterprise Sales & Support – Legal Advisories",
    description: "Get in touch with the Legal Advisories team for customized enterprise deployments, API integrations, and legal team onboarding.",
    canonical: "https://legaladvisories.in/contact",
  },
  "contact-sales": {
    title: "Contact Enterprise Sales – Legal Advisories",
    description: "Schedule a demonstration or speak with enterprise legal specialists at Legal Advisories.",
    canonical: "https://legaladvisories.in/contact",
  },
  research: {
    title: "AI Legal Research – Legal Advisories",
    description: "High-precision Indian case law search, statutory precedent analysis, and multi-bench judicial intelligence.",
    canonical: "https://legaladvisories.in/legal-research",
  },
  "legal-research": {
    title: "AI Legal Research – Legal Advisories",
    description: "High-precision Indian case law search, statutory precedent analysis, and multi-bench judicial intelligence.",
    canonical: "https://legaladvisories.in/legal-research",
  },
  "document-analysis": {
    title: "AI Document Analysis & Contract Review – Legal Advisories",
    description: "Instant contract review, clause risk scoring, redlining suggestions, and multi-document synthesis calibrated for legal rigor.",
    canonical: "https://legaladvisories.in/document-analysis",
  },
  billing: {
    title: "Pricing & Subscription Plans – Legal Advisories",
    description: "Transparent pricing tiers for independent advocates, corporate legal departments, and enterprise law firms.",
    canonical: "https://legaladvisories.in/pricing",
  },
  pricing: {
    title: "Pricing & Subscription Plans – Legal Advisories",
    description: "Transparent pricing tiers for independent advocates, corporate legal departments, and enterprise law firms.",
    canonical: "https://legaladvisories.in/pricing",
  },
  terms: {
    title: "Terms of Service – Legal Advisories",
    description: "Read the Terms of Service governing the usage, intellectual property, and service level commitments of Legal Advisories.",
    canonical: "https://legaladvisories.in/terms",
  },
  privacy: {
    title: "Privacy Policy – Legal Advisories",
    description: "Comprehensive privacy framework detailing data protection, encryption standards, and confidentiality guarantees.",
    canonical: "https://legaladvisories.in/privacy-policy",
  },
  "privacy-policy": {
    title: "Privacy Policy – Legal Advisories",
    description: "Comprehensive privacy framework detailing data protection, encryption standards, and confidentiality guarantees.",
    canonical: "https://legaladvisories.in/privacy-policy",
  },
  disclaimer: {
    title: "Professional Legal Disclaimer – Legal Advisories",
    description: "Regulatory notice and terms clarifying advisory scope, advocate-client relationship limits, and independent counsel review.",
    canonical: "https://legaladvisories.in/disclaimer",
  },
  dashboard: {
    title: "Workspace Overview – Legal Advisories",
    description: "Access your active matters, recent contract drafts, statutory research threads, and firm workspace intelligence.",
    canonical: "https://legaladvisories.in/dashboard",
  },
  generator: {
    title: "AI Contract & Agreement Generator – Legal Advisories",
    description: "Draft compliant NDAs, service contracts, vendor agreements, and commercial instruments in minutes.",
    canonical: "https://legaladvisories.in/generator",
  },
  compliance: {
    title: "Court deadlines – Legal Advisories",
    description: "Track ROC filings, statutory deadlines, GST/PAN compliance, and regulatory mandates across business entities.",
    canonical: "https://legaladvisories.in/compliance",
  },
  tips: {
    title: "Tips – Legal Advisories",
    description: "Expert advice, best practices, and guidelines for legal drafting and platform productivity.",
    canonical: "https://legaladvisories.in/tips",
  },
};

export function updatePageSEO(pageKey: string) {
  if (typeof document === "undefined") return;

  const seo = PAGE_SEO_MAP[pageKey] || PAGE_SEO_MAP["landing"];

  // 1. Update Title
  document.title = seo.title;

  // 2. Update Meta Description
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement("meta");
    metaDesc.setAttribute("name", "description");
    document.head.appendChild(metaDesc);
  }
  metaDesc.setAttribute("content", seo.description);

  // 3. Update OpenGraph Title & Description
  let ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", seo.title);

  let ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute("content", seo.description);

  let ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute("content", seo.canonical);

  // 4. Update Twitter Title & Description
  let twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) twitterTitle.setAttribute("content", seo.title);

  let twitterDesc = document.querySelector('meta[name="twitter:description"]');
  if (twitterDesc) twitterDesc.setAttribute("content", seo.description);

  // 5. Update Canonical link
  let linkCanonical = document.querySelector('link[rel="canonical"]');
  if (!linkCanonical) {
    linkCanonical = document.createElement("link");
    linkCanonical.setAttribute("rel", "canonical");
    document.head.appendChild(linkCanonical);
  }
  linkCanonical.setAttribute("href", seo.canonical);
}
