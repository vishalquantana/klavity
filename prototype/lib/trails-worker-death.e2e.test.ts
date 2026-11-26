// R5: REAL worker death / live-worker protection through the product's own entry point (runWalkNow -> walkTrailViaNode -> Node walk worker -> Chromium)
// against the stateful disposable fixture. Local Chromium (test environment), temp DB, fixture on 127.0.0.1, no real data.
//   WD1  the walk worker process is KILLED right after the mutation applied: the Walk row ends promptly (not minutes later via the reaper), with the
//        TRUE reason (killed from outside), what was recorded, and an explicit "in-flight step unknown" - and a later replay repeats nothing.
//   WD2  a LIVE worker with a fresh heartbeat is NOT ended by the stale reaper or by another slot's boot sweep; it finishes green.
// Only the worker THIS test process spawned is killed (parent pid = this pid + walk-worker.mjs), by exact PID.
// Run: bun test ./lib/trails-worker-death.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-r5-wd-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-r5-wd-32bytesecretxxxxx").toString("base64")
const D = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const { runWalkNow } = await import("./trails-trigger")
const { walkTrailViaNode } = await import("./walk-node-bridge")
const T = await import("./trails")

const RUN = Bun.argv.some((a) => a.includes("trails-worker-death.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18774
const BASE = `http://127.0.0.1:${PORT}/`
let db: any
let fixture: ReturnType<typeof Bun.spawn> | null = null
type State = { actions: { id: string; status: string }[]; completeRequests: number; applied: number; noop: number }
const state = async () => (await fetch(BASE + "state.json")).json() as Promise<State>
const post = (p: string) => fetch(BASE + p, { method: "POST" })
const counters = (s: State) => [s.completeRequests, s.applied, s.noop]
beforeAll(async () => {
  db = D.reconnectDb("file:" + file); await D.applySchema(db); await D.migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

const ps = (cmd: string) => new TextDecoder().decode(Bun.spawnSync(["powershell", "-NoProfile", "-Command", cmd]).stdout).trim()
const killWalkWorker = () => {
  const pids = ps(`Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq ${process.pid} -and $_.CommandLine -like '*walk-worker.mjs*' } | ForEach-Object { $_.ProcessId }`).split(/\s+/).filter(Boolean).map(Number)
  for (const p of pids) Bun.spawnSync(["taskkill", "/PID", String(p), "/T", "/F"], { stdout: "ignore", stderr: "ignore" })
  return pids.length
}
async function until(cond: () => Promise<boolean>, ms = 60_000, step = 50) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await cond()) return true; await Bun.sleep(step) } return false }

const t = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
const makeTrail = async (tag: string) => (await crystallize("proj_" + tag, { name: tag, baseUrl: BASE, authorKind: "llm", steps: [
  { action: "navigate", actionValue: BASE, url: BASE, domHash: "n" },
  { action: "click", url: BASE, domHash: "p1", target: t("checkbox", "Select action A-1", "#c-A-1", { inputType: "checkbox" }) },
  { action: "click", url: BASE, domHash: "c1", target: t("button", "COMPLETE", "#complete") },
  { action: "assert", checkpoint: { kind: "textContains", value: "Completed", description: "A-1 shows Completed", record: { id: "A-1" } }, url: BASE, domHash: "o1", target: t("cell", "Completed", "#status-A-1") },
] })).trailId
const walk = (tag: string) => async (_p: string, trailId: string, runId: string) => {
  const s = await walkTrailViaNode("proj_" + tag, trailId, { fixtureUrl: BASE, replay: true, runId, deadlineMs: 120_000 })
  return { verdict: s.verdict, llmCalls: s.llmCalls, summary: {} }
}
const walkRow = async (runId: string) => { const r = (await db.execute({ sql: `SELECT status, finished_at, last_beat_at, summary_json FROM trail_runs WHERE id=?`, args: [runId] })).rows[0] as any; return { status: String(r.status), beat: r.last_beat_at == null ? null : Number(r.last_beat_at), summary: r.summary_json ? JSON.parse(String(r.summary_json)) : {} } }

test("WD1 worker killed after the mutation applied: the run ends PROMPTLY with the true reason + recorded outcomes + 'in-flight unknown'; the next replay repeats nothing", async () => {
  await post("reset"); await post("hold-next?ms=20000")
  const id = await makeTrail("wd1")
  const { runId } = await runWalkNow("proj_wd1", id, { walk: walk("wd1") })
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)
  expect((await walkRow(runId)).status).toBe("running")
  const killedAt = Date.now()
  expect(killWalkWorker()).toBeGreaterThan(0)
  expect(await until(async () => (await walkRow(runId)).status !== "running", 20_000, 100)).toBe(true)
  const tookMs = Date.now() - killedAt
  expect(tookMs).toBeLessThan(15_000)                                              // seconds, not the 3-minute stale window
  const r = await walkRow(runId)
  expect(r.status).toBe("red")
  expect(r.summary.failureKind).toBe("crash"); expect(r.summary.interruptedBy).toBe("worker_killed")
  expect(r.summary.error).toMatch(/terminated from outside/)                       // NOT the generic "worker exited"
  expect(r.summary.inFlightStepUnknown).toBe(true); expect(String(r.summary.outcomeUncertain)).toContain("unknown whether it was applied")
  expect(r.summary.recordedSteps).toBeGreaterThanOrEqual(1)
  expect(Object.values(r.summary.stepOutcomes as Record<string, number>).reduce((a, b) => a + b, 0)).toBe(r.summary.recordedSteps)
  let s = await state()
  expect(s.actions.find((a) => a.id === "A-1")!.status).toBe("Completed"); expect(counters(s)).toEqual([1, 1, 0])   // applied exactly once, nothing retried
  // idempotent: a later reaper pass changes nothing about the already-ended row
  const before = JSON.stringify(await walkRow(runId))
  await D.sweepStaleWalks(db, 1); await D.sweepOrphanedWalks(db, 1)
  expect(JSON.stringify(await walkRow(runId))).toBe(before)
  // replay after the recovery: the applied mutation is not repeated
  const again = await runWalkNow("proj_wd1", id, { walk: walk("wd1") })
  expect(await until(async () => (await walkRow(again.runId)).status !== "running", 90_000, 200)).toBe(true)
  const a = await walkRow(again.runId)
  expect(a.status).toBe("green")
  s = await state()
  expect(counters(s)).toEqual([1, 1, 0])
}, 300_000)

test("WD2 a LIVE worker with a fresh heartbeat is not ended by the stale reaper or another slot's boot sweep; it finishes green", async () => {
  await post("reset"); await post("hold-next?ms=6000")
  const id = await makeTrail("wd2")
  const { runId } = await runWalkNow("proj_wd2", id, { walk: walk("wd2") })
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)
  const live = await walkRow(runId)
  expect(live.status).toBe("running"); expect(live.beat).not.toBeNull()
  const a = await D.sweepStaleWalks(db, 60_000), b = await D.sweepOrphanedWalks(db, 60_000)   // the sweeps another process / slot would run
  expect([a.swept, b.swept]).toEqual([0, 0])
  expect((await walkRow(runId)).status).toBe("running")
  expect(await until(async () => (await walkRow(runId)).status !== "running", 90_000, 200)).toBe(true)
  expect((await walkRow(runId)).status).toBe("green")
  expect(counters(await state())).toEqual([1, 1, 0])
}, 300_000)
