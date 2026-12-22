import { TrustPanel, TrustBand, ReviewShowcase } from "./Trust";
import React, { useState } from "react";
import {
  ArrowRight,
  FileText,
  BookOpen,
  PenLine,
  ScanText,
  Plus,
  Menu,
  X,
  Quote,
  Scale,
} from "lucide-react";

import "./landing.css";
import { SiteMenu, SiteFooter } from "./SiteMenu";
import { resource, ResourcePage } from "./Resources";

const examples = [
  [
    "Termination",
    "How much notice must each side give?",
    "The client can leave sooner",
    "The client has a 30-day notice period. The consultant must give 60 days, twice as long.",
    "Either party may terminate this agreement by written notice.",
    "The Client must give 30 days’ notice and the Consultant must give 60 days’ notice.",
    "Would a 30-day notice period for both parties work?",
  ],
  [
    "Payment",
    "When is payment due?",
    "Payment depends on approval",
    "The 15-day clock starts on approval. The agreement gives the client no deadline to approve the invoice.",
    "The Consultant shall submit an itemised invoice each month.",
    "Payment is due within 15 days of the Client’s approval of the invoice.",
    "Could we specify when the client must approve or dispute an invoice?",
  ],
  [
    "Ownership",
    "When does ownership transfer?",
    "Ownership passes before payment",
    "The transfer happens on delivery, even if the invoice is still outstanding.",
    "Deliverables include final reports and design files.",
    "Ownership of each deliverable transfers to the Client upon delivery.",
    "Should ownership transfer only after full payment?",
  ],
];
function Brand() {
  return (
    <a href="/" className="la-brand">
      <img src="/favicon.svg?v=original" width="26" height="26" alt="" />
      Legal Advisories
    </a>
  );
}
import { useRef, useEffect } from "react";
import {
  ArrowUp,
  Settings2,
  FolderOpen,
  Mic,
  Search,
  Bell,
  SquarePen,
  ChevronDown,
  Sparkles,
  Pause,
  Play,
  RotateCcw,
  Files,
  Library,
  NotebookPen,
} from "lucide-react";
const request =
  "Review the consulting agreement. Compare the notice periods, check when payment is due and flag anything I should negotiate before signing.";
function Preview({ open }: { open: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, set] = useState(0),
    [paused, pause] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(11);
      return;
    }
    if (paused || t >= 11) return;
    const node = ref.current;
    if (!node) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearInterval(timer);
        if (entry.isIntersecting)
          timer = window.setInterval(
            () => set((v) => Math.min(11, v + 0.05)),
            50,
          );
      },
      { rootMargin: "-80px 0px -32% 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [paused, t >= 11]);
  return (
    <div className="film" id="demo">
      <div ref={ref} className="stage">
        <div className="glass">
          <div className="rail">
            <div>
              <Brand />
              <Bell />
              <Search />
            </div>
            <span>
              <SquarePen />
              New chat
            </span>
            <span>
              <Library />
              Skills
            </span>
            <br />
            Recent
            {[
              "Consulting agreement",
              "Lease review",
              "Employment contract",
              "Vendor due diligence",
              "Research notes",
            ].map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
          <div className="screen">
            <div className="topline">
              <Sparkles />
              Consulting agreement
              <button
                aria-label={
                  t >= 11
                    ? "Replay sample"
                    : paused
                      ? "Play sample"
                      : "Pause sample"
                }
                onClick={() => {
                  if (t >= 11) {
                    set(0);
                    pause(false);
                  } else pause(!paused);
                }}
              >
                {t >= 11 ? <RotateCcw /> : paused ? <Play /> : <Pause />}
              </button>
            </div>
            <div className="script">
              {t >= 4 && <div className="bubble">{request}</div>}
              {t >= 5 && (
                <div className="thinking">
                  <Files />{" "}
                  {t < 6 ? "Reading agreement…" : "3 clauses reviewed"}
                  {t >= 6 && (
                    <a href="/#apps" aria-label="Explore app integrations">
                      <Stack />
                    </a>
                  )}
                </div>
              )}
              {examples.map(
                ([name, , , answer], i) =>
                  t >= 6 + i * 1.4 && (
                    <div key={name}>
                      <b>
                        {name} · §{i + 4}
                      </b>{" "}
                      {answer}
                    </div>
                  ),
              )}
              {t >= 10 && (
                <a href="#review">
                  Check source excerpts <ArrowRight />
                </a>
              )}
            </div>
            <button className="composer" onClick={open}>
              <div>
                {t < 4 ? (
                  <>
                    {request.slice(0, Math.floor((t * request.length) / 3.7))}
                    <i />
                  </>
                ) : (
                  "Ask anything"
                )}
              </div>
              <span>
                <Plus />
                <FolderOpen />
                Consulting agreement <Settings2 />
                <Mic />
                <ArrowUp />
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
import { AppMotion } from "./AppMotion";
import { AppRibbon, Stack } from "../components/AppMarks";
export function Landing({
  onContactSales,
}: {
  onEnter: () => void;
  onContactSales?: () => void;
}) {
  const [index, select] = useState(0);
  const [name, question, title, answer, intro, source, next] = examples[index];
  useEffect(() => {
    if (resource) document.title = resource[0] + " | Legal Advisories";
    if (location.hash)
      requestAnimationFrame(() =>
        document.getElementById(location.hash.slice(1))?.scrollIntoView(),
      );
  }, []);
  const actions = (
    <div className="buttons">
      <button onClick={() => location.assign("/contact")}>Book a demo</button>
      <button onClick={() => location.assign("/signup")}>Try for free</button>
    </div>
  );
  const strip = <AppRibbon />;
  return (
    <>
      <div className="la" id="home">
        <SiteMenu
          brand={<Brand />}
          actions={actions}
          login={() => location.assign("/login")}
        />
        <div className="site-canvas">
          {resource ? (
            <ResourcePage />
          ) : (
            <>
              <div className="intro">
                <h1>
                  AI coworker
                  <br />
                  for law firms.
                </h1>
                <p>
                  Legal Advisories helps your team research cases, review
                  contracts and draft documents in one workspace.
                </p>
                {actions}
                <div className="hint">
                  Explore the <a href="#demo">sample review</a> without signing
                  in.
                </div>
                {strip}
              </div>
              <Preview open={() => location.assign("/login")} />
              <AppMotion />
              <ReviewShowcase select={select} />
              <section id="review" className="la-panel">
                <div className="la-bar">
                  <span>
                    <FileText size={18} />
                    Consulting agreement.pdf
                  </span>
                  <small>Interactive sample</small>
                </div>
                <div className="la-tabs">
                  {examples.map(([label], i) => (
                    <button
                      key={label}
                      aria-pressed={i === index}
                      onClick={() => select(i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="la-result" aria-live="polite" key={index}>
                  <article>
                    <small>
                      <ScanText size={16} />
                      Review notes
                    </small>
                    <div className="la-query">{question}</div>
                    <h3>{title}</h3>
                    <p>{answer}</p>
                    <strong>Question for negotiation</strong>
                    <p>{next}</p>
                  </article>
                  <article>
                    <small>
                      <Quote size={15} />
                      Source excerpt
                    </small>
                    <div className="la-paper">
                      <b>CONSULTING AGREEMENT</b>
                      <h3>
                        {index + 4}. {name}
                      </h3>
                      {intro} <mark>{source}</mark>
                    </div>
                  </article>
                </div>
                <div className="la-note">
                  Fictional agreement · Prewritten examples · No upload required
                </div>
              </section>
              <TrustPanel />
              <section id="questions" className="la-block">
                <h2>Frequently asked questions</h2>
                {[
                  [
                    "Can I try it without an account?",
                    "Yes. Select any clause in the sample review to see a prepared analysis alongside its source. Sign in to use the workspace.",
                  ],
                  [
                    "How should I check an answer?",
                    "Compare it with the full document and verify every citation against a current official source. AI can miss context or make mistakes.",
                  ],
                  [
                    "Can I upload confidential documents?",
                    "Review the privacy policy and your organisation’s requirements first. Use redacted copies and leave out sensitive information unless you have confirmed permission and suitable protections.",
                  ],
                  [
                    "Does this replace a lawyer?",
                    "No. Legal Advisories provides research and drafting assistance. It does not create an advocate-client relationship. Consult a qualified lawyer before relying on any output.",
                  ],
                ].map(([q, a]) => (
                  <details key={q}>
                    <summary>
                      {q}
                      <Plus size={18} />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
              </section>
            </>
          )}
          <div className="closing night-panel">
            <h2>Try it for free</h2>
            <p>
              Start with a sample agreement or book a walkthrough for your team.
            </p>
            {actions}
            <TrustBand />
          </div>
          <SiteFooter />
        </div>
      </div>
    </>
  );
}
