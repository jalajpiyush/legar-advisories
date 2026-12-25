import type { PublicClientApplication } from "@azure/msal-browser";
export type Provider =
  "Gmail" | "Outlook" | "Google Drive" | "OneDrive" | "Google Calendar";
export type Choice = { id: string; name: string; type?: string; size?: string };
const googleId = import.meta.env?.VITE_GOOGLE_CLIENT_ID;
const microsoftId = import.meta.env?.VITE_MICROSOFT_CLIENT_ID;
export function googleWorkspacePermitted(p:Provider){
  return p==="Outlook"||p==="OneDrive"?import.meta.env?.VITE_MICROSOFT_WORKSPACE_SCOPES_VERIFIED==="1":import.meta.env?.VITE_GOOGLE_WORKSPACE_SCOPES_VERIFIED==="1";
}
// Reading message content and writing documents/events require distinct verified permissions.
export function directWorkspacePermitted(p:Provider){
 return googleWorkspacePermitted(p)&&(p==="Outlook"||p==="OneDrive"?import.meta.env?.VITE_MICROSOFT_DIRECT_SCOPES_VERIFIED==="1":import.meta.env?.VITE_GOOGLE_DIRECT_SCOPES_VERIFIED==="1");
}
export function configured(p: Provider) {
  if(!googleWorkspacePermitted(p))return false;
  return Boolean(p === "Outlook" || p === "OneDrive" ? microsoftId : googleId);
}
type Grant = {
  access_token: string;
  expires_in: number;
  scope: string;
  error?: string;
};
type GoogleAuth = {
  initTokenClient: (args: {
    client_id: string;
    scope: string;
    include_granted_scopes: boolean;
    callback: (result: Grant) => void;
    error_callback: () => void;
  }) => { requestAccessToken: () => void };
};
let ms: PublicClientApplication | undefined;
let gis: GoogleAuth | undefined;
export async function initAccount(p: Provider) {
  if (!configured(p)) return;
  if (p === "Outlook" || p === "OneDrive") {
    if (!ms) {
      const { PublicClientApplication } = await import("@azure/msal-browser");
      const client = new PublicClientApplication({
        auth: {
          clientId: microsoftId,
          authority: "https://login.microsoftonline.com/common",
          redirectUri: location.origin + "/oauth-return.html",
        },
        cache: { cacheLocation: "memoryStorage" },
      });
      await client.initialize();
      ms = client;
    }
  } else if (!gis) {
    await new Promise<void>((ok, fail) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = () => {
        gis = (window as any).google?.accounts.oauth2;
        gis ? ok() : fail();
      };
      script.onerror = () => fail();
      document.head.append(script);
    });
  }
}
export type Session = { token: string; until: number };
export async function authorize(p: Provider, explicitScope?:string): Promise<Session> {
  if(!googleWorkspacePermitted(p))throw Error("This provider permission is unavailable until verification is complete.");
  if (p === "Outlook" || p === "OneDrive") {
    const result = await ms!.acquireTokenPopup({
      scopes: [explicitScope||(p === "OneDrive" ? "Files.Read" : "Mail.Read")],
      prompt: "select_account",
    });
    return {
      token: result.accessToken,
      until: result.expiresOn?.getTime() || Date.now() + 300000,
    };
  }
  const scope = explicitScope || (
    "https://www.googleapis.com/auth/" +
    (p === "Gmail"
      ? "gmail.readonly"
      : p === "Google Calendar"
        ? "calendar.events.readonly"
        : "drive.readonly"));
  return new Promise((resolve, reject) => {
    gis!
      .initTokenClient({
        client_id: googleId,
        scope,
        include_granted_scopes: false,
        error_callback: () => reject(),
        callback: (r) => {
          if (r.error || !r.access_token || !r.scope.split(" ").includes(scope))
            return reject();
          resolve({
            token: r.access_token,
            until: Date.now() + Number(r.expires_in) * 1000,
          });
        },
      })
      .requestAccessToken();
  });
}
export async function forget(p: Provider) {
  if ((p === "OneDrive" || p === "Outlook") && ms) await ms.clearCache();
}
const base = {
  OneDrive: "https://graph.microsoft.com/v1.0/me/drive",
  "Google Calendar":
    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
  Gmail: "https://gmail.googleapis.com/gmail/v1/users/me/messages",
  Outlook: "https://graph.microsoft.com/v1.0/me/messages",
  "Google Drive": "https://www.googleapis.com/drive/v3/files",
};
async function get(p: Provider, session: Session, path: string) {
  if (session.until <= Date.now()) throw Error("expired");
  const response = await fetch(base[p] + path, {
    headers: {
      Authorization: "Bearer " + session.token,
      ...(p === "Outlook"
        ? { Prefer: 'outlook.body-content-type="text"' }
        : {}),
    },
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw Error(response.status === 401 ? "expired" : "request");
  return response;
}
const doc = "application/vnd.google-apps.document";
const supported = [
  doc,
  "text/plain",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
export async function searchAccount(
  p: Provider,
  s: Session,
  q: string,
): Promise<Choice[]> {
  const query = q.trim();
  if (p === "Google Calendar") {
    const search = new URLSearchParams({
      q: query,
      singleEvents: "true",
      orderBy: "startTime",
      timeMin: new Date().toISOString(),
      maxResults: "25",
      fields: "items(id,summary,start)",
    });
    const data = await (await get(p, s, "?" + search)).json();
    return (data.items || []).map((item: any) => ({
      id: item.id,
      name: [
        item.start.dateTime || item.start.date,
        item.summary || "Calendar event",
      ].join(" · "),
    }));
  }
  if (p === "OneDrive") {
    const target = query
      ? "/root/search(q='" +
        encodeURIComponent(query.replaceAll("'", "''")) +
        "')"
      : "/root/children";
    const data = await (
      await get(p, s, target + "?$select=id,name,file,size&$top=40")
    ).json();
    return (data.value || [])
      .filter(
        (item: any) =>
          item.file && supported.slice(1).includes(item.file.mimeType),
      )
      .map((item: any) => ({
        id: item.id,
        name: item.name,
        size: String(item.size),
        type: item.file.mimeType,
      }));
  }
  if (p === "Google Drive") {
    const where =
      "trashed=false and (" +
      supported.map((t) => "mimeType='" + t + "'").join(" or ") +
      ")" +
      (query
        ? " and name contains '" +
          query.replaceAll("\\", "\\\\").replaceAll("'", "\\'") +
          "'"
        : "");
    const r = await (
      await get(
        p,
        s,
        "?" +
          new URLSearchParams({
            q: where,
            fields: "files(id,name,mimeType,size)",
            pageSize: "20",
            orderBy: "modifiedTime desc",
          }),
      )
    ).json();
    return r.files.map((f: any) => ({
      id: f.id,
      name: f.name,
      type: f.mimeType,
      size: f.size,
    }));
  }
  if (p === "Outlook") {
    const params = new URLSearchParams({
      $top: "12",
      $select: "id,subject",
      ...(query
        ? { $search: JSON.stringify(query) }
        : { $orderby: "receivedDateTime desc" }),
    });
    const r = await (await get(p, s, "?" + params)).json();
    return r.value.map((m: any) => ({
      id: m.id,
      name: m.subject || "(No subject)",
    }));
  }
  const r = await (
    await get(p, s, "?" + new URLSearchParams({ q: query, maxResults: "10" }))
  ).json();
  return Promise.all(
    (r.messages || []).map(async ({ id }: { id: string }) => {
      const m = await (
        await get(
          p,
          s,
          "/" +
            encodeURIComponent(id) +
            "?format=metadata&metadataHeaders=Subject",
        )
      ).json();
      return {
        id,
        name:
          m.payload.headers?.find(
            (h: any) => h.name.toLowerCase() === "subject",
          )?.value || "(No subject)",
      };
    }),
  );
}
function gmailText(part: any): string {
  if (part.filename) return "";
  if (part.mimeType === "text/plain" && part.body?.data) {
    const data = atob(part.body.data.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(
      Uint8Array.from(data, (c) => c.charCodeAt(0)),
    );
  }
  return (part.parts || []).map(gmailText).filter(Boolean).join("\n");
}
export async function importChoice(p: Provider, s: Session, item: Choice) {
  const path = "/" + encodeURIComponent(item.id);
  if (p === "Google Calendar") {
    const event = await (
      await get(p, s, path + "?fields=summary,start,end,location,description")
    ).json();
    return new File(
      [
        [
          event.summary,
          event.start.dateTime || event.start.date,
          event.end.dateTime || event.end.date,
          event.location,
          event.description,
        ]
          .filter(Boolean)
          .join("\n"),
      ],
      "event.txt",
      { type: "text/plain" },
    );
  }
  if (p === "OneDrive") {
    if (Number(item.size) > 10485760) throw Error("size");
    const metadata = await (
      await get(
        p,
        s,
        "/items" + path + "?$select=id,@microsoft.graph.downloadUrl",
      )
    ).json();
    const link = new URL(metadata["@microsoft.graph.downloadUrl"]);
    if (link.protocol !== "https:" || link.username || link.password)
      throw Error("request");
    const response = await fetch(link, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error("request");
    const blob = await response.blob();
    if (!blob.size || blob.size > 10485760) throw Error("size");
    return new File([blob], item.name, { type: item.type });
  }
  if (p === "Google Drive") {
    if (Number(item.size) > 10485760) throw Error("size");
    const native = item.type === doc;
    const r = await get(
      p,
      s,
      path + (native ? "/export?mimeType=text%2Fplain" : "?alt=media"),
    );
    const blob = await r.blob();
    if (!blob.size || blob.size > 10485760) throw Error("size");
    return new File([blob], item.name + (native ? ".txt" : ""), {
      type: native ? "text/plain" : item.type,
    });
  }
  const data = await (
    await get(p, s, path + (p === "Gmail" ? "?format=full" : "?$select=body"))
  ).json();
  const body = p === "Gmail" ? gmailText(data.payload) : data.body?.content;
  if (!body?.trim()) throw Error("text");
  return new File(
    [item.name + "\n\n" + body],
    item.name.slice(0, 120) + ".txt",
    { type: "text/plain" },
  );
}
