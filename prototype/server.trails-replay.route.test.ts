// PHASE 0 — Replay API baseline: the REAL server process, a real walk (Node worker + local Chromium), a test-only fixture, a temp DB.
// Covers requirements 1, 12, 13, 14: start a replay over HTTP, poll its status like the UI does, read it from a second client ("page refresh"),
// trigger two at once, and restart the server mid-run. "[BASELINE]" = correct behaviour that must keep working. "[KNOWN id]" = current behaviour of an
// audited finding, recorded so a later fix flips it on purpose; no product code is changed by Phase 0.
// Run: bun test ./server.trails-replay.route.test.ts --timeout 180000   (skipped in the full suite unless KLAV_E2E=1)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import * as net from "node:net"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const freePort = () => new Promise<number>((res, rej) => { const s = net.createServer(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)) }) })
const RUN = process.env.KLAV_E2E === "1" || Bun.argv.some((a) => a.includes("server.trails-replay.route.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const ts = `${Date.now()}-${Math.random().toString(36).slice(2)}`
const dbFile = join(tmpdir(), `klav-replay-route-${ts}.db`)
process.env.TURSO_DATABASE_URL = "file:" + dbFile
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./lib/db")
const { crystallize } = await import("./lib/trails-crystallize")
const T = await import("./lib/trails")

const NOW = Date.now()
const EMAIL_A = `owner-${ts}@test.local`, EMAIL_B = `viewer-${ts}@test.local`
const SID_A = `sess_a_${ts}`, SID_B = `sess_b_${ts}`
const ACCOUNT = `acct_${ts}`, PROJECT = `proj_${ACCOUNT}`
const SECRET = Buffer.from(new Uint8Array(32).fill(42)).toString("base64")
let db: any, base = "", port = 0, server: ReturnType<typeof Bun.spawn> | null = null, fixture: ReturnType<typeof Bun.spawn> | null = null
let fxPort = 0, ROOT = ""

async function startServer() {
  port = port || await freePort(); base = `http://127.0.0.1:${port}`
  server = Bun.spawn(["bun", "run", "server.ts"], {
    cwd: import.meta.dir,
    env: { ...process.env, PORT: String(port), TURSO_DATABASE_URL: "file:" + dbFile, TURSO_AUTH_TOKEN: "", KLAV_SECRET: SECRET, KLAV_BASE_URL: base,
      KLAV_ALLOWED_DOMAINS: "test.local", KLAV_DEV_SHOW_OTP: "1", SENDGRID_API_KEY: "", KLAV_MAIL_FROM: "", OPENROUTER_API_KEY: "test-key",
      KLAV_ENV: "local", AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1", AUTOSIM_CDP_URL: "", STEEL_API_URL: "", STEEL_API_KEY: "",
      S3_ENDPOINT: "", S3_BUCKET: "", AWS_ACCESS_KEY_ID: "", AWS_SECRET_ACCESS_KEY: "" },   // hermetic: local-disk storage, local Chromium, no network services
    stdout: "ignore", stderr: "ignore",
  })
  for (let i = 0; i < 80; i++) { const r = await fetch(`${base}/favicon.svg`).catch(() => null); if (r && r.status < 500) return; await Bun.sleep(150) }
  throw new Error("server did not start")
}
const stopServer = async () => { try { server?.kill() } catch {}; await server?.exited.catch(() => {}); server = null }
const api = (method: string, path: string, sid = SID_A, body?: any) => fetch(`${base}${path}${path.includes("?") ? "&" : "?"}project=${PROJECT}`, { method, headers: { "Content-Type": "application/json", Cookie: `klav_session=${sid}` }, body: body != null ? JSON.stringify(body) : undefined })
const fxState = async () => (await fetch(ROOT + "state.json")).json() as Promise<any>

beforeAll(async () => {
  if (!RUN) return
  db = reconnectDb("file:" + dbFile); await applySchema(db); await migrateV2(db)
  await db.execute("PRAGMA journal_mode=WAL"); await db.execute("PRAGMA busy_timeout=5000")
  const x = (sql: string, args: any[]) => db.execute({ sql, args })
  for (const e of [EMAIL_A, EMAIL_B]) await x(`INSERT INTO users (email, created_at) VALUES (?, ?)`, [e, NOW])
  await x(`INSERT INTO accounts (id, name, owner_email, created_at) VALUES (?, ?, ?, ?)`, [ACCOUNT, "Replay Route WS", EMAIL_A, NOW])
  await x(`INSERT INTO account_members (id, account_id, email, account_role, created_at) VALUES (?, ?, ?, ?, ?)`, [`am_${ts}`, ACCOUNT, EMAIL_A, "owner", NOW])
  await x(`INSERT INTO projects (id, account_id, name, status, review_mode, review_budget_daily, observability_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [PROJECT, ACCOUNT, "Replay route", "active", "auto", 200, "named", NOW, NOW])
  await x(`INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [`pm_a_${ts}`, PROJECT, EMAIL_A, "admin", null, NOW])
  await x(`INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [`pm_b_${ts}`, PROJECT, EMAIL_B, "member", EMAIL_A, NOW])
  await x(`INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)`, [SID_A, EMAIL_A, NOW, NOW + 86400_000])
  await x(`INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)`, [SID_B, EMAIL_B, NOW, NOW + 86400_000])
  fxPort = await freePort(); ROOT = `http://127.0.0.1:${fxPort}/`
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "test-fixtures", "serve-replay-baseline.mjs"), String(fxPort)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(ROOT + "state.json")).ok) break } catch {} await Bun.sleep(150) }
  await startServer()
}, 60_000)
afterAll(async () => { await stopServer(); try { fixture?.kill() } catch {} })

const tgt = (role: string, name: string, sel: string) => ({ role, accessibleName: name, text: name, resolvedSelector: sel })
async function mkTrail(name: string, path: string) {
  const steps = [
    { action: "navigate", actionValue: ROOT + path, url: ROOT + path, domHash: "n" },
    { action: "assert", url: ROOT + path, domHash: "a", checkpoint: { kind: "textEquals", value: "slow-arrived", description: "slow page arrived" }, target: tgt("status", "slow-arrived", "#ok") },
  ]
  const { trailId } = await crystallize(PROJECT, { name, baseUrl: ROOT, authorKind: "llm", steps })
  await T.setTrailStatus(PROJECT, trailId, "active")
  return trailId
}
const TERMINAL = new Set(["green", "amber", "red", "skipped"])
async function pollUntilTerminal(runId: string, sid = SID_A, maxMs = 90_000) {
  const seen: string[] = []; const t0 = Date.now()
  while (Date.now() - t0 < maxMs) {
    const r = await api("GET", `/api/trails/walks/${runId}/progress`, sid); const b: any = await r.json()
    if (seen[seen.length - 1] !== b.status) seen.push(b.status)
    if (TERMINAL.has(b.status)) return { seen, last: b }
    await Bun.sleep(300)
  }
  return { seen, last: null as any }
}

test("[BASELINE] 1/12 start a replay over HTTP, poll it like the UI: running -> terminal GREEN; progress, dashboard and walk detail agree on the final state", async () => {
  const trailId = await mkTrail("route-flow", "slow?ms=3000")
  const r = await api("POST", `/api/trails/${trailId}/walk`, SID_A, {}); expect(r.status).toBe(200)
  const { runId } = await r.json() as any; expect(runId).toMatch(/^walk_/)
  const { seen, last } = await pollUntilTerminal(runId)
  console.log(`[route-flow] statuses seen by the poller: ${JSON.stringify(seen)}`)
  expect(seen[0]).toBe("running")                                                  // the in-flight state is visible while the page loads
  expect(last?.status).toBe("green")
  expect(last.stepsDone).toBe(last.totalSteps)
  const detail: any = await (await api("GET", `/api/trails/walks/${runId}`)).json()
  expect(detail.walk?.status ?? detail.status).toBe("green")
  const dash: any = await (await api("GET", "/api/trails/dashboard")).json()
  const row = (dash.walks ?? dash.recentWalks ?? []).find((w: any) => (w.id ?? w.runId) === runId)
  expect(row).toBeDefined(); expect(row.status ?? row.verdict).toBe("green")      // every surface reports the same terminal state
}, 180_000)

test("[BASELINE] 14 a second client / refreshed page sees the same run state at every moment, and it never regresses from terminal back to running", async () => {
  const trailId = await mkTrail("route-refresh", "slow?ms=4000")
  const { runId } = await (await api("POST", `/api/trails/${trailId}/walk`, SID_A, {})).json() as any
  await Bun.sleep(1200)
  const a = await (await api("GET", `/api/trails/walks/${runId}/progress`, SID_A)).json() as any
  const b = await (await api("GET", `/api/trails/walks/${runId}/progress`, SID_B)).json() as any   // another user, fresh "page load", no client state
  expect(a.status).toBe("running"); expect(b.status).toBe("running")
  const active = await (await api("GET", "/api/trails/dashboard", SID_B)).json() as any
  const inList = (active.walks ?? active.recentWalks ?? []).find((w: any) => (w.id ?? w.runId) === runId)
  expect(inList?.status ?? inList?.verdict ?? "running").toBe("running")
  const { last } = await pollUntilTerminal(runId, SID_B); expect(last?.status).toBe("green")
  for (let i = 0; i < 5; i++) { const x = await (await api("GET", `/api/trails/walks/${runId}/progress`, i % 2 ? SID_A : SID_B)).json() as any; expect(x.status).toBe("green"); await Bun.sleep(100) }
}, 180_000)

test("[KNOWN B-01] 13 two replays on one project: the 2nd POST is not rejected and returns NO runId until the 1st has finished (queued in memory, request held)", async () => {
  const t1 = await mkTrail("route-c1", "slow?ms=5000"), t2 = await mkTrail("route-c2", "slow?ms=2000")
  const t0 = Date.now()
  const first = await (await api("POST", `/api/trails/${t1}/walk`, SID_A, {})).json() as any
  const firstAt = Date.now() - t0
  const second = await api("POST", `/api/trails/${t2}/walk`, SID_A, {}); const secondAt = Date.now() - t0
  const sb: any = await second.json()
  console.log(`[route-concurrency] first POST ${firstAt} ms, second POST ${secondAt} ms status=${second.status} body=${JSON.stringify(sb).slice(0, 100)}`)
  expect(first.runId).toMatch(/^walk_/); expect(firstAt).toBeLessThan(3000)
  expect(second.status).toBe(200)                                                  // not a 409
  expect(secondAt).toBeGreaterThan(3500)                                           // KNOWN: held until the first walk released the slot (desired: immediate 202/409)
  expect((await pollUntilTerminal(first.runId)).last?.status).toBe("green")
  expect((await pollUntilTerminal(sb.runId)).last?.status).toBe("green")
}, 240_000)

test("[KNOWN B-02] 14 the server is stopped while a walk is running: the row is left 'running' (no corruption), and stays 'running' after the restart until the stale-heartbeat reaper ends it", async () => {
  const trailId = await mkTrail("route-restart", "slow?ms=8000")
  const { runId } = await (await api("POST", `/api/trails/${trailId}/walk`, SID_A, {})).json() as any
  await Bun.sleep(2500)
  expect(((await (await api("GET", `/api/trails/walks/${runId}/progress`)).json()) as any).status).toBe("running")
  await stopServer()                                                                // restart mid-run (this test's own server process only)
  await Bun.sleep(500)
  const during = await db.execute({ sql: `SELECT status FROM trail_runs WHERE id=?`, args: [runId] })
  const duringStatus = String((during.rows[0] as any).status)
  await startServer()
  // bounded window (NOT the reaper's multi-minute stale limit): record what the UI would see after a refresh
  const seen: string[] = []; const t0 = Date.now()
  while (Date.now() - t0 < 30_000) { const b: any = await (await api("GET", `/api/trails/walks/${runId}/progress`)).json(); if (seen[seen.length - 1] !== b.status) seen.push(b.status); if (TERMINAL.has(b.status)) break; await Bun.sleep(500) }
  console.log(`[route-restart] status right after stop=${duringStatus}; statuses seen in the 30 s after restart=${JSON.stringify(seen)}`)
  expect(duringStatus).toBe("running")                                              // left 'running', not garbage
  const firstTerminal = seen.findIndex((x) => TERMINAL.has(x))
  if (firstTerminal >= 0) expect(seen.slice(firstTerminal).every((x) => TERMINAL.has(x))).toBe(true)   // a terminal state is never followed by 'running'
  else expect(seen).toEqual(["running"])                                            // KNOWN: still 'running' 30 s after the restart (recovery waits for the stale-heartbeat reaper, minutes)
}, 120_000)
