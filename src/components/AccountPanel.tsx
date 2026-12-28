import {reviewDraft} from "./ChatApps"
import {PersistentApps} from "./PersistentApps"
import {auth} from "../lib/auth"
import {OAuthProvider,GoogleAuthProvider,reauthenticateWithPopup} from "firebase/auth"
import React, { useState, useRef, useEffect } from "react";
import {
  authorize,
  configured,
  googleWorkspacePermitted,
  forget,
  importChoice,
  initAccount,
  searchAccount,
  type Session,
  type Choice,
  type Provider,
} from "../lib/accounts";
import { Mark } from "./AppMarks";
import { HardDrive } from "lucide-react";
export function AccountPanel({
  active,
  attach,
}: {
  active: boolean;
  attach: (file: File) => void;
}) {
  const [provider, choose] = useState<Provider>("Gmail");
  const [sessions, set] = useState<Partial<Record<Provider, Session>>>({});
  const [ready, enable] = useState(false),
    [busy, wait] = useState(false);
  const [results, list] = useState<Choice[] | null>(null),
    [query, search] = useState(""),
    [error, warn] = useState("");
  const [filter, filterApps] = useState("");
  const [checked, record] = useState<Partial<Record<Provider, number>>>({});
  const session = sessions[provider];
  const microsoft=provider==="Outlook"||provider==="OneDrive"
  const issuer=microsoft?"microsoft.com":"google.com"
  const linked=googleWorkspacePermitted(provider)&&auth.currentUser?.providerData.some(p=>p.providerId===issuer)
  async function linkedSession():Promise<Session>{
    const user=auth.currentUser
    if(!user||!linked)throw Error("setup")
    const oauth=microsoft?new OAuthProvider("microsoft.com"):new GoogleAuthProvider()
    oauth.addScope(microsoft?(provider==="OneDrive"?"Files.Read":"Mail.Read"):
      "https://www.googleapis.com/auth/"+(provider==="Gmail"?"gmail.readonly":provider==="Google Calendar"?"calendar.events.readonly":"drive.readonly"))
    oauth.setCustomParameters({prompt:"consent"})
    const result=await reauthenticateWithPopup(user,oauth)
    const token=(microsoft?OAuthProvider:GoogleAuthProvider).credentialFromResult(result)?.accessToken
    if(!token||auth.currentUser?.uid!==user.uid)throw Error("expired")
    return {token,until:Date.now()+30*60*1000}
  }
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => {
        set((old) => ({ ...old, [provider]: undefined }));
        list(null);
        warn("Session expired. Reconnect to continue.");
      },
      Math.max(0, session.until - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [provider, session]);
  const live = useRef(true);
  useEffect(() => {
    live.current = active;
    if (!active) {
      list(null);
      search("");
    }
    return () => {
      live.current = false;
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let running = true;
    enable(false);
    warn("");
    list(null);
    search("");
    if (configured(provider))
      initAccount(provider)
        .then(() => {
          if (running) enable(true);
        })
        .catch(() => {
          if (running)
            warn("Could not load sign-in. Check your network and reload.");
        });
    return () => {
      running = false;
    };
  }, [provider, active]);
  async function run(action: () => Promise<void>) {
    wait(true);
    warn("");
    try {
      await action();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg === "expired") set({ ...sessions, [provider]: undefined });
      warn(
        msg === "size"
          ? "Select a nonempty document up to 10 MB."
          : msg === "text"
            ? "No readable plain text found in this message."
            : msg === "expired"
              ? "Session expired. Reconnect to continue."
              : "Could not finish. Check account permissions, sign-in and popup settings.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h2>Apps & connected accounts</h2>
      {active&&<PersistentApps active={active}/>}
      <section className="persistent-apps"><h3>Work in your apps</h3><p>Prepare and review the exact email, calendar event or document, then save it directly using the provider API or export it.</p><div className="toolrow">{[["Gmail draft",0],["Outlook draft",1],["Google Calendar event",2],["Apple Calendar event",3],["Word document",4]].map(([name,id])=><button key={id} onClick={()=>reviewDraft(Number(id),"","")}>{name}</button>)}</div></section>
      <h3>Use an app in the current chat</h3>
      <p>
        Read-only access for this chat session. Search your account, then select
        one item to attach. Sending the chat shares that item with your lawyer
        service.
      </p>
      <input
        type="search"
        placeholder="Search available connections"
        aria-label="Search available connections"
        value={filter}
        onChange={(e) => filterApps(e.target.value)}
      />
      <div className="toolrow">
        {(
          [
            "Gmail",
            "Outlook",
            "Google Drive",
            "Google Calendar",
            "OneDrive",
          ] as const
        ).map(
          (p, i) =>
            p.toLowerCase().includes(filter.toLowerCase()) && (
              <button
                key={p}
                disabled={busy}
                aria-pressed={provider === p}
                onClick={() => choose(p)}
              >
                {i === 2 || i === 4 ? (
                  <HardDrive size={17} />
                ) : (
                  <Mark id={i === 3 ? 2 : i} />
                )}
                {p}
                {sessions[p] && sessions[p]!.until > Date.now()
                  ? " · Connected"
                  : ""}
              </button>
            ),
        )}
      </div>
      <p>
        {provider} ·{" "}
        {provider === "Google Calendar"
          ? "Read calendar events"
          : provider.includes("Drive")
            ? "Read files"
            : "Read email"}{" "}
        · {session ? "Connected for this session" : "Disconnected"}
        {session && checked[provider] && (
          <> · Last read {new Date(checked[provider]!).toLocaleTimeString()}</>
        )}
      </p>
      {!configured(provider) && !linked ? (
        <article>
          <strong>Setup required</strong>
          <p>
            This connection is available only after administrator setup and required scope verification. Ask your administrator to configure{" "}
            {provider === "Outlook" || provider === "OneDrive"
              ? "Microsoft"
              : "Google"}{" "}
            sign-in for this site.
          </p>
        </article>
      ) : !session ? (
        <button
          className="primary"
          disabled={busy || (configured(provider) && !ready)}
          onClick={() =>
            run(async () => {
              const candidate = configured(provider)?await authorize(provider):await linkedSession();
              await searchAccount(provider, candidate, "");
              if (!live.current) return;
              record((prev) => ({ ...prev, [provider]: Date.now() }));
              set((prev) => ({ ...prev, [provider]: candidate }));
            })
          }
        >
          Connect {provider} for this chat
        </button>
      ) : (
        <>
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await forget(provider);
                set({ ...sessions, [provider]: undefined });
                list(null);
                search("");
              })
            }
          >
            Disconnect {provider}
          </button>
          <p>
            Disconnect clears this session. You can revoke permissions in your
            provider account.
          </p>
          <form
            className="toolrow"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy)
                run(async () => {
                  list(null);
                  const rows = await searchAccount(provider, session, query);
                  record((prev) => ({ ...prev, [provider]: Date.now() }));
                  if (live.current) list(rows);
                });
            }}
          >
            <input
              value={query}
              placeholder={
                provider.includes("Drive")
                  ? "Find PDF, DOCX or TXT"
                  : provider === "Google Calendar"
                    ? "Find upcoming events"
                    : "Find messages"
              }
              onChange={(e) => search(e.target.value)}
            />
            <button className="primary" disabled={busy}>
              {query
                ? "Search"
                : provider === "Google Calendar"
                  ? "Upcoming events"
                  : provider === "OneDrive"
                    ? "Browse root"
                    : "Show recent"}
            </button>
          </form>
          {results?.length === 0 && <p>No results found.</p>}
          {results?.map((item) => (
            <div className="toolrow" key={item.id}>
              <span>{item.name}</span>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const file = await importChoice(provider, session, item);
                    if (live.current) {
                      list(null);
                      search("");
                      attach(file);
                    }
                  })
                }
              >
                Attach
              </button>
            </div>
          ))}
        </>
      )}
      {busy && <p role="status">Waiting for {provider}…</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
