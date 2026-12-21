// Module numbers over HTTP: modules that existed before the `seq` column get numbered on the next
// boot, and /api/autosim-projects serves those numbers. This is the whole chain the Modules board
// depends on — schema migration, backfill, payload — so a missed link shows up here, not in the UI.
import { test, expect, beforeAll, afterAll } from "bun:test"
import * as net from "node:net"
import { createClient } from "@libsql/client"
import { tmpdir } from "node:os"
import { join } from "node:path"

const freePort = () => new Promise<number>((res, rej) => {
  const s = net.createServer(); s.on("error", rej)
  s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)) })
})

const ts = `${Date.now()}-${Math.random().toString(36).slice(2)}`
const dbFile = join(tmpdir(), `klav-modnum-${ts}.db`)
const NOW = Date.now()
const ME = `me-${ts}@test.local`
const P = `proj_modnum_${ts}`
let BASE = "", proc: ReturnType<typeof Bun.spawn>
const raw = createClient({ url: "file:" + dbFile })

beforeAll(async () => {
  // 1. Build the schema, then plant three modules the way they exist in production today:
  //    rows written before the column arrived, so their number is NULL.
  const { applySchema } = await import("./lib/db")
  await applySchema(raw)
  const x = (sql: string, args: any[]) => raw.execute({ sql, args })
  await x(`INSERT INTO users (email, created_at) VALUES (?,?)`, [ME, NOW])
  await x(`INSERT INTO accounts (id,name,owner_email,plan,created_at) VALUES (?,?,?,?,?)`, ["acct" + ts, "A", ME, "free", NOW])
  await x(`INSERT INTO projects (id,account_id,name,created_at,updated_at) VALUES (?,?,?,?,?)`, [P, "acct" + ts, "Main", NOW, NOW])
  await x(`INSERT INTO project_members (id,project_id,email,project_role,created_at) VALUES (?,?,?,?,?)`, ["pm" + ts, P, ME, "admin", NOW])
  await x(`INSERT INTO sessions (id,email,created_at,expires_at) VALUES (?,?,?,?)`, ["s_me" + ts, ME, NOW, NOW + 86400_000])
  for (const [id, name, at] of [["asp_old1" + ts, "oldest", NOW - 3000], ["asp_old2" + ts, "middle", NOW - 2000], ["asp_old3" + ts, "newest", NOW - 1000]] as const) {
    await x(`INSERT INTO autosim_projects (id,project_id,name,description,created_by,created_at,updated_at,seq) VALUES (?,?,?,'',NULL,?,?,NULL)`, [id, P, name, at, at])
  }
  const before = await raw.execute({ sql: "SELECT COUNT(*) n FROM autosim_projects WHERE project_id=? AND seq IS NULL", args: [P] })
  expect(Number((before.rows[0] as any).n)).toBe(3)   // all three unnumbered, as production is now

  // 2. Boot the server. Its own applySchema is what has to notice and fix that.
  const port = await freePort(); BASE = `http://localhost:${port}`
  proc = Bun.spawn(["bun", "run", "server.ts"], {
    cwd: import.meta.dir, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, PORT: String(port), TURSO_DATABASE_URL: "file:" + dbFile, TURSO_AUTH_TOKEN: "",
      KLAV_SECRET: Buffer.alloc(32, 7).toString("base64"), KLAV_BASE_URL: BASE, KLAV_ALLOWED_DOMAINS: "test.local",
      SENDGRID_API_KEY: "", KLAV_MAIL_FROM: "", OPENROUTER_API_KEY: "test-key" },
  })
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    const r = await fetch(`${BASE}/favicon.svg`).catch(() => null)
    if (r && r.status < 500) break
    await Bun.sleep(200)
  }
}, 60_000)
afterAll(() => { proc?.kill(); raw.close() })

const get = async (path: string) => {
  const r = await fetch(`${BASE}${path}${path.includes("?") ? "&" : "?"}project=${P}`, { headers: { cookie: `klav_session=s_me${ts}` } })
  return { status: r.status, body: (await r.json().catch(() => ({}))) as any }
}

test("booting the server numbers the modules that already existed, oldest first", async () => {
  const r = await get("/api/autosim-projects")
  expect(r.status).toBe(200)
  expect(Object.fromEntries(r.body.projects.map((p: any) => [p.name, p.seq]))).toEqual({ oldest: 1, middle: 2, newest: 3 })
})

test("the number reaches the browser in the list payload, not just the database", async () => {
  // The board reads p.seq straight off this response; without it every card shows no code at all.
  const r = await get("/api/autosim-projects")
  for (const p of r.body.projects) {
    expect(typeof p.seq).toBe("number")
    expect(p.seq).toBeGreaterThan(0)
  }
})

test("a module created through the API continues the numbering", async () => {
  const r = await fetch(`${BASE}/api/autosim-projects?project=${P}`, {
    method: "POST", headers: { cookie: `klav_session=s_me${ts}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "brand new" }),
  })
  expect(r.status).toBe(201)
  expect((await r.json() as any).project.seq).toBe(4)
})
