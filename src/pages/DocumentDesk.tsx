import { saveFile } from "../lib/exportUtils";
import React, { useEffect, useState, useMemo } from "react";
import { diffWordsWithSpace } from "diff";
import { getDocs, query, collection, where } from "firebase/firestore";
import { db } from "../lib/auth";
import { getHistory } from "../lib/history";
import { records } from "./WorkspaceFiles";
import {
  deskCall as api,
  FeedbackButtons,
} from "../components/FeedbackButtons";
import { redact, downloadText } from "../lib/documentTools";
import { ArrowUpRight, Search, FileText } from "lucide-react";

type Doc = {
  id: string;
  client: string;
  title: string;
  body: string;
  status: string;
  v: number;
  author: string;
  note?: string;
  reviewer?: string;
};
type Client = { parent?: string; id: string; name: string; role: string };
function Changes({
  a,
  b,
  apply,
}: {
  a: string;
  b: string;
  apply?: (text: string) => void;
}) {
  const [rejected, setRejected] = useState<number[]>([]);
  useEffect(() => setRejected([]), [a, b]);
  const parts = useMemo(
    () => diffWordsWithSpace(a, b, { timeout: 200, maxEditLength: 2500 }),
    [a, b],
  );
  return (
    <div className="desk-card">
      <h2>{a === b ? "No changes" : "Changes"}</h2>
      {a !== b && (
        <details>
          <summary>Compare original and proposed text</summary>
          <div className="grid gap-4 sm:grid-cols-2">
            {[a, b].map((text, i) => (
              <section key={i} className="min-w-0">
                <strong>{i ? "Proposed" : "Original"}</strong>
                <p className="whitespace-pre-wrap break-words max-h-96 overflow-auto">
                  {text}
                </p>
              </section>
            ))}
          </div>
        </details>
      )}
      <p>Underlined additions · Struck-through deletions</p>
      <div className="whitespace-pre-wrap break-words mt-4">
        {parts
          ? parts.map((x, i) =>
              x.added || x.removed ? (
                <button
                  className="edit-piece"
                  key={i}
                  aria-pressed={!rejected.includes(i)}
                  title={
                    rejected.includes(i) ? "Accept change" : "Reject change"
                  }
                  onClick={() =>
                    setRejected((prev) =>
                      prev.includes(i)
                        ? prev.filter((v) => v !== i)
                        : [...prev, i],
                    )
                  }
                >
                  {x.added ? <ins>{x.value}</ins> : <del>{x.value}</del>}
                </button>
              ) : (
                x.value
              ),
            )
          : "Too many changes. Compare smaller sections."}
      </div>
      {parts && a !== b && (
        <div className="desk-row">
          <small>
            Click a change to reject or restore it. {rejected.length} rejected.
          </small>
          <button
            onClick={async () => {
              try {
                const { redlineWord } = await import("../lib/redlineWord");
                saveFile(
                  await redlineWord(parts, rejected),
                  "Tracked-changes.docx",
                );
              } catch {
                alert("Word export failed. Try a smaller comparison.");
              }
            }}
          >
            Download Word redline
          </button>
          <button
            onClick={() => {
              const accepted = parts
                .map((x, i) =>
                  (
                    x.added
                      ? rejected.includes(i)
                      : x.removed
                        ? !rejected.includes(i)
                        : false
                  )
                    ? ""
                    : x.value,
                )
                .join("");
              if (apply) apply(accepted);
              else downloadText(accepted);
            }}
          >
            {apply ? "Apply selected changes" : "Download merged text"}
          </button>
        </div>
      )}
    </div>
  );
}
function TextBox({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
}) {
  const [err, error] = useState("");
  return (
    <label className="block flex-1 min-w-0">
      {label}
      <textarea
        aria-label={label}
        value={value}
        maxLength={80000}
        onChange={(e) => set(e.target.value)}
      />
      <input
        type="file"
        accept=".txt,.md,.csv"
        aria-label={"Import " + label}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > 80000 || !/[.](txt|md|csv)$/i.test(file.name))
            return error("Use a text file up to 80 KB.");
          error("");
          set(await file.text());
        }}
      />
      {err}
    </label>
  );
}
function Tools({ mode }: { mode: string }) {
  const [a, left] = useState(""),
    [b, right] = useState("");
  const result = useMemo(
    () => (mode === "Redact" ? redact(a, b) : ""),
    [a, b, mode],
  );
  return (
    <>
      <p>Works in this browser. Paste text or import TXT, MD or CSV.</p>
      <div className="grid md:grid-cols-2 gap-5 mt-6">
        <TextBox label="Original" value={a} set={left} />
        <TextBox
          label={
            mode === "Compare"
              ? "Revised"
              : "Names and other private terms, one per line"
          }
          value={b}
          set={right}
        />
      </div>
      {mode === "Compare" ? (
        <Changes a={a} b={b} />
      ) : (
        <div className="desk-card">
          <h2>Redacted copy</h2>
          <p>
            Checks email addresses, long numbers, PAN patterns and your terms.
            Check every line for missed details before sharing. The original
            stays unchanged.
          </p>
          <textarea readOnly aria-label="Redacted copy" value={result} />
          <div className="desk-row">
            <button
              disabled={!result}
              className="solid"
              onClick={() => downloadText(result)}
            >
              Download clean text
            </button>
          </div>
        </div>
      )}
    </>
  );
}
function Editor({
  doc,
  client,
  uid,
  done,
}: {
  doc?: Doc;
  client: Client;
  uid: string;
  done: (id?: string) => void;
}) {
  const [body, write] = useState(doc?.body || ""),
    [title, name] = useState(doc?.title || ""),
    [note, comment] = useState(""),
    [prompt, ask] = useState(""),
    [proposal, offer] = useState<any>(),
    [history, show] = useState<Doc[]>([]),
    [busy, lock] = useState(false),
    [err, error] = useState("");
  const edit = ["owner", "editor"].includes(client.role);
  const dirty = body !== doc?.body || title !== doc?.title;
  async function act(action: string) {
    lock(true);
    error("");
    try {
      if (action === "ai") {
        const r = await api(
          action,
          {
            prompt:
              "Return only a revised draft. Preserve all facts, names, numbers and dates. " +
              prompt +
              "\n\nDocument:\n" +
              body,
          },
          "/api/chat",
        );
        offer(r.message);
      } else {
        const r = await api(action, {
          client: client.id,
          id: doc?.id,
          v: doc?.v || 0,
          status: doc?.status,
          title,
          body: action === "save" ? body : undefined,
          note,
        });
        if (action === "history") show(r.versions);
        else done(r.id);
      }
    } catch (e) {
      error(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset disabled={busy} className="desk-card min-w-0">
      <div className="desk-row">
        <button
          onClick={() => {
            if (!dirty || !body || confirm("Discard unsaved changes?")) done();
          }}
        >
          ← Documents
        </button>
        {doc && (
          <>
            v{doc.v} · {doc.status}
            <button onClick={() => act("history")}>Version history</button>
          </>
        )}
      </div>
      {doc?.reviewer && (
        <p>
          Review by {doc.reviewer} · {doc.note}
        </p>
      )}
      <div className="desk-row">
        <input
          placeholder="Document title"
          value={title}
          maxLength={120}
          readOnly={!edit}
          onChange={(e) => name(e.target.value)}
        />
      </div>
      <textarea
        aria-label="Document text"
        readOnly={!edit}
        value={body}
        maxLength={80000}
        onChange={(e) => {
          write(e.target.value);
          offer(null);
        }}
      />
      {edit && (
        <>
          <div className="desk-row">
            <button
              className="solid"
              disabled={!dirty || !body.trim() || !title.trim()}
              onClick={() => act("save")}
            >
              Save version
            </button>
            {doc && ["draft", "changes"].includes(doc.status) && (
              <button disabled={dirty} onClick={() => act("submit")}>
                Submit for approval
              </button>
            )}
          </div>
          <p>
            AI edits send this draft to the configured model. Check each change
            before saving.
          </p>
          <div className="desk-row">
            <input
              placeholder="How should this draft change?"
              value={prompt}
              onChange={(e) => ask(e.target.value)}
            />
            <button
              disabled={!prompt.trim() || !body.trim()}
              onClick={() => act("ai")}
            >
              Suggest edits · 1 credit
            </button>
          </div>
          {proposal && (
            <>
              <Changes
                a={body}
                b={proposal.content}
                apply={(text) => {
                  write(text);
                  offer(null);
                }}
              />
              <div className="desk-row">
                <button
                  onClick={() => {
                    write(proposal.content);
                    offer(null);
                  }}
                >
                  Apply all changes
                </button>
                <button onClick={() => offer(null)}>Dismiss</button>
                <FeedbackButtons receipt={proposal.receipt} />
              </div>
            </>
          )}
        </>
      )}
      {doc?.status === "pending" &&
        doc.author !== uid &&
        ["owner", "reviewer"].includes(client.role) && (
          <div className="desk-row">
            <input
              placeholder="Review note"
              value={note}
              onChange={(e) => comment(e.target.value)}
            />
            <button disabled={dirty} onClick={() => act("changes")}>
              Request changes
            </button>
            <button
              disabled={dirty}
              className="solid"
              onClick={() => act("approved")}
            >
              Approve
            </button>
          </div>
        )}
      {busy && <p>Working…</p>}
      {err && <p role="alert">{err}</p>}
      {history.map((v) => (
        <details key={v.v}>
          <summary>
            v{v.v} · {v.status} · {v.title}
          </summary>
          <p>
            Author {v.author} {v.reviewer && " · Reviewer " + v.reviewer}{" "}
            {v.note}
          </p>
          <Changes a={v.body} b={body} />
          {edit && (
            <div className="desk-row">
              <button
                onClick={() => {
                  name(v.title);
                  write(v.body);
                  offer(null);
                }}
              >
                Restore into draft
              </button>
            </div>
          )}
        </details>
      ))}
    </fieldset>
  );
}
export function DocumentDesk({
  compareMode = false,
  initialQuery = "",
  uid,
  workspace,
  resume,
}: {
  uid: string;
  workspace: string;
  compareMode?: boolean;
  initialQuery?: string;
  resume: (id: string) => void;
}) {
  const [preview, view] = useState("");
  const [tab, select] = useState(compareMode ? "Compare" : "Search"),
    [q, queryText] = useState(initialQuery),
    [clients, setClients] = useState<Client[]>([]),
    [docs, setDocs] = useState<Doc[]>([]),
    [client, pick] = useState(""),
    [id, open] = useState(""),
    [err, error] = useState(""),
    [members, setMembers] = useState<any[]>([]),
    [hits, results] = useState<any[]>([]),
    [notice, report] = useState("");
  const current = clients.find((c) => c.id === client);
  useEffect(() => {
    if (initialQuery) {
      select("Search");
      queryText(initialQuery);
    }
  }, [initialQuery]);
  async function refresh(next?: string) {
    try {
      const r = await api("list");
      setClients(r.clients);
      setDocs(r.docs);
      error("");
      if (next !== undefined) open(next);
      if (client && !r.clients.some((c) => c.id === client)) {
        open("");
        pick("");
      }
    } catch (e) {
      error(e.message);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    let active = true;
    setMembers([]);
    if (current?.role === "owner")
      api("members", { client })
        .then((r) => {
          if (active) setMembers(r.members);
        })
        .catch((e) => error(e.message));
    return () => {
      active = false;
    };
  }, [current]);
  useEffect(() => {
    let active = true;
    const term = q.trim().toLowerCase();
    results([]);
    report("");
    view("");
    if (tab !== "Search" || !term) return;
    const timer = setTimeout(async () => {
      const list: any[] = [];
      const add = (
        kind: string,
        title: string,
        text: string,
        go: () => void,
      ) => {
        const i = text.toLowerCase().indexOf(term);
        if (i >= 0 || title.toLowerCase().includes(term))
          list.push({
            kind,
            title,
            snippet: i < 0 ? "" : text.slice(Math.max(i - 35, 0), i + 90),
            go,
          });
      };
      getHistory().forEach((h) =>
        add(
          "Chat",
          h.title,
          [
            h.client,
            h.matter,
            ...(h.messages || []).map((m) => m.displayText || m.content),
          ].join(" "),
          () => resume(h.id),
        ),
      );
      docs.forEach((d) =>
        add(
          "Document",
          d.title,
          (clients.find((c) => c.id === d.client)?.name || "") + " " + d.body,
          () => {
            pick(d.client);
            open(d.id);
            select("Clients");
          },
        ),
      );
      if (active) results([...list]);
      await Promise.allSettled(
        ["vault", "library", "knowledge"].map(async (kind) => {
          for (const f of await records(
            JSON.stringify([uid, workspace, kind]),
          )) {
            if (!f.file) continue;
            const file = f.file;
            add(
              kind,
              f.name,
              /\.(md|txt|csv)$/i.test(f.name)
                ? await file.slice(0, 150000).text()
                : "",
              () => {
                const url = URL.createObjectURL(file),
                  a = document.createElement("a");
                a.href = url;
                a.download = f.name;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              },
            );
          }
        }),
      ).then((r) => {
        if (active) {
          results([...list]);
          report(
            r.some((x) => x.status === "rejected")
              ? "Some files unavailable."
              : "Checking cases…",
          );
        }
      });
      try {
        const generated = getDocs(
          query(
            collection(db, "generated_documents"),
            where("userId", "==", uid),
          ),
        ).catch(() => null);
        const cases = await getDocs(
          query(collection(db, "cases"), where("userId", "==", uid)),
        );
        cases.forEach((c) => {
          const d = c.data();
          add(
            "Case",
            d.title,
            [d.clientName, d.description, d.caseType, c.id].join(" "),
            () =>
              window.dispatchEvent(
                new CustomEvent("navigate", {
                  detail: { page: "cases", caseId: c.id },
                }),
              ),
          );
        });
        const drafts = await generated;
        drafts?.forEach((c) => {
          const d = c.data();
          if (typeof d.content === "string")
            add("Generated", d.title || "Draft", d.content, () =>
              view(d.content),
            );
        });
        if (active) {
          results(list);
          report(
            !drafts
              ? "Generated documents unavailable"
              : list.length
                ? ""
                : "No results",
          );
        }
      } catch {
        if (active) report("Cases unavailable");
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, docs, tab]);
  async function change(e: React.FormEvent<HTMLFormElement>, action: string) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      const r = await api(action, {
        client,
        ...Object.fromEntries(new FormData(form)),
      });
      form.reset();
      if (r.id) pick(r.id);
      await refresh();
    } catch (e) {
      error(e.message);
    }
  }
  return (
    <section className="desk documents">
      <h1>Document desk</h1>
      {!id && (
        <nav className="desk-row">
          {["Search", "Clients", "Compare", "Redact"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
              {t}
            </button>
          ))}
        </nav>
      )}
      {err && <p role="alert">{err}</p>}
      {tab === "Search" ? (
        <>
          <div className="desk-row">
            <Search size={18} />
            <input
              autoFocus
              type="search"
              value={q}
              onChange={(e) => queryText(e.target.value)}
              placeholder="Find a chat, client, case or document"
            />
          </div>
          <p>
            Search this workspace’s chats and files, your cases and accessible
            client documents. Files open as downloads.
          </p>
          {preview && (
            <div className="desk-card">
              <div className="desk-row">
                <button onClick={() => view("")}>Close preview</button>
              </div>
              <pre className="whitespace-pre-wrap break-words">{preview}</pre>
            </div>
          )}
          {q.trim() && !hits.length && ["No results","Generated documents unavailable","Cases unavailable"].includes(notice) && (
            <div className="desk-card" role="status">
              <h2>No results found</h2>
              <p>Nothing in this workspace matches “{q.trim()}”. Try a different name, client, case or document title.</p>
            </div>
          )}
          {hits.map((h, i) => (
            <button
              key={i}
              className="desk-item w-full text-left"
              onClick={h.go}
            >
              <span>
                {h.kind} · {h.title}
                <small>{h.snippet}</small>
              </span>
              <ArrowUpRight size={16} />
            </button>
          ))}
          {notice !== "No results" && <p>{notice}</p>}
        </>
      ) : tab === "Clients" ? (
        <>
          <p>
            Only documents saved here are shared with client members. Your
            account ID is <code>{uid}</code>
          </p>
          {!id && (
            <>
              <form className="desk-row" onSubmit={(e) => change(e, "create")}>
                <input
                  required
                  name="name"
                  placeholder="New client name"
                  maxLength={120}
                />
                <button className="solid">Create client</button>
                <button type="button" onClick={() => refresh()}>
                  Refresh
                </button>
              </form>
              <div className="desk-row">
                {clients.map((c) => (
                  <button
                    key={c.id}
                    aria-pressed={client === c.id}
                    onClick={() => pick(c.id)}
                  >
                    {c.name} · {c.role}
                  </button>
                ))}
              </div>
            </>
          )}
          {current && (
            <>
              <h2>{current.name}</h2>
              {current.parent && (
                <p>
                  Restricted matter · Only explicitly assigned members can open
                  its documents and assignments.
                </p>
              )}
              {!id && !current.parent && current.role === "owner" && (
                <details className="desk-card">
                  <summary>Create restricted matter</summary>
                  <p>
                    This starts an empty matter visible only to you. Add
                    existing client members individually. Documents already
                    shared with the client stay shared.
                  </p>
                  <form
                    className="desk-row"
                    onSubmit={(e) => change(e, "restrict")}
                  >
                    <input
                      required
                      maxLength={120}
                      name="name"
                      placeholder="Matter name"
                    />
                    <button>Create restricted matter</button>
                  </form>
                </details>
              )}
              {id ? (
                <Editor
                  key={
                    id +
                    docs.find((d) => d.id === id)?.v +
                    docs.find((d) => d.id === id)?.status
                  }
                  uid={uid}
                  client={current}
                  doc={docs.find((d) => d.id === id)}
                  done={(next) => refresh(next || "")}
                />
              ) : (
                <>
                  {current.role === "owner" && (
                    <details className="desk-card">
                      <summary>
                        Manage {current.parent ? "matter" : "client"} access
                      </summary>
                      {members.map((m) => (
                        <p key={m.uid}>
                          {m.uid} · {m.role}
                        </p>
                      ))}
                      <form
                        className="desk-row"
                        onSubmit={(e) => change(e, "grant")}
                      >
                        <input
                          required
                          name="member"
                          placeholder="Teammate account ID"
                        />
                        <select name="role">
                          {["viewer", "editor", "reviewer", "remove"].map(
                            (r) => (
                              <option key={r}>{r}</option>
                            ),
                          )}
                        </select>
                        <button>Update access</button>
                      </form>
                    </details>
                  )}
                  {["editor", "owner"].includes(current.role) && (
                    <div className="desk-row">
                      <button className="solid" onClick={() => open("new")}>
                        New document
                      </button>
                    </div>
                  )}
                  {docs
                    .filter((d) => d.client === client)
                    .map((d) => (
                      <button
                        className="desk-item w-full text-left"
                        key={d.id}
                        onClick={() => open(d.id)}
                      >
                        <FileText size={18} />
                        <span>
                          {d.title}
                          <small>
                            v{d.v} · {d.status}
                          </small>
                        </span>
                        <ArrowUpRight size={16} />
                      </button>
                    ))}
                </>
              )}
            </>
          )}
        </>
      ) : (
        <Tools key={tab} mode={tab} />
      )}
    </section>
  );
}
