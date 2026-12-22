import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  FileSearch,
  BookOpenCheck,
  MessagesSquare,
  Layers,
  ScanLine,
  FileOutput,
  ShieldCheck,
  FolderLock,
  Eye,
  Building2,
  Blocks,
  Users,
  ClipboardList,
  CalendarDays,
  Mail,
  ChevronRight,
} from "lucide-react";
import { Mark, Stack } from "../components/AppMarks";
import { motion, useReducedMotion } from "motion/react";
type Props = {
  page: string;
  title: string;
  lead: string;
  parts: [string, string][];
};
const directories: Record<
  string,
  {
    heading: string;
    category: string;
    tags: string[];
    links: string[];
    labels: string[];
  }
> = {
  alternatives: {
    heading: "Ways to review an agreement",
    category: "Choose by task",
    tags: ["Single document", "Multiple agreements", "Complex issues"],
    links: ["/blog/review-a-contract", "/#review", "/blog/review-meetings"],
    labels: ["Read the guide", "See an example", "Plan a review"],
  },
  compare: {
    heading: "Compare your tools",
    category: "Side by side",
    tags: ["Documents", "Scheduling", "Email"],
    links: [
      "/integrations?tool=4",
      "/integrations?tool=2",
      "/integrations?tool=0",
    ],
    labels: ["Try Word", "Prepare an event", "Draft an email"],
  },
  best: {
    heading: "Choosing legal software",
    category: "Evaluation guides",
    tags: ["Test materials", "Accuracy", "Compatibility"],
    links: ["/#review", "/blog/check-a-citation", "/integrations"],
    labels: ["Open a sample", "Check a citation", "Try an export"],
  },
};
const paths: Record<string, string[]> = {
  security: ["/#review", "/data-processing", "/integrations?tool=4"],
  workflows: ["/#review", "/blog/review-a-contract", "/integrations"],
  about: ["/workflows", "/blog/check-a-citation"],
  partners: ["/contact?topic=firm", "/contact?topic=integration"],
  "affiliate-program": ["/contact?topic=referral", "/contact?topic=referral"],
};
const headlines: Record<string, string> = {
  workflows: "From a contract to a clear next step.",
  security: "Your documents.\nYour decisions.",
  about: "A closer look at Legal Advisories.",
  partners: "Work with Legal Advisories.",
  "affiliate-program": "Refer a legal team.",
};
const lines: Record<string, string> = {
  workflows: "How the review works",
  security: "What happens to your data",
  partners: "Ways to work together",
  about: "How we approach legal work",
  "affiliate-program": "Before you refer someone",
};
function Directory({ page, lead, parts }: Props) {
  const info = directories[page];
  const [selected, choose] = useState(0);
  const icons =
    page === "best"
      ? [FileSearch, BookOpenCheck, FileOutput]
      : [ScanLine, Layers, MessagesSquare];
  return (
    <div className="directory">
      <div className="page-title">
        <h1>{info.heading}</h1>
        <p>{lead}</p>
      </div>
      <div className="shelf-label">
        {info.category} <span>{parts.length}</span>
      </div>
      <div className="shelf">
        {parts.map(([heading], i) => {
          const Icon = icons[i];
          return (
            <button
              key={heading}
              aria-expanded={selected === i}
              aria-controls="comparison-detail"
              onClick={() => {
                choose(i);
                if (innerWidth < 750)
                  document
                    .getElementById("comparison-detail")
                    ?.scrollIntoView({ block: "nearest" });
              }}
            >
              <span>{info.tags[i]}</span>
              <ArrowUpRight size={18} />
              <div>
                {page === "compare" ? (
                  <Stack
                    ids={
                      [
                        [4, 5],
                        [2, 3],
                        [0, 1],
                      ][i]
                    }
                  />
                ) : (
                  <Icon size={40} strokeWidth={1.3} />
                )}
              </div>
              <h2>{heading}</h2>
            </button>
          );
        })}
      </div>
      <div className="decision" id="comparison-detail" aria-live="polite">
        <div key={selected}>
          <h3>{parts[selected][0]}</h3>
          <p>{parts[selected][1]}</p>
          <a href={info.links[selected]}>
            {info.labels[selected]} <ArrowRight size={16} />
          </a>
        </div>
      </div>
      <div className="shelf-label">Related guides</div>
      {Object.entries(directories)
        .filter(([k]) => k !== page)
        .map(([k, v]) => (
          <a className="related-row" key={k} href={"/" + k}>
            {v.heading}
            <ChevronRight size={18} />
          </a>
        ))}
    </div>
  );
}
function Updates({ parts, lead, title }: Props) {
  const [filter, set] = useState("All");
  const tags = ["New", "Improved", "Fixed"];
  return (
    <div className="directory updates">
      <div className="page-title">
        <h1>{title}</h1>
        <p>{lead}</p>
      </div>
      <div className="categories">
        {["All", ...tags].map((x) => (
          <button key={x} aria-pressed={filter === x} onClick={() => set(x)}>
            {x}
          </button>
        ))}
      </div>
      {parts.map(([h, p], i) =>
        filter === "All" || filter === tags[i] ? (
          <div className="update-row" key={h}>
            <span>{tags[i]}</span>
            <div>
              <h2>{h}</h2>
              <p>{p}</p>
              <a href={["/blog", "/integrations", "/cookie-policy"][i]}>
                Explore update <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        ) : null,
      )}
    </div>
  );
}
export function Collection(props: Props) {
  const { page, title, lead, parts } = props;
  const reduced = useReducedMotion();
  if (directories[page]) return <Directory {...props} />;
  if (page === "changelog") return <Updates {...props} />;
  const dark = page === "security" || page === "workflows";
  const icons =
    page === "security"
      ? [ShieldCheck, Eye, FolderLock]
      : page === "workflows"
        ? [FileSearch, MessagesSquare, FileOutput]
        : page === "partners"
          ? [Building2, Blocks]
          : page === "about"
            ? [Users, BookOpenCheck]
            : [Mail, ClipboardList];
  return (
    <div
      className={
        "feature-story " + (dark ? "ink" : "light-story") + " story-" + page
      }
    >
      <div className="story-top">
        <div className="page-title">
          <span>
            {page === "affiliate-program" ? "Affiliate program" : title}
          </span>
          <h1>{headlines[page]}</h1>
          <p>{lead}</p>
          {!dark && (
            <a
              className="ink-link"
              href={
                page === "about"
                  ? "/#demo"
                  : page === "partners"
                    ? "/contact?topic=firm"
                    : "/contact?topic=referral"
              }
            >
              {page === "about"
                ? "Explore the product"
                : page === "partners"
                  ? "Discuss a partnership"
                  : "Register interest"}{" "}
              <ArrowUpRight size={16} />
            </a>
          )}
        </div>
        {page === "workflows" && (
          <div className="workflow-line" aria-hidden>
            <FileSearch />
            <i />
            <img width="44" src="/favicon.svg?v=original" alt="" />
            <i />
            <FileOutput />
          </div>
        )}
      </div>
      <div className="story-body">
        <h2>{lines[page]}</h2>
        <div className="story-parts">
          {parts.map(([h, p], i) => {
            const Icon = icons[i];
            return (
              <motion.a
                href={paths[page][i]}
                key={h}
                initial={reduced ? false : { opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.66,
                  delay: i * 0.08,
                  ease: [0.22, 0.72, 0.2, 1],
                }}
              >
                <Icon size={30} strokeWidth={1.3} />
                <h3>{h}</h3>
                <p>{p}</p>
                <ArrowUpRight size={19} />
              </motion.a>
            );
          })}
        </div>
        {page === "security" && (
          <div className="story-links">
            <a href="/privacy-policy">Privacy policy</a>
            <a href="/cookie-policy">Cookie preferences</a>
            <a href="/status">Service status</a>
          </div>
        )}
      </div>
    </div>
  );
}
export function IntegrationHead() {
  return (
    <div className="integration-head">
      <div className="orbit-marks" aria-hidden>
        {[0, 1, 2, 3, 4].map((n) => (
          <span key={n}>
            <Mark id={n} />
          </span>
        ))}
      </div>
      <span>Integrations</span>
      <h1>Bring your drafts into the apps you already use.</h1>
      <p>
        Prepare a document, email or meeting invitation. Review it in your
        chosen app before sending or saving.
      </p>
      <a href="#tools">
        Choose an app <ArrowRight size={16} />
      </a>
    </div>
  );
}
