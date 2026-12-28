import { Collection } from "./Collections";
import React, { useEffect, useState } from "react";
import { ArrowUpRight, Files, CalendarDays, BookOpen } from "lucide-react";
type Entry = [string, string, ...[string, string][]];
const articles: Record<string, Entry> = {
  "blog/review-a-contract": [
    "How to check a contract summary",
    "A short summary can hide a long list of exceptions. Start with one obligation and work back to its source.",
    [
      "Identify the trigger",
      "For a payment term, ask which event starts the clock. “Within 15 days of approval” leaves out the time between delivery and approval. Record both dates separately.",
    ],
    [
      "Trace the exception",
      "Search for references to the clause number and its defined terms. Check schedules, amendments and any order of precedence before treating one excerpt as complete.",
    ],
    [
      "Write a question",
      "Replace a vague note such as “payment issue” with a question the other side can answer. For example, how many days does the client have to dispute an invoice?",
    ],
  ],
  "blog/check-a-citation": [
    "How to verify a citation",
    "Treat a generated citation as a lead until someone checks the original judgment.",
    [
      "Find the original",
      "Record the parties, court, date and case number. Locate the judgment through the issuing court or an authorised research service. Flag missing or inconsistent details.",
    ],
    [
      "Read in context",
      "Read the paragraphs before and after the cited passage. Distinguish counsel’s argument from the court’s own conclusion. Check whether later decisions changed the position.",
    ],
    [
      "Leave a trail",
      "Keep the source link, pinpoint reference, date checked and the name of the reviewer with your note. Leave unverified items clearly marked.",
    ],
  ],
  "blog/review-meetings": [
    "A better contract review meeting",
    "Give each open point an owner and a decision before scheduling another call.",
    [
      "Prepare the agenda",
      "Select three unresolved clauses. For each one, write the current language, the business impact and the question that needs a decision.",
    ],
    [
      "Choose the invitation details",
      "Use a neutral meeting title. Put sensitive material only in an approved workspace. Check the time zone and attendees before saving the event.",
    ],
    [
      "Close the loop",
      "Record agreed edits and assign follow-up dates. Compare the next draft against that list before marking any issue resolved.",
    ],
  ],
};
const content: Record<string, Entry> = {
  blog: [
    "Blog",
    "Practical guides for legal teams with their lawyer. Explore contract reviews, research checks and the everyday work of running a matter.",
  ],
  workflows: [
    "Legal workflows",
    "Follow one agreement from the first read to a review meeting.",
    [
      "Read the clause",
      "Open the sample agreement and choose Termination, Payment or Ownership. Compare the finding with the highlighted source.",
    ],
    [
      "Prepare a question",
      "Record what is missing, who should decide and what a revised clause would need to cover.",
    ],
    [
      "Share a draft",
      "Use Integrations to prepare a Word file or a calendar invitation. Review it before sending.",
    ],
  ],
  security: [
    "Security",
    "Know where your information goes before bringing a client matter into the workspace.",
    [
      "Sample review",
      "The public demonstration uses a fictional contract. You can explore it without uploading documents.",
    ],
    [
      "External apps",
      "Email and calendar links put draft text in the destination URL. It can appear in browser history. Keep sensitive details out of these links.",
    ],
    [
      "Local exports",
      "Word and calendar files are created by your browser. Store the downloaded files in an approved location. Clipboard contents may sync across devices.",
    ],
  ],
  changelog: [
    "Changelog",
    "Recent updates to Legal Advisories.",
    [
      "Navigation",
      "Explore the product, company and legal resources from the new side menu.",
    ],
    [
      "Integrations",
      "Prepare email drafts, calendar events and Word documents from the workspace.",
    ],
    [
      "Workspace",
      "The integration dialog keeps your current page open. Cookie preferences now persist after a reload.",
    ],
  ],
  status: [
    "Service status",
    "Check whether this instance of Legal Advisories is responding.",
  ],
  alternatives: [
    "Alternatives",
    "Choose a starting point based on what you need to finish.",
    [
      "Read one clause",
      "For a short document, use the search function in your existing reader and check every occurrence of the relevant defined term.",
    ],
    [
      "Organise repeated reviews",
      "For a series of agreements, keep a table with one row per clause and a link to the source. Use the sample review to try this approach.",
    ],
    [
      "Resolve a disputed interpretation",
      "Give the original text and the competing readings to a qualified professional.",
    ],
  ],
  compare: [
    "Comparisons",
    "Choose the right handoff for each task.",
    [
      "Word or clipboard",
      "Download a Word document for an editable file with a title and paragraphs. Choose Clipboard for plain text you can paste into an existing draft.",
    ],
    [
      "Google Calendar or Apple Calendar",
      "Google Calendar opens an event in a browser tab. Apple Calendar downloads an ICS file that you import yourself. Both start with a 30-minute event.",
    ],
    [
      "Gmail or Outlook",
      "Each opens a draft in the selected provider. Review the account, add recipients and send only when ready.",
    ],
  ],
  best: [
    "Software guides",
    "A short checklist for testing software with your team.",
    [
      "Start with one sample",
      "Use the same fictional agreement in every trial. Include one cross-reference and one missing deadline.",
    ],
    [
      "Measure review effort",
      "Count corrected facts, missed issues and minutes spent checking the output. Repeat with a second reviewer.",
    ],
    [
      "Check the handoff",
      "Export a draft and reopen it in your usual editor. Verify numbering, names, dates and the location of saved copies.",
    ],
  ],
  about: [
    "About",
    "Legal Advisories is a workspace for legal research, document review and drafting.",
    [
      "For legal teams",
      "Review an agreement, organise questions and prepare a draft for a colleague. The sample shows how to check one finding against the underlying text.",
    ],
    [
      "Human review",
      "A draft can miss context. Confirm facts and authorities before relying on a draft.",
    ],
  ],
  partners: [
    "Partners",
    "Interested in working with Legal Advisories?",
    [
      "For firms",
      "Tell us which part of your review process you would like to explore. Use a fictional example and leave out client details.",
    ],
    [
      "For software teams",
      "Describe the application, the direction of the data transfer and the approval step your users need.",
    ],
  ],
  "affiliate-program": [
    "Earn with referrals",
    "The referral program is not open for enrolment. You can contact us to express interest.",
    [
      "Register interest",
      "Use the contact form to register referral interest. Do not include client names or confidential information.",
    ],
    [
      "Program terms",
      "There are no published commission rates or payout commitments. An enquiry does not enrol you or create a payment agreement.",
    ],
  ],
  "data-processing": [
    "Data processing",
    "Before sharing files, check how each operation handles your text. This overview is not a data processing agreement.",
    [
      "Browser downloads",
      "The Word and calendar export controls create files in your browser. Your device’s backup and sync settings may affect where copies are stored.",
    ],
    [
      "Third-party drafts",
      "Gmail, Outlook and Google Calendar links include draft text in the URL. Review all text before opening the provider. Avoid including confidential information.",
    ],
    [
      "Check permissions",
      "Confirm what may be uploaded and remove information that is unnecessary for the task.",
    ],
    [
      "Request documentation",
      "Contact the team for details about retention, processing locations and any contractual documentation required by your organisation.",
    ],
  ],
  "cookie-policy": [
    "Cookie preferences",
    "The workspace asks whether you want to enable optional analytics.",
    [
      "Your choice",
      "Accepting enables Firebase Analytics. Declining keeps it off. The preference is stored in this browser under cookie_consent.",
    ],
    [
      "Change your choice",
      "Use the controls below to update the preference. This page will reload to apply it. Changing the setting does not erase previously collected data.",
    ],
  ],
  ...articles,
};
// Short policy URLs people type or share (/dpa, /cookies) must open the same
// public pages as /data-processing and /cookie-policy, for signed-in users
// too. Without these aliases the unknown path fell back to the last saved
// workspace page, so signed-in users landed on the dashboard instead.
const resourceAliases: Record<string, string> = {
  dpa: "data-processing",
  "data-processing-agreement": "data-processing",
  cookies: "cookie-policy",
  cookie: "cookie-policy",
};
const rawResourceKey = location.pathname
  .replace(/^\/+|\/+$/g, "")
  .toLowerCase();
export const resourceKey = resourceAliases[rawResourceKey] || rawResourceKey;
export const resource = Object.hasOwn(content, resourceKey)
  ? content[resourceKey]
  : null;
function Status() {
  const [result, set] = useState("Checking…");
  async function check() {
    set("Checking…");
    try {
      const r = await fetch("/api/health", {
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (!r.ok || (await r.json()).status !== "ok") throw Error();
      set("Application server responding · " + new Date().toLocaleTimeString());
    } catch {
      set("Unable to reach the application server");
    }
  }
  useEffect(() => {
    check();
  }, []);
  return (
    <div>
      <h2
        className="health-check"
        role="status"
        data-up={result.startsWith("Application")}
      >
        {result}
      </h2>
      <p>
        This checks the application server only. Sign-in, lawyer service and external
        providers are not monitored here.
      </p>
      <button onClick={check}>Check again</button>
    </div>
  );
}
export function ResourcePage() {
  const [filter, choose] = useState("All");
  if (!resource) return null;
  const [title, lead, ...parts] = resource;
  if (
    [
      "workflows",
      "security",
      "changelog",
      "alternatives",
      "compare",
      "best",
      "about",
      "partners",
      "affiliate-program",
    ].includes(resourceKey)
  )
    return (
      <Collection page={resourceKey} title={title} lead={lead} parts={parts} />
    );
  const blog = resourceKey === "blog",
    post = resourceKey.startsWith("blog/");
  const contact = ["partners", "affiliate-program", "data-processing"].includes(
    resourceKey,
  );
  return (
    <div className={"resource view-" + (post ? "article" : resourceKey)}>
      <div className="crumb">
        <a href="/">Home</a> /{" "}
        {post && (
          <>
            <a href="/blog">Blog</a> /{" "}
          </>
        )}
        {title}
      </div>
      <div className="editorial">
        <h1>{title}</h1>
        <p>{lead}</p>
      </div>
      {blog ? (
        <>
          <div className="categories">
            {["All", "How To", "Insights", "Business"].map((x) => (
              <button
                key={x}
                aria-pressed={filter === x}
                onClick={() => choose(x)}
              >
                {x}
              </button>
            ))}
          </div>
          <div className="stories">
            {Object.entries(articles).map(([key, [heading, intro]], i) => {
              const tag = ["How To", "Insights", "Business"][i],
                Icon = [Files, BookOpen, CalendarDays][i];
              return filter === "All" || filter === tag ? (
                <a key={key} href={"/" + key}>
                  <div className={"art art" + i}>
                    <span>{tag}</span>
                    <Icon size={60} strokeWidth={1} />
                  </div>
                  <h3>{heading}</h3>
                  <p>{intro}</p>
                </a>
              ) : null;
            })}
          </div>
        </>
      ) : (
        <div className="reading">
          {parts.map(([h, p]) => (
            <div key={h}>
              <h2>{h}</h2>
              <p>{p}</p>
            </div>
          ))}
          {resourceKey === "status" && <Status />}
          {resourceKey === "cookie-policy" && (
            <div>
              <p>
                Current choice ·{" "}
                {(
                  { true: "Accepted", false: "Declined" } as Record<
                    string,
                    string
                  >
                )[localStorage.getItem("cookie_consent") || ""] || "Not set"}
              </p>
              {["Accept", "Decline"].map((label) => (
                <button
                  key={label}
                  onClick={() => {
                    localStorage.setItem(
                      "cookie_consent",
                      String(label === "Accept"),
                    );
                    location.reload();
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <a
            href={
              contact
                ? "/contact"
                : post
                  ? "/blog"
                  : resourceKey === "compare"
                    ? "/integrations"
                    : "/#review"
            }
          >
            {contact
              ? "Contact us"
              : post
                ? "All articles"
                : resourceKey === "compare"
                  ? "Explore integrations"
                  : "View sample review"}{" "}
            <ArrowUpRight size={16} />
          </a>
        </div>
      )}
    </div>
  );
}
