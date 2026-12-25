import {authorizeAction,directAction,type DirectTarget} from "../lib/accountActions";
import {auth} from "../lib/auth";
import {directWorkspacePermitted} from "../lib/accounts";
import { IntegrationHead } from "./Collections";
import { Mark } from "../components/AppMarks";
import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  FileText,
  Mail,
  Download,
  Clipboard,
  CalendarPlus,
} from "lucide-react";
import "./integrations.css";
const apps = [
  ["Gmail", "Open a draft", Mail],
  ["Outlook", "Compose an email", Mail],
  ["Google Calendar", "Prepare an event", CalendarDays],
  ["Apple Calendar", "Download an event", CalendarPlus],
  ["Microsoft Word", "Export a DOCX", FileText],
  ["Clipboard", "Copy plain text", Clipboard],
] as const;
const stamp = (d: Date) =>
  d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
function save(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function escapeICS(value: string) {
  const text = value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
  return (text.match(/.{1,15}/gu) || []).join("\r\n ");
}
export function Integrations({
  back,
  initial,
}: {
  back: () => void;
  initial?: { title: string; content: string; tool?:number; when?:string };
}) {
  React.useEffect(() => {
    if (!initial && new URLSearchParams(location.search).has("tool"))
      requestAnimationFrame(() =>
        document.getElementById("tools")?.scrollIntoView(),
      );
  }, [initial]);
  const [selected, pick] = useState(() => {
      const n = initial?.tool ?? Number(new URLSearchParams(location.search).get("tool"));
      return Number.isInteger(n) && apps[n] ? n : 0;
    }),
    [title, subject] = useState(initial?.title || ""),
    [body, edit] = useState(initial?.content || ""),
    [recipient, address] = useState(""),
    [minutes, duration] = useState(30),
    [when, date] = useState(initial?.when || ""),
    [status, say] = useState(""),[directBusy,setDirectBusy]=useState(false),[approve,setApprove]=useState(false),[cloudTarget,setCloudTarget]=useState<"Google Drive"|"OneDrive">("OneDrive");
  const calendar = selected === 2 || selected === 3;
  const external = selected < 3;
  const directAllowed=[0,1,2,4].includes(selected)&&directWorkspacePermitted(selected===4?cloudTarget:apps[selected][0] as DirectTarget);
  async function run(e: React.FormEvent) {
    e.preventDefault();
    say("");
    if ((selected!==5 && !title.trim()) || (!calendar && !body.trim()))
      return say("Enter a title and text first.");
    try {
      const start = new Date(when),
        end = new Date(+start + minutes * 60000);
      if (calendar && !Number.isFinite(+start))
        return say("Choose an event time.");
      if (external) {
        const url = new URL(
          [
            "https://mail.google.com/mail/",
            "https://outlook.office.com/mail/deeplink/compose",
            "https://calendar.google.com/calendar/render",
          ][selected],
        );
        url.search = calendar
          ? new URLSearchParams({
              action: "TEMPLATE",
              text: title,
              dates: stamp(start) + "/" + stamp(end),
              details: body,
            }).toString()
          : new URLSearchParams({
              ...(selected === 0
                ? { view: "cm", fs: "1", su: title }
                : { subject: title }),
              ...(recipient.trim()?{to:recipient.trim()}:{}),
              body,
            }).toString();
        if (url.href.length > 7500)
          return say(
            "This draft is too long for a link. Use Clipboard or Word instead.",
          );
        window.open(url.href, "_blank", "noopener,noreferrer");
        say(
          "Finish in the provider tab. If it did not open, check your pop-up settings.",
        );
      } else if (selected === 3) {
        const content = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Legal Advisories//EN",
          "BEGIN:VEVENT",
          "UID:" + crypto.randomUUID() + "@legaladvisories.in",
          "DTSTAMP:" + stamp(new Date()),
          "DTSTART:" + stamp(start),
          "DTEND:" + stamp(end),
          "SUMMARY:" + escapeICS(title),
          "DESCRIPTION:" + escapeICS(body),
          "BEGIN:VALARM","TRIGGER:-PT1H","ACTION:DISPLAY","DESCRIPTION:Court or calendar reminder","END:VALARM",
          "END:VEVENT",
          "END:VCALENDAR",
          "",
        ].join("\r\n");
        save(new Blob([content], { type: "text/calendar" }), "meeting.ics");
        say("Open meeting.ics in your calendar to import it.");
      } else if (selected === 4) {
        const { Document, Paragraph, Packer, HeadingLevel } =
          await import("docx");
        save(
          await Packer.toBlob(
            new Document({
              sections: [
                {
                  children: [
                    new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
                    ...body.split(/\r?\n/).map((text) => new Paragraph(text)),
                  ],
                },
              ],
            }),
          ),
          "draft.docx",
        );
        say("Word download started.");
      } else {
        await navigator.clipboard.writeText(body);
        say("Copied to clipboard.");
      }
    } catch {
      say(
        "Could not complete the action. Check browser permissions and retry.",
      );
    }
  }
  async function runDirect(){
    if(!approve||!auth.currentUser||directBusy||!directAllowed)return;
    if(!title.trim()||(!calendar&&!body.trim())||(calendar&&!when)){say("Complete and review the draft first.");return}
    const target:DirectTarget=selected===4?cloudTarget:apps[selected][0] as DirectTarget;
    setDirectBusy(true);say("");
    try{
      const session=await authorizeAction(target);
      let file:Blob|undefined;
      if(selected===4){
        const {Document,Paragraph,Packer,HeadingLevel}=await import("docx");
        file=await Packer.toBlob(new Document({sections:[{children:[new Paragraph({text:title,heading:HeadingLevel.TITLE}),...body.split(/\r?\n/).map(text=>new Paragraph(text))]}]}));
      }
      const result=await directAction(target,session,{title,body,recipient,when,minutes,file,filename:title+".docx"});
      say(selected<2?"Draft saved directly in "+target+". It was not sent.":selected===2?"Private calendar event created. No guests invited.":"Editable Word document saved in "+target+".");
      setApprove(false);
    }catch(e:any){say(e.message||"Provider did not confirm the action.")}
    finally{setDirectBusy(false)}
  }
  return (
    <div className="connections">
      <div className="connect-wrap">
        <button onClick={back}>
          <ArrowLeft size={16} /> Back
        </button>
        <a href={initial ? undefined : "/"} className="la-brand">
          <img src="/favicon.svg?v=original" width="25" alt="" />
          Legal Advisories
        </a>
        {initial ? (
          <>
            <h1>Integrations</h1>
            <p>
              Move a draft into the tools you use. You decide when to send or
              save.
            </p>
          </>
        ) : (
          <IntegrationHead />
        )}
        <div className="tools" id={initial ? undefined : "tools"}>
          {apps.map(([name, action], i) => (
            <button
              key={name}
              aria-pressed={selected === i}
              onClick={() => {
                pick(i);
                say("");setApprove(false);
              }}
            >
              <Mark id={i} />
              <span>
                {name}
                <small>{action}</small>
              </span>
            </button>
          ))}
        </div>
        <form onSubmit={run} onChange={e => {if(!(e.target instanceof HTMLInputElement&&e.target.type==="checkbox")){say("");setApprove(false)}}}>
          <h2 key={selected}>{apps[selected][0]}</h2>
          {selected!==5 && <label>
            {selected<2?"Subject":"Title"}
            <input
              required
              value={title}
              onChange={(e) => subject(e.target.value)}
              placeholder="Contract review"
            />
          </label>}
          {selected<2 && <label>To (optional)<input type="email" placeholder="name@company.com" value={recipient} onChange={e=>address(e.target.value)}/></label>}
          {calendar && <label>Duration<select value={minutes} onChange={e=>duration(Number(e.target.value))}>{[15,30,45,60,90,120].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>}
          {calendar && (
            <label>
              Start time ·{" "}
              {Intl.DateTimeFormat().resolvedOptions().timeZone}
              <input
                type="datetime-local"
                required
                value={when}
                onChange={(e) => date(e.target.value)}
              />
            </label>
          )}
          <label>
            {calendar ? "Notes" : "Draft"}
            <textarea
              required={!calendar}
              rows={5}
              value={body}
              onChange={(e) => edit(e.target.value)}
              placeholder="Add non-sensitive text here…"
            />
          </label>
          <p>
            {external
              ? "Opening this link shares the draft and any recipient with " +
                apps[selected][0] +
                " in the URL. It may appear in browser history. Remove confidential details first. You may need to sign in."
              : "This action runs in your browser. No account connection required."}
          </p>
          <button type="submit">
            {external ? "Open " + apps[selected][0] : apps[selected][1]}{" "}
            {external ? (
              <ArrowUpRight />
            ) : selected === 5 ? (
              <Clipboard />
            ) : (
              <Download />
            )}
          </button>
          {initial&&auth.currentUser&&[0,1,2,4].includes(selected)&&<section className="direct-account-action">
            <h3>Work directly in your account</h3>
            {selected===4&&<label>Save Word document to<select value={cloudTarget} onChange={e=>{setCloudTarget(e.target.value as "Google Drive"|"OneDrive");setApprove(false)}}><option>OneDrive</option><option>Google Drive</option></select></label>}
            <p>{selected<2?"Create an unsent draft in your mailbox.":selected===2?"Create a private event on your primary calendar. No attendees invited.":"Save a new editable Word file in your chosen drive. No existing file is overwritten."} The provider will request action-specific access if needed.</p>
            <p>{!directAllowed?"Direct write authorization is pending provider verification. You can still open a draft or download the file without connecting an account.":""}</p>
            <label style={{display:"flex",gap:8,alignItems:"flex-start"}}><input disabled={!directAllowed} type="checkbox" style={{width:"auto"}} checked={approve} onChange={e=>{e.stopPropagation();setApprove(e.target.checked)}}/>I reviewed this exact content and approve the account action.</label>
            <button type="button" disabled={!approve||directBusy||!directAllowed} onClick={runDirect}>{directBusy?"Waiting for confirmation…":selected<2?"Create draft in account":selected===2?"Create calendar event":"Save document to drive"}</button>
          </section>}
          <div role="status">{status}</div>
        </form>
      </div>
    </div>
  );
}

export function IntegrationDialog({
  draft,
  close,
}: {
  draft?: { title: string; content: string; tool?:number; when?:string };
  close: () => void;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (draft) {el.showModal();el.scrollTop=0;}
    else el.close();
  }, [draft]);
  return (
    <dialog aria-label="Review app draft" ref={ref} className="handoff" onCancel={close}>
      {draft && <Integrations initial={draft} back={close} />}
    </dialog>
  );
}
