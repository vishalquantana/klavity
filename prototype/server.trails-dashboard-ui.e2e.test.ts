// PHASE 0 — AutoSims DASHBOARD real-browser e2e (requirements 12 + 14, UI side): the real server, a real walk, a REAL Chromium driving public/dashboard.html.
// What the user SEES (run button, run message, cancel button, walk pills) is compared with what the BACKEND says (trail_runs row) at every sample.
//   * [BASELINE] = correct behaviour that must keep working.   * [KNOWN id] = current behaviour of an audited finding, recorded so the fix flips it on purpose.
// The browser runs in a NODE child (test-fixtures/dashboard-driver.mjs): Playwright cannot launch under Bun on Windows. Temp DB, fixture on 127.0.0.1,
// a throw-away test session; nothing else is contacted. Run: bun test ./server.trails-dashboard-ui.e2e.test.ts --timeout 240000   (skipped in the full suite unless KLAV_E2E=1)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import * as net from "node:net"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pidsWhere, killTree } from "./lib/test-proc"

const freePort = () => new Promise<number>((res, rej) => { const s = net.createServer(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)) }) })
const RUN = process.env.KLAV_E2E === "1" || Bun.argv.some((a) => a.includes("server.trails-dashboard-ui.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const ts = `${Date.now()}-${Math.random().toString(36).slice(2)}`
const dbFile = join(tmpdir(), `klav-dash-ui-${ts}.db`)
process.env.TURSO_DATABASE_URL = "file:" + dbFile
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./lib/db")
const { crystallize } = await import("./lib/trails-crystallize")
const T = await import("./lib/trails")

const NOW = Date.now()
const EMAIL = `owner-${ts}@test.local`, SID = `sess_ui_${ts}`
const ACCOUNT = `acct_${ts}`, PROJECT = `proj_${ACCOUNT}`
const SECRET = Buffer.from(new Uint8Array(32).fill(42)).toString("base64")
let db: any, base = "", port = 0, server: ReturnType<typeof Bun.spawn> | null = null, fixture: ReturnType<typeof Bun.spawn> | null = null, ROOT = ""

async function startServer() {
  port = port || await freePort(); base = `http://127.0.0.1:${port}`
  server = Bun.spawn(["bun", "run", "server.ts"], {
    cwd: import.meta.dir,
    env: { ...process.env, PORT: String(port), TURSO_DATABASE_URL: "file:" + dbFile, TURSO_AUTH_TOKEN: "", KLAV_SECRET: SECRET, KLAV_BASE_URL: base,
      KLAV_ALLOWED_DOMAINS: "test.local", KLAV_DEV_SHOW_OTP: "1", SENDGRID_API_KEY: "", KLAV_MAIL_FROM: "", OPENROUTER_API_KEY: "test-key",
      KLAV_ENV: "local", AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1", AUTOSIM_CDP_URL: "", STEEL_API_URL: "", STEEL_API_KEY: "",
      S3_ENDPOINT: "", S3_BUCKET: "", AWS_ACCESS_KEY_ID: "", AWS_SECRET_ACCESS_KEY: "" },
    stdout: "ignore", stderr: "ignore",
  })
  for (let i = 0; i < 80; i++) { const r = await fetch(`${base}/favicon.svg`).catch(() => null); if (r && r.status < 500) return; await Bun.sleep(150) }
  throw new Error("server did not start")
}
const stopServer = async () => { try { server?.kill() } catch {}; await server?.exited.catch(() => {}); server = null }

// ── the browser driver (Node child, JSON lines) ─────────────────────────────────────────────────────────────────────────────────────────
class Driver {
  private p = Bun.spawn(["node", resolve(import.meta.dir, "test-fixtures", "dashboard-driver.mjs")], { cwd: import.meta.dir, stdin: "pipe", stdout: "pipe", stderr: "ignore" })
  private buf = ""; private n = 0; private waiters = new Map<number, (v: any) => void>()
  constructor() {
    ;(async () => { const dec = new TextDecoder(); for await (const chunk of this.p.stdout as any) { this.buf += dec.decode(chunk); let i; while ((i = this.buf.indexOf("\n")) >= 0) { const line = this.buf.slice(0, i); this.buf = this.buf.slice(i + 1); try { const m = JSON.parse(line); this.waiters.get(m.id)?.(m); this.waiters.delete(m.id) } catch {} } } })()
  }
  send(cmd: string, args: any = {}, timeoutMs = 60_000): Promise<any> {
    const id = ++this.n
    return new Promise((resolveP, reject) => {
      const t = setTimeout(() => reject(new Error(`driver ${cmd} timed out`)), timeoutMs)
      this.waiters.set(id, (m) => { clearTimeout(t); m.ok ? resolveP(m) : reject(new Error(`driver ${cmd}: ${m.error}`)) })
      ;(this.p.stdin as any).write(JSON.stringify({ id, cmd, ...args }) + "\n"); (this.p.stdin as any).flush?.()
    })
  }
  async close() { try { await this.send("close", {}, 5_000) } catch {} try { this.p.kill() } catch {} }
}
async function openDashboard(d: Driver) {
  await d.send("open", { url: `${base}/dashboard?view=autosims&project=${PROJECT}`, cookie: { name: "klav_session", value: SID, url: base } }, 90_000)
}
const backend = async (runId: string) => { const r = await db.execute({ sql: `SELECT status, summary_json FROM trail_runs WHERE id=?`, args: [runId] }); const x: any = r.rows[0]; return x ? { status: String(x.status), summary: x.summary_json ? JSON.parse(String(x.summary_json)) : {} } : null }
const latestRun = async (trailId: string) => { const r = await db.execute({ sql: `SELECT id FROM trail_runs WHERE trail_id=? ORDER BY started_at DESC LIMIT 1`, args: [trailId] }); return r.rows[0] ? String((r.rows[0] as any).id) : null }
const TERMINAL = new Set(["green", "amber", "red", "skipped"])
type Sample = { t: number; ui: any; be: string | null }
async function sample(d: Driver, trailId: string, t0: number): Promise<Sample> {
  const s = (await d.send("snap", { trailId })).snap; const id = await latestRun(trailId)
  return { t: Date.now() - t0, ui: s, be: id ? (await backend(id))?.status ?? null : null }
}
const uiState = (s: any) => `${(s.runBtnText ?? "").replace(/\s+/g, " ")}|${s.runBtnDisabled ? "disabled" : "enabled"}|cancel=${s.cancelPresent ? (s.cancelText ?? "") : "-"}|pill0=${s.walks?.[0]?.pill ?? "-"}`

beforeAll(async () => {
  if (!RUN) return
  db = reconnectDb("file:" + dbFile); await applySchema(db); await migrateV2(db)
  await db.execute("PRAGMA journal_mode=WAL"); await db.execute("PRAGMA busy_timeout=5000")
  const x = (sql: string, args: any[]) => db.execute({ sql, args })
  await x(`INSERT INTO users (email, created_at) VALUES (?, ?)`, [EMAIL, NOW])
  await x(`INSERT INTO accounts (id, name, owner_email, created_at) VALUES (?, ?, ?, ?)`, [ACCOUNT, "Dashboard UI WS", EMAIL, NOW])
  await x(`INSERT INTO account_members (id, account_id, email, account_role, created_at) VALUES (?, ?, ?, ?, ?)`, [`am_${ts}`, ACCOUNT, EMAIL, "owner", NOW])
  await x(`INSERT INTO projects (id, account_id, name, status, review_mode, review_budget_daily, observability_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [PROJECT, ACCOUNT, "Dashboard UI", "active", "auto", 200, "named", NOW, NOW])
  await x(`INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [`pm_${ts}`, PROJECT, EMAIL, "admin", null, NOW])
  await x(`INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)`, [SID, EMAIL, NOW, NOW + 86400_000])
  const fxPort = await freePort(); ROOT = `http://127.0.0.1:${fxPort}/`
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
const runSel = (trailId: string) => `button[data-run="${trailId}"]`

test("[BASELINE] 12 run from the dashboard: the UI shows running + a Cancel button + step progress, the walk list and Run button update by themselves when it finishes, and UI == backend at every sample", async () => {
  const trailId = await mkTrail("ui-complete", "slow?ms=5000")
  const d = new Driver()
  try {
    await openDashboard(d)
    const before = await sample(d, trailId, Date.now())
    expect(before.ui.runBtnDisabled).toBe(false)
    const t0 = Date.now(); await d.send("click", { sel: runSel(trailId) })
    const states: string[] = []; const samples: Sample[] = []
    for (let i = 0; i < 160; i++) {
      const s = await sample(d, trailId, t0); samples.push(s)
      const u = uiState(s.ui); if (states[states.length - 1] !== u) states.push(u)
      if (s.be && TERMINAL.has(s.be) && !s.ui.runBtnDisabled && s.ui.walks?.[0]?.pill === s.be) break
      await Bun.sleep(400)
    }
    console.log(`[ui-complete] UI states seen: ${JSON.stringify(states)}`)
    const last = samples[samples.length - 1]
    expect(samples.some((s) => s.ui.runBtnDisabled && /running|step/i.test(s.ui.runBtnText ?? ""))).toBe(true)   // running state visible
    expect(samples.some((s) => s.ui.cancelPresent)).toBe(true)                                                // Cancel offered while running
    expect(last.be).toBe("green")                                                                             // backend completed
    expect(last.ui.walks[0].pill).toBe("green")                                                               // UI updated by itself (no reload)
    expect(last.ui.runBtnDisabled).toBe(false); expect(last.ui.cancelPresent).toBe(false)                     // controls restored
    // while the backend is running the Run button must be in its running state (no idle button + running walk on the page that started it)
    for (const s of samples) if (s.be === "running" && s.t > 1500) expect(s.ui.runBtnDisabled).toBe(true)
  } finally { await d.close() }
}, 240_000)

test("[REGRESSION F-06] 14 page refresh DURING a run: the backend keeps running; the refreshed page shows the walk as running with a Live button and then UPDATES BY ITSELF to the final status (no manual reload)", async () => {
  const trailId = await mkTrail("ui-refresh", "slow?ms=9000")
  const d = new Driver()
  try {
    await openDashboard(d)
    await d.send("click", { sel: runSel(trailId) })
    await Bun.sleep(2500)
    const runId = (await latestRun(trailId))!; expect((await backend(runId))?.status).toBe("running")
    await d.send("reload")
    const t0 = Date.now(); const afterReload = await sample(d, trailId, t0)
    console.log(`[ui-refresh] right after reload: ui=${uiState(afterReload.ui)} backend=${afterReload.be}`)
    expect(afterReload.be).toBe("running")
    expect(afterReload.ui.walks[0].pill).toBe("running")                  // the list is truthful after a refresh
    expect(afterReload.ui.walks[0].live).toBe(true)
    // wait until the backend finished, then give the page 15 s to notice on its OWN (before the fix it stayed "running" until a manual reload)
    for (let i = 0; i < 80; i++) { if (TERMINAL.has((await backend(runId))!.status)) break; await Bun.sleep(500) }
    expect((await backend(runId))!.status).toBe("green")
    let seen: any = null
    for (let i = 0; i < 30; i++) { await Bun.sleep(500); seen = await sample(d, trailId, t0); if (seen.ui.walks[0].pill === "green") break }
    console.log(`[ui-refresh] after the backend finished (no reload): ui=${uiState(seen.ui)} backend=${seen.be}`)
    expect(seen.ui.walks[0].pill).toBe("green")                           // F-06 fixed: converged without a reload
    expect(seen.ui.walks[0].live).toBe(false)                              // the stale Live button is gone
  } finally { await d.close() }
}, 240_000)

test("[BASELINE or KNOWN B-04] 12 cancel from the dashboard: Cancel shows 'cancelling', the walk reaches a terminal state at the next step boundary, controls are restored; the final status and delay are recorded", async () => {
  const trailId = await mkTrail("ui-cancel", "slow?ms=8000")
  const d = new Driver()
  try {
    await openDashboard(d)
    await d.send("click", { sel: runSel(trailId) })
    await Bun.sleep(2500)
    const runId = (await latestRun(trailId))!
    const tc = Date.now(); await d.send("click", { sel: ".cancel-btn" })
    const s1 = await sample(d, trailId, tc)
    console.log(`[ui-cancel] right after clicking Cancel: ui=${uiState(s1.ui)} backend=${s1.be}`)
    expect(s1.ui.cancelText ?? "").toMatch(/cancelling/i)
    let final: Sample | null = null
    for (let i = 0; i < 120; i++) { const s = await sample(d, trailId, tc); if (s.be && s.be !== "running" && !s.ui.runBtnDisabled) { final = s; break } await Bun.sleep(500) }
    const be = (await backend(runId))!
    console.log(`[ui-cancel] terminal after ${final ? final.t : "never"} ms: backend=${be.status} error=${JSON.stringify(be.summary?.error ?? be.summary?.reasons ?? null).slice(0, 120)} ui=${final ? uiState(final.ui) : "n/a"}`)
    expect(final).not.toBeNull()                                           // never stuck in 'cancelling…'
    expect(be.status).not.toBe("running")
    expect(final!.ui.walks[0].pill).toBe(be.status)                        // UI == backend
    expect(final!.ui.cancelPresent).toBe(false); expect(final!.ui.runBtnDisabled).toBe(false)
    expect(String(be.summary?.error ?? "")).toMatch(/cancel/i)             // the stored reason says it was cancelled (KNOWN B-04: stored as red, there is no 'cancelled' status)
  } finally { await d.close() }
}, 240_000)

test("[KNOWN B-02] 14 server restart while the dashboard is open and a walk runs: the page survives the outage, keeps showing running, and after the restart UI and backend still agree (row stays running until the reaper)", async () => {
  const trailId = await mkTrail("ui-restart", "slow?ms=9000")
  const d = new Driver()
  try {
    await openDashboard(d)
    await d.send("click", { sel: runSel(trailId) })
    await Bun.sleep(2500)
    const runId = (await latestRun(trailId))!
    await stopServer()
    await Bun.sleep(4000)                                                  // outage: the open page's poll requests fail
    const during = await d.send("snap", { trailId }); const beDuring = (await backend(runId))!.status
    console.log(`[ui-restart] during outage: ui=${uiState(during.snap)} backend=${beDuring}`)
    expect(beDuring).toBe("running")
    expect(during.snap.runBtnDisabled).toBe(true)                          // the open page keeps its running state (it does not crash or reset)
    await startServer()
    const t0 = Date.now(); const states: string[] = []
    for (let i = 0; i < 50; i++) { const s = await sample(d, trailId, t0); const u = `${uiState(s.ui)}|be=${s.be}`; if (states[states.length - 1] !== u) states.push(u); await Bun.sleep(500) }
    console.log(`[ui-restart] after restart (25 s): ${JSON.stringify(states)}`)
    const last = await sample(d, trailId, t0)
    // UI and backend never disagree in the harmful direction: THIS run shown with a terminal pill while the backend says running (the list top can be an older walk, so look the run up by id)
    const own = (last.ui.walks || []).find((w: any) => w.id === runId)
    expect(!(own && TERMINAL.has(own.pill) && last.be === "running")).toBe(true)
    await d.send("reload")
    const reloaded = await sample(d, trailId, t0)
    console.log(`[ui-restart] after a reload: ui=${uiState(reloaded.ui)} backend=${reloaded.be}`)
    const ownAfter = (reloaded.ui.walks || []).find((w: any) => w.id === runId)
    expect(ownAfter?.pill).toBe(reloaded.be)                               // a reload shows exactly what the backend says for THIS run
    expect(["running", "red", "green"]).toContain(reloaded.be)             // KNOWN B-02: usually still 'running' (recovery is reaper-bound, minutes)
  } finally { await d.close() }
}, 300_000)

test("[REGRESSION F-07 + B-04] 12 Cancel pressed after a server restart (the server has no in-memory handle for the walk): the walk is ended as cancelled, the row is terminal, the button is released", async () => {
  const trailId = await mkTrail("ui-cancel-orphan", "slow?ms=9000")
  const d = new Driver()
  try {
    await openDashboard(d)
    await d.send("click", { sel: runSel(trailId) })
    await Bun.sleep(2500)
    const runId = (await latestRun(trailId))!
    // Platform difference (B-02): on Windows the walk worker dies with the server; on Linux it used to be orphaned and finish the walk by itself (fixed: it now aborts when its pipe closes).
    // To test the cancel path alone on both platforms, remove exactly the worker THIS test's server spawned (matched by parent pid = this server + walk-worker.mjs; never anything else)
    // so the row is still 'running' with nobody executing it.
    const workers = server?.pid ? pidsWhere({ parentPid: server.pid, cmdlineHas: "walk-worker.mjs" }) : []
    await stopServer(); workers.forEach(killTree); await startServer()
    expect((await backend(runId))?.status).toBe("running")                  // precondition (same as before the fix): a running row that nothing executes
    await d.send("click", { sel: ".cancel-btn" })
    let s: any = null
    for (let i = 0; i < 30; i++) { await Bun.sleep(500); s = await sample(d, trailId, Date.now()); if (TERMINAL.has(s.be) && !s.ui.cancelPresent) break }
    console.log(`[ui-cancel-orphan] after Cancel: ui=${uiState(s.ui)} backend=${s.be}`)
    expect(s.be).toBe("red")                                                // was: still "running" for minutes (the server answered ok:false queued and did nothing)
    const be: any = await backend(runId)
    expect(String(be.summary?.error ?? "")).toMatch(/cancel/i)               // the stored reason says it was cancelled
    expect(s.ui.cancelPresent).toBe(false)                                  // was: stuck on "cancelling..." forever
    expect(s.ui.runBtnDisabled).toBe(false)                                 // controls are usable again
    expect(s.ui.walks[0].pill).not.toBe("running")                          // the list agrees with the backend
  } finally { await d.close() }
}, 240_000)
