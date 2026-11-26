// R5: the UNKNOWN-CLICK gap, exercised through the REAL runner path (Node walk worker + real Chromium) against the stateful disposable fixture.
//
// The fixture's /sync page does its work in a BLOCKING XHR inside the COMPLETE click handler, so the click itself is still in flight while the
// server holds the exchange. Killing the walk's own Chromium at that moment is a genuine "the click was issued, its result is unknown" drop:
//   - GATE   held BEFORE the mutation request is sent  -> the click was NOT delivered   (server: 0 requests)
//   - HOLD   held AFTER the mutation was applied       -> delivered AND applied, answer lost (server: 1 request, 1 applied)
//   - 500    mutation request received, nothing applied -> failed before application
// From inside the browser these first two are indistinguishable, so BOTH must be blocked_uncertain at the moment of the drop; they are told
// apart afterwards only by the live record (Pending => do it once, Completed => never again). No classification function is mocked.
// Only processes this test started are killed (browser matched by a unique launch marker). Local Chromium, temp DB, fixture on 127.0.0.1.
// Run: bun test ./lib/trails-runner-unknown-click.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-r5-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const { walkTrail: walkInProcess, walkTrailWithBrowserRetry } = await import("./trails-runner")
const { shouldUseNodeWalkWorker, walkTrailViaNode } = await import("./walk-node-bridge")
const walkTrail = shouldUseNodeWalkWorker() ? walkTrailViaNode : walkInProcess
const T = await import("./trails")

const RUN = Bun.argv.some((a) => a.includes("trails-runner-unknown-click.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18769
const ROOT = `http://127.0.0.1:${PORT}/`
const SYNC = ROOT + "sync"
let testDb: any
let fixture: ReturnType<typeof Bun.spawn> | null = null
type State = { actions: { id: string; status: string }[]; completeRequests: number; applied: number; noop: number; failed?: number; dropped?: number; gateHits?: number }
const state = async () => (await fetch(ROOT + "state.json")).json() as Promise<State>
const post = (path: string) => fetch(ROOT + path, { method: "POST" })
const reset = () => post("reset")
const statusOf = (s: State, id: string) => s.actions.find((a) => a.id === id)!.status
const counters = (s: State) => [s.completeRequests, s.applied, s.noop]

beforeAll(async () => {
  testDb = reconnectDb("file:" + file); await applySchema(testDb); await migrateV2(testDb)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(ROOT + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

const ps = (cmd: string) => new TextDecoder().decode(Bun.spawnSync(["powershell", "-NoProfile", "-Command", cmd]).stdout).trim()
const pidsOf = (filter: string) => ps(`Get-CimInstance Win32_Process | Where-Object { ${filter} } | ForEach-Object { $_.ProcessId }`).split(/\s+/).filter(Boolean).map(Number)
const killTree = (pid: number) => Bun.spawnSync(["taskkill", "/PID", String(pid), "/T", "/F"], { stdout: "ignore", stderr: "ignore" })
/** only the browser carrying this test's unique launch marker (main process, not renderers) */
const killBrowser = (marker: string) => { const pids = pidsOf(`$_.CommandLine -like '*${marker}*' -and $_.CommandLine -notlike '*--type=*'`); pids.forEach(killTree); return pids.length }
async function until(cond: () => Promise<boolean>, ms = 60_000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await cond()) return true; await Bun.sleep(40) } return false }

const t = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
const pick = (id: string) => ({ action: "click", url: SYNC, domHash: "p1", target: t("checkbox", `Select action ${id}`, `#c-${id}`, { inputType: "checkbox" }) })
const complete = { action: "click", url: SYNC, domHash: "c1", target: t("button", "COMPLETE", "#complete") }
const outcome = (id: string, text: string) => ({ action: "assert", checkpoint: { kind: "textContains", value: text, description: `${id} shows ${text}`, record: { id } }, url: SYNC, domHash: "o1", target: t("cell", text, `#status-${id}`) })
const nav = { action: "navigate", actionValue: SYNC, url: SYNC, domHash: "n" }
const makeTrail = async (tag: string, expect_ = "Completed") => (await crystallize("proj_" + tag, { name: tag, baseUrl: SYNC, authorKind: "llm", steps: [nav, pick("A-1"), complete, outcome("A-1", expect_)] })).trailId
// step idx: 0 navigate, 1 select A-1, 2 COMPLETE (the business-changing click), 3 outcome assertion
const CLICK = 2
const base = { fixtureUrl: SYNC, deadlineMs: 120_000 }
const go = (tag: string, id: string, extra: any = {}) => walkTrail("proj_" + tag, id, { ...base, ...extra })
const goRetry = (tag: string, id: string, extra: any = {}) => walkTrailWithBrowserRetry("proj_" + tag, id, { ...base, ...extra }, walkTrail as any)
const summaryOf = async (tag: string, runId: string) => ((await T.getWalk("proj_" + tag, runId))?.summary ?? {}) as any
const outcomeAt = (r: any, idx: number) => r.steps.find((s: any) => s.idx === idx)?.outcome
/** the persisted run_steps row (what the Journey/Replay views read) */
async function rowAt(runId: string, idx: number) {
  const r = await testDb.execute({ sql: `SELECT verdict, diagnosis, evidence_json FROM run_steps WHERE run_id=? AND idx=?`, args: [runId, idx] })
  const x = r.rows[0] as any
  return x ? { verdict: String(x.verdict), diagnosis: x.diagnosis == null ? null : String(x.diagnosis), evidence: x.evidence_json ? JSON.parse(String(x.evidence_json)) : {} } : null
}
let n = 0
const marker = () => `--r5-marker=${Date.now()}${++n}`

test("U1 delivered + applied + answer lost: the in-flight COMPLETE click is blocked_uncertain (never failed, never executed); replay never repeats it", async () => {
  await reset(); await post("hold-next?ms=20000")
  const id = await makeTrail("u1"); const m = marker()
  const p = go("u1", id, { launchArgs: [m] })
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)          // the server HAS applied it; the click handler is still blocked waiting for the answer
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r: any = await p
  expect(r.verdict).toBe("red")
  expect(r.browserLost).toBe(true)
  let s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(counters(s)).toEqual([1, 1, 0])
  // the ACTUAL runner path classified the in-flight click:
  expect(outcomeAt(r, CLICK)).toBe("blocked_uncertain")
  const row = await rowAt(r.runId, CLICK)
  expect(row?.diagnosis).toBe("blocked_uncertain"); expect(row?.verdict).toBe("red")
  expect(row?.evidence.mutationInFlight).toBe(true)
  const so = (await summaryOf("u1", r.runId)).stepOutcomes
  expect(so.blocked_uncertain).toBe(1); expect(so.failed).toBe(0)
  expect(r.steps.filter((x: any) => x.outcome === "executed").map((x: any) => x.idx)).not.toContain(CLICK)   // not claimed as executed
  expect(r.steps.map((x: any) => x.idx)).not.toContain(3)                                                      // the walk did not go on to "verify" anything
  // replay: proven by the live, record-level state - the mutation is NOT issued again
  const again: any = await go("u1", id)
  expect(again.verdict).toBe("green")
  s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(counters(s)).toEqual([1, 1, 0])
  const o = (await summaryOf("u1", again.runId)).stepOutcomes
  expect(o).toEqual({ executed: 2, skipped_already_done: 2, failed: 0, blocked_uncertain: 0 })
  expect(outcomeAt(again, CLICK)).toBe("skipped_already_done")
}, 300_000)

test("U1b same drop through the automatic browser retry: the retry reports the uncertain click honestly and still sends nothing", async () => {
  await reset(); await post("hold-next?ms=20000")
  const id = await makeTrail("u1b"); const m = marker()
  const p = goRetry("u1b", id, { launchArgs: [m] })
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r: any = await p
  expect(r.verdict).toBe("green")
  const s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(counters(s)).toEqual([1, 1, 0])
  const sum = await summaryOf("u1b", r.runId)
  expect(sum.recoveredFromBrowserLoss.uncertainStepIdx).toEqual([CLICK])            // attempt 1's unknown click is kept in the history
  expect(sum.recoveredFromBrowserLoss.stepOutcomes.blocked_uncertain).toBe(1)
  expect(sum.stepOutcomes.skipped_already_done).toBe(2)                              // proven by record A-1 (identity-checked), not assumed
  expect(sum.stepOutcomes.failed + sum.stepOutcomes.blocked_uncertain).toBe(0)
  expect(outcomeAt(r, CLICK)).toBe("skipped_already_done")                           // NOT newly executed
}, 300_000)

test("U2 click NOT delivered (dropped before the mutation request left the page): also blocked_uncertain at the drop, but replay performs it - exactly once, never silently skipped", async () => {
  await reset(); await post("gate-next?ms=20000")
  const id = await makeTrail("u2"); const m = marker()
  const p = go("u2", id, { launchArgs: [m] })
  expect(await until(async () => ((await state()).gateHits ?? 0) >= 1)).toBe(true)  // the click is in flight, blocked BEFORE it sent the mutation
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r: any = await p
  expect(r.verdict).toBe("red")
  let s = await state()
  expect(statusOf(s, "A-1")).toBe("Pending"); expect(counters(s)).toEqual([0, 0, 0])   // nothing reached the application
  expect(outcomeAt(r, CLICK)).toBe("blocked_uncertain")                               // AutoSims cannot know that from inside the browser - it must not claim either way
  const again: any = await go("u2", id)
  expect(again.verdict).toBe("green")
  s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(counters(s)).toEqual([1, 1, 0])  // done once, by the replay
  const o = (await summaryOf("u2", again.runId)).stepOutcomes
  expect(o).toEqual({ executed: 4, skipped_already_done: 0, failed: 0, blocked_uncertain: 0 })   // executed, NOT skipped
  expect(outcomeAt(again, CLICK)).toBe("executed")
}, 300_000)

test("U2b not delivered, through the automatic browser retry: the retry performs the mutation once (never skipped)", async () => {
  await reset(); await post("gate-next?ms=20000")
  const id = await makeTrail("u2b"); const m = marker()
  const p = goRetry("u2b", id, { launchArgs: [m] })
  expect(await until(async () => ((await state()).gateHits ?? 0) >= 1)).toBe(true)
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r: any = await p
  expect(r.verdict).toBe("green")
  const s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(counters(s)).toEqual([1, 1, 0])
  const sum = await summaryOf("u2b", r.runId)
  expect(sum.recoveredFromBrowserLoss.uncertainStepIdx).toEqual([CLICK])
  expect(sum.stepOutcomes.skipped_already_done).toBe(0); expect(sum.stepOutcomes.executed).toBe(4)
  expect(outcomeAt(r, CLICK)).toBe("executed")
}, 300_000)

test("U3 mutation request FAILED before application (HTTP 500): reported failed - not uncertain - and replay performs it once", async () => {
  await reset(); await post("fail-next")
  const id = await makeTrail("u3")
  const r: any = await go("u3", id)
  expect(r.verdict).toBe("red")
  let s = await state()
  expect(statusOf(s, "A-1")).toBe("Pending"); expect([s.completeRequests, s.applied, s.noop, s.failed]).toEqual([1, 0, 0, 1])
  const so = (await summaryOf("u3", r.runId)).stepOutcomes
  expect(so.failed).toBeGreaterThanOrEqual(1); expect(so.blocked_uncertain).toBe(0)   // a known failure is a failure
  const again: any = await go("u3", id)
  expect(again.verdict).toBe("green")
  s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(counters(s)).toEqual([2, 1, 0])
}, 300_000)

test("U4 uncertain click that CANNOT be proven afterwards: stays blocked_uncertain end to end - never success, never retried", async () => {
  await reset(); await post("hold-next?ms=20000")
  const id = await makeTrail("u4", "Archived")                                       // the record ends up Completed, which is not what this Trail can prove
  const m = marker()
  const p = goRetry("u4", id, { launchArgs: [m] })
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r: any = await p
  expect(r.verdict).toBe("red")
  const s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(counters(s)).toEqual([1, 1, 0])   // nothing re-sent
  const sum = await summaryOf("u4", r.runId)
  expect(sum.error).toBe("outcome_uncertain")
  expect(sum.stepOutcomes.blocked_uncertain).toBeGreaterThanOrEqual(1)
  expect(sum.stepOutcomes.skipped_already_done).toBe(0)
  expect(sum.recoveredFromBrowserLoss.uncertainStepIdx).toEqual([CLICK])
}, 300_000)
