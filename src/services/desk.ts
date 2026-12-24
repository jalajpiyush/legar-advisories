import { assignments, analyze } from "./assignments";
import { controls } from "./control";
import { repairAnswer, urgentGuidance } from "./intake";
import { unlinkSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { AuthRequest } from "../middleware/auth";
import type { Response, NextFunction } from "express";

function fail(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status });
}
function field(v: unknown, max = 120) {
  if (typeof v !== "string" || !v.trim() || v.length > max)
    fail("Missing or oversized field");
  return v.trim();
}
export function deskStore(
  file = path.resolve("../legal-data/workspace.db"),
  keyFile?: string,
  provider = analyze,
) {
  if (file !== ":memory:")
    mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS matter_notes(id TEXT PRIMARY KEY,uid TEXT,scope TEXT,kind TEXT,body TEXT,date TEXT);
 CREATE INDEX IF NOT EXISTS matter_owner ON matter_notes(uid,scope,date);
 CREATE TABLE IF NOT EXISTS clients(id TEXT PRIMARY KEY,name TEXT);
 CREATE TABLE IF NOT EXISTS access(client TEXT,uid TEXT,role TEXT,PRIMARY KEY(client,uid));
 CREATE TABLE IF NOT EXISTS restricted_matters(id TEXT PRIMARY KEY,parent TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS by_parent ON restricted_matters(parent);
 CREATE TRIGGER IF NOT EXISTS remove_matter_permissions AFTER DELETE ON access BEGIN
 DELETE FROM access WHERE uid=old.uid AND client IN (SELECT id FROM restricted_matters WHERE parent=old.client);
 END;
 CREATE TABLE IF NOT EXISTS versions(id TEXT,client TEXT,v INTEGER,title TEXT,body TEXT,author TEXT,status TEXT,reviewer TEXT,note TEXT,created INTEGER,PRIMARY KEY(id,v));
 CREATE TABLE IF NOT EXISTS replies(id TEXT PRIMARY KEY,uid TEXT,day TEXT,vote TEXT,bonus INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS daily ON replies(uid,day);`);
  const queue = assignments(db, provider);
  const control = controls(db, keyFile);
  const rows = (sql: string, ...args: string[]) =>
    db.prepare(sql).all(...args) as any[];
  function run(uid: string, b: any): any {
    const day = new Date().toISOString().slice(0, 10);
    if (b?.action === "allowance") {
      const { daily, bonus } = control.config();
      return { daily, bonus };
    }
    if (b?.action === "control") return control.admin(uid, b.command);
    db.prepare("INSERT OR IGNORE INTO people(uid) VALUES(?)").run(uid);
    const cfg = control.config(),
      account = control.person(uid);
    const daily =
      (rows("SELECT amount FROM daily_budgets WHERE uid=?", uid)[0]?.amount ??
        cfg.daily) + (account.day === day ? account.extra : 0);
    const wallet = () => {
      const personal = rows(
        "SELECT " +
          daily +
          "-count(*)+coalesce(sum(bonus),0) credits,coalesce(sum(bonus),0) earned FROM replies WHERE uid=? AND day=?",
        uid,
        day,
      )[0];
      const remaining = cfg.pool
        ? Math.max(
            0,
            cfg.pool -
              Number(
                rows("SELECT count(*) n FROM replies WHERE day=?", day)[0].n,
              ),
          )
        : null;
      return {
        ...personal,
        credits: Math.max(0, Math.min(personal.credits, remaining ?? Infinity)),
        poolRemaining: remaining,
      };
    };
    if (b.action === "internalGuidelines") return cfg.guidelines;
    if (b.action === "balance")
      return {
        ...wallet(),
        daily,
        limit: cfg.bonus,
        mode: cfg.mode,
        style: cfg.style,
        paused: !!account.paused,
      };
    if (
      [
        "jobs",
        "job",
        "assign",
        "reviewJob",
        "measure",
        "playbook",
        "stopJob",
      ].includes(b.action)
    )
      return queue.route(uid, b, run(uid, { action: "balance" }));
    if (b.action === "inbox") {
      if (account.paused) fail("Access paused", 403);
      return {
        items: rows(
          `SELECT a.id,a.client,a.matter,a.state,a.stage,a.created,
      CASE WHEN a.state='review' AND a.author<>? AND x.role IN ('owner','reviewer') THEN 1 ELSE 0 END priority
      FROM assignments a JOIN access x ON x.client=a.client AND x.uid=?
      WHERE a.author=? OR (a.state='review' AND x.role IN ('owner','reviewer'))
      ORDER BY priority DESC, coalesce(a.finished,a.created) DESC LIMIT 40`,
          uid,
          uid,
          uid,
        ),
      };
    }
    if (b.action === "myUsage")
      return {
        days: rows(
          "SELECT day,count(*) used,sum(bonus) earned FROM replies WHERE uid=? GROUP BY day ORDER BY day DESC LIMIT 30",
          uid,
        ),
      };
    if (b.action === "charge") {
      if (wallet().credits <= 0)
        fail("Daily credits used. Resets at midnight UTC.", 429);
      const receipt = randomUUID();
      db.prepare("INSERT INTO replies(id,uid,day) VALUES(?,?,?)").run(
        receipt,
        uid,
        day,
      );
      return { ...wallet(), receipt };
    }
    if (b.action === "reward") {
      if (!["helpful", "revise"].includes(b.vote)) fail("Choose a rating");
      const bonus = wallet().earned < cfg.bonus ? 1 : 0;
      if (
        !db
          .prepare(
            "UPDATE replies SET vote=?,bonus=? WHERE uid=? AND id=? AND day=? AND vote IS NULL",
          )
          .run(b.vote, bonus, uid, field(b.receipt), day).changes
      )
        fail("Reply already rated or expired", 409);
      return { ...wallet(), bonus };
    }
    if (b.action === "matterNotes") {
      const scope = field(b.scope, 500);
      if (b.kind) {
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(b.date) ||
          !Number.isFinite(Date.parse(b.date))
        )
          fail("Choose a valid date");
        db.prepare("INSERT INTO matter_notes VALUES(?,?,?,?,?,?)").run(
          randomUUID(),
          uid,
          scope,
          field(b.kind, 40),
          field(b.body, 10000),
          b.date,
        );
      }
      return {
        entries: rows(
          "SELECT id,kind,body,date FROM matter_notes WHERE uid=? AND scope=? ORDER BY date DESC,rowid DESC",
          uid,
          scope,
        ),
      };
    }
    if (b.action === "create") {
      const id = randomUUID();
      db.prepare("INSERT INTO clients VALUES(?,?)").run(id, field(b.name));
      db.prepare("INSERT INTO access VALUES(?,?,'owner')").run(id, uid);
      return { id };
    }
    if (b.action === "list")
      return {
        clients: rows(
          "SELECT c.id,c.name,a.role,m.parent FROM clients c JOIN access a ON c.id=a.client LEFT JOIN restricted_matters m ON m.id=c.id WHERE a.uid=?",
          uid,
        ),
        docs: rows(
          "SELECT v.id,v.client,v.v,v.title,v.body,v.status,v.author,v.note,v.reviewer FROM versions v JOIN access a ON a.client=v.client WHERE a.uid=? AND v.v=(SELECT max(v) FROM versions WHERE id=v.id) ORDER BY created DESC",
          uid,
        ),
      };
    const c = field(b.client),
      role = rows("SELECT role FROM access WHERE client=? AND uid=?", c, uid)[0]
        ?.role;
    if (!role) fail("Client access denied", 403);
    const owner = role === "owner",
      edit = owner || role === "editor";
    const parent = rows(
      "SELECT parent FROM restricted_matters WHERE id=?",
      c,
    )[0]?.parent;
    if (b.action === "restrict") {
      if (!owner || parent)
        fail("Only a client owner can create a restricted matter", 403);
      const id = randomUUID();
      const name =
        rows("SELECT name FROM clients WHERE id=?", c)[0].name +
        " / " +
        field(b.name, 120);
      db.prepare("INSERT INTO clients VALUES(?,?)").run(id, name);
      db.prepare("INSERT INTO restricted_matters VALUES(?,?)").run(id, c);
      db.prepare("INSERT INTO access VALUES(?,?,'owner')").run(id, uid);
      db.prepare(
        "INSERT INTO events(at,actor,event,detail) VALUES(?,?,?,?)",
      ).run(Date.now(), uid, "Restricted matter created", id);
      return { id };
    }
    if (b.action === "members" && owner)
      return { members: rows("SELECT uid,role FROM access WHERE client=?", c) };
    if (b.action === "grant" && owner) {
      const member = field(b.member, 128);
      if (member === uid) fail("The owner cannot be changed");
      if (parent && b.role !== "remove") {
        const base = rows(
          "SELECT role FROM access WHERE client=? AND uid=?",
          parent,
          member,
        )[0]?.role;
        if (!base || (base !== b.role && b.role !== "viewer"))
          fail("Grant this role on the parent client first", 403);
      }
      if (b.role === "remove")
        db.prepare("DELETE FROM access WHERE client=? AND uid=?").run(
          c,
          member,
        );
      else if (["viewer", "editor", "reviewer"].includes(b.role))
        db.prepare(
          "INSERT INTO access VALUES(?,?,?) ON CONFLICT(client,uid) DO UPDATE SET role=excluded.role",
        ).run(c, member, b.role);
      else fail("Invalid role");
      if (!parent && b.role !== "remove")
        db.prepare(
          "DELETE FROM access WHERE client IN (SELECT id FROM restricted_matters WHERE parent=?) AND uid=? AND role NOT IN ('viewer',?)",
        ).run(c, member, b.role);
      db.prepare(
        "INSERT INTO events(at,actor,event,detail) VALUES(?,?,?,?)",
      ).run(
        Date.now(),
        uid,
        "Access changed",
        JSON.stringify({ client: c, member, role: b.role }),
      );
      return {};
    }
    const id = b.id ? field(b.id) : randomUUID();
    const version = rows(
      "SELECT * FROM versions WHERE id=? AND client=? ORDER BY v DESC LIMIT 1",
      id,
      c,
    )[0];
    if (b.id && !version) fail("Document unavailable", 404);
    if (b.action === "history")
      return {
        versions: rows(
          "SELECT * FROM versions WHERE id=? AND client=? ORDER BY v DESC",
          id,
          c,
        ),
      };
    if ((version?.v ?? 0) !== b.v || (version && version.status !== b.status))
      fail("The document changed. Reopen it before continuing.", 409);
    if (b.action === "save" && edit) {
      db.prepare(
        "INSERT INTO versions VALUES(?,?,?,?,?,?,'draft',NULL,NULL,?)",
      ).run(
        id,
        c,
        b.v + 1,
        field(b.title),
        field(b.body, 80000),
        uid,
        Date.now(),
      );
      return { id };
    }
    if (
      version &&
      edit &&
      b.action === "submit" &&
      ["draft", "changes"].includes(version.status)
    ) {
      db.prepare("UPDATE versions SET status='pending' WHERE id=? AND v=?").run(
        id,
        b.v,
      );
      return { id };
    }
    if (
      version &&
      (owner || role === "reviewer") &&
      version.status === "pending" &&
      ["approved", "changes"].includes(b.action)
    ) {
      if (version.author === uid)
        fail("A different person must review this version", 403);
      db.prepare(
        "UPDATE versions SET status=?,reviewer=?,note=? WHERE id=? AND v=?",
      ).run(b.action, uid, b.note ? field(b.note, 1000) : "", id, b.v);
      return { id };
    }
    fail("This action is unavailable for your role or version", 403);
  }
  const store = (uid: string, b: any) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = run(uid, b);
      if (
        [
          "history",
          "save",
          "approved",
          "changes",
          "submit",
          "job",
          "assign",
          "stopJob",
          "reviewJob",
          "playbook",
          "restrict",
          "list",
          "matterNotes",
          "members",
          "measure",
        ].includes(b.action)
      ) {
        const detail = JSON.stringify({
          client:
            typeof b.client === "string" ? b.client.slice(0, 120) : undefined,
          id:
            result.id ??
            (typeof b.id === "string" ? b.id.slice(0, 120) : undefined),
          version: Number.isInteger(b.v) ? b.v : undefined,
        });
        db.prepare(
          "INSERT INTO events(at,actor,event,detail) VALUES(?,?,?,?)",
        ).run(Date.now(), uid, "Workspace · " + b.action, detail);
      }
      db.exec("COMMIT");
      if (result.activated && keyFile) {
        try {
          unlinkSync(keyFile);
        } catch {}
      }
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  return Object.assign(store, { tick: () => queue.processNext(store) });
}
export function deskRoutes() {
  const store = deskStore(process.env.DESK_DB, process.env.ADMIN_KEY_FILE);
  const error = (e: any, res: Response) =>
    res
      .status(e.status || 500)
      .json({ error: e.status ? e.message : "Workspace unavailable" });
  return {
    tick: store.tick,
    allowance(_: AuthRequest, res: Response) {
      res.json(store("", { action: "allowance" }));
    },
    admin(req: AuthRequest, res: Response) {
      try {
        res
          .set("Cache-Control", "no-store")
          .json(store(req.user!.uid, { action: "control", command: req.body }));
      } catch (e) {
        error(e, res);
      }
    },
    action(req: AuthRequest, res: Response) {
      try {
        if (
          ["charge", "control", "internalGuidelines"].includes(req.body?.action)
        )
          fail("Invalid action");
        res
          .set("Cache-Control", "no-store")
          .json(store(req.user!.uid, req.body));
      } catch (e) {
        error(e, res);
      }
    },
    meter(req: AuthRequest, res: Response, next: NextFunction) {
      const uid = req.user!.uid;
      const q =
        req.body?.messages?.at?.(-1)?.content ??
        req.body?.prompt ??
        req.body?.message;
      if (typeof q !== "string" || (!q.trim() && !req.body?.files?.length))
        return res.status(400).json({ error: "Enter a question" });
      const urgent = urgentGuidance(q.slice(0, 3000));
      if (urgent)
        return res.json({
          message: {
            content: urgent,
            roleName: "Emergency guidance",
            model: "safety",
          },
        });
      const balance = store(uid, { action: "balance" });
      res.locals.guidelines = store(uid, { action: "internalGuidelines" });
      res.locals.mode = balance.mode;
      res.locals.style = balance.style;
      if (balance.paused || balance.mode === "paused")
        return res
          .status(403)
          .json({ error: "Chat is paused by the administrator." });
      if (balance.credits <= 0)
        return res
          .status(429)
          .json({ error: "Daily credits used. Resets at midnight UTC." });
      const json = res.json.bind(res);
      const send = (result: any) =>
        res.locals.streaming
          ? res.end(JSON.stringify(result) + "\n")
          : json(result);
      res.json = (data: any) => {
        if (res.statusCode === 200 && data?.message) {
          const answer = repairAnswer(data.message.content || "", q);
          if (answer !== data.message.content) {
            if (req.body.action === "ai") {
              res.status(422);
              return send({
                error:
                  "Unable to revise this text. Try a shorter passage and a specific edit.",
              });
            }
            return send({
              message: {
                content: answer,
                roleName: "Intake guidance",
                model: "intake",
              },
            });
          }
          try {
            Object.assign(data.message, store(uid, { action: "charge" }));
          } catch (e) {
            res.status((e as any).status || 500);
            return send({ error: "Unable to charge a credit" });
          }
        }
        return send(data);
      };
      next();
    },
  };
}
let busy = false;
export async function localReply(messages: any[]) {
  if (busy) fail("Local assistant busy. Try again shortly.", 503);
  if (
    !messages.length ||
    messages.at(-1)?.role !== "user" ||
    messages.some((m) => typeof m?.content !== "string")
  )
    fail("Enter a message");
  const input = JSON.stringify(messages.slice(-6));
  if (input.length > 24000) fail("Shorten the conversation or document", 413);
  busy = true;
  try {
    return await new Promise<string>((resolve, reject) => {
      const proc = execFile(
        process.env.LOCAL_LM_PYTHON!,
        ["training/respond.py"],
        {
          timeout: 33000,
          maxBuffer: 64000,
          env: {
            PATH: process.env.PATH,
            HOME: process.env.HOME,
            LOCAL_LM_MODEL: process.env.LOCAL_LM_MODEL,
            HF_HUB_OFFLINE: "1",
          },
        },
        (e, out) => {
          if (e || !out.trim())
            reject(
              Object.assign(
                new Error(
                  e?.code === 2
                    ? "Document exceeds local context"
                    : "Local assistant unavailable",
                ),
                { status: 422 },
              ),
            );
          else resolve(out.trim());
        },
      );
      proc.stdin?.on("error", () => {}).end(input);
    });
  } finally {
    busy = false;
  }
}
