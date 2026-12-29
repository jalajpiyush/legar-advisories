export type ChatMessage = {
  role: "user" | "model";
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
  client?: string;
  matter?: string;
  pinned?: boolean;
  archived?: boolean;
};

let historyKey: string | undefined;
let historyWorkspace: string | undefined;
const pulledScopes = new Set<string>();
export function setHistoryScope(userId?: string, workspace?: string) {
  historyKey = userId
    ? JSON.stringify(["legal_advisories_history", userId, workspace])
    : undefined;
  historyWorkspace = workspace;
  // Account se history pull karo (ek scope par session mein ek baar), taaki
  // logout/login ya doosre device par chats wapas milen. localStorage cache hai.
  if (historyKey && !pulledScopes.has(historyKey)) {
    pulledScopes.add(historyKey);
    const key = historyKey;
    const ws = workspace || "default-workspace";
    void import("./cloudStore")
      .then(async ({ pullChatHistory, pushChatHistory }) => {
        const server = await pullChatHistory(ws, userId);
        if (historyKey !== key) { pulledScopes.delete(key); return; }
        if (server === null) {
          pulledScopes.delete(key);
          return;
        }
        // Merge id se; dono jagah ho to naya updatedAt jeete, kuch ghume nahi.
        const byId = new Map<string, HistoryItem>();
        for (const item of [...server, ...getHistory()]) {
          if (!item || typeof item !== "object" || !item.id) continue;
          const old = byId.get(String(item.id));
          if (!old || (item.updatedAt || 0) >= (old.updatedAt || 0))
            byId.set(String(item.id), item);
        }
        const merged = [...byId.values()].sort(
          (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0),
        );
        try { localStorage.setItem(key, JSON.stringify(merged)); } catch {}
        if (typeof window !== "undefined")
          window.dispatchEvent(new Event("history-updated"));
        if (JSON.stringify(merged) !== JSON.stringify(server))
          pushChatHistory(ws, merged, userId);
      })
      .catch(() => { pulledScopes.delete(key); });
  }
}

export function getHistory(): HistoryItem[] {
  try {
    if (!historyKey) return [];
    const data = localStorage.getItem(historyKey);
    const parsed = data ? JSON.parse(data) : [];
    return (Array.isArray(parsed) ? parsed : [])
      .filter((item: any) => item && typeof item === "object" && item.id)
      .sort(
        (a: HistoryItem, b: HistoryItem) =>
          (b.updatedAt || 0) - (a.updatedAt || 0),
      );
  } catch (e) {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]) {
  if (!historyKey) return;
  localStorage.setItem(historyKey, JSON.stringify(items));
  // Account mein bhi save karo (debounced cloudStore mein hai).
  const ws = historyWorkspace || "default-workspace";
  const key = historyKey;
  const uid = JSON.parse(key)[1];
  void import("./cloudStore")
    .then(({ pushChatHistory }) => pushChatHistory(ws, items, uid))
    .catch(() => {});
  // dispatch an event so other components can know about the change
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event("history-updated"));
}

export function addHistoryItem(
  title: string,
  type: string = "Chat",
  messages: ChatMessage[] = [],
  labels: Pick<HistoryItem, "client" | "matter"> = {},
): string {
  const items = getHistory();
  const id = Math.random().toString(36).substring(2, 9);
  const newItem: HistoryItem = {
    id,
    ...labels,
    title,
    type,
    date: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    iconName: type === "Chat" ? "MessageSquare" : "Wand2",
    bg: "bg-blue-100",
    color: "text-blue-600",
    messages,
    updatedAt: Date.now(),
  };
  saveHistory([newItem, ...items]);
  return id;
}

export function updateHistoryItemMessages(id: string, messages: ChatMessage[]) {
  const items = getHistory();
  const itemIndex = items.findIndex((item) => item.id === id);
  if (itemIndex > -1) {
    items[itemIndex].messages = messages;
    items[itemIndex].updatedAt = Date.now();
    saveHistory(items);
  }
}

export function deleteHistoryItem(id: string) {
  const items = getHistory();
  saveHistory(items.filter((item) => item.id !== id));
}

export function renameHistoryItem(id: string, newTitle: string) {
  const items = getHistory();
  const itemIndex = items.findIndex((item) => item.id === id);
  if (itemIndex > -1) {
    items[itemIndex].title = newTitle;
    items[itemIndex].updatedAt = Date.now();
    saveHistory(items);
  }
}

export function getHistoryItem(id: string): HistoryItem | undefined {
  return getHistory().find((item) => item.id === id);
}

export function updateChat(
  id: string,
  change: Partial<
    Pick<HistoryItem, "client" | "matter" | "pinned" | "archived" | "title">
  >,
) {
  const list = getHistory();
  const row = list.find((x) => x.id === id);
  if (row) {
    Object.assign(row, change);
    saveHistory(list);
  }
}
