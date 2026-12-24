import React, { useState } from "react";
import { Archive, ArchiveRestore, Ellipsis, Pin, Trash2 } from "lucide-react";
import { HistoryItem, updateChat, deleteHistoryItem } from "../lib/history";

export function groupsFor(items: HistoryItem[]) {
  const groups = new Map<string, HistoryItem[]>();
  for (const item of items) {
    const key = JSON.stringify([
      item.pinned && !item.archived ? "pin" : "group",
      item.client || "",
      item.matter || "",
    ]);
    const k = item.pinned && !item.archived ? "pin" : key;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(item);
  }
  return [...groups.entries()].sort(
    ([a], [b]) => Number(b === "pin") - Number(a === "pin"),
  );
}
export function ConversationList({
  items,
  current,
  open,
  archive,
  toggle,
}: {
  items: HistoryItem[];
  current?: string | null;
  open: (id: string | null) => void;
  archive: boolean;
  toggle: () => void;
}) {
  const [expanded,expand]=useState(true);
  const [edit, set] = useState<string>();
  return (
    <div className="threads">
      <div className="thread-heading">
        <button className="toggle-recents" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{archive ? "Archived" : "Recents"}<span aria-hidden>⌃</span></button>
        <button
          onClick={()=>{expand(true);toggle()}}
          title={archive ? "Back to conversations" : "Archived chats"}
        >
          {archive ? "Back" : <Archive size={15} />}
        </button>
      </div>
      {expanded && !items.length && archive && (
        <p>{archive ? "No archived chats." : "No matching chats"}</p>
      )}
      {expanded && groupsFor(items).map(([key, rows]) => (
        <details key={key} open>
          <summary hidden={!rows[0].client&&!rows[0].matter&&key!=="pin"}>
            {key === "pin"
              ? "Pinned"
              : [rows[0].client, rows[0].matter].filter(Boolean).join(" / ") ||
                "Unfiled"}{" "}
            · {rows.length}
          </summary>
          {rows.map((row) => (
            <div
              className="thread"
              key={row.id}
              aria-current={row.id === current ? "page" : undefined}
            >
              <button
                className="thread-name"
                title={row.title}
                onClick={() => open(row.id)}
              >
                {row.title}
                {key === "pin" && (
                  <small>
                    {[row.client, row.matter].filter(Boolean).join(" / ")}
                  </small>
                )}
              </button>
              <button
                aria-label={"Manage " + row.title}
                aria-expanded={edit === row.id}
                onClick={() => set(edit === row.id ? undefined : row.id)}
              >
                <Ellipsis size={16} />
              </button>
              {edit === row.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    const read = (n: string) =>
                      String(data.get(n) || "").trim();
                    if (read("title")) {
                      updateChat(row.id, {
                        title: read("title"),
                        client: read("client"),
                        matter: read("matter"),
                      });
                      set(undefined);
                    }
                  }}
                >
                  <label>
                    Chat title
                    <input
                      name="title"
                      defaultValue={row.title}
                      maxLength={120}
                      required
                    />
                  </label>
                  <label>
                    Client
                    <input
                      name="client"
                      defaultValue={row.client}
                      maxLength={80}
                    />
                  </label>
                  <label>
                    Matter
                    <input
                      name="matter"
                      defaultValue={row.matter}
                      maxLength={100}
                    />
                  </label>
                  <button type="submit">Save changes</button>
                  <div>
                    {!archive && (
                      <button
                        type="button"
                        onClick={() => {
                          updateChat(row.id, { pinned: !row.pinned });
                          set(undefined);
                        }}
                      >
                        <Pin size={13} />
                        {row.pinned ? "Unpin" : "Pin"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        updateChat(row.id, { archived: !archive });
                        set(undefined);
                        if (!archive && current === row.id) open(null);
                      }}
                    >
                      {archive ? (
                        <ArchiveRestore size={13} />
                      ) : (
                        <Archive size={13} />
                      )}
                      {archive ? "Restore" : "Archive"}
                    </button>
                    <button
                      type="button"
                      title="Delete chat"
                      onClick={() => {
                        if (confirm("Permanently delete this conversation?")) {
                          deleteHistoryItem(row.id);
                          set(undefined);
                          if (current === row.id) open(null);
                        }
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </details>
      ))}
    </div>
  );
}
