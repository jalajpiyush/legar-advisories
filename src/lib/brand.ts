// Domain-based branding: one website, two names.
// legaladvisories.in (and every other host) -> Legal Advisories.
// delalpha.com / www.delalpha.com -> Del Alpha with the Δα logo.
// Fonts, layout and design are untouched; only the name and logo switch.

export const isDelAlphaHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "delalpha.com" ||
    window.location.hostname === "www.delalpha.com");

export const brandName = isDelAlphaHost ? "Del Alpha" : "Legal Advisories";
export const brandDomain = isDelAlphaHost ? "delalpha.com" : "legaladvisories.in";
export const brandLogo = isDelAlphaHost ? "/delalpha-logo.svg?v=3" : "/favicon.svg?v=original";
export const brandLogoWhite = "/delalpha-logo-white.svg";

export function brandText(text: string): string {
  if (!isDelAlphaHost || !text) return text;
  return text
    .replace(/Legal Advisories/g, "Del Alpha")
    .replace(/legaladvisories\.in/g, "delalpha.com")
    .replace(/\/favicon\.svg(\?v=original)?/g, "/delalpha-logo.svg?v=3");
}

const ATTRS = ["title", "alt", "placeholder", "aria-label", "content"];

function fixNode(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const parent = (root as Text).parentElement;
    if (parent && ["SCRIPT", "STYLE", "TEXTAREA"].includes(parent.tagName)) return;
    const value = root.nodeValue || "";
    if (value.includes("Legal Advisories") || value.includes("legaladvisories.in")) {
      root.nodeValue = brandText(value);
    }
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;

  for (const attr of ATTRS) {
    const value = el.getAttribute(attr);
    if (value && (value.includes("Legal Advisories") || value.includes("legaladvisories.in"))) {
      el.setAttribute(attr, brandText(value));
    }
  }
  if (el.tagName === "IMG") {
    const src = el.getAttribute("src") || "";
    if (src.includes("/favicon.svg")) { el.setAttribute("src", "/delalpha-logo.svg?v=3"); if (!el.closest(".la")) el.classList.add("dark:invert"); }
  }
  if (el.tagName === "LINK") {
    const rel = el.getAttribute("rel") || "";
    const href = el.getAttribute("href") || "";
    if (rel.includes("icon") && href.includes("/favicon.svg")) {
      el.setAttribute("href", "/delalpha-logo.svg?v=3");
    } else if (rel === "canonical" && href.includes("legaladvisories.in")) {
      el.setAttribute("href", brandText(href));
    }
  }
  if (el.tagName === "A") {
    const href = el.getAttribute("href") || "";
    if (/^https?:\/\/(www\.)?legaladvisories\.in(\/|$)/.test(href)) {
      el.setAttribute("href", brandText(href));
    }
  }
  el.childNodes.forEach(fixNode);
}

let started = false;

// On the Del Alpha domain, swap the name/logo everywhere it renders,
// including screens that mount later (dashboard, chat, settings...).
export function applyBrand() {
  if (!isDelAlphaHost || started || typeof document === "undefined") return;
  started = true;
  document.documentElement.classList.add("delalpha-host");
  const run = () => fixNode(document.documentElement);
  if (document.documentElement) run();
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === "characterData") fixNode(m.target);
      m.addedNodes.forEach(fixNode);
      if (m.type === "attributes" && m.target) fixNode(m.target);
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS, "src", "href"],
  });
}
