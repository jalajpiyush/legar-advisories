// Account cloud save: user ka data Firestore mein (backend /api/user/app-data)
// save hota hai taaki logout/login ya doosre device par wapas mile.
// localStorage/IndexedDB sirf tez cache hai; design/UI waisa hi hai.
import { auth } from './auth';

function currentUid(): string | null { return auth.currentUser?.uid || null; }
async function authHeader(uid: string): Promise<Record<string, string> | null> {
  try {
    const user = auth.currentUser;
    if (!user || user.uid !== uid) return null;
    const token = await user.getIdToken();
    return currentUid() === uid ? { Authorization: `Bearer ${token}` } : null;
  } catch { return null; }
}
const OWNER_KEY = 'legal_advisories_cloud_owner_uid';
function ownerChanged(uid = currentUid()): boolean {
  const owner = localStorage.getItem(OWNER_KEY);
  return !!uid && !!owner && owner !== uid;
}
export async function claimCloudOwnership(uid = currentUid()) {
  if (uid && currentUid() === uid) localStorage.setItem(OWNER_KEY, uid);
}
const revisions = new Map<string, string>();
const revisionKey = (uid: string, path: string, key: string) => JSON.stringify([uid, path, key]);
function warnSync(path: string, key: string, status: number) {
  console.warn("Cloud save did not complete; local data retained.", status);
  window.dispatchEvent(new CustomEvent("cloud-sync-conflict", { detail: { path, key, status } }));
}
async function readCloud(uid: string, path: string, parameter: string, key: string) {
  const headers = await authHeader(uid);
  if (!headers) return null;
  try {
    const res = await fetch(`/api/user/${path}?${parameter}=${encodeURIComponent(key)}`, { headers });
    if (!res.ok || currentUid() !== uid) return null;
    const data = await res.json();
    if (currentUid() !== uid || typeof data.revision !== "string") return null;
    revisions.set(revisionKey(uid, path, key), data.revision);
    return data;
  } catch { return null; }
}
const timers = new Map<string, ReturnType<typeof setTimeout>>();
function queueSave(uid: string, path: string, parameter: string, key: string, value: any) {
  const id = revisionKey(uid, path, key);
  const old = timers.get(id);
  if (old) clearTimeout(old);
  timers.set(id, setTimeout(async () => {
    timers.delete(id);
    if (currentUid() !== uid || ownerChanged(uid)) return;
    const headers = await authHeader(uid);
    if (!headers) return;
    let revision = revisions.get(id);
    if (!revision) {
      const data = await readCloud(uid, path, parameter, key);
      // Do not overwrite an existing remote record when no baseline was read.
      if (!data || (path === "app-data" ? data.value !== "" : !Array.isArray(data.items) || data.items.length)) {
        revisions.delete(id);
        if (currentUid() === uid) warnSync(path, key, 409);
        return;
      }
      revision = data.revision;
    }
    if (currentUid() !== uid || ownerChanged(uid)) return;
    try {
      const res = await fetch(`/api/user/${path}`, {
        method: "PUT", headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ [parameter]: key, ...value, revision }),
      });
      if (currentUid() !== uid) return;
      if (!res.ok) { warnSync(path, key, res.status); return; }
      const result = await res.json();
      if (currentUid() === uid && typeof result.revision === "string") revisions.set(id, result.revision);
    } catch { if (currentUid() === uid) warnSync(path, key, 503); }
  }, 800));
}

export function cloudKeyFromScope(scope: string): string {
  try {
    const [, workspace, page] = JSON.parse(scope);
    return `${page || 'app'}-${workspace || 'default'}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
  } catch { return 'app-default'; }
}

export async function pullCloud(key: string, uid = currentUid()): Promise<string | null> {
  if (!uid) return null;
  const data = await readCloud(uid, "app-data", "key", key);
  return typeof data?.value === "string" ? data.value : null;
}
export function pushCloud(key: string, value: string, uid = currentUid()) {
  if (uid && currentUid() === uid && !ownerChanged(uid)) queueSave(uid, "app-data", "key", key, { value });
}

// List wale data ke liye: server + local dono jod do (id se), kuch ghume nahi.
export function mergeById<T extends { id: any }>(server: T[], local: T[]): T[] {
  const byId = new Map<string, T>();
  for (const item of [...server, ...local]) byId.set(String(item.id), item);
  return [...byId.values()];
}

const SETTINGS_KEYS = [
  'legal_advisories_theme', 'legal_advisories_audience_mode',
  'legal_advisories_jurisdiction', 'legal_advisories_criminal_regime',
  'legal_advisories_citation_style', 'legal_advisories_bar_council',
  'legal_advisories_bci_enrollment', 'legal_advisories_advocate_title',
  'legal_advisories_advocate_name', 'legal_advisories_chamber_name',
  'legal_advisories_chamber_address', 'legal_advisories_chamber_contact',
  'legal_advisories_watermark', 'legal_advisories_strict_statutory',
  'legal_advisories_pii_redaction', 'legal_advisories_court_fee_estimator',
  'legal_advisories_reasoning_depth', 'legal_advisories_include_stamp',
  'legal_advisories_auto_open_studio', 'legal_advisories_ai_engine',
  'legal_advisories_notify_email', 'legal_advisories_notify_push',
  'legal_advisories_notify_marketing', 'legal_advisories_data_sharing',
];

export function pushSettingsToCloud() {
  const out: Record<string, string> = {};
  for (const k of SETTINGS_KEYS) {
    const v = localStorage.getItem(k);
    if (v !== null) out[k] = v;
  }
  if (Object.keys(out).length) pushCloud('settings', JSON.stringify(out));
}

export async function pullSettingsFromCloud() {
  const uid = currentUid();
  if (!uid) return;
  const changed = ownerChanged(uid);
  const raw = await pullCloud('settings', uid);
  if (currentUid() !== uid) return;
  if (changed) {
    // Dusra user: purani chamber/settings saaf karke sirf cloud wala rakho.
    for (const k of SETTINGS_KEYS) localStorage.removeItem(k);
  }
  if (!raw) {
    if (raw === "" && !changed) pushSettingsToCloud();
    return;
  }
  try {
    const saved = JSON.parse(raw);
    for (const k of SETTINGS_KEYS) {
      if (typeof saved[k] === 'string') localStorage.setItem(k, saved[k]);
      else if (changed) localStorage.removeItem(k);
    }
  } catch { /* kharab data: local hi chalega */ }
}

export async function pullWorkspacesFromCloud() {
  const uid = currentUid();
  if (!uid) return;
  const changed = ownerChanged(uid);
  const raw = await pullCloud('workspaces', uid);
  if (currentUid() !== uid) return;
  if (!raw) {
    if (changed) {
      localStorage.removeItem('legal_advisories_workspaces');
      localStorage.removeItem('legal_advisories_active_workspace_id');
      window.dispatchEvent(new CustomEvent('workspace-changed', { detail: {} }));
    } else if (raw === "") {
      const local = localStorage.getItem('legal_advisories_workspaces');
      if (local) pushCloud('workspaces', local);
    }
    return;
  }
  try {
    const server = JSON.parse(raw);
    if (Array.isArray(server)) {
      if (changed) {
        // Dusra user: local merge/push-back band, cloud hi sach hai.
        localStorage.setItem('legal_advisories_workspaces', JSON.stringify(server));
        localStorage.removeItem('legal_advisories_active_workspace_id');
        window.dispatchEvent(new CustomEvent('workspace-changed', { detail: {} }));
      } else {
        const local = JSON.parse(localStorage.getItem('legal_advisories_workspaces') || '[]');
        const merged = mergeById(server, Array.isArray(local) ? local : []);
        localStorage.setItem('legal_advisories_workspaces', JSON.stringify(merged));
        window.dispatchEvent(new CustomEvent('workspace-changed', { detail: {} }));
        if (merged.length !== server.length) pushCloud('workspaces', JSON.stringify(merged));
      }
    }
  } catch { /* local hi chalega */ }
}

export function pushWorkspacesToCloud() {
  const local = localStorage.getItem('legal_advisories_workspaces');
  if (local) pushCloud('workspaces', local);
}

// ---- Scoped list modules (deadlines/tasks/clients/skills/research/…) ----
// Ye modules localStorage mein JSON list rakhte hain, scope [uid, workspace,
// page] hai. Wahi list account ke app-data mein bhi save/pull hoti hai taaki
// logout/login ya doosre device par wapas mile; localStorage tez cache hai.
export function pushScoped(scope: string, value: string) {
  try {
    const [uid] = JSON.parse(scope);
    if (typeof uid === "string" && uid === currentUid()) pushCloud(cloudKeyFromScope(scope), value, uid);
  } catch { /* invalid scope */ }
}

export async function syncScopedList<T>(
  scope: string,
  apply: (rows: T[]) => void,
  keyOf: (row: T) => string = (row: any) => String(row?.id),
): Promise<void> {
  let uid: string;
  try { [uid] = JSON.parse(scope); } catch { return; }
  if (uid !== currentUid()) return;
  const raw = await pullCloud(cloudKeyFromScope(scope), uid);
  if (uid !== currentUid()) return;
  // Local pull ke BAAD padho, taaki pull ke dauraan hua edit ghume nahi.
  let local: T[] = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(scope) || '[]');
    if (Array.isArray(parsed)) local = parsed;
  } catch { /* kharab local: cloud wala chalega */ }
  if (raw === null) return; // Network failure is not an empty cloud record.
  if (raw === "") {
    if (local.length) pushScoped(scope, JSON.stringify(local));
    return;
  }
  let server: T[] = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) server = parsed;
  } catch { return; }
  const byKey = new Map<string, T>();
  for (const row of [...server, ...local]) byKey.set(keyOf(row), row);
  const merged = [...byKey.values()];
  try { localStorage.setItem(scope, JSON.stringify(merged)); } catch { /* cache fail: state phir bhi update */ }
  apply(merged);
  if (typeof window !== 'undefined')
    window.dispatchEvent(new CustomEvent('cloud-data-synced', { detail: scope }));
  if (JSON.stringify(merged) !== JSON.stringify(server))
    pushScoped(scope, JSON.stringify(merged));
}

// ---- Chat history (backend /api/user/chat-history) ----
export function pushChatHistory(workspace: string, items: unknown[], uid = currentUid()) {
  if (uid && currentUid() === uid && !ownerChanged(uid))
    queueSave(uid, "chat-history", "workspace", workspace, { items });
}

export async function pullChatHistory(workspace: string, uid = currentUid()): Promise<any[] | null> {
  if (!uid) return null;
  const data = await readCloud(uid, "chat-history", "workspace", workspace);
  return Array.isArray(data?.items) ? data.items : null;
}
