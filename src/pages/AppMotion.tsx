import React, { useRef, useState, useEffect } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useTransform,
  useMotionValueEvent,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import { ArrowRight, ArrowUp, Plus, Mic } from "lucide-react";
import { Mark, Stack, tools } from "../components/AppMarks";
import "./app-motion.css";
const prompt =
  "Review the notice period, draft a follow-up email and prepare a meeting for Thursday.";
const destinations = [0, 1, 4, 2, 3];
const tasks = ["Prepare an email in", "Review a draft in", "Plan a meeting in"];
function FloatMark({
  p,
  id,
  i,
}: {
  p: MotionValue<number>;
  id: number;
  i: number;
}) {
  const offset = 0.017 * i;
  const z = useTransform(p, [0.09 + offset, 0.31 + offset], [0, 1]);
  const opacity = useTransform(z, [0, 0.45, 1], [1, 0.95, 0]);
  return (
    <motion.a
      className={"fly fly" + i}
      aria-label={tools[id] || "Legal Advisories"}
      href={id === 6 ? "/#demo" : "/integrations?tool=" + id}
      style={{ "--z": z, "--entry": 1, opacity } as any}
    >
      <span>
        {id === 6 ? (
          <img src="/favicon.svg?v=original" alt="" />
        ) : (
          <Mark id={id} />
        )}
      </span>
    </motion.a>
  );
}
function Prompt() {
  const [count, write] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    function type(now: number) {
      const n = Math.min(prompt.length, Math.floor((now - start) / 26));
      write(n);
      if (n < prompt.length) frame = requestAnimationFrame(type);
    }
    frame = requestAnimationFrame(type);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="app-prompt">
      <div>
        {prompt.slice(0, count)}
        <i />
      </div>
      <span>
        <Plus /> Sample agreement <Mic />
        <ArrowUp />
      </span>
    </div>
  );
}
export function AppMotion() {
  const el = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: el,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    restDelta: 0.0002,
  });
  const p = useTransform(smooth, (x) => (reduced ? 0 : x));
  const first = useTransform(p, [0.28, 0.39], [1, 0]),
    out = useTransform(p, [0.28, 0.39], [0, -40]);
  const middle = useTransform(p, [0.37, 0.46, 0.755, 0.845], [0, 1, 1, 0]);
  const lift = useTransform(p, [0.37, 0.46, 0.755, 0.845], [35, 0, 0, -32]);
  const last = useTransform(p, [0.825, 0.92], [0, 1]),
    into = useTransform(p, [0.825, 0.92], [36, 0]);
  const [phase, change] = useState(0),
    [beat, advance] = useState(0);
  const phaseRef = useRef(0);
  useMotionValueEvent(p, "change", (x) => {
    const next = x < 0.38 ? 0 : x < 0.83 ? 1 : 2;
    if (next !== phaseRef.current) {
      phaseRef.current = next;
      change(next);
    }
  });
  useEffect(() => {
    if (phase !== 1) {
      advance(0);
      return;
    }
    const timer = setInterval(() => advance((t) => (t + 1) % 5), 2300);
    return () => clearInterval(timer);
  }, [phase]);
  const id = destinations[beat];
  return (
    <section
      ref={el}
      className="app-journey"
      id="apps"
      aria-label="App integrations"
    >
      <div className="app-scene">
        <motion.div
          className="fly-field"
          inert={phase !== 0}
          style={{ opacity: first }}
        >
          {[0, 4, 2, 1, 3, 6].map((n, i) => (
            <FloatMark key={n} p={p} id={n} i={i} />
          ))}
        </motion.div>
        <motion.div
          className="app-copy"
          inert={phase !== 0}
          style={{ opacity: first, y: out }}
        >
          <h2>
            Legal Advisories
            <br />
            works with the apps
            <br />
            you already use.
          </h2>
          <p>
            Draft in Word, prepare an email or plan a meeting. Review everything
            before you send or save.
          </p>
          <a className="app-go" href="/integrations">
            Explore integrations <ArrowRight size={16} />
          </a>
        </motion.div>
        <motion.div
          className="app-example"
          inert={phase !== 1}
          style={{ opacity: middle, y: lift }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              <h2>{tasks[id < 2 ? 0 : id === 4 ? 1 : 2]}</h2>
              <a className="badge-slot" href={"/integrations?tool=" + id}>
                <span>
                  <Mark id={id} />
                  {tools[id]}
                </span>
              </a>
            </motion.div>
          </AnimatePresence>
          {phase === 1 ? (
            <Prompt />
          ) : (
            <div className="app-prompt" aria-hidden>
              <div />
              <span>
                <Plus />
              </span>
            </div>
          )}
        </motion.div>
        <motion.div
          className="app-finish"
          inert={phase !== 2}
          style={{ opacity: last, y: into }}
        >
          <h2>
            One workspace.
            <br />
            Five familiar apps.
          </h2>
          <a href="/integrations">
            <Stack ids={destinations} />
            Explore all five <ArrowRight size={16} />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
