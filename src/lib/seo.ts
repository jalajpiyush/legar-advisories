// Dynamic SEO helper; title/description/canonical follow the domain brand.
import { brandText } from "./brand";
export interface PageSEO {
  title: string;
  description: string;
  canonical: string;
}

export const PAGE_SEO_MAP: Record<string, PageSEO> = {
  admin:{title:"Administration – Legal Advisories",description:"Manage workspace access and assistant settings.",canonical:"https://legaladvisories.in/workspace/admin"},
  desk:{title:"Document Desk – Legal Advisories",description:"Search your workspace, compare drafts and review client documents.",canonical:"https://legaladvisories.in/workspace/desk"},
  integrations:{title:"Integrations – Legal Advisories",description:"Prepare email, calendar and Word drafts.",canonical:"https://legaladvisories.in/integrations"},
  landing: {
    title: "Legal Advisories – Your Personal Lawyer, Anytime",
    description: "Legal Advisories is your personal lawyer, anytime. Ask legal questions, research the law, draft documents and review contracts and case papers.",
    canonical: "https://legaladvisories.in/",
  },
  about: {
    title: "About Us – Legal Advisories",
    description: "Learn about Legal Advisories, our mission to empower legal professionals, and our engineering standards.",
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
    title: "Research – Legal Advisories",
    description: "High-precision case law search, statutory precedent analysis, and multi-bench judicial intelligence.",
    canonical: "https://legaladvisories.in/legal-research",
  },
  "legal-research": {
    title: "Research – Legal Advisories",
    description: "High-precision case law search, statutory precedent analysis, and multi-bench judicial intelligence.",
    canonical: "https://legaladvisories.in/legal-research",
  },
  "document-analysis": {
    title: "Document Analysis & Contract Review – Legal Advisories",
    description: "Instant contract review, clause risk scoring, redlining suggestions, and multi-document synthesis calibrated for legal rigor.",
    canonical: "https://legaladvisories.in/document-analysis",
  },
  billing: {
    title: "Billing – Legal Advisories",
    description: "Transparent pricing tiers for independent advocates, corporate legal departments, and enterprise law firms.",
    canonical: "https://legaladvisories.in/pricing",
  },
  pricing: {
    title: "Billing – Legal Advisories",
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
    title: "Dashboard – Legal Advisories",
    description: "Access your active matters, recent contract drafts, statutory research threads, and firm workspace intelligence.",
    canonical: "https://legaladvisories.in/dashboard",
  },
  generator: {
    title: "Generator – Legal Advisories",
    description: "Draft compliant NDAs, service contracts, vendor agreements, and commercial instruments in minutes.",
    canonical: "https://legaladvisories.in/workspace/generator",
  },
  compliance: {
    title: "Court Deadlines – Legal Advisories",
    description: "Track court dates, statutory deadlines and filing reminders for your matters.",
    canonical: "https://legaladvisories.in/workspace/compliance",
  },
  // Workspace pages: every route gets its own browser title instead of
  // falling back to the homepage title.
  cases: {
    title: "Cases – Legal Advisories",
    description: "Your matters, hearings and case papers in one place.",
    canonical: "https://legaladvisories.in/workspace/cases",
  },
  library: {
    title: "Documents – Legal Advisories",
    description: "Documents saved in your workspace.",
    canonical: "https://legaladvisories.in/workspace/library",
  },
  options: {
    title: "Settings – Legal Advisories",
    description: "Account, appearance and practice settings.",
    canonical: "https://legaladvisories.in/workspace/options",
  },
  help: {
    title: "Help – Legal Advisories",
    description: "Help and support for Legal Advisories.",
    canonical: "https://legaladvisories.in/workspace/help",
  },
  workflows: {
    title: "Workflows – Legal Advisories",
    description: "Repeatable legal workflows for your practice.",
    canonical: "https://legaladvisories.in/workspace/workflows",
  },
  workflowtemplates: {
    title: "Workflow Templates – Legal Advisories",
    description: "Ready-made workflow templates to start from.",
    canonical: "https://legaladvisories.in/workspace/workflowtemplates",
  },
  vault: {
    title: "Vault – Legal Advisories",
    description: "Files kept in your vault.",
    canonical: "https://legaladvisories.in/workspace/vault",
  },
  "vault-statements": {
    title: "Vault Statements – Legal Advisories",
    description: "Statements kept in your vault.",
    canonical: "https://legaladvisories.in/workspace/vault-statements",
  },
  "vault-delta": {
    title: "Vault Delta – Legal Advisories",
    description: "Delta files kept in your vault.",
    canonical: "https://legaladvisories.in/workspace/vault-delta",
  },
  "vault-supply": {
    title: "Vault Supply Agreements – Legal Advisories",
    description: "Supply agreements kept in your vault.",
    canonical: "https://legaladvisories.in/workspace/vault-supply",
  },
  tasker: {
    title: "Tasker – Legal Advisories",
    description: "Tasks and follow-ups for your matters.",
    canonical: "https://legaladvisories.in/workspace/tasker",
  },
  history: {
    title: "History – Legal Advisories",
    description: "Your earlier chats and work.",
    canonical: "https://legaladvisories.in/workspace/history",
  },
  "shared-threads": {
    title: "Shared Threads – Legal Advisories",
    description: "Chats shared with you and by you.",
    canonical: "https://legaladvisories.in/workspace/shared-threads",
  },
  guidance: {
    title: "Guidance – Legal Advisories",
    description: "Step-by-step legal guidance.",
    canonical: "https://legaladvisories.in/workspace/guidance",
  },
  knowledge: {
    title: "Knowledge Bases – Legal Advisories",
    description: "Knowledge bases for your workspace.",
    canonical: "https://legaladvisories.in/workspace/knowledge",
  },
  create: {
    title: "Templates – Legal Advisories",
    description: "Document templates to draft from.",
    canonical: "https://legaladvisories.in/workspace/create",
  },
  overview: {
    title: "Overview – Legal Advisories",
    description: "Today at a glance: open tasks, deadlines and clients.",
    canonical: "https://legaladvisories.in/workspace/overview",
  },
  calendar: {
    title: "Calendar – Legal Advisories",
    description: "Your practice calendar and deadlines.",
    canonical: "https://legaladvisories.in/workspace/calendar",
  },
  tasks: {
    title: "Task Board – Legal Advisories",
    description: "Tasks for your practice, by status.",
    canonical: "https://legaladvisories.in/workspace/tasks",
  },
  timesheet: {
    title: "Time Tracking – Legal Advisories",
    description: "Time recorded against your matters.",
    canonical: "https://legaladvisories.in/workspace/timesheet",
  },
  intake: {
    title: "Client Intake – Legal Advisories",
    description: "New client enquiries and intake.",
    canonical: "https://legaladvisories.in/workspace/intake",
  },
  clients: {
    title: "Clients – Legal Advisories",
    description: "Your clients in one place.",
    canonical: "https://legaladvisories.in/workspace/clients",
  },
  partners: {
    title: "Partners – Legal Advisories",
    description: "Partners in your practice.",
    canonical: "https://legaladvisories.in/workspace/partners",
  },
  records: {
    title: "Records – Legal Advisories",
    description: "Practice records and files.",
    canonical: "https://legaladvisories.in/workspace/records",
  },
  skills: {
    title: "Skills – Legal Advisories",
    description: "Skills you can apply in chat.",
    canonical: "https://legaladvisories.in/workspace/skills",
  },
  connections: {
    title: "Connections – Legal Advisories",
    description: "Connected accounts for your workspace.",
    canonical: "https://legaladvisories.in/workspace/connections",
  },
  activity: {
    title: "Activity – Legal Advisories",
    description: "Recent workflow activity in your workspace.",
    canonical: "https://legaladvisories.in/workspace/activity",
  },
  "data-processing": {
    title: "Data Processing – Legal Advisories",
    description: "How Legal Advisories processes your data.",
    canonical: "https://legaladvisories.in/data-processing",
  },
  dpa: {
    title: "Data Processing – Legal Advisories",
    description: "How Legal Advisories processes your data.",
    canonical: "https://legaladvisories.in/data-processing",
  },
  "cookie-policy": {
    title: "Cookie Preferences – Legal Advisories",
    description: "Your cookie choices for Legal Advisories.",
    canonical: "https://legaladvisories.in/cookie-policy",
  },
  cookies: {
    title: "Cookie Preferences – Legal Advisories",
    description: "Your cookie choices for Legal Advisories.",
    canonical: "https://legaladvisories.in/cookie-policy",
  },
  tips: {
    title: "Tips – Legal Advisories",
    description: "Expert advice, best practices, and guidelines for legal drafting and platform productivity.",
    canonical: "https://legaladvisories.in/tips",
  },
};

export function updatePageSEO(pageKey: string) {
  if (typeof document === "undefined") return;

  const raw = PAGE_SEO_MAP[pageKey] || PAGE_SEO_MAP["landing"];
  const seo = { title: brandText(raw.title), description: brandText(raw.description), canonical: brandText(raw.canonical) };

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
