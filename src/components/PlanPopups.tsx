import React, { useEffect, useRef, useState } from "react";
import { X, Check, Sparkles, AlertCircle, Clock, Zap, Loader2, ArrowRight, ShieldCheck, Crown } from "lucide-react";
import { auth, db } from "../lib/auth";
import { doc, collection, onSnapshot } from "firebase/firestore";
import { activatePayUPlan } from "../services/payuService";

// Plan popups: purchase success, expiry/renew reminder and limit-reached
// upgrade popup. Designed in the website's own visual language — cream
// (#F6F5F0 / #FAF9F5), warm hairline borders (#EBE7DF), Playfair Display
// headings, Inter body, black pill buttons — so it feels like a native
// part of the UI. Behaviour is unchanged: success shows only after the
// server confirms the plan is active, renew reminders show once a day,
// the limit popup stays quiet for 15 minutes after closing, and admins
// never see these popups.
const ADMIN_EMAILS = ["legaladvisoriesofficial@gmail.com", "jalaj5475@gmail.com"];
const PLAN_FEATURES: Record<string, string[]> = {
  individual: ["500 lawyer chats/month", "100 document uploads", "Contract analysis", "Legal notice review", "Export PDF", "Priority support"],
  lawyer: ["Unlimited lawyer chats", "Unlimited document analysis", "OCR for scanned PDFs", "Contract drafting", "Case law research"],
  enterprise: ["Unlimited lawyer chats", "Unlimited document analysis", "Team features", "Priority support"],
};
type Kind = "activating" | "success" | "failed" | "expiring" | "expired" | "limit";
interface Popup { kind: Kind; message?: string }

function planKeyOf(p: any): string {
  const raw = String(p?.planKey || p?.planId || p?.plan || "").toLowerCase();
  if (raw.includes("lawyer") || raw.includes("professional")) return "lawyer";
  if (raw.includes("enterprise")) return "enterprise";
  if (raw.includes("individual") || raw.includes("starter")) return "individual";
  return "free";
}
function expiryMs(p: any): number {
  const raw = p?.subscriptionExpiry ?? p?.subscription_expiry;
  if (!raw) return 0;
  if (typeof raw === "number") return raw;
  if (typeof raw?.toMillis === "function") return raw.toMillis();
  const t = new Date(raw).getTime();
  return Number.isFinite(t) ? t : 0;
}
function fmtDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}
function todayKey() { return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); }

// Catch 429 (limit) API responses so every feature (chat, research,
// drafting, documents) shows the same popup instead of plain error text.
let fetchPatched = false;
function patchFetchForLimit() {
  if (fetchPatched || typeof window === "undefined") return;
  fetchPatched = true;
  const orig = window.fetch.bind(window);
  window.fetch = async (...args: any[]) => {
    const res = await (orig as any)(...args);
    try {
      const url = String(typeof args[0] === "string" ? args[0] : args[0]?.url || "");
      if (res.status === 429 && url.includes("/api/")) {
        res.clone().json().then((d: any) => {
          window.dispatchEvent(new CustomEvent("plan-limit-reached", { detail: { message: d?.error || d?.message || "" } }));
        }).catch(() => window.dispatchEvent(new CustomEvent("plan-limit-reached", { detail: {} })));
      }
    } catch {}
    return res;
  };
}

const POPUP_CSS = `
@keyframes la-popup-backdrop { from { opacity: 0; } to { opacity: 1; } }
@keyframes la-popup-rise {
  from { opacity: 0; transform: translateY(18px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes la-popup-row {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes la-popup-ring {
  from { opacity: 0; transform: scale(0.82); }
  to { opacity: 1; transform: scale(1); }
}
.la-popup-backdrop { animation: la-popup-backdrop 0.35s ease-out both; }
.la-popup-card { animation: la-popup-rise 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
.la-popup-icon { animation: la-popup-ring 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both; }
.la-popup-row { animation: la-popup-row 0.4s ease-out both; }
@media (prefers-reduced-motion: reduce) {
  .la-popup-backdrop, .la-popup-card, .la-popup-icon, .la-popup-row { animation: none; }
}
`;

export function PlanPopups() {
  const [popup, setPopup] = useState<Popup | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const popupRef = useRef<Popup | null>(null);
  popupRef.current = popup;
  const limitSuppressUntil = useRef(0);
  const returnStatus = useRef<string | null>(null);

  const goBilling = () => { setPopup(null); window.dispatchEvent(new CustomEvent("navigate", { detail: "billing" })); };
  const goDashboard = () => { setPopup(null); window.dispatchEvent(new CustomEvent("navigate", { detail: "dashboard" })); };

  // Auth + profile (realtime) + plans
  useEffect(() => {
    patchFetchForLimit();
    let unsubProfile: (() => void) | null = null;
    const unsubAuth = auth.onAuthStateChanged((u: any) => {
      setUser(u);
      if (unsubProfile) { unsubProfile(); unsubProfile = null; }
      if (!u) { setProfile(null); return; }
      unsubProfile = onSnapshot(doc(db, "users", u.uid), (snap) => {
        if (snap.exists()) setProfile(snap.data());
      }, () => {});
    });
    const unsubPlans = onSnapshot(collection(db, "plans"), (snap) => {
      setPlans(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, () => {});
    return () => { unsubAuth(); unsubPlans(); if (unsubProfile) unsubProfile(); };
  }, []);

  const isAdmin = !!user && (ADMIN_EMAILS.includes(String(user.email || "").toLowerCase()) || profile?.role === "admin");
  const key = planKeyOf(profile);
  const exp = expiryMs(profile);
  const status = String(profile?.subscriptionStatus || profile?.subscription_status || "").toLowerCase();
  const paidActive = key !== "free" && status === "active" && exp > Date.now();

  // Return from payment: on success show "activating" first; the success
  // popup appears only once the server confirms the plan is active.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const st = params.get("status");
    if (st !== "success" && st !== "failed" && st !== "error") return;
    returnStatus.current = st;
    if (st === "success" && params.get("payu") === "1" && params.get("hash")) {
      const proof: Record<string, string> = {};
      params.forEach((v, k) => { proof[k] = v; });
      try { sessionStorage.setItem("payuProof", JSON.stringify(proof)); } catch {}
    }
    window.history.replaceState({}, document.title, window.location.pathname);
    if (st === "success") setPopup({ kind: "activating" });
    else setPopup({ kind: "failed" });
  }, []);

  // Activating: activate from the payment proof, confirm via realtime profile.
  useEffect(() => {
    if (popup?.kind !== "activating" || !user) return;
    let cancelled = false;
    (async () => {
      try {
        const raw = sessionStorage.getItem("payuProof");
        if (raw) {
          sessionStorage.removeItem("payuProof");
          await activatePayUPlan(JSON.parse(raw));
        }
      } catch (e: any) {
        if (!cancelled) setPopup({ kind: "failed", message: e?.message || "We could not activate your plan. If your payment went through, please contact support — your money is safe." });
      }
    })();
    const timer = setTimeout(() => {
      if (!cancelled && popupRef.current?.kind === "activating") {
        setPopup({ kind: "failed", message: "Your payment is taking a little longer to confirm. Please check your plan on the Billing page in a few minutes — if the payment went through, your plan will be activated, otherwise please contact support." });
      }
    }, 45000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [popup?.kind, user]);

  useEffect(() => {
    if (popup?.kind === "activating" && paidActive) {
      setPopup({ kind: "success" });
      window.dispatchEvent(new CustomEvent("plan-changed"));
    }
  }, [popup?.kind, paidActive]);

  // Expiry reminder (3 days before) and expired popup: once a day.
  useEffect(() => {
    if (!user || !profile || isAdmin || popupRef.current) return;
    if (key === "free" || !exp) return;
    const daysLeft = Math.ceil((exp - Date.now()) / 86400000);
    let kind: Kind | null = null;
    if (exp <= Date.now() || ["expired", "cancelled", "canceled"].includes(status)) kind = "expired";
    else if (paidActive && daysLeft <= 3) kind = "expiring";
    if (!kind) return;
    const storeKey = `la_plan_popup_${kind}_${user.uid}_${todayKey()}`;
    try { if (localStorage.getItem(storeKey)) return; localStorage.setItem(storeKey, "1"); } catch {}
    setPopup({ kind });
  }, [user, profile, isAdmin, key, exp, status, paidActive]);

  // Limit popup (429): after closing, it stays quiet for 15 minutes.
  useEffect(() => {
    const onLimit = (e: any) => {
      if (isAdmin || popupRef.current) return;
      if (Date.now() < limitSuppressUntil.current) return;
      setPopup({ kind: "limit", message: e?.detail?.message || "" });
    };
    window.addEventListener("plan-limit-reached", onLimit);
    return () => window.removeEventListener("plan-limit-reached", onLimit);
  }, [isAdmin]);

  if (!popup) return null;

  const planDoc = plans.find((p) => String(p.id || "").toLowerCase().includes(key) || String(p.heading || "").toLowerCase().includes(key));
  const planName = profile?.plan && key !== "free" ? String(profile.plan) : (planDoc?.heading || (key === "lawyer" ? "For Lawyers & Professionals" : key === "enterprise" ? "Enterprise" : "For Individuals"));
  const features: string[] = (Array.isArray(planDoc?.features) && planDoc.features.length ? planDoc.features : PLAN_FEATURES[key] || []).slice(0, 6);
  const daysLeft = exp ? Math.max(0, Math.ceil((exp - Date.now()) / 86400000)) : 0;
  const close = () => {
    if (popup.kind === "limit") limitSuppressUntil.current = Date.now() + 15 * 60 * 1000;
    setPopup(null);
  };

  const btnPrimary = "flex-1 inline-flex items-center justify-center gap-2 py-[12px] px-5 rounded-full text-[14px] font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-[#1a1a1a] dark:hover:bg-gray-200 active:scale-[0.99] transition-all shadow-sm";
  const btnGhost = "flex-1 inline-flex items-center justify-center gap-2 py-[12px] px-5 rounded-full text-[14px] font-medium border border-[#E5E0D5] dark:border-neutral-700 bg-white/70 dark:bg-neutral-800 text-black dark:text-white hover:bg-[#F6F5F0] dark:hover:bg-neutral-700 active:scale-[0.99] transition-all";

  const Eyebrow = ({ children }: { children: React.ReactNode }) => (
    <div className="flex items-center justify-center gap-2.5">
      <span className="h-px w-7 bg-[#D8D2C4] dark:bg-neutral-700" />
      <span className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#8A8378] dark:text-neutral-500">{children}</span>
      <span className="h-px w-7 bg-[#D8D2C4] dark:bg-neutral-700" />
    </div>
  );

  const IconBadge = ({ tone, children }: { tone: "dark" | "amber" | "red" | "cream"; children: React.ReactNode }) => (
    <div className="la-popup-icon relative mx-auto w-[68px] h-[68px]">
      <div className={`absolute inset-0 rounded-full border ${tone === "dark" ? "border-[#E7E0CF] dark:border-neutral-700" : "border-[#EBE7DF] dark:border-neutral-800"}`} />
      <div className={`absolute inset-[5px] rounded-full flex items-center justify-center shadow-sm ${
        tone === "dark" ? "bg-black text-[#E9D9B8]" :
        tone === "amber" ? "bg-[#FDF6E3] dark:bg-amber-900/25 text-amber-600 dark:text-amber-400" :
        tone === "red" ? "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400" :
        "bg-[#F6F5F0] dark:bg-neutral-800 text-black dark:text-white"
      }`}>
        {children}
      </div>
    </div>
  );

  const Heading = ({ children }: { children: React.ReactNode }) => (
    <h2 className="mt-5 text-center text-[27px] sm:text-[30px] leading-[1.15] font-medium tracking-tight text-[#1F1F1F] dark:text-white font-serif">{children}</h2>
  );
  const Body = ({ children }: { children: React.ReactNode }) => (
    <p className="mt-3 text-center text-[14.5px] leading-relaxed text-[#666666] dark:text-neutral-400">{children}</p>
  );
  const Strong = ({ children }: { children: React.ReactNode }) => (
    <span className="font-semibold text-[#1F1F1F] dark:text-white">{children}</span>
  );

  return (
    <div className="la-popup-backdrop fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 sm:p-6 bg-[#1F1F1F]/45 backdrop-blur-[3px]" role="dialog" aria-modal="true" onClick={popup.kind === "activating" ? undefined : close}>
      <style>{POPUP_CSS}</style>
      <div className="la-popup-card w-full max-w-[460px] max-h-[92dvh] overflow-y-auto rounded-[28px] bg-gradient-to-b from-[#FAF9F5] to-white dark:from-neutral-900 dark:to-neutral-900 border border-[#EBE7DF] dark:border-neutral-800 shadow-[0_24px_70px_-18px_rgba(31,31,31,0.35)] relative" onClick={(e) => e.stopPropagation()}>
        {/* Gold hairline, like the premium accents across the site */}
        <div className="h-[3px] rounded-t-[28px] bg-gradient-to-r from-transparent via-[#C6A87C] to-transparent" />
        <div className="px-6 pt-7 pb-7 sm:px-8 sm:pt-8 sm:pb-8">
          {popup.kind !== "activating" && (
            <button onClick={close} aria-label="Close" className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-neutral-200 hover:bg-[#F6F5F0] dark:hover:bg-neutral-800 transition-colors">
              <X className="w-[18px] h-[18px]" />
            </button>
          )}

          {popup.kind === "activating" && (
            <div className="py-3">
              <IconBadge tone="cream"><Loader2 className="w-7 h-7 animate-spin" /></IconBadge>
              <div className="mt-5"><Eyebrow>Payment received</Eyebrow></div>
              <Heading>Activating your plan…</Heading>
              <Body>Just a few seconds. The moment it is confirmed, every feature unlocks instantly. Please keep this page open.</Body>
            </div>
          )}

          {popup.kind === "success" && (
            <div>
              <IconBadge tone="dark"><Sparkles className="w-7 h-7" /></IconBadge>
              <div className="mt-5"><Eyebrow>Welcome to {planName}</Eyebrow></div>
              <Heading>Your plan is now active</Heading>
              <Body>
                <Strong>{planName}</Strong> is live
                {exp ? <> until <Strong>{fmtDate(exp)}</Strong> ({daysLeft} {daysLeft === 1 ? "day" : "days"})</> : null}.
                Everything is unlocked and ready to use.
              </Body>
              {features.length > 0 && (
                <div className="mt-6 rounded-[20px] bg-[#F6F5F0] dark:bg-neutral-800/60 border border-[#EBE7DF] dark:border-neutral-800 px-5 py-4">
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#8A8378] dark:text-neutral-500 mb-3">Now unlocked for you</div>
                  <ul className="space-y-2.5">
                    {features.map((f, i) => (
                      <li key={i} className="la-popup-row flex items-start gap-3 text-[13.5px] text-[#333333] dark:text-neutral-300" style={{ animationDelay: `${0.15 + i * 0.07}s` }}>
                        <span className="mt-[1px] w-[18px] h-[18px] rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                        <span className="leading-snug">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="mt-7 flex gap-3">
                <button onClick={close} className={btnGhost}>Close</button>
                <button onClick={goDashboard} className={btnPrimary}>Go to Dashboard <ArrowRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}

          {popup.kind === "failed" && (
            <div>
              <IconBadge tone="red"><AlertCircle className="w-7 h-7" /></IconBadge>
              <div className="mt-5"><Eyebrow>Payment</Eyebrow></div>
              <Heading>Payment not completed</Heading>
              <Body>{popup.message || "Your plan has not been activated and no money was charged for this attempt. You can try again whenever you are ready."}</Body>
              <div className="mt-7 flex gap-3">
                <button onClick={close} className={btnGhost}>Close</button>
                <button onClick={goBilling} className={btnPrimary}>Try again <ArrowRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}

          {popup.kind === "expiring" && (
            <div>
              <IconBadge tone="amber"><Clock className="w-7 h-7" /></IconBadge>
              <div className="mt-5"><Eyebrow>{planName}</Eyebrow></div>
              <Heading>Your plan ends soon</Heading>
              <Body>
                Only <Strong>{daysLeft} {daysLeft === 1 ? "day" : "days"}</Strong> left
                {exp ? <> — it runs until <Strong>{fmtDate(exp)}</Strong></> : null}.
                Renew now and your features keep working without a break.
              </Body>
              <div className="mt-7 flex gap-3">
                <button onClick={close} className={btnGhost}>Later</button>
                <button onClick={goBilling} className={btnPrimary}>Renew plan <ArrowRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}

          {popup.kind === "expired" && (
            <div>
              <IconBadge tone="amber"><Clock className="w-7 h-7" /></IconBadge>
              <div className="mt-5"><Eyebrow>{planName}</Eyebrow></div>
              <Heading>Your plan has ended</Heading>
              <Body>
                Your <Strong>{planName}</Strong> plan{exp ? <> ended on <Strong>{fmtDate(exp)}</Strong></> : " has ended"}, so the free limit applies for now.
                Renew and every feature unlocks again instantly.
              </Body>
              <div className="mt-5 flex items-center justify-center gap-2 text-[13px] text-[#666666] dark:text-neutral-400">
                <ShieldCheck className="w-4 h-4 text-green-700 dark:text-green-400" />
                Your data and history are safe — nothing is deleted.
              </div>
              <div className="mt-7 flex gap-3">
                <button onClick={close} className={btnGhost}>Close</button>
                <button onClick={goBilling} className={btnPrimary}>Renew plan <ArrowRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}

          {popup.kind === "limit" && (
            <div>
              <IconBadge tone="dark"><Crown className="w-7 h-7" /></IconBadge>
              <div className="mt-5"><Eyebrow>{paidActive ? planName : "Free plan"}</Eyebrow></div>
              <Heading>{paidActive ? "You've reached this month's limit" : "You've reached today's free limit"}</Heading>
              <Body>
                {paidActive
                  ? "Your plan's limit for this month is complete. Upgrade now and higher — or unlimited — features unlock instantly, with no waiting for next month."
                  : "Your free limit for today is complete, and it refreshes tomorrow. Upgrade now and keep going without a pause — more chats, research and document features unlock instantly."}
              </Body>
              <div className="mt-7 flex gap-3">
                <button onClick={close} className={btnGhost}>{paidActive ? "Close" : "Continue tomorrow"}</button>
                <button onClick={goBilling} className={btnPrimary}><Zap className="w-4 h-4" /> View plans</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
