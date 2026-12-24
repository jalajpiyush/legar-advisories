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
export function Credits() {
  const [tip, setTip] = useState("");
  const [total,capacity]=useState(20)
  const menu=React.useRef<HTMLDetailsElement>(null)
  const [value, set] = useState<number>();
  useEffect(() => {
    const update = () =>
      deskCall("balance")
        .then((r) => {
          set(Math.max(0,r.credits));capacity(Math.max(1,r.daily+r.earned));
          setTip(
            r.paused || r.mode === "paused"
              ? "Chat paused"
              : r.daily +
                  " credits today. Earn up to " +
                  r.limit +
                  " extra by rating replies. Resets at midnight UTC.",
          );
        })
        .catch(() => set(undefined));
    const close=(e:Event)=>{if(menu.current&&(!menu.current.contains(e.target as Node)||(e as KeyboardEvent).key==="Escape"))menu.current.open=false}
    document.addEventListener("pointerdown",close)
    document.addEventListener("keydown",close)
    update();
    window.addEventListener("credits", update);
    return ()=>{window.removeEventListener("credits",update);document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",close)}
  }, []);
  return (
    <details ref={menu} className="balance" style={{"--filled":((value||0)/total*100)+"%"} as React.CSSProperties}><summary>
      {value ?? "–"} credits
    </summary><p>{tip||"Balance unavailable"}</p></details>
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
