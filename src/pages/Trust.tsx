import React, { useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  FileSearch,
  FileDown,
  SlidersHorizontal,
  Eye,
  Pause,
  Play,
  Clock3,
  CalendarDays,
  FileSignature,
} from "lucide-react";
import {
  motion,
  useInView,
  useScroll,
  useTransform,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import { AppRibbon } from "../components/AppMarks";
import "./trust.css";

const badges = [
  [FileSearch, "Source excerpts", "Compare clauses", "/#review"],
  [SlidersHorizontal, "Cookie choices", "Optional analytics", "/cookie-policy"],
  [FileDown, "Local exports", "Word and calendar", "/integrations?tool=4"],
  [Eye, "Draft preview", "Review before sending", "/integrations"],
  [
    BookOpenCheck,
    "Citation guide",
    "Verify a judgment",
    "/blog/check-a-citation",
  ],
] as const;
export function TrustBand() {
  return (
    <div className="proof-band">
      {[0, 1, 2].map((n) => (
        <div key={n} aria-hidden={n !== 0}>
          {badges.map(([Icon, title, sub, href]) => (
            <a key={title} tabIndex={n ? -1 : 0} href={href}>
              <Icon size={27} strokeWidth={1.4} />
              <span>
                {title}
                <small>{sub}</small>
              </span>
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}
function Word({
  v,
  i,
  total,
  word,
}: {
  v: MotionValue<number>;
  i: number;
  total: number;
  word: string;
}) {
  const opacity = useTransform(
    v,
    [(i / total) * 0.85, (i / total) * 0.85 + 0.15],
    [0.26, 1],
  );
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}
function Statement() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "center 52%"],
  });
  const words =
    "An answer is only the starting point. Read the original wording, check the surrounding clauses and decide what to do next.".split(
      " ",
    );
  return (
    <div ref={ref} className="statement">
      <div>
        <span>Our approach</span>
        <p>
          {words.map((word, i) => (
            <Word
              key={i}
              word={word}
              i={i}
              total={words.length}
              v={scrollYProgress}
            />
          ))}
        </p>
        <a href="/blog/review-a-contract">
          Read the review guide <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="paper-stack" aria-hidden>
        <div />
        <div />
        <div>
          <img width="30" alt="" src="/favicon.svg?v=original" />
          <em>Consulting agreement</em>
          <i />
          <i />
          <b>Payment is due within 15 days</b>
          <b>of the Client’s approval.</b>
          <i />
          <i />
          <i />
        </div>
        <FileSearch size={60} />
      </div>
    </div>
  );
}
const cards = [
  [
    Clock3,
    "Notice periods",
    "30 vs 60 days",
    "The client can leave with half the notice required of the consultant. Would the parties agree to the same notice period?",
    "Termination",
  ],
  [
    CalendarDays,
    "Payment deadline",
    "15 days",
    "The clock starts when the client approves the invoice. How long does the client have to approve it?",
    "Payment",
  ],
  [
    FileSignature,
    "Transfer of rights",
    "On delivery",
    "The client owns the work on delivery, even if the invoice is unpaid. Should the transfer wait for payment?",
    "Ownership",
  ],
] as const;
export function ReviewShowcase({ select }: { select: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.32 });
  const reduced = useReducedMotion();
  const [pos, move] = useState(0),
    [paused, pause] = useState(false),
    [hover, setHover] = useState(false);
  const start = useRef<number | null>(null);
  const playing = visible && !paused && !hover && !reduced;
  const current = ((pos % 3) + 3) % 3;
  const step = (delta: number) => move((v) => v + delta);
  return (
    <section id="product" className="showcase">
      <div
        ref={ref}
        role="region"
        aria-label="Example contract findings"
        aria-roledescription="carousel"
      >
        <h2>
          Three questions from
          <br />
          one agreement.
        </h2>
        <p>Fictional contract · Select a finding to check the source.</p>
        <div
          className="slide-window"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onTouchStart={(e) => (start.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (start.current === null) return;
            const d = e.changedTouches[0].clientX - start.current;
            if (Math.abs(d) > 42) step(d < 0 ? 1 : -1);
            start.current = null;
          }}
        >
          {[-2, -1, 0, 1, 2].map((offset) => {
            const index = (current + offset + 3) % 3;
            const [Icon, title, metric, copy, tag] = cards[index];
            return (
              <div
                key={pos + offset}
                className="finding"
                aria-hidden={offset !== 0}
                inert={offset !== 0}
                style={
                  {
                    "--delta": offset,
                    opacity: offset === 0 ? 1 : 0.45,
                  } as React.CSSProperties
                }
              >
                <div>
                  <Icon size={22} />
                  <span>
                    {title}
                    <small>Consulting agreement · §{index + 4}</small>
                  </span>
                </div>
                <p>{copy}</p>
                <span>{tag}</span>
                <a href="#review" onClick={() => select(index)}>
                  <strong>{metric}</strong> View clause{" "}
                  <ArrowUpRight size={16} />
                </a>
              </div>
            );
          })}
        </div>
        <div className="slide-controls">
          <button aria-label="Previous finding" onClick={() => step(-1)}>
            <ArrowLeft />
          </button>
          <div>
            {cards.map(([, name], i) => (
              <button
                aria-label={"Show " + name}
                key={name}
                aria-current={i === current}
                onClick={() => move(pos + i - current)}
              >
                {i === current && (
                  <i
                    key={pos}
                    style={{
                      animationPlayState: playing ? "running" : "paused",
                    }}
                    onAnimationEnd={() => step(1)}
                  />
                )}
              </button>
            ))}
          </div>
          <button aria-label="Next finding" onClick={() => step(1)}>
            <ArrowRight />
          </button>
          {!reduced && (
            <button
              aria-label={paused ? "Play findings" : "Pause findings"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          )}
        </div>
      </div>
      <Statement />
    </section>
  );
}
const controls = [
  [
    FileSearch,
    "Review without uploading",
    "Try the fictional agreement before using your own files. Each finding links back to a highlighted passage.",
    "Check a clause",
    "/#review",
  ],
  [
    FileDown,
    "Keep exports local",
    "Your browser creates Word and calendar files. Choose where to store the downloaded copies.",
    "Explore exports",
    "/integrations?tool=4",
  ],
  [
    Eye,
    "Check external drafts",
    "Gmail, Outlook and Google Calendar receive draft text through a URL. Remove confidential details first, including anything you would not want in browser history.",
    "See data handling",
    "/security",
  ],
  [
    SlidersHorizontal,
    "Choose your analytics settings",
    "Optional analytics start after you accept. You can change your preference in this browser at any time.",
    "Manage preferences",
    "/cookie-policy",
  ],
] as const;
export function TrustPanel() {
  return (
    <>
      <section id="security" className="night-panel">
        <h2>
          How your information
          <br />
          is handled
        </h2>
        <p>See what stays on your device and what goes to another app.</p>
        <div className="assurances">
          {controls.map(([Icon, title, body, action, url], i) => (
            <motion.a
              key={title}
              href={url}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: (i % 2) * 0.1 }}
            >
              <Icon size={28} strokeWidth={1.4} />
              <h3>{title}</h3>
              <p>{body}</p>
              <span>
                {action}
                <ArrowUpRight size={15} />
              </span>
            </motion.a>
          ))}
        </div>
        <div className="rule-label">Explore the controls</div>
        <TrustBand />
      </section>
      <div className="app-proof">
        <div className="rule-label">Works with</div>
        <AppRibbon />
      </div>
    </>
  );
}
