import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import { prepareChat } from "../lib/chatSeed";
import { pullCloud, pushCloud, mergeById } from "../lib/cloudStore";
import { exportToWord } from "../lib/exportUtils";
import { auth } from "../lib/auth";
import { getActiveWorkspace } from "../lib/workspaces";

const categories = [
  "Timeline",
  "People",
  "Questions",
  "Research",
  "Drafts",
  "Notes",
  "Evidence",
  "Emails",
  "Billing",
];
type Entry = { id: string; kind: string; body: string; date: string };
export function CaseDetail({
  caseData: c,
  onBack,
}: {
  caseData: any;
  onBack: () => void;
}) {
  const [tab, change] = useState("Overview"),
    [entries, set] = useState<Entry[]>([]),
    [error, warn] = useState("");
  const [picked, select] = useState<string[]>([]),
    [query, search] = useState(""),
    [files, attach] = useState<File[]>([]);
  const [loading, wait] = useState(true);
  const scope = JSON.stringify([getActiveWorkspace().id, c.id]);
  const summary = [c.title, c.clientName, c.caseType, c.status, c.description]
    .filter(Boolean)
    .join("\n");
  const timeline = entries.filter(
    (x) => x.kind === tab && x.body.toLowerCase().includes(query.toLowerCase()),
  );
  const context = [
    summary,
    ...entries
      .filter((e) => picked.includes(e.id))
      .map((e) => [e.date, e.kind, e.body].join(" · ")),
  ].join("\n\n");
  const go = (page: string) =>
    window.dispatchEvent(new CustomEvent("navigate", { detail: page }));
  // Matter notes account ke app-data mein save hote hain (pehle desk stub
  // hamesha khaali list deta tha, entry ghum jaati thi); localStorage cache hai.
  const cacheKey = JSON.stringify([auth.currentUser?.uid, scope, "matterNotes"]);
  const cloudKey = "matter-" + String(c.id).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 50);
  function readCache(): Entry[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }
  function store(rows: Entry[]) {
    try { localStorage.setItem(cacheKey, JSON.stringify(rows)); } catch {}
    pushCloud(cloudKey, JSON.stringify(rows));
    set(rows);
  }
  async function fetchRows(body: any = {}) {
    wait(true);
    warn("");
    try {
      if (body && body.body) {
        const entry: Entry = {
          id: crypto.randomUUID(),
          kind: String(body.kind || tab),
          body: String(body.body),
          date: String(body.date || new Date().toLocaleDateString("sv-SE")),
        };
        store([entry, ...readCache()]);
        return true;
      }
      const local = readCache();
      set(local);
      const raw = await pullCloud(cloudKey);
      if (raw === null) {
        if (local.length) pushCloud(cloudKey, JSON.stringify(local));
        return true;
      }
      const server = JSON.parse(raw);
      const merged = mergeById(Array.isArray(server) ? server : [], readCache());
      store(merged);
      return true;
    } catch (e: any) {
      warn(e?.message || "Could not load entries.");
      return false;
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void fetchRows();
  }, [scope]);
  return (
    <section className="tasker">
      <header>
        <div>
          <button onClick={onBack}>
            <ArrowLeft size={14} /> Matters
          </button>
          <h1>{c.title}</h1>
          <small>
            {c.clientName} · {c.caseType} · {c.status}
          </small>
        </div>
        <button onClick={() => exportToWord(c.title, context)}>
          Export selection
        </button>
        <button onClick={() => go("tasker")}>
          Team assignments <ArrowUpRight size={15} />
        </button>
      </header>
      <nav>
        {["Overview", "Documents", ...categories, "Deadlines"].map((t) => (
          <button
            key={t}
            aria-pressed={t === tab}
            onClick={() => {
              change(t);
              search("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      <div className="task-columns">
        <section className="task-card" key={tab}>
          <h2>{tab}</h2>
          {tab === "Overview" ? (
            <>
              <p>{c.description || "No description provided."}</p>
              <small>
                {entries.length} personal entries · {c.priority} priority
              </small>
              {entries.slice(0, 6).map((e) => (
                <article key={e.id}>
                  <button onClick={() => change(e.kind)}>{e.kind}</button>
                  <span>{e.body.slice(0, 90)}</span>
                  <small>{e.date}</small>
                </article>
              ))}
            </>
          ) : tab === "Documents" ? (
            <>
              <p>
                Attach files to the chat draft. Use Document desk for shared
                documents and version history.
              </p>
              <input
                type="file"
                multiple
                aria-label="Attach to chat draft"
                onChange={(e) => attach(Array.from(e.target.files || []))}
              />
              {files.map((f, i) => (
                <p key={i}>{f.name}</p>
              ))}
              <button onClick={() => go("desk")}>Document desk →</button>
            </>
          ) : tab === "Deadlines" ? (
            <>
              <p>Tasks and alerts use the workspace calendar on this device.</p>
              <button onClick={() => go("compliance")}>
                Manage court deadlines →
              </button>
            </>
          ) : (
            <>
              <p>
                Private entries for your account. Add a source or reference to
                make later review easier.
              </p>
              <input
                type="search"
                placeholder="Search entries"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const f = new FormData(form);
                  if (
                    await fetchRows({
                      kind: tab,
                      body: f.get("entry"),
                      date: f.get("date"),
                    })
                  )
                    form.reset();
                }}
              >
                <textarea
                  name="entry"
                  maxLength={10000}
                  required
                  rows={4}
                  placeholder={"Add to " + tab.toLowerCase()}
                />
                <input
                  name="date"
                  type="date"
                  required
                  aria-label="Entry date"
                  defaultValue={new Date().toLocaleDateString("sv-SE")}
                />
                <button disabled={loading} className="primary">
                  <Plus size={15} />
                  Save entry
                </button>
              </form>
              {timeline.map((e) => (
                <article key={e.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={picked.includes(e.id)}
                      onChange={(ev) =>
                        select(
                          ev.target.checked
                            ? [...picked, e.id]
                            : picked.filter((x) => x !== e.id),
                        )
                      }
                    />
                    {e.date} · Include in draft
                  </label>
                  <span style={{ whiteSpace: "pre-wrap", width: "100%" }}>
                    {e.body}
                  </span>
                </article>
              ))}
            </>
          )}
        </section>
        <section className="task-card">
          <h2>Ask about this matter</h2>
          <p>
            Includes the case summary, {picked.length} selected entries and{" "}
            {files.length} files. Review before sending.
          </p>
          <details>
            <summary>Preview context</summary>
            <pre>{context}</pre>
            {files.map((f, i) => (
              <p key={i}>{f.name}</p>
            ))}
          </details>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              prepareChat(
                String(new FormData(e.currentTarget).get("question")) +
                  "\n\nMatter context:\n" +
                  context,
                files,
              );
            }}
          >
            <textarea
              required
              rows={4}
              name="question"
              placeholder="What should we prepare?"
            />
            <button disabled={!auth.currentUser} className="primary">
              Open chat draft <ArrowUpRight size={14} />
            </button>
          </form>
        </section>
      </div>
    </section>
  );
}
