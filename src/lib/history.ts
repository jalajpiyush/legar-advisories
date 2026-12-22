export type ChatMessage = {
  role: 'user' | 'model';
  content: string;
  displayText?: string;
};

export type HistoryItem = {
  id: string;
  title: string;
  type: string;
  date: string;
  iconName: string;
  bg: string;
  color: string;
  messages?: ChatMessage[];
  updatedAt: number;
};

let historyKey:string|undefined;
let historyUserId:string|undefined;
let historyWorkspace:string|undefined;
let syncTimer: ReturnType<typeof setTimeout>|undefined;
let pulling=false;

// Chat history Firestore mein bhi save hoti hai (backend /api/user/chat-history),
// taaki logout/login ya doosre device par wahi chats wapas milen.
// localStorage sirf tez cache hai; design/UI bilkul waisa hi hai.
async function authHeader(): Promise<Record<string,string>|null> {
  try {
    const { auth } = await import('./auth');
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch { return null; }
}
async function pushHistoryToServer(items: HistoryItem[]) {
  if (!historyUserId) return;
  const headers = await authHeader();
  if (!headers) return;
  try {
    await fetch('/api/user/chat-history', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ workspace: historyWorkspace || 'default-workspace', items }),
    });
  } catch { /* cache local mein hai, agle save par phir try hoga */ }
}
async function pullHistoryFromServer() {
  if (!historyUserId || pulling) return;
  pulling = true;
  try {
    const headers = await authHeader();
    if (!headers) return;
    const res = await fetch(`/api/user/chat-history?workspace=${encodeURIComponent(historyWorkspace || 'default-workspace')}`, { headers });
    if (!res.ok) return;
    const data = await res.json().catch(() => ({}));
    const serverItems: HistoryItem[] = Array.isArray(data.items) ? data.items : [];
    if (!serverItems.length) {
      const local = getHistory();
      if (local.length) void pushHistoryToServer(local);
      return;
    }
    const byId = new Map<string, HistoryItem>();
    for (const item of [...serverItems, ...getHistory()]) {
      const prev = byId.get(item.id);
      if (!prev || (item.updatedAt || 0) >= (prev.updatedAt || 0)) byId.set(item.id, item);
    }
    const merged = [...byId.values()].sort((a,b) => (b.updatedAt||0)-(a.updatedAt||0));
    if (historyKey) localStorage.setItem(historyKey, JSON.stringify(merged));
    if (typeof window !== "undefined") window.dispatchEvent(new Event("history-updated"));
    if (merged.length !== serverItems.length) void pushHistoryToServer(merged);
  } catch { /* offline: local cache se kaam chalega */ }
  finally { pulling = false; }
}

export function setHistoryScope(userId?:string,workspace?:string){
  const changed = userId !== historyUserId || workspace !== historyWorkspace;
  historyUserId = userId;
  historyWorkspace = workspace;
  historyKey=userId?JSON.stringify(["legal_advisories_history",userId,workspace]):undefined;
  if (changed && userId) void pullHistoryFromServer();
}

export function getHistory(): HistoryItem[] {
  try {
    if(!historyKey)return [];
    const data = localStorage.getItem(historyKey);
    return data ? JSON.parse(data).sort((a: HistoryItem, b: HistoryItem) => (b.updatedAt || 0) - (a.updatedAt || 0)) : [];
  } catch (e) {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]) {
  if(!historyKey)return;
  localStorage.setItem(historyKey, JSON.stringify(items));
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { void pushHistoryToServer(items); }, 800);
  // dispatch an event so other components can know about the change
  if (typeof window !== "undefined") window.dispatchEvent(new Event("history-updated"));
}

export function addHistoryItem(title: string, type: string = "Chat", messages: ChatMessage[] = []): string {
  const items = getHistory();
  const id = Math.random().toString(36).substring(2, 9);
  const newItem: HistoryItem = {
    id,
    title,
    type,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    iconName: type === "Chat" ? "MessageSquare" : "Wand2",
    bg: "bg-blue-100",
    color: "text-blue-600",
    messages,
    updatedAt: Date.now()
  };
  saveHistory([newItem, ...items]);
  return id;
}

export function updateHistoryItemMessages(id: string, messages: ChatMessage[]) {
  const items = getHistory();
  const itemIndex = items.findIndex(item => item.id === id);
  if (itemIndex > -1) {
    items[itemIndex].messages = messages;
    items[itemIndex].updatedAt = Date.now();
    saveHistory(items);
  }
}

export function deleteHistoryItem(id: string) {
  const items = getHistory();
  saveHistory(items.filter(item => item.id !== id));
}

export function renameHistoryItem(id: string, newTitle: string) {
  const items = getHistory();
  const itemIndex = items.findIndex(item => item.id === id);
  if (itemIndex > -1) {
    items[itemIndex].title = newTitle;
    items[itemIndex].updatedAt = Date.now();
    saveHistory(items);
  }
}

export function getHistoryItem(id: string): HistoryItem | undefined {
  return getHistory().find(item => item.id === id);
}
