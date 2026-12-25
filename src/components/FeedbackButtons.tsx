import React, { useEffect, useState } from "react";
import { auth } from "../lib/auth";
import { ThumbsUp, ThumbsDown } from "lucide-react";

export async function deskCall(action: string, data = {}, url = "/api/desk") {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw Error("Sign in again");
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ ...data, action }),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Request failed");
  return result;
}
// Credits ka ek hi source: module-level cache sab Credits instances mein
// share hota hai, taaki remount/refresh par purana balance dikhta rahe aur
// "Balance unavailable" flash na ho. Unavailable sirf tab, jab pehli fetch
// asal mein fail ho aur koi purana value hi na ho.
type BalanceState = { value?: number; total: number; tip: string; failed: boolean };
let balanceCache: BalanceState = { total: 20, tip: "", failed: false };
let balanceOwner: string | undefined;
let balanceInFlight: Promise<void> | null = null;
let balanceQueued = false;
const balanceListeners = new Set<() => void>();
function publishBalance(next: BalanceState) {
  balanceCache = next;
  balanceListeners.forEach((fn) => fn());
}
function refreshBalance(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (uid !== balanceOwner) {
    // User badla: purane user ka balance naye ko kabhi na dikhe.
    balanceOwner = uid;
    publishBalance({ total: 20, tip: "", failed: false });
  }
  if (balanceInFlight) {
    // Chalti fetch purani (chat se pehle ki) ho sakti hai; uske baad ek
    // trailing refresh zaroor chalao taaki final value saaf update ho.
    balanceQueued = true;
    return balanceInFlight;
  }
  balanceInFlight = deskCall("balance")
    .then((r) => {
      if (auth.currentUser?.uid !== uid) return; // purane user ka jawab
      const credits = Number(r?.credits);
      const daily = Number(r?.daily);
      const earned = Number(r?.earned) || 0;
      if (!Number.isFinite(credits) || !Number.isFinite(daily))
        throw Error("Invalid balance response");
      publishBalance({
        value: Math.max(0, credits),
        total: Math.max(1, daily + earned),
        tip:
          r.paused || r.mode === "paused"
            ? "Chat paused"
            : daily +
              " credits today. Earn up to " +
              (Number(r.limit) || 0) +
              " extra by rating replies. Resets at midnight UTC.",
        failed: false,
      });
    })
    .catch(() => {
      // Purana balance hai to wahi dikhate raho; unavailable sirf bina
      // purane value ke asal failure par.
      if (auth.currentUser?.uid === uid && balanceCache.value === undefined)
        publishBalance({ ...balanceCache, failed: true });
    })
    .finally(() => {
      balanceInFlight = null;
      if (balanceQueued) {
        balanceQueued = false;
        void refreshBalance();
      }
    });
  return balanceInFlight;
}
export function Credits() {
  const [, rerender] = useState(0);
  const menu = React.useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const listener = () => rerender((n) => n + 1);
    balanceListeners.add(listener);
    const update = () => void refreshBalance();
    const close = (e: Event) => {
      if (
        menu.current &&
        (!menu.current.contains(e.target as Node) ||
          (e as KeyboardEvent).key === "Escape")
      )
        menu.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    update();
    window.addEventListener("credits", update);
    return () => {
      balanceListeners.delete(listener);
      window.removeEventListener("credits", update);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  const { value, total, tip, failed } = balanceCache;
  return (
    <details
      ref={menu}
      className="balance"
      style={{ "--filled": ((value || 0) / total) * 100 + "%" } as React.CSSProperties}
    >
      <summary>{value ?? "–"} credits</summary>
      <p>{tip || (failed ? "Balance unavailable" : "Loading balance…")}</p>
    </details>
  );
}
export function FeedbackButtons({ receipt }: { receipt?: string }) {
  const [status, set] = useState("");
  if (!receipt) return null;
  if (status) return <small>{status}</small>;
  return (
    <>
      {["helpful", "revise"].map((vote, i) => (
        <button
          key={vote}
          title={
            (i ? "Needs revision" : "Helpful") +
            " · earn a credit within your daily rating limit"
          }
          onClick={async () => {
            set("Saving…");
            try {
              const r = await deskCall("reward", { receipt, vote });
              set(r.bonus ? "+1 credit" : "Rated");
              window.dispatchEvent(new Event("credits"));
            } catch (e) {
              set(e.message);
            }
          }}
        >
          {i ? <ThumbsDown size={14} /> : <ThumbsUp size={14} />}
        </button>
      ))}
    </>
  );
}
