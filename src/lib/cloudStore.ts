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
  const raw = await pullCloud('settings');
  if (!raw) { pushSettingsToCloud(); return; }
  try {
    const saved = JSON.parse(raw);
    for (const k of SETTINGS_KEYS) {
      if (typeof saved[k] === 'string') localStorage.setItem(k, saved[k]);
    }
  } catch { /* kharab data: local hi chalega */ }
}

export async function pullWorkspacesFromCloud() {
  const raw = await pullCloud('workspaces');
  if (!raw) {
    const local = localStorage.getItem('legal_advisories_workspaces');
    if (local) pushCloud('workspaces', local);
    return;
  }
  try {
    const server = JSON.parse(raw);
    const local = JSON.parse(localStorage.getItem('legal_advisories_workspaces') || '[]');
    if (Array.isArray(server)) {
      const merged = mergeById(server, Array.isArray(local) ? local : []);
      localStorage.setItem('legal_advisories_workspaces', JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent('workspace-changed', { detail: {} }));
      if (merged.length !== server.length) pushCloud('workspaces', JSON.stringify(merged));
    }
  } catch { /* local hi chalega */ }
}

export function pushWorkspacesToCloud() {
  const local = localStorage.getItem('legal_advisories_workspaces');
  if (local) pushCloud('workspaces', local);
}
