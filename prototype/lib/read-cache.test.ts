import { test, expect } from "bun:test"
import { createClient } from "@libsql/client"
import { cacheKey, readCacheEnabled, withReadCache } from "./read-cache"

const SESSION = { sql: "SELECT email FROM sessions WHERE id=?", args: ["s1"] }
async function setup() {
  const raw = createClient({ url: "file::memory:" }) as any
  await raw.batch(["CREATE TABLE sessions (id TEXT, email TEXT)", "CREATE TABLE feedback (id TEXT)", "INSERT INTO sessions VALUES ('s1','a@x')"], "write")
  const n = { reads: 0 }, orig = raw.execute.bind(raw), clock = { t: 0 }
  let gate: Promise<void> | null = null
  raw.execute = async (...a: any[]) => { if (/^SELECT/.test(a[0]?.sql || a[0])) n.reads++; const r = await orig(...a); if (gate && /^SELECT/.test(a[0]?.sql || a[0])) await gate; return r }
  return { c: withReadCache(raw, () => clock.t), n, orig, clock, hold: (p: Promise<void> | null) => { gate = p } }
}

test("only plain reads of identity tables are cacheable", () => {
  expect(cacheKey(SESSION)).not.toBeNull()
  expect(cacheKey("SELECT p.*, (SELECT account_role FROM account_members WHERE email=1) r FROM projects p LEFT JOIN accounts a ON a.id=p.account_id")).not.toBeNull()
  for (const sql of ["SELECT * FROM feedback", "SELECT * FROM projects p JOIN feedback f ON 1", "SELECT * FROM projects, feedback", "SELECT * FROM projects p, feedback f", 'SELECT * FROM projects JOIN "feedback"',
    "SELECT 1", "UPDATE projects SET name=1", "SELECT date('now') FROM projects", "SELECT * FROM projects WHERE id IN (SELECT project_id FROM feedback)", "INSERT INTO sessions SELECT * FROM users"]) expect([sql, cacheKey(sql)]).toEqual([sql, null])
  expect(cacheKey({ sql: SESSION.sql, args: [new Uint8Array(1)] })).toBeNull()
})

test("repeat and concurrent reads share one query; different arguments do not", async () => {
  const { c, n } = await setup()
  const all = await Promise.all([c.execute(SESSION), c.execute(SESSION), c.execute(SESSION)])
  await c.execute(SESSION)
  expect([n.reads, all.map((r) => r.rows[0].email)]).toEqual([1, ["a@x", "a@x", "a@x"]])
  expect((await c.execute({ ...SESSION, args: ["other"] })).rows.length).toBe(0)
})

test("a write to an identity table is visible to the next read; other writes keep the cache", async () => {
  const { c, n } = await setup()
  await c.execute(SESSION)
  await c.execute("INSERT INTO feedback VALUES ('f')"); await c.execute(SESSION)
  expect(n.reads).toBe(1)
  await c.execute({ sql: "DELETE FROM sessions WHERE id=?", args: ["s1"] })
  expect((await c.execute(SESSION)).rows.length).toBe(0)
  await c.batch([{ sql: "INSERT INTO sessions VALUES (?,?)", args: ["s1", "b@x"] }], "write")
  expect((await c.execute(SESSION)).rows[0].email).toBe("b@x")
})

test("a read that overlaps a logout is not kept", async () => {
  const { c, hold } = await setup()
  let open!: () => void
  hold(new Promise<void>((r) => { open = r }))
  const slow = c.execute(SESSION)
  await Bun.sleep(5); hold(null)
  await c.execute("DELETE FROM sessions")
  open(); await slow
  expect((await c.execute(SESSION)).rows.length).toBe(0)
})

test("a change from another process is picked up: refreshed after 10 s, never served past 60 s", async () => {
  const { c, orig, clock } = await setup()
  await c.execute(SESSION); await orig("DELETE FROM sessions")
  clock.t = 60_000
  expect((await c.execute(SESSION)).rows.length).toBe(0)
  await orig("INSERT INTO sessions VALUES ('s1','c@x')")
  clock.t = 75_000
  expect((await c.execute(SESSION)).rows.length).toBe(0)   // stale once, refreshing behind it
  await Bun.sleep(20)
  expect((await c.execute(SESSION)).rows[0].email).toBe("c@x")
})

test("callers cannot alter cached rows, and failures are not cached", async () => {
  const { c } = await setup()
  ;((await c.execute(SESSION)).rows[0] as any).email = "evil"
  const again = await c.execute(SESSION)
  expect([again.rows[0].email, again.rows[0][0], again.columns]).toEqual(["a@x", "a@x", ["email"]])
  await expect(c.execute("SELECT nope FROM sessions")).rejects.toThrow()
  await expect(c.execute("SELECT nope FROM sessions")).rejects.toThrow()
})

test("on for remote databases only, unless overridden", () => {
  expect([readCacheEnabled("libsql://x", undefined), readCacheEnabled("file:local.db", undefined), readCacheEnabled(undefined, undefined), readCacheEnabled("libsql://x", "0"), readCacheEnabled("file:x", "1")]).toEqual([true, false, false, false, true])
})
