import type { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
function reject(message: string, status = 403): never {
  throw Object.assign(Error(message), { status });
}
function number(n: any, min: number, max: number) {
  if (!Number.isInteger(n) || n < min || n > max)
    reject("Check numeric limits", 400);
  return n;
}
export function controls(db: DatabaseSync, keyFile?: string) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS policy(id INTEGER PRIMARY KEY,owner TEXT,daily INTEGER,bonus INTEGER,mode TEXT,style TEXT);
 INSERT OR IGNORE INTO policy VALUES(1,NULL,20,3,'auto','standard');
 CREATE TABLE IF NOT EXISTS firm_config(id INTEGER PRIMARY KEY,pool INTEGER,guidelines TEXT);
 INSERT OR IGNORE INTO firm_config VALUES(1,0,'');
 CREATE TABLE IF NOT EXISTS daily_budgets(uid TEXT PRIMARY KEY,amount INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS people(uid TEXT PRIMARY KEY,paused INTEGER DEFAULT 0,extra INTEGER DEFAULT 0,day TEXT);
 INSERT OR IGNORE INTO people(uid) SELECT uid FROM replies UNION SELECT uid FROM access;
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,at INTEGER,actor TEXT,event TEXT,detail TEXT);`);
  const config = () =>
    db
      .prepare(
        "SELECT policy.*,pool,guidelines FROM policy JOIN firm_config USING(id)",
      )
      .get() as any;
  const person = (uid: string) =>
    db.prepare("SELECT * FROM people WHERE uid=?").get(uid) as any;
  function admin(uid: string, b: any) {
    const cfg = config();
    const admin =
      cfg.owner === uid ||
      !!process.env.ADMIN_UIDS?.split(",")
        .map((x) => x.trim())
        .includes(uid);
    const setup = !cfg.owner && !process.env.ADMIN_UIDS && !!keyFile;
    if (b.action === "access") return { admin, setup };
    const log = (event: string, detail: string) =>
      db
        .prepare("INSERT INTO events(at,actor,event,detail) VALUES(?,?,?,?)")
        .run(Date.now(), uid, event, detail);
    if (b.action === "activate" && setup) {
      if (
        typeof b.key !== "string" ||
        b.key.length < 32 ||
        b.key !== readFileSync(keyFile!, "utf8").trim()
      )
        reject("Invalid activation key");
      db.prepare("UPDATE policy SET owner=? WHERE id=1").run(uid);
      log("Owner activated", uid);
      return { activated: true };
    }
    if (!admin) reject("Administrator access required");
    if (b.action === "configure") {
      const { daily, bonus, style, mode } = b;
      if (
        !["standard", "brief", "detailed"].includes(style) ||
        !["auto", "local", "paused"].includes(mode)
      )
        reject("Invalid settings", 400);
      if (
        mode === "local" &&
        !(process.env.LOCAL_LM_MODEL && process.env.LOCAL_LM_PYTHON)
      )
        reject("Local model is not configured", 400);
      db.prepare("UPDATE policy SET daily=?,bonus=?,mode=?,style=?").run(
        number(daily, 1, 10000),
        number(bonus, 0, 100),
        mode,
        style,
      );
      const pool = number(b.pool ?? cfg.pool, 0, 1000000);
      const guidelines = b.guidelines ?? cfg.guidelines;
      if (typeof guidelines !== "string" || guidelines.length > 5000)
        reject("Use at most 5000 characters", 400);
      db.prepare("UPDATE firm_config SET pool=?,guidelines=? WHERE id=1").run(
        pool,
        guidelines,
      );
      log(
        "Settings updated",
        JSON.stringify({
          daily,
          bonus,
          mode,
          style,
          pool,
          guidelinesChanged: cfg.guidelines !== guidelines,
        }),
      );
    } else if (b.action === "revoke") {
      if (
        typeof b.target !== "string" ||
        typeof b.client !== "string" ||
        !db
          .prepare(
            "DELETE FROM access WHERE uid=? AND client=? AND role!='owner'",
          )
          .run(b.target, b.client).changes
      )
        reject("Membership cannot be revoked", 400);
      log("Membership revoked", b.target + " · " + b.client);
    } else if (b.action === "account") {
      const target = b.target;
      if (typeof target !== "string" || !person(target))
        reject("Account unavailable", 404);
      if (typeof b.paused !== "boolean" || (target === uid && b.paused))
        reject("Invalid pause request", 400);
      db.prepare(
        "UPDATE people SET paused=?,extra=?,day=date('now') WHERE uid=?",
      ).run(+b.paused, number(b.extra, 0, 10000), target);
      if (b.budget === null)
        db.prepare("DELETE FROM daily_budgets WHERE uid=?").run(target);
      else if (b.budget !== undefined)
        db.prepare("INSERT OR REPLACE INTO daily_budgets VALUES(?,?)").run(
          target,
          number(b.budget, 0, 10000),
        );
      log(
        "Chat access updated",
        target +
          " · " +
          (b.paused ? "paused" : "enabled") +
          " · " +
          b.extra +
          " extra today" +
          (b.budget === undefined
            ? ""
            : " · daily budget " + (b.budget ?? "firm default")),
      );
    } else if (b.action !== "overview") reject("Unknown action", 400);
    const all = (sql: string) => db.prepare(sql).all();
    const settings = config();
    return {
      settings: {
        pool: settings.pool,
        guidelines: settings.guidelines,
        daily: settings.daily,
        bonus: settings.bonus,
        mode: settings.mode,
        style: settings.style,
      },
      uid,
      services: {
        Local: !!(process.env.LOCAL_LM_MODEL && process.env.LOCAL_LM_PYTHON),
        Gemini: !!process.env.GEMINI_API_KEY,
        OpenAI: !!process.env.OPENAI_API_KEY,
        Email: !!(
          process.env.SMTP_HOST &&
          process.env.SMTP_USER &&
          process.env.SMTP_PASS
        ),
        Google: !!process.env.VITE_GOOGLE_CLIENT_ID,
        Microsoft: !!process.env.VITE_MICROSOFT_CLIENT_ID,
      },
      operations: all(
        "SELECT date(created/1000,'unixepoch') day,count(*) total,sum(state='failed') failed,sum(state='approved') approved,count(receipt) completed,round(avg(CASE WHEN receipt IS NOT NULL THEN (finished-created)/1000.0 END),1) seconds,sum(CASE WHEN receipt IS NOT NULL THEN json_array_length(refs) ELSE 0 END) documents,sum(CASE WHEN receipt IS NOT NULL THEN json_array_length(proof) ELSE 0 END) matches FROM assignments GROUP BY day ORDER BY day DESC LIMIT 30",
      ),
      jobs: all(
        "SELECT state,count(*) total,coalesce(sum(tokens),0) tokens FROM assignments GROUP BY state",
      ),
      people: all(
        "SELECT p.uid,p.paused,(SELECT amount FROM daily_budgets WHERE uid=p.uid) budget,CASE WHEN p.day=date('now') THEN extra ELSE 0 END extra,count(r.id) used,coalesce(sum(r.bonus),0) earned FROM people p LEFT JOIN replies r ON r.uid=p.uid AND r.day=date('now') GROUP BY p.uid ORDER BY used DESC",
      ),
      members: all("SELECT client,uid,role FROM access"),
      clients: all(
        "SELECT c.id,c.name,(SELECT count(*) FROM access WHERE client=c.id) members,(SELECT count(distinct id) FROM versions WHERE client=c.id) docs,(SELECT count(*) FROM versions v WHERE client=c.id AND status='pending' AND v.v=(SELECT max(v) FROM versions WHERE id=v.id)) pending FROM clients c",
      ),
      days: all(
        "SELECT day,count(*) total,sum(vote IS 'helpful') helpful,sum(vote IS 'revise') revise,sum(bonus) earned FROM replies GROUP BY day ORDER BY day DESC LIMIT 30",
      ),
      events: all("SELECT * FROM events ORDER BY id DESC LIMIT 100"),
    };
  }
  return { admin, person, config, keyFile };
}
