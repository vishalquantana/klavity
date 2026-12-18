// /api/font relay: lets widget screenshots embed fonts a site's CSP blocks (PX4 blocks fonts.gstatic.com),
// but only from known font hosts and only font/CSS responses. Harness mirrors server.widget-installed.test.ts.
import { test, expect, beforeAll, afterAll } from "bun:test"
import { createServer } from "node:net"
import { createClient } from "@libsql/client"
import { tmpdir } from "node:os"
import { join } from "node:path"

const dbFile = join(tmpdir(), `klav-font-relay-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
const db = createClient({ url: "file:" + dbFile })
for (const sql of [
  `CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, name TEXT, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, email TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner_email TEXT, domain TEXT, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS account_members (id TEXT PRIMARY KEY, account_id TEXT NOT NULL, email TEXT NOT NULL, account_role TEXT NOT NULL DEFAULT 'member', created_at INTEGER NOT NULL, UNIQUE(account_id, email))`,
  `CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, account_id TEXT NOT NULL, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', review_mode TEXT NOT NULL DEFAULT 'auto', review_budget_daily INTEGER, observability_mode TEXT NOT NULL DEFAULT 'named', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
]) await db.execute(sql)

let BASE = ""
let proc: ReturnType<typeof Bun.spawn>
beforeAll(async () => {
  const port = await new Promise<number>((res, rej) => { const s = createServer(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)) }) })
  BASE = `http://localhost:${port}`
  proc = Bun.spawn(["bun", "run", "server.ts"], {
    cwd: import.meta.dir,
    env: { ...process.env, PORT: String(port), TURSO_DATABASE_URL: "file:" + dbFile, TURSO_AUTH_TOKEN: "", KLAV_SECRET: Buffer.from(new Uint8Array(32).fill(7)).toString("base64"), KLAV_BASE_URL: BASE, SENDGRID_API_KEY: "", KLAV_MAIL_FROM: "" },
    stdout: "pipe", stderr: "pipe",
  })
  for (const end = Date.now() + 15_000; Date.now() < end; await Bun.sleep(150)) {
    const r = await fetch(`${BASE}/favicon.svg`).catch(() => null)
    if (r && r.status < 500) break
  }
}, 20_000)
afterAll(() => { proc?.kill(); db.close() })

const relay = (u: string) => fetch(`${BASE}/api/font?u=${encodeURIComponent(u)}`)

test("refuses hosts that aren't font CDNs (not an open proxy)", async () => {
  expect((await relay("https://example.com/a.woff2")).status).toBe(403)
  expect((await relay("http://fonts.gstatic.com/a.woff2")).status).toBe(403)
  expect((await relay("not a url")).status).toBe(400)
})

test("relays a Google font stylesheet with CORS open", async () => {
  const r = await relay("https://fonts.googleapis.com/icon?family=Material+Icons")
  expect(r.status).toBe(200)
  expect(r.headers.get("access-control-allow-origin")).toBe("*")
  expect(await r.text()).toContain("@font-face")
}, 15_000)
