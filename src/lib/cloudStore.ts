// Account cloud save: user ka data Firestore mein (backend /api/user/app-data)
// save hota hai taaki logout/login ya doosre device par wapas mile.
// localStorage/IndexedDB sirf tez cache hai; design/UI waisa hi hai.
async function authHeader(): Promise<Record<string, string> | null> {
  try {
    const { auth } = await import('./auth');
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch { return null; }
}

// Cross-user leak guard: local cache kis uid ka hai, ye yaad rakho. Login par
// uid badla ho to purane user ka local data na merge hoga, na naye account
// mein push hoga — cloud se overwrite hoga (cloud khaali ho to khaali).
const OWNER_KEY = 'legal_advisories_cloud_owner_uid';
async function currentUid(): Promise<string | null> {
  try {
    const { auth } = await import('./auth');
    return auth.currentUser?.uid || null;
  } catch { return null; }
}
async function ownerChanged(): Promise<boolean> {
  const uid = await currentUid();
  if (!uid) return false;
  const owner = localStorage.getItem(OWNER_KEY);
  return !!owner && owner !== uid;
}
// Login par settings+workspaces dono pull hone ke BAAD App ye bulata hai.
export async function claimCloudOwnership() {
  const uid = await currentUid();
  if (uid) localStorage.setItem(OWNER_KEY, uid);
}

export function cloudKeyFromScope(scope: string): string {
  try {
    const [, workspace, page] = JSON.parse(scope);
    return `${page || 'app'}-${workspace || 'default'}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
  } catch { return 'app-default'; }
}

export async function pullCloud(key: string): Promise<string | null> {
  const headers = await authHeader();
  if (!headers) return null;
  try {
    const res = await fetch(`/api/user/app-data?key=${encodeURIComponent(key)}`, { headers });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return typeof data.value === 'string' && data.value ? data.value : null;
  } catch { return null; }
}

const timers = new Map<string, ReturnType<typeof setTimeout>>();
export function pushCloud(key: string, value: string) {
  const old = timers.get(key);
  if (old) clearTimeout(old);
  timers.set(key, setTimeout(async () => {
    if (await ownerChanged()) return; // purane user ka data naye account mein nahi
    const headers = await authHeader();
    if (!headers) return;
    try {
      await fetch('/api/user/app-data', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ key, value }),
      });
    } catch { /* cache local mein hai, agle save par phir try hoga */ }
  }, 800));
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
  const changed = await ownerChanged();
  const raw = await pullCloud('settings');
  if (changed) {
    // Dusra user: purani chamber/settings saaf karke sirf cloud wala rakho.
    for (const k of SETTINGS_KEYS) localStorage.removeItem(k);
  }
  if (!raw) {
    if (!changed) pushSettingsToCloud();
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
  const changed = await ownerChanged();
  const raw = await pullCloud('workspaces');
  if (!raw) {
    if (changed) {
      localStorage.removeItem('legal_advisories_workspaces');
      localStorage.removeItem('legal_advisories_active_workspace_id');
      window.dispatchEvent(new CustomEvent('workspace-changed', { detail: {} }));
    } else {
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
  pushCloud(cloudKeyFromScope(scope), value);
}

export async function syncScopedList<T>(
  scope: string,
  apply: (rows: T[]) => void,
  keyOf: (row: T) => string = (row: any) => String(row?.id),
): Promise<void> {
  const raw = await pullCloud(cloudKeyFromScope(scope));
  // Local pull ke BAAD padho, taaki pull ke dauraan hua edit ghume nahi.
  let local: T[] = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(scope) || '[]');
    if (Array.isArray(parsed)) local = parsed;
  } catch { /* kharab local: cloud wala chalega */ }
  if (raw === null) {
    // Cloud khaali ya fetch fail: local hai to account mein bhej do.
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
let chatHistoryTimer: ReturnType<typeof setTimeout> | undefined;
export function pushChatHistory(workspace: string, items: unknown[]) {
  if (chatHistoryTimer) clearTimeout(chatHistoryTimer);
  chatHistoryTimer = setTimeout(async () => {
    if (await ownerChanged()) return; // purane user ki history naye account mein nahi
    const headers = await authHeader();
    if (!headers) return;
    try {
      await fetch('/api/user/chat-history', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ workspace, items }),
      });
    } catch { /* local cache hai, agle save par phir try hoga */ }
  }, 800);
}

export async function pullChatHistory(workspace: string): Promise<any[] | null> {
  const headers = await authHeader();
  if (!headers) return null;
  try {
    const res = await fetch(
      `/api/user/chat-history?workspace=${encodeURIComponent(workspace)}`,
      { headers },
    );
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data.items) ? data.items : null;
  } catch { return null; }
}
