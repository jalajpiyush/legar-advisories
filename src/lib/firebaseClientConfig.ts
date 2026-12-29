// Firebase web configuration is public. Service-account JSON must never be passed here.
// Preview builds can require a separate project, while production keeps the existing default.
type ClientConfig = {
  apiKey: string;
  projectId: string;
  appId: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  databaseURL?: string;
};
const allowed = new Set(["apiKey", "projectId", "appId", "authDomain", "firestoreDatabaseId", "storageBucket", "messagingSenderId", "measurementId", "databaseURL"]);

export function selectFirebaseClientConfig(defaultConfig: ClientConfig, raw: string | undefined, requireStaging = false): ClientConfig {
  if (!raw?.trim()) {
    if (requireStaging) throw new Error("Preview requires separate Firebase web configuration.");
    return defaultConfig;
  }
  let cfg: any;
  try { cfg = JSON.parse(raw); } catch { throw new Error("Invalid Firebase web configuration."); }
  if (!cfg || typeof cfg !== "object" || Array.isArray(cfg) || Object.keys(cfg).some(k => !allowed.has(k)) ||
      Object.values(cfg).some(v => typeof v !== "string") ||
      ["apiKey", "projectId", "appId", "authDomain"].some(k => !cfg[k]?.trim()))
    throw new Error("Set only Firebase public web configuration fields.");
  if (requireStaging && cfg.projectId === defaultConfig.projectId)
    throw new Error("Preview must use a different Firebase project from production.");
  return { ...cfg, firestoreDatabaseId: cfg.firestoreDatabaseId || "(default)" };
}
