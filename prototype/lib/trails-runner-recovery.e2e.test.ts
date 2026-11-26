// R4: REAL interruption + recovery against the stateful disposable fixture (test-fixtures/serve-pending-actions.mjs).
// Interruptions are real: the Node walk worker process (and its browser) or just the walk's own Chromium is killed while the fixture HOLDS the
// response of an already-APPLIED mutation, so the application changed but AutoSims never saw / recorded the success.
// Only processes this test started are killed: the worker is matched by (parent pid = this test process, walk-worker.mjs) and the browser by a
// unique per-test command-line marker passed through launchArgs. Local Chromium (test environment), temp DB, fixture on 127.0.0.1, no real data.
// Run: bun test ./lib/trails-runner-recovery.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-r4-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const { walkTrail: walkInProcess, walkTrailWithBrowserRetry } = await import("./trails-runner")
const { shouldUseNodeWalkWorker, walkTrailViaNode } = await import("./walk-node-bridge")
const walkTrail = shouldUseNodeWalkWorker() ? walkTrailViaNode : walkInProcess
const T = await import("./trails")

const RUN = Bun.argv.some((a) => a.includes("trails-runner-recovery.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18768
const BASE = `http://127.0.0.1:${PORT}/`
let fixture: ReturnType<typeof Bun.spawn> | null = null
type State = { actions: { id: string; status: string }[]; completeRequests: number; applied: number; noop: number; failed?: number; dropped?: number }
const state = async () => (await fetch(BASE + "state.json")).json() as Promise<State>
const post = (path: string) => fetch(BASE + path, { method: "POST" })
const reset = () => post("reset")
const completeDirect = (ids: string[]) => fetch(BASE + "complete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids }) })
const statusOf = (s: State, id: string) => s.actions.find((a) => a.id === id)!.status
const recs = (s: State) => `A-1=${statusOf(s, "A-1")} A-2=${statusOf(s, "A-2")} A-3=${statusOf(s, "A-3")}`

beforeAll(async () => {
  const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

// ── process helpers (Windows): kill exact PIDs only ────────────────────────────────────────────────────────────────────────
const ps = (cmd: string) => new TextDecoder().decode(Bun.spawnSync(["powershell", "-NoProfile", "-Command", cmd]).stdout).trim()
const pidsOf = (filter: string) => ps(`Get-CimInstance Win32_Process | Where-Object { ${filter} } | ForEach-Object { $_.ProcessId }`).split(/\s+/).filter(Boolean).map(Number)
const killTree = (pid: number) => Bun.spawnSync(["taskkill", "/PID", String(pid), "/T", "/F"], { stdout: "ignore", stderr: "ignore" })
/** the walk worker THIS test process spawned (and, via /T, its browser) */
const killWalkWorker = () => { const pids = pidsOf(`$_.ParentProcessId -eq ${process.pid} -and $_.CommandLine -like '*walk-worker.mjs*'`); pids.forEach(killTree); return pids.length }
/** only the browser carrying this test's unique launch marker (the main browser process, not its renderers) */
const killBrowser = (marker: string) => { const pids = pidsOf(`$_.CommandLine -like '*${marker}*' -and $_.CommandLine -notlike '*--type=*'`); pids.forEach(killTree); return pids.length }
async function until(cond: () => Promise<boolean>, ms = 60_000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await cond()) return true; await Bun.sleep(100) } return false }

// ── trail builders ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const t = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
const pick = (id: string, n: number) => ({ action: "click", url: BASE, domHash: `p${n}`, target: t("checkbox", `Select action ${id}`, `#c-${id}`, { inputType: "checkbox" }) })
const complete = (n: number) => ({ action: "click", url: BASE, domHash: `c${n}`, target: t("button", "COMPLETE", "#complete") })
const outcome = (id: string, text: string, n: number, extra: Record<string, unknown> = {}) =>
  ({ action: "assert", checkpoint: { kind: "textContains", value: text, description: `${id} shows ${text}`, record: { id }, ...extra }, url: BASE, domHash: `o${n}`, target: t("cell", text, `#status-${id}`) })
const nav = { action: "navigate", actionValue: BASE, url: BASE, domHash: "n" }
const makeTrail = async (tag: string, steps: any[]) => (await crystallize("proj_" + tag, { name: tag, baseUrl: BASE, authorKind: "llm", steps })).trailId
const oneChain = (tag: string, text = "Completed") => makeTrail(tag, [nav, pick("A-1", 1), complete(1), outcome("A-1", text, 1)])
const twoChains = (tag: string) => makeTrail(tag, [nav, pick("A-1", 1), complete(1), outcome("A-1", "Completed", 1), pick("A-2", 2), complete(2), outcome("A-2", "Completed", 2)])
const base = { fixtureUrl: BASE, deadlineMs: 120_000 }
const go = (tag: string, id: string, extra: any = {}) => walkTrail("proj_" + tag, id, { ...base, ...extra })
const goRetry = (tag: string, id: string, extra: any = {}) => walkTrailWithBrowserRetry("proj_" + tag, id, { ...base, ...extra }, walkTrail as any)
const summaryOf = async (tag: string, runId: string) => ((await T.getWalk("proj_" + tag, runId))?.summary ?? {}) as any
let n = 0
const marker = () => `--r4-marker=${Date.now()}${++n}`

test("R4-1 crash: the walk worker process is KILLED right after the mutation applied; the next replay does not repeat it", async () => {
  await reset(); await post("hold-next?ms=15000")
  const id = await oneChain("r1")
  const p = go("r1", id).then(() => "finished", (e) => "rejected: " + String(e).slice(0, 80))
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)      // the server HAS applied the change
  expect(killWalkWorker()).toBeGreaterThan(0)
  const r = await p
  expect(r).toContain("rejected")                                                  // the walk never recorded a result
  let s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect([s.completeRequests, s.applied, s.noop]).toEqual([1, 1, 0])
  const again = await go("r1", id)
  expect(again.verdict).toBe("green")
  s = await state()
  expect([s.completeRequests, s.applied, s.noop]).toEqual([1, 1, 0])               // NOT repeated
  const o = (await summaryOf("r1", again.runId)).stepOutcomes
  expect(o).toEqual({ executed: 2, skipped_already_done: 2, failed: 0, blocked_uncertain: 0 })
}, 240_000)

test("R4-1b the success response is lost (connection destroyed after apply): replay does not repeat it", async () => {
  await reset(); await post("drop-next")
  const id = await oneChain("r1b")
  const first = await go("r1b", id)
  // Chromium itself re-sends a POST whose connection was reset (browser behaviour, outside AutoSims): the server saw the request twice,
  // the second one was a no-op. What matters here is that AutoSims adds nothing on top of that.
  let s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(s.applied).toBe(1); expect(s.dropped).toBe(1)
  const afterFirst = { requests: s.completeRequests, applied: s.applied, noop: s.noop }
  expect(first.verdict === "green" || first.verdict === "red").toBe(true)
  const again = await go("r1b", id)
  expect(again.verdict).toBe("green")
  s = await state()
  expect({ requests: s.completeRequests, applied: s.applied, noop: s.noop }).toEqual(afterFirst)      // the replay sent NOTHING
  expect(statusOf(s, "A-1")).toBe("Completed")
}, 240_000)

test("R4-2/5 browser disconnects after the mutation: the retry on a fresh browser keeps the history, skips the applied chain, reports it as skipped (not newly executed)", async () => {
  await reset(); await post("hold-next?ms=15000")
  const id = await oneChain("r2"); const m = marker()
  const p = goRetry("r2", id, { launchArgs: [m] })
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r = await p
  expect(r.verdict).toBe("green")                                                   // recovered
  const s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect([s.completeRequests, s.applied, s.noop]).toEqual([1, 1, 0])
  const sum = await summaryOf("r2", r.runId)
  expect(sum.stepOutcomes.skipped_already_done).toBe(2)
  expect(sum.stepOutcomes.failed + sum.stepOutcomes.blocked_uncertain).toBe(0)
  expect(sum.recoveredFromBrowserLoss.executedStepIdx).toEqual(expect.arrayContaining([1, 2]))   // attempt 1 had delivered the selection + COMPLETE; the drop hit the verification
  expect(sum.recoveredFromBrowserLoss.stepOutcomes.executed).toBe(3)                 // navigate + selection + COMPLETE had been delivered; the walk then lost the browser (thrown path)
  expect(sum.recoveredFromBrowserLoss.reasons.join(" ")).toMatch(/browser|connection/i)   // original failure reason kept
  expect(String(sum.skippedSteps?.[0]?.reason ?? "")).toBeDefined()
}, 300_000)

test("R4-3 first chain completes, the SECOND is interrupted mid-mutation: recovery repeats neither", async () => {
  await reset(); await post("hold-next?ms=15000&skip=1")
  const id = await twoChains("r3"); const m = marker()
  const p = goRetry("r3", id, { launchArgs: [m] })
  expect(await until(async () => (await state()).applied >= 2)).toBe(true)         // A-1 done, A-2 applied then held
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r = await p
  expect(r.verdict).toBe("green")
  const s = await state()
  expect(recs(s)).toBe("A-1=Completed A-2=Completed A-3=Pending"); expect([s.completeRequests, s.applied, s.noop]).toEqual([2, 2, 0])
  const sum = await summaryOf("r3", r.runId)
  expect(sum.stepOutcomes.skipped_already_done).toBe(4)
  expect(sum.recoveredFromBrowserLoss.executedStepIdx).toEqual(expect.arrayContaining([0, 1, 2, 3]))
}, 300_000)

test("R4-4 first chain FAILS while the second is already complete: the completed chain is not repeated, before or after", async () => {
  await reset(); await completeDirect(["A-2"]); await post("fail-next")
  const id = await twoChains("r4")
  const r = await go("r4", id)
  expect(r.verdict).toBe("red")
  let s = await state()
  expect(recs(s)).toBe("A-1=Pending A-2=Completed A-3=Pending"); expect([s.completeRequests, s.applied, s.noop, s.failed]).toEqual([2, 1, 0, 1])
  const o = (await summaryOf("r4", r.runId)).stepOutcomes
  expect(o.skipped_already_done).toBe(2); expect(o.failed).toBeGreaterThanOrEqual(1)
  const retry = await go("r4", id)
  expect(retry.verdict).toBe("green")
  s = await state()
  expect(recs(s)).toBe("A-1=Completed A-2=Completed A-3=Pending"); expect([s.completeRequests, s.applied, s.noop]).toEqual([3, 2, 0])
}, 300_000)

test("R4-6 browser reconnects but the business outcome CANNOT be established: BLOCKED, never retried, never reported as success", async () => {
  await reset(); await post("hold-next?ms=15000")
  const id = await oneChain("r6", "Archived")           // the application did something, but not what this Trail expects
  const m = marker()
  const p = goRetry("r6", id, { launchArgs: [m] })
  expect(await until(async () => (await state()).applied >= 1)).toBe(true)
  expect(killBrowser(m)).toBeGreaterThan(0)
  const r = await p
  expect(r.verdict).toBe("red")
  const s = await state()
  expect([s.completeRequests, s.applied, s.noop]).toEqual([1, 1, 0])                // nothing re-sent
  const sum = await summaryOf("r6", r.runId)
  expect(sum.error).toBe("outcome_uncertain")
  expect(sum.stepOutcomes.blocked_uncertain).toBe(1); expect(sum.stepOutcomes.skipped_already_done).toBe(0)
  expect(sum.recoveredFromBrowserLoss.reasons.join(" ")).toMatch(/browser|connection/i)   // the original failure reason is kept next to the uncertainty
}, 300_000)

test("R4-7/8 after a partially completed, process-killed run: replay twice more - neither repeats anything", async () => {
  await reset(); await post("hold-next?ms=15000&skip=1")
  const id = await twoChains("r8")
  const p = go("r8", id).then(() => "finished", (e) => "rejected")
  expect(await until(async () => (await state()).applied >= 2)).toBe(true)
  expect(killWalkWorker()).toBeGreaterThan(0)
  expect(await p).toBe("rejected")
  let s = await state()
  expect([s.completeRequests, s.applied, s.noop]).toEqual([2, 2, 0])
  const a = await go("r8", id), b = await go("r8", id)
  expect([a.verdict, b.verdict]).toEqual(["green", "green"])
  s = await state()
  expect(recs(s)).toBe("A-1=Completed A-2=Completed A-3=Pending"); expect([s.completeRequests, s.applied, s.noop]).toEqual([2, 2, 0])
  for (const x of [a, b]) expect((await summaryOf("r8", x.runId)).stepOutcomes).toEqual({ executed: 3, skipped_already_done: 4, failed: 0, blocked_uncertain: 0 })
}, 300_000)

test("R4-9 interrupted BEFORE the mutation was applied: replay performs it exactly once (incomplete work is not silently skipped)", async () => {
  await reset(); await post("fail-next")                  // the first request is received but applies nothing
  const id = await oneChain("r9")
  const a = await go("r9", id)
  expect(a.verdict).toBe("red")
  let s = await state()
  expect([s.completeRequests, s.applied, s.failed]).toEqual([1, 0, 1]); expect(statusOf(s, "A-1")).toBe("Pending")
  const b = await go("r9", id)
  expect(b.verdict).toBe("green")
  s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect([s.completeRequests, s.applied, s.noop]).toEqual([2, 1, 0])
}, 300_000)
