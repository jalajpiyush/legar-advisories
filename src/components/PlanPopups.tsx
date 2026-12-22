import React, { useEffect, useRef, useState } from "react";
import { X, Check, PartyPopper, AlertCircle, Clock, Zap, Loader2 } from "lucide-react";
import { auth, db } from "../lib/auth";
import { doc, collection, onSnapshot } from "firebase/firestore";
import { activatePayUPlan } from "../services/payuService";

// Plan popups: kharidne par success, expiry/renew reminder, aur limit khatm
// hone par upgrade popup. Design site ki bhasha mein hai (premium light,
// kaala pill button, gol card); maujuda UI nahi badla gaya, sirf ye joda hai.
const ADMIN_EMAILS = ["legaladvisoriesofficial@gmail.com", "jalaj5475@gmail.com"];
const PLAN_FEATURES: Record<string, string[]> = {
  individual: ["500 AI chats/month", "100 document uploads", "Contract analysis", "Legal notice review", "Export PDF", "Priority support"],
  lawyer: ["Unlimited AI chats", "Unlimited document analysis", "OCR for scanned PDFs", "AI contract drafting", "Case law research"],
  enterprise: ["Unlimited AI chats", "Unlimited document analysis", "Team features", "Priority support"],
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

// 429 (limit) wale API jawab pakdo taaki har feature (chat/research/
// drafting/document) par ek hi popup aaye, sirf error text nahi.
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

  // Payment se wapsi: success par pehle "activate ho raha hai", server se
  // active confirm hone par hi success popup. Fail par saaf popup.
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

  // Activating: proof se activate karwao + profile realtime se confirm karo.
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
        if (!cancelled) setPopup({ kind: "failed", message: e?.message || "Plan activate nahi ho paya. Agar paisa kat gaya hai to support se sampark karein, paisa surakshit rahega." });
      }
    })();
    const timer = setTimeout(() => {
      if (!cancelled && popupRef.current?.kind === "activating") {
        setPopup({ kind: "failed", message: "Payment confirm hone mein samay lag raha hai. Kuch der baad Billing page par plan check karein; paisa kata hai to plan activate ho jayega, warna support se sampark karein." });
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

  // Expiry reminder (3 din pehle) aur expired popup: din mein ek baar.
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

  // Limit popup (429): band karne ke baad 15 minute dobara pareshan nahi karega.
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

  const btnPrimary = "flex-1 py-[11px] px-5 rounded-[10px] text-[14px] font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-[#1a1a1a] dark:hover:bg-gray-200 transition-colors";
  const btnGhost = "flex-1 py-[11px] px-5 rounded-[10px] text-[14px] font-medium border border-[#E5E5E5] dark:border-neutral-700 bg-white dark:bg-neutral-800 text-black dark:text-white hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors";

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 sm:p-6 bg-black/40 backdrop-blur-[2px]" role="dialog" aria-modal="true" onClick={popup.kind === "activating" ? undefined : close}>
      <div className="w-full max-w-[440px] max-h-[92dvh] overflow-y-auto rounded-[24px] bg-white dark:bg-neutral-900 border border-[#E5E5E5] dark:border-neutral-800 shadow-2xl p-6 sm:p-7 relative" onClick={(e) => e.stopPropagation()}>
        {popup.kind !== "activating" && (
          <button onClick={close} aria-label="Band karo" className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800">
            <X className="w-4.5 h-4.5" />
          </button>
        )}

        {popup.kind === "activating" && (
          <div className="text-center py-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#F3F4F6] dark:bg-neutral-800 flex items-center justify-center">
              <Loader2 className="w-7 h-7 text-black dark:text-white animate-spin" />
            </div>
            <h2 className="mt-4 text-[22px] font-semibold tracking-tight text-black dark:text-white font-serif">Payment mil gaya, plan activate ho raha hai…</h2>
            <p className="mt-2 text-[14px] text-[#666666] dark:text-neutral-400 leading-snug">Bas kuch second. Confirm hote hi saare feature turant khul jayenge, page band mat karo.</p>
          </div>
        )}

        {popup.kind === "success" && (
          <div>
            <div className="mx-auto w-14 h-14 rounded-full bg-[#E8F5E9] dark:bg-green-900/30 flex items-center justify-center">
              <PartyPopper className="w-7 h-7 text-green-700 dark:text-green-400" />
            </div>
            <h2 className="mt-4 text-center text-[24px] font-semibold tracking-tight text-black dark:text-white font-serif">Badhai ho! Plan active ho gaya</h2>
            <p className="mt-2 text-center text-[14.5px] text-[#666666] dark:text-neutral-400 leading-snug">
              <span className="font-semibold text-black dark:text-white">{planName}</span> plan ab chalu hai
              {exp ? <> — <span className="font-semibold text-black dark:text-white">{fmtDate(exp)}</span> tak ({daysLeft} din)</> : null}.
              Saare feature turant unlock ho gaye hain.
            </p>
            {features.length > 0 && (
              <ul className="mt-5 space-y-2.5 rounded-2xl bg-[#FAFAFA] dark:bg-neutral-800/60 border border-[#E5E5E5] dark:border-neutral-800 p-4">
                {features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13.5px] text-[#333333] dark:text-neutral-300">
                    <Check className="w-4 h-4 text-green-600 shrink-0 mt-0.5" /><span className="leading-tight">{f}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex gap-3">
              <button onClick={close} className={btnGhost}>Band karo</button>
              <button onClick={goDashboard} className={btnPrimary}>Dashboard jao</button>
            </div>
          </div>
        )}

        {popup.kind === "failed" && (
          <div>
            <div className="mx-auto w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-red-600 dark:text-red-400" />
            </div>
            <h2 className="mt-4 text-center text-[24px] font-semibold tracking-tight text-black dark:text-white font-serif">Payment poora nahi hua</h2>
            <p className="mt-2 text-center text-[14.5px] text-[#666666] dark:text-neutral-400 leading-snug">
              {popup.message || "Plan active nahi hua hai aur is koshish mein paisa nahi kata hai. Dobara try karke plan le sakte ho."}
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={close} className={btnGhost}>Band karo</button>
              <button onClick={goBilling} className={btnPrimary}>Dobara try karo</button>
            </div>
          </div>
        )}

        {popup.kind === "expiring" && (
          <div>
            <div className="mx-auto w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
              <Clock className="w-7 h-7 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="mt-4 text-center text-[24px] font-semibold tracking-tight text-black dark:text-white font-serif">Plan khatm hone wala hai</h2>
            <p className="mt-2 text-center text-[14.5px] text-[#666666] dark:text-neutral-400 leading-snug">
              Tumhara <span className="font-semibold text-black dark:text-white">{planName}</span> plan sirf{" "}
              <span className="font-semibold text-black dark:text-white">{daysLeft} din</span> aur chalega
              {exp ? <> ({fmtDate(exp)} tak)</> : null}. Abhi renew kar lo taaki feature bina ruke chalte rahein.
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={close} className={btnGhost}>Baad mein</button>
              <button onClick={goBilling} className={btnPrimary}>Renew karo</button>
            </div>
          </div>
        )}

        {popup.kind === "expired" && (
          <div>
            <div className="mx-auto w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
              <Clock className="w-7 h-7 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="mt-4 text-center text-[24px] font-semibold tracking-tight text-black dark:text-white font-serif">Plan khatm ho gaya hai</h2>
            <p className="mt-2 text-center text-[14.5px] text-[#666666] dark:text-neutral-400 leading-snug">
              Tumhara <span className="font-semibold text-black dark:text-white">{planName}</span> plan
              {exp ? <> {fmtDate(exp)} ko</> : null} khatm ho gaya, ab free limit lagu hai.
              Ghabrao mat — tumhara data aur history delete nahi hoga, sab surakshit hai.
              Renew karte hi saare feature turant phir khul jayenge.
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={close} className={btnGhost}>Band karo</button>
              <button onClick={goBilling} className={btnPrimary}>Renew karo</button>
            </div>
          </div>
        )}

        {popup.kind === "limit" && (
          <div>
            <div className="mx-auto w-14 h-14 rounded-full bg-[#F3F4F6] dark:bg-neutral-800 flex items-center justify-center">
              <Zap className="w-7 h-7 text-black dark:text-white" />
            </div>
            <h2 className="mt-4 text-center text-[24px] font-semibold tracking-tight text-black dark:text-white font-serif">
              {paidActive ? "Is mahine ki limit khatm ho gayi" : "Aaj ki free limit khatm ho gayi"}
            </h2>
            <p className="mt-2 text-center text-[14.5px] text-[#666666] dark:text-neutral-400 leading-snug">
              {paidActive
                ? "Tumhare plan ki is mahine ki limit poori ho gayi hai. Bada plan lene par turant zyada/unlimited feature khul jayenge, bina agle mahine ka intezaar kiye."
                : "Aaj ki muft limit poori ho gayi hai, kal phir mil jayegi. Plan le lo to turant zyada/unlimited chat, research aur document feature khul jayenge — bina ruke chala sakte ho."}
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={close} className={btnGhost}>{paidActive ? "Band karo" : "Kal use karunga"}</button>
              <button onClick={goBilling} className={btnPrimary}>Plan dekho</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
