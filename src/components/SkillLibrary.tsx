import React, { useEffect, useState } from "react";
import { pushScoped, syncScopedList } from "../lib/cloudStore";
import { Pencil, Trash2 } from "lucide-react";
type Skill = { id: string; name: string; prompt: string };
const defaults: Skill[] = [
  {
    id: "review",
    name: "Contract risk review",
    prompt:
      "Review the attached agreement for risks to my client. For each risk cite the clause, quote the language and propose a revision. Note any missing context.",
  },
  {
    id: "timeline",
    name: "Case chronology",
    prompt:
      "Create a chronological table of dates, events and supporting document references. Mark conflicting or missing dates.",
  },
  {
    id: "email",
    name: "Client update",
    prompt:
      "Draft a plain-language client email covering progress, open decisions and next steps. Use placeholders for unknown details.",
  },
];
export function SkillLibrary({
  scope,
  apply,
}: {
  scope: string;
  apply: (prompt: string) => void;
}) {
  const [skills, set] = useState<Skill[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(scope) || "null") ?? defaults;
    } catch {
      return defaults;
    }
  });
  useEffect(() => {
    // Cloud mein saved list hai to wahi; khaali hai to defaults hi rahenge.
    void syncScopedList<Skill>(scope, (rows) => {
      if (rows.length) set(rows);
    });
  }, [scope]);
  const [editing, edit] = useState<Skill>();
  const [query, search] = useState("");
  const [error, warn] = useState("");
  function save(list: Skill[]) {
    try {
      localStorage.setItem(scope, JSON.stringify(list));
      pushScoped(scope, JSON.stringify(list));
      set(list);
      edit(undefined);
      warn("");
    } catch {
      warn("Could not save to browser storage.");
    }
  }
  const visible = skills.filter((x) =>
    (x.name + " " + x.prompt).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <h2>Skills library</h2>
      <p>
        Saved to your account for this workspace. Using a skill adds editable
        instructions to your message.
      </p>
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editing.name.trim() || !editing.prompt.trim())
              return warn("Enter a name and instructions.");
            save([editing, ...skills.filter((x) => x.id !== editing.id)]);
          }}
        >
          <label>
            Name
            <input
              required
              maxLength={80}
              autoFocus
              value={editing.name}
              onChange={(e) => edit({ ...editing, name: e.target.value })}
            />
          </label>
          <label>
            Instructions
            <textarea
              rows={6}
              required
              maxLength={6000}
              value={editing.prompt}
              onChange={(e) => edit({ ...editing, prompt: e.target.value })}
            />
          </label>
          <button className="primary">Save skill</button>
          <button type="button" onClick={() => edit(undefined)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <div className="toolrow">
            <input
              type="search"
              aria-label="Find skills"
              placeholder="Search skills"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <button
              className="primary"
              onClick={() => {
                edit({ id: crypto.randomUUID(), name: "", prompt: "" });
                search("");
              }}
            >
              New skill
            </button>
          </div>
          {!visible.length && <p>No matching skills.</p>}
          {visible.map((x) => (
            <article key={x.id}>
              <strong>{x.name}</strong>
              <p>{x.prompt}</p>
              <button onClick={() => apply(x.prompt)}>Use skill</button>
              <button title="Edit skill" onClick={() => edit(x)}>
                <Pencil size={15} />
              </button>
              <button
                title="Delete skill"
                onClick={() => {
                  if (confirm("Remove this skill?"))
                    save(skills.filter((y) => y.id !== x.id));
                }}
              >
                <Trash2 size={15} />
              </button>
            </article>
          ))}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
