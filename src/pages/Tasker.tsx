import { AnswerText } from "../components/AnswerText";
import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  FileText,
  Layers,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import {
  deskCall as api,
  FeedbackButtons,
} from "../components/FeedbackButtons";
import { auth } from "../lib/auth";
import { exportToWord } from "../lib/exportUtils";
import { redact } from "../lib/documentTools";
import "./tasker.css";

const active = (j: any) => ["queued", "running"].includes(j.state);
import { batches, maxFiles, maxChars } from "../lib/reviewPlan";
const templates = {
  "Contract review":
    "Classify the contract and assess liability, confidentiality, dates and termination against firm guidelines. Quote the original, propose replacements and explain each change.",
  "Research memo":
    "Use only supplied authorities. Identify jurisdiction, legislation, courts, dates, supporting quotes, contrary authorities and unresolved questions. Mark all unchecked propositions.",
  "Judgment summary":
    "Summarize the court, decision date, issues, facts, holding, reasoning and relief with exact quotes. Separate party submissions from findings.",
  "Monthly billing":
    "Group recorded entries by month, matter and fee earner. Show dates, descriptions, time and subtotals. Flag duplicates or missing rates. Never estimate missing time.",
  "Due diligence":
    "Review all sources. Prepare a risk register by severity, list outstanding requests and draft an email to the supervising partner.",
  Redline:
    "Compare the source versions. For each material change show original language, proposed replacement and reasoning.",
  Chronology:
    "Build a dated chronology with actors, supporting quotes, disputed facts and evidence gaps.",
  "Hearing brief":
    "Prepare issues, arguments for both sides, key evidence, questions and preparation tasks.",
  Obligations:
    "Extract the parties, triggers, amounts and deadlines. Flag dates requiring confirmation.",
  "Client update":
    "Draft a plain-language update and list the points requiring partner approval separately.",
};
const time = (n: number) => new Date(n).toLocaleString();
let pending: { client: string; id: string } | null = null;
export function TaskBell({ open }: { open: () => void }) {
  const [message, set] = useState("");
  const target = React.useRef<{ client: string; id: string } | null>(null);
  useEffect(() => {
    let alive = true;
    const running = new Map<string, string>();
    const added = (e: Event) => {
      const { client, id } = (e as CustomEvent).detail;
      running.set(id, client);
    };
    const timer = setInterval(async () => {
      for (const client of new Set(running.values()))
        try {
          const { history } = await api("jobs", { client });
          for (const j of history)
            if (running.has(j.id) && !active(j)) {
              running.delete(j.id);
              if (alive) {
                target.current = { client, id: j.id };
                set(
                  j.state === "review"
                    ? "Draft ready for review"
                    : "Assignment " + j.state,
                );
                window.dispatchEvent(new Event("credits"));
              }
            }
        } catch {}
    }, 5000);
    window.addEventListener("queued-job", added);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("queued-job", added);
    };
  }, []);
  return message ? (
    <aside role="status" className="task-bell">
      <button
        onClick={() => {
          set("");
          pending = target.current;
          open();
          window.dispatchEvent(new Event("go-to-job"));
        }}
      >
        {message} →
      </button>
      <button aria-label="Dismiss" onClick={() => set("")}>
        <X size={15} />
      </button>
    </aside>
  ) : null;
}
export function Tasker({ go }: { go: (s: string) => void }) {
  const [inbox, displayInbox] = useState<any[] | null>(null);
  const [list, set] = useState<any>({ clients: [], docs: [] }),
    [client, pick] = useState(""),
    [error, warn] = useState(""),
    [loading, load] = useState(true);
  const reload = async () => {
    try {
      const result = await api("list");
      set(result);
      pick((old) =>
        result.clients.some((x: any) => x.id === pending?.client)
          ? pending!.client
          : result.clients.some((c: any) => c.id === old)
            ? old
            : result.clients[0]?.id || "",
      );
      warn("");
    } catch (e: any) {
      warn(e.message);
    } finally {
      load(false);
    }
  };
  useEffect(() => {
    const update = () => {
      void reload();
    };
    update();
    window.addEventListener("go-to-job", update);
    return () => window.removeEventListener("go-to-job", update);
  }, []);
  return (
    <section className="tasker">
      <header>
        <div>
          <small>LEGAL ADVISORIES / WORKFLOWS</small>
          <h1>Assignments</h1>
        </div>
        {client && (
          <select
            aria-label="Client"
            value={client}
            onChange={(e) => pick(e.target.value)}
          >
            {list.clients.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.role}
              </option>
            ))}
          </select>
        )}
        <button
          aria-expanded={!!inbox}
          onClick={async () => {
            if (inbox) {
              displayInbox(null);
              return;
            }
            try {
              displayInbox((await api("inbox")).items);
            } catch {
              warn("Could not load assignment updates. Try again.");
            }
          }}
        >
          Notifications
        </button>
        <button onClick={() => go("desk")}>
          Document desk <ArrowUpRight size={15} />
        </button>
      </header>
      {inbox && (
        <section className="task-card">
          <h2>Assignment updates</h2>
          {!inbox.length && <p>No updates for your account.</p>}
          {inbox.map((item) => (
            <div key={item.id}>
              <button
                onClick={() => {
                  pending = { client: item.client, id: item.id };
                  pick(item.client);
                  displayInbox(null);
                  window.dispatchEvent(new Event("go-to-job"));
                }}
              >
                {item.priority
                  ? "● Review requested · "
                  : item.state === "failed"
                    ? "Attention · "
                    : ""}
                {item.matter} · {item.stage} · {time(item.created)}
              </button>
            </div>
          ))}
        </section>
      )}
      {error && (
        <p role="alert">
          {error} <button onClick={reload}>Retry</button>
        </p>
      )}
      {loading ? (
        <p>Opening workspace…</p>
      ) : !client && !error ? (
        <section className="task-card">
          <Layers />
          <h2>Start with a client</h2>
          <p>
            Client members can see these assignments. Create a client here or
            manage access in Document desk.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api("create", {
                  name: new FormData(e.currentTarget).get("name"),
                });
                await reload();
              } catch (e: any) {
                warn(e.message);
              }
            }}
          >
            <input
              required
              name="name"
              placeholder="Client name"
              maxLength={120}
            />
            <button className="primary">
              <Plus size={16} />
              Create client
            </button>
          </form>
        </section>
      ) : (
        client && (
          <Board
            key={client}
            client={client}
            docs={list.docs.filter((d: any) => d.client === client)}
            reload={reload}
          />
        )
      )}
    </section>
  );
}
function Board({
  client,
  docs,
  reload,
}: {
  client: string;
  docs: any[];
  reload: () => Promise<void>;
}) {
  const [filter, filterMatter] = useState("");
  const [data, set] = useState<any>(),
    [job, view] = useState<any>(),
    [tab, show] = useState("New assignment");
  const [refs, choose] = useState<string[]>([]),
    [task, write] = useState(templates["Due diligence"]),
    [matter, name] = useState(""),
    [q, search] = useState("");
  const [mask, hide] = useState(false),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [usage, days] = useState<any[]>([]);
  const call = (action: string, body = {}) => api(action, { client, ...body });
  const refresh = async () => set(await call("jobs"));
  async function run(fn: () => Promise<any>) {
    if (busy) return;
    lock(true);
    warn("");
    try {
      await fn();
      await refresh();
    } catch (e: any) {
      warn(e.message);
      if (e.message === "Client access denied") {
        view(null);
        set(undefined);
        await reload();
      }
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    let alive = true;
    const sync = async () => {
      try {
        const result = await call("jobs");
        if (alive) set(result);
      } catch (e: any) {
        if (alive) {
          warn(e.message);
          set(undefined);
          view(null);
        }
      }
    };
    void sync();
    const timer = setInterval(sync, 10000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [client]);
  useEffect(() => {
    const jump = () => {
      if (pending?.client === client && data) {
        const { id } = pending;
        pending = null;
        show("Activity");
        void run(async () => view((await call("job", { id })).job));
      }
    };
    jump();
    window.addEventListener("go-to-job", jump);
    return () => window.removeEventListener("go-to-job", jump);
  }, [data, client]);
  if (!data)
    return <p role="status">{error || "Checking client permissions…"}</p>;
  const { metrics: m, policy, history, role, uid } = data;
  const edit = ["editor", "owner"].includes(role);
  const selected = docs.filter((d) => refs.includes(d.id));
  const matching = docs.filter((d) =>
    (d.title + " " + d.body).toLowerCase().includes(q.toLowerCase()),
  );
  const count = batches(
    selected.map((d) => ({ text: mask ? redact(d.body, "") : d.body })),
  ).length;
  const size = selected.reduce((n, d) => n + d.body.length, 0);
  const tabs = [
    "New assignment",
    "Activity",
    "Productivity",
    "Guidelines",
    "Credits",
  ];
  const select = (t: string) => {
    view(null);
    show(t);
    warn("");
    if (t === "Credits")
      void run(async () => days((await api("myUsage")).days));
  };
  async function upload(files: File[]) {
    if (files.length > maxFiles) throw Error("Choose up to 200 files.");
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw Error("Sign in again.");
    try {
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024)
          throw Error("Limit each document to 10 MB.");
        const body = new FormData();
        body.append("file", file);
        const r = await fetch("/api/extract", {
          method: "POST",
          body,
          headers: { Authorization: "Bearer " + token },
        });
        if (!r.ok)
          throw Error(
            "Could not extract " + file.name + ". Check file type and length.",
          );
        const { text } = await r.json();
        const { id } = await call("save", {
          title: file.name.slice(0, 120),
          body: text,
          v: 0,
        });
        choose((old) => [...old, id]);
      }
    } finally {
      await reload();
    }
  }
  return (
    <>
      <nav>
        {tabs.map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
            {t}
            {t === "Activity" && history.length > 0
              ? " · " + history.length
              : ""}
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      {busy && <small role="status">Updating workspace…</small>}
      {tab === "New assignment" && (
        <div className="task-columns">
          <section className="task-card">
            <h2>What needs to be done?</h2>
            <input
              aria-label="Matter"
              placeholder="Matter name or reference"
              value={matter}
              maxLength={150}
              onChange={(e) => name(e.target.value)}
            />
            <div className="task-presets">
              {Object.entries(templates).map(([key, t]) => (
                <button
                  key={key}
                  aria-pressed={task === t}
                  onClick={() => write(t)}
                >
                  {key}
                </button>
              ))}
            </div>
            <textarea
              aria-label="Instructions"
              rows={6}
              maxLength={3000}
              value={task}
              onChange={(e) => write(e.target.value)}
            />
            <label>
              <input
                type="checkbox"
                checked={mask}
                onChange={(e) => hide(e.target.checked)}
              />{" "}
              Mask common emails, phone numbers and PANs in source text
            </label>
            <p>
              Check for missed identifiers. Instructions and guidelines go to
              OpenAI unchanged. Originals remain in the client workspace.
            </p>
            <div className="task-summary">
              <strong>1 credit on success</strong> ·{" "}
              {count > 1 ? count + 1 : count} planned AI requests
              <small>
                {data.credits} personal credits left · {data.used}/{policy.cap}{" "}
                client tasks today
              </small>
            </div>
            {!data.ready && (
              <p role="alert">Check OpenAI and administrator settings.</p>
            )}
            {!edit && <p>Only owners and editors can assign work.</p>}
            <button
              className="primary"
              disabled={
                !edit ||
                !data.ready ||
                busy ||
                !selected.length ||
                selected.length > maxFiles ||
                size > maxChars ||
                !matter.trim() ||
                !task.trim() ||
                !data.credits ||
                data.used >= policy.cap
              }
              onClick={() =>
                run(async () => {
                  if (
                    !confirm(
                      "Send the selected text, instructions and firm and client guidelines to OpenAI for a draft? API charges apply, including on cancellation. No email will be sent.",
                    )
                  )
                    return;
                  const { id } = await call("assign", {
                    matter,
                    task,
                    masked: mask,
                    refs: selected.map(({ id, v }) => ({ id, v })),
                    confirmed: true,
                  });
                  window.dispatchEvent(
                    new CustomEvent("queued-job", { detail: { client, id } }),
                  );
                  show("Activity");
                })
              }
            >
              Assign for review <ArrowUpRight size={16} />
            </button>
          </section>
          <section className="task-card">
            <h2>Source documents</h2>
            <small>
              {selected.length}/200 selected · {size.toLocaleString()}/450,000
              characters
            </small>
            {edit && (
              <label className="task-upload">
                <Upload size={17} />
                Import to client desk
                <input
                  type="file"
                  multiple
                  disabled={busy}
                  accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    e.target.value = "";
                    void run(() => upload(files));
                  }}
                />
              </label>
            )}
            <p>
              Imports save extracted text for everyone with access to this
              selection. Check OCR before assigning.
            </p>
            <label>
              <Search size={16} />
              <input
                type="search"
                placeholder="Search titles and text"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <button
              disabled={!matching.length || matching.length > maxFiles}
              onClick={() => choose(matching.map((d) => d.id))}
            >
              Select matching ({matching.length})
            </button>
            <button disabled={!refs.length} onClick={() => choose([])}>
              Clear selection
            </button>
            {matching.map((d) => (
              <div className="task-source" key={d.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={refs.includes(d.id)}
                    onChange={(e) =>
                      choose(
                        e.target.checked
                          ? [...refs, d.id]
                          : refs.filter((x) => x !== d.id),
                      )
                    }
                  />
                  {d.title} · v{d.v}
                </label>
                <details>
                  <summary>Preview</summary>
                  <pre>{mask ? redact(d.body, "") : d.body}</pre>
                </details>
              </div>
            ))}
          </section>
        </div>
      )}
      {tab === "Activity" && !job && (
        <section className="task-card">
          <h2>Recent assignments</h2>
          <input
            type="search"
            placeholder="Search by matter, instructions or status"
            value={filter}
            onChange={(e) => filterMatter(e.target.value)}
          />
          <small>Latest 100 · Updates every 10 seconds</small>
          {!history.length && (
            <p>Completed drafts and active tasks will appear here.</p>
          )}
          {history
            .filter((j: any) =>
              [j.task, j.state, j.matter]
                .join(" ")
                .toLowerCase()
                .includes(filter.toLowerCase()),
            )
            .map((j: any) => (
              <article key={j.id}>
                <button
                  className="task-link"
                  disabled={busy}
                  onClick={() =>
                    run(async () => view((await call("job", { id: j.id })).job))
                  }
                >
                  <FileText size={18} />
                  <span>
                    <strong>{j.matter}</strong>
                    <small>
                      {j.task.slice(0, 85)} · {time(j.created)}
                    </small>
                  </span>
                </button>
                <small role="status">{j.stage}</small>
                {active(j) && (uid === j.author || role === "owner") && (
                  <button
                    disabled={busy}
                    onClick={() => run(() => call("stopJob", { id: j.id }))}
                  >
                    Stop
                  </button>
                )}
              </article>
            ))}
        </section>
      )}
      {tab === "Activity" && job && (
        <section className="task-card">
          <button onClick={() => view(null)}>
            <ChevronLeft size={14} />
            Activity
          </button>
          <h2>{job.matter}</h2>
          <p>{job.task}</p>
          {edit && (
            <button
              onClick={() => {
                name(job.matter);
                write(
                  [job.task, job.comment]
                    .filter(Boolean)
                    .join("\nReviewer request: ")
                    .slice(0, 3000),
                );
                choose(job.docs.map((d: any) => d.id));
                hide(!!job.masked);
                select("New assignment");
              }}
            >
              Revise using latest versions
            </button>
          )}
          <strong>
            {history.find((j: any) => j.id === job.id)?.stage || job.stage}
          </strong>
          {!job.output && (
            <button
              onClick={() =>
                run(async () => view((await call("job", { id: job.id })).job))
              }
            >
              Refresh result
            </button>
          )}
          {job.output && (
            <>
              <p>
                {job.engine} · {job.tokens} tokens · {time(job.finished)} ·
                Check all findings before reliance.
              </p>
              <div className="task-report">
                <AnswerText text={job.output} fresh={false} />
              </div>
              <h2>Source check</h2>
              <p>
                Only exact quotation matches are marked. Legal conclusions and
                unmatched text need independent review.
              </p>
              {job.docs.map((d: any, i: number) => {
                const hits = job.proof.filter(
                  (p: any) => p.title === "D" + (i + 1),
                );
                const body = job.masked ? redact(d.body, "") : d.body;
                return (
                  <details key={d.id}>
                    <summary>
                      D{i + 1} · {d.title} · v{d.v} ·{" "}
                      {hits.length
                        ? hits.length + " matched quotes"
                        : "Unverified"}
                    </summary>
                    {hits.map((hit: any, k: number) => (
                      <a key={k} href={"#line-" + i + "-" + hit.line}>
                        Line {hit.line} · {hit.passage}
                      </a>
                    ))}
                    <pre>
                      {body.split("\n").map((line: string, n: number) => (
                        <div key={n} id={"line-" + i + "-" + (n + 1)}>
                          {n + 1}{" "}
                          {hits.some((h: any) => h.line === n + 1) ? (
                            <mark>{line}</mark>
                          ) : (
                            line
                          )}
                        </div>
                      ))}
                    </pre>
                  </details>
                );
              })}
              <button
                onClick={() =>
                  exportToWord(
                    job.matter,
                    [
                      job.stage,
                      job.output,
                      ...job.docs.map(
                        (d: any, i: number) =>
                          "D" + (i + 1) + " " + d.title + " v" + d.v,
                      ),
                    ].join("\n\n"),
                  )
                }
              >
                Download Word
              </button>
              {job.receipt && <FeedbackButtons receipt={job.receipt} />}
              {job.comment && <p>Reviewer feedback · {job.comment}</p>}
              {job.state === "review" &&
                uid !== job.author &&
                ["owner", "reviewer"].includes(role) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      void run(async () => {
                        await call("reviewJob", {
                          id: job.id,
                          comment: f.get("note"),
                          decision: f.get("decision"),
                        });
                        view(null);
                      });
                    }}
                  >
                    <input name="note" required placeholder="Review note" />
                    <select name="decision">
                      <option value="changes">Request changes</option>
                      <option value="approved">Approve</option>
                    </select>
                    <button disabled={busy}>Record review</button>
                  </form>
                )}
              {uid === job.author && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void run(async () => {
                      await call("measure", {
                        id: job.id,
                        baseline: Number(f.get("baseline")),
                        actual: Number(f.get("actual")),
                      });
                      select("Productivity");
                    });
                  }}
                >
                  <input
                    type="number"
                    min="0"
                    required
                    name="baseline"
                    defaultValue={job.baseline ?? ""}
                    placeholder="Manual estimate (min)"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    name="actual"
                    defaultValue={job.actual ?? ""}
                    placeholder="Actual incl. review (min)"
                  />
                  <button disabled={busy}>Record time</button>
                </form>
              )}
            </>
          )}
          <details>
            <summary>Assignment history</summary>
            {job.events.map((e: any, i: number) => (
              <p key={i}>
                {time(e.at)} · {e.action} · {e.actor}
              </p>
            ))}
          </details>
        </section>
      )}
      {tab === "Productivity" && (
        <section className="task-card">
          <h2>Client activity · All time</h2>
          <div className="task-stats">
            {Object.entries({
              Assignments: m.total,
              "Drafts prepared": m.completed,
              "Documents processed": m.documents,
              Approved: m.approved,
              Failed: m.failed,
              "Estimated minutes saved": m.measured ? m.minutes : "—",
            }).map(([label, value]) => (
              <article key={label}>
                <strong>{String(value ?? 0)}</strong>
                <small>{label}</small>
              </article>
            ))}
          </div>
          <p>
            Estimated savings use manual estimates minus actual time, including
            review, from {m.measured} measured assignments.
          </p>
        </section>
      )}
      {tab === "Guidelines" && (
        <section className="task-card">
          <h2>Client playbook</h2>
          <p>
            Instructions apply to new assignments for this client. Only the
            owner can change them.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run(async () => {
                await call("playbook", {
                  rules: f.get("rules"),
                  cap: Number(f.get("cap")),
                });
                show("New assignment");
              });
            }}
          >
            <textarea
              rows={8}
              name="rules"
              maxLength={6000}
              readOnly={role !== "owner"}
              defaultValue={policy.rules}
              placeholder="Drafting style, preferred clauses, escalation rules and jurisdiction"
            />
            <label>
              Daily assignment limit
              <input
                type="number"
                name="cap"
                min="0"
                max="500"
                required
                readOnly={role !== "owner"}
                defaultValue={policy.cap}
              />
            </label>
            {role === "owner" && (
              <button className="primary" disabled={busy}>
                Save guidelines
              </button>
            )}
          </form>
        </section>
      )}
      {tab === "Credits" && (
        <section className="task-card">
          <h2>{data.credits} personal credits available</h2>
          <p>Across clients · Last 30 active days · UTC</p>
          {usage.map((d) => (
            <article key={d.day}>
              {d.day}
              <span>
                {d.used} used · {d.earned} earned
              </span>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
