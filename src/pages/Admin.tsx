import { auth } from "../lib/auth";
import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  RefreshCw,
  Users,
  MessagesSquare,
  FolderLock,
  ThumbsUp,
} from "lucide-react";
import { deskCall } from "../components/FeedbackButtons";
import "./admin.css";
const request = (action: string, data = {}) =>
  deskCall(action, data, "/api/admin");
const tabs = [
  "Overview",
  "Workflows",
  "Accounts",
  "Clients",
  "Assistant",
  "Activity",
];
export function Admin() {
  const [data, set] = useState<any>(),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [tab, show] = useState("Overview"),
    [term, search] = useState(""),
    [saved, notify] = useState("");
  async function run(action = "overview", body = {}) {
    lock(true);
    warn("");
    notify("");
    try {
      if (action === "access") {
        const state = await request(action);
        if (!state.admin) {
          set(state);
          return;
        }
      } else if (action === "activate") {
        await request(action, body);
        window.dispatchEvent(new Event("admin-access"));
      }
      const result = await request(
        action === "activate" || action === "access" ? "overview" : action,
        body,
      );
      set(result);
      if (!["access", "overview"].includes(action)) notify("Changes saved");
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    run("access");
  }, []);
  const status = <div role="status">{busy ? "Loading…" : error || saved}</div>;
  if (!data?.settings)
    return (
      <section className="desk documents admin">
        <div className="desk-card">
          <ShieldCheck />
          <h1>Administrator access</h1>
          {data?.setup ? (
            <>
              <p>
                To make{" "}
                <strong>
                  {auth.currentUser?.email || auth.currentUser?.uid}
                </strong>{" "}
                the owner, enter the one-time key from the local server. Keep
                the key private.
              </p>
              <form
                className="desk-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  run("activate", {
                    key: String(new FormData(form).get("key")).trim(),
                  });
                  form.reset();
                }}
              >
                <input
                  type="password"
                  autoComplete="off"
                  name="key"
                  aria-label="One-time key"
                  placeholder="One-time key"
                  required
                />
                <button disabled={busy} className="solid">
                  Activate owner
                </button>
              </form>
            </>
          ) : (
            data && <p>This account does not have administrator access.</p>
          )}
          {status}
        </div>
      </section>
    );
  const { settings, people, clients, days, services, events, uid } = data;
  const sum = (field: string) => days.reduce((n, row) => n + row[field], 0);
  const cards = [
    [Users, "Accounts", people.length],
    [
      MessagesSquare,
      "Replies today",
      people.reduce((n, row) => n + row.used, 0),
    ],
    [FolderLock, "Shared clients", clients.length],
    [ThumbsUp, "Helpful ratings", sum("helpful")],
  ];
  return (
    <section className="desk documents admin">
      <div className="flex items-center justify-between gap-4">
        <h1>Administration</h1>
        <div className="desk-row">
          <button disabled={busy} onClick={() => run()}>
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>
      <nav className="desk-row">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              show(t);
              warn("");
              notify("");
              search("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {status}
      <fieldset disabled={busy} className="min-w-0" key={tab}>
        {tab === "Workflows" && (
          <section className="desk-card">
            <h2>Assignment performance</h2>
            <p>
              By submission day in UTC. Turnaround includes queue time. Exact
              quotation matches do not measure legal accuracy.
            </p>
            {!data.operations?.length && <p>No recorded assignments.</p>}
            {data.operations?.map((row: any) => (
              <article key={row.day}>
                <h3>{row.day}</h3>
                <p>
                  {row.total} submitted · {row.completed} delivered ·{" "}
                  {row.approved} approved · {row.failed} failed
                </p>
                <p>
                  {row.documents} documents · {row.matches} matches ·{" "}
                  {row.seconds == null
                    ? "No completed jobs"
                    : row.seconds + " s average turnaround"}
                </p>
              </article>
            ))}
          </section>
        )}
        {tab === "Overview" && (
          <>
            <section className="desk-card">
              <h2>Tasker activity</h2>
              {data.jobs?.length ? (
                data.jobs.map((j: any) => (
                  <p key={j.state}>
                    {j.state} · {j.total} assignments · {j.tokens} recorded
                    tokens
                  </p>
                ))
              ) : (
                <p>No assignments yet.</p>
              )}
            </section>
            <div className="admin-stats">
              {cards.map(([Icon, label, value]: any) => (
                <article className="desk-card" key={label}>
                  <Icon size={18} />
                  <strong>{value}</strong>
                  <p>{label}</p>
                </article>
              ))}
            </div>
            <div className="desk-card">
              <h2>Assistant usage</h2>
              <p>Last 30 active days · UTC · charged replies only</p>
              {!days.length ? (
                <p>No replies yet.</p>
              ) : (
                days.map((d) => (
                  <div key={d.day} className="desk-item">
                    <time>{d.day}</time>
                    <progress
                      value={d.total}
                      max={Math.max(...days.map((d) => d.total))}
                    />
                    <span>
                      {d.total} replies
                      <small>
                        {d.helpful} helpful · {d.revise} need revision ·{" "}
                        {d.earned} rewards
                      </small>
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="desk-card">
              <h2>Service configuration</h2>
              <p>
                Server settings only. Connectivity requires a separate live
                check.
              </p>
              {Object.entries(services).map(([name, ok]) => (
                <div className="desk-item" key={name}>
                  <span>{name}</span>
                  {ok ? "Configured" : "Unset"}
                </div>
              ))}
            </div>
          </>
        )}
        {tab === "Accounts" && (
          <>
            <p>
              Accounts seen by the workspace server. Adjust chat access and
              daily allowances and today's extra credits. These changes leave
              billing and sign-in unchanged.
            </p>
            <div className="desk-row">
              <input
                type="search"
                aria-label="Find account"
                placeholder="Search account ID"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            {people
              .filter((p) => p.uid.includes(term.trim()))
              .map((p) => (
                <form
                  className="desk-card"
                  key={p.uid + p.extra + p.paused}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    run("account", {
                      target: p.uid,
                      paused: f.get("access") === "paused",
                      extra: Number(f.get("extra")),
                      budget:
                        f.get("budget") === "" ? null : Number(f.get("budget")),
                    });
                  }}
                >
                  <code>{p.uid}</code>
                  {uid === p.uid && " · You"}
                  <p>
                    {p.used} used · {p.earned} earned ·{" "}
                    {Math.max(
                      0,
                      (p.budget ?? settings.daily) +
                        p.extra +
                        p.earned -
                        p.used,
                    )}{" "}
                    remaining
                  </p>
                  <div className="desk-row">
                    <label>
                      Chat
                      <select
                        disabled={p.uid === uid}
                        name="access"
                        defaultValue={p.paused ? "paused" : "enabled"}
                      >
                        <option value="enabled">Enabled</option>
                        <option value="paused">Paused</option>
                      </select>
                    </label>
                    <label>
                      Daily allowance
                      <input
                        name="budget"
                        type="number"
                        min="0"
                        max="10000"
                        defaultValue={p.budget ?? ""}
                        placeholder={"Firm default · " + settings.daily}
                      />
                    </label>
                    <label>
                      Extra credits today
                      <input
                        type="number"
                        required
                        name="extra"
                        min="0"
                        max="10000"
                        defaultValue={p.extra}
                      />
                    </label>
                    <button className="solid">Save account</button>
                  </div>
                </form>
              ))}
          </>
        )}
        {tab === "Clients" && (
          <>
            <p>
              Review shared workspaces and revoke access. Client owners manage
              invitations. Document contents stay private.
            </p>
            {!clients.length && <p>No shared clients yet.</p>}
            {clients.map((c) => (
              <details key={c.id} className="desk-card">
                <summary>
                  {c.name} · {c.members} members
                </summary>
                <p>
                  {c.docs} documents · {c.pending} pending reviews
                </p>
                {data.members
                  .filter((m) => m.client === c.id)
                  .map((m) => (
                    <div className="desk-item" key={m.uid}>
                      <span>
                        {m.uid}
                        <small>{m.role}</small>
                      </span>
                      {m.role !== "owner" && (
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                "Revoke access for " +
                                  m.uid +
                                  " to " +
                                  c.name +
                                  "?",
                              )
                            )
                              run("revoke", { target: m.uid, client: c.id });
                          }}
                        >
                          Revoke access
                        </button>
                      )}
                    </div>
                  ))}
              </details>
            ))}
          </>
        )}
        {tab === "Assistant" && (
          <form
            className="desk-card"
            key={JSON.stringify(settings)}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run("configure", {
                pool: Number(f.get("pool")),
                guidelines: f.get("guidelines"),
                daily: Number(f.get("daily")),
                bonus: Number(f.get("bonus")),
                style: f.get("style"),
                mode: f.get("mode"),
              });
            }}
          >
            <h2>Chat and document editing</h2>
            <p>
              Changes apply to everyone immediately. Emergency guidance remains
              available without credits.
            </p>
            <label>
              Firm drafting preferences
              <textarea
                name="guidelines"
                maxLength={5000}
                rows={5}
                defaultValue={settings.guidelines}
                placeholder="Preferred wording, citation format and drafting standards"
              />
            </label>
            <p>
              For all accounts on this server. Shared with the cloud model
              during drafting. Keep client details out of these preferences.
            </p>
            <div className="desk-row">
              <label>
                Model routing
                <select name="mode" defaultValue={settings.mode}>
                  <option value="auto">
                    Cloud if configured, otherwise local
                  </option>
                  <option value="local">Local only</option>
                  <option value="paused">Pause chat</option>
                </select>
              </label>
              <label>
                Response style
                <select name="style" defaultValue={settings.style}>
                  <option value="standard">Standard</option>
                  <option value="brief">Brief</option>
                  <option value="detailed">Detailed</option>
                </select>
              </label>
            </div>
            <div className="desk-row">
              <label>
                Shared daily ceiling (0 for no ceiling)
                <input
                  type="number"
                  min="0"
                  max="1000000"
                  required
                  name="pool"
                  defaultValue={settings.pool}
                />
              </label>
              <label>
                Daily credits
                <input
                  type="number"
                  required
                  min="1"
                  max="10000"
                  name="daily"
                  defaultValue={settings.daily}
                />
              </label>
              <label>
                Daily rating bonuses
                <input
                  type="number"
                  required
                  min="0"
                  max="100"
                  name="bonus"
                  defaultValue={settings.bonus}
                />
              </label>
            </div>
            <div className="desk-row">
              <button className="solid">Save settings</button>
            </div>
          </form>
        )}
        {tab === "Activity" && (
          <div className="desk-card">
            <h2>Recent admin changes</h2>
            <p>Latest 100 changes, in your device’s time zone</p>
            {events.map((e) => (
              <div key={e.id} className="desk-item">
                <span>
                  {e.event}
                  <small>{e.detail}</small>
                  <small>
                    {new Date(e.at).toLocaleString()} · {e.actor}
                  </small>
                </span>
              </div>
            ))}
          </div>
        )}
      </fieldset>
    </section>
  );
}
