import React, { useState } from "react";
import { CalendarPlus, Trash2 } from "lucide-react";
import { reviewDraft } from "../components/ChatApps";
import { prepareChat } from "../lib/chatSeed";
import { pushScoped, syncScopedList } from "../lib/cloudStore";
type Task = {
  id: string;
  name: string;
  date: string;
  time?: string;
  lead?: number;
  done: boolean;
};
export function DeadlineDesk({ scope }: { scope: string }) {
  const [tasks, set] = useState<Task[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(scope) || "[]");
    } catch {
      return [];
    }
  });
  const [error, say] = useState("");
  React.useEffect(() => {
    void syncScopedList<Task>(scope, set);
  }, [scope]);
  function save(rows: Task[]) {
    try {
      localStorage.setItem(scope, JSON.stringify(rows));
      pushScoped(scope, JSON.stringify(rows));
      set(rows);
      say("");
      return true;
    } catch {
      say("Could not save. Check your browser storage.");
      return false;
    }
  }
  return (
    <section className="desk">
      <h1>Court deadlines</h1>
      <p>
        Deadlines save to your account and this device. Times use your
        device’s time zone. Alerts run only while this workspace is open in
        your browser. Import a calendar file for a separate one-hour
        reminder.
      </p>
      <div className="desk-row">
        <button
          onClick={async () => {
            try {
              const ok = (await Notification.requestPermission()) === "granted";
              localStorage.setItem(scope + "alerts", String(ok));
              say(ok ? "Desktop alerts enabled" : "Desktop alerts blocked");
            } catch {
              say("Use in-app reminders on this device.");
            }
          }}
        >
          Enable desktop alerts
        </button>
      </div>
      <form
        className="desk-row"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get("task")).trim();
          if (!name) return say("Enter a task name.");
          if (
            save([
              ...tasks,
              {
                name: [name, data.get("court")].filter(Boolean).join(" · "),
                time: String(data.get("time")),
                lead: Number(data.get("lead")),
                date: String(data.get("date")),
                id: crypto.randomUUID(),
                done: false,
              },
            ])
          )
            e.currentTarget.reset();
        }}
      >
        <input
          name="task"
          required
          placeholder="Task or filing"
          maxLength={150}
        />
        <input name="date" type="date" aria-label="Due date" required />
        <input name="court" placeholder="Court or case" />
        <input
          name="time"
          type="time"
          required
          defaultValue="09:00"
          aria-label="Filing time"
        />
        <select name="lead" aria-label="Remind me">
          <option value="60">1 hour before</option>
          <option value="1440">1 day before</option>
          <option value="0">At deadline</option>
        </select>
        <button className="solid">Add deadline</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="desk-card">
        <h2>
          {tasks.length
            ? tasks.filter((t) => t.done).length +
              " of " +
              tasks.length +
              " completed"
            : "Deadlines"}
        </h2>
        {!tasks.length && <p>No deadlines yet.</p>}
        {[...tasks]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((t) => (
            <div key={t.id} className="desk-item">
              <input
                type="checkbox"
                aria-label={"Complete " + t.name}
                checked={t.done}
                onChange={() =>
                  save(
                    tasks.map((x) =>
                      x.id === t.id ? { ...x, done: !x.done } : x,
                    ),
                  )
                }
              />
              <span>
                {t.name}
                <small>
                  {t.date} {t.time || "09:00"} ·{" "}
                  {t.done
                    ? "Completed"
                    : new Date(t.date + "T" + (t.time || "09:00")) < new Date()
                      ? "Overdue"
                      : "Pending"}
                </small>
              </span>
              <button
                title="Review calendar event"
                onClick={() =>
                  reviewDraft(
                    2,
                    t.name,
                    "Deadline for " + t.name,
                    t.date + "T" + (t.time || "09:00"),
                  )
                }
              >
                <CalendarPlus size={16} />
              </button>
              <button
                onClick={() =>
                  reviewDraft(
                    3,
                    t.name,
                    "Deadline for " + t.name,
                    t.date + "T" + (t.time || "09:00"),
                  )
                }
              >
                Calendar file
              </button>
              <button
                title="Delete deadline"
                onClick={() => {
                  if (confirm("Delete this deadline?"))
                    save(tasks.filter((x) => x.id !== t.id));
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
      </div>
      <div className="desk-row">
        <button
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("navigate", { detail: "vault" }),
            )
          }
        >
          Open Vault
        </button>
        <button
          onClick={() =>
            prepareChat("Help me prepare a compliance checklist for ")
          }
        >
          Ask the assistant
        </button>
      </div>
    </section>
  );
}

export function DeadlineWatch({ scope }: { scope: string }) {
  const [alert, show] = useState("");
  React.useEffect(() => {
    function check() {
      try {
        const tasks: Task[] = JSON.parse(localStorage.getItem(scope) || "[]");
        const due = tasks.filter(
          (t) =>
            !t.done &&
            t.time &&
            Date.now() >=
              Date.parse(t.date + "T" + t.time) - (t.lead || 0) * 60000 &&
            !localStorage.getItem(scope + t.id),
        );
        if (!due.length) return;
        show(
          due.map((t) => t.name + " · " + t.date + " " + t.time).join(" / "),
        );
        due.forEach((t) => localStorage.setItem(scope + t.id, "1"));
        if (
          localStorage.getItem(scope + "alerts") === "true" &&
          Notification.permission === "granted"
        )
          new Notification("Court deadline reminder", {
            body: "Open Legal Advisories to review your deadlines.",
          });
      } catch {}
    }
    check();
    // Account se deadlines pull karke phir check karo, taaki doosre device
    // par banaye deadlines is device par bhi alert dein (app khula ho tab).
    void syncScopedList<Task>(scope, () => check());
    const timer = setInterval(check, 15000);
    return () => clearInterval(timer);
  }, [scope]);
  return alert ? (
    <div
      role="alert"
      className="desk-card fixed bottom-4 right-4 z-50 max-w-[90vw]"
    >
      Deadline reminder · {alert}{" "}
      <button onClick={() => show("")}>Dismiss</button>
    </div>
  ) : null;
}
