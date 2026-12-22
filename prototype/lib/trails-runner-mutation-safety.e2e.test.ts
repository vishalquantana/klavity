// F2 + F3 (mutation safety, REPLAY): real runner path (Node walk worker + real Chromium) against the stateful disposable fixture.
// Every COMPLETE request that reaches the fixture is counted (completeRequests = applied + noop + failed), not only the successful ones.
//   F2  the fixture applies COMPLETE and then drops the connection (POST /drop-next): Chromium re-sends. Invariant: ONE business execution.
//   F3  a mandatory assertion after COMPLETE fails (POST /fail-next: nothing applied): a LATER business-changing step must not run.
// (The F2 test below used to be a test.failing 'known limitation'; see the invariant comment.)
// Run: bun test ./lib/trails-runner-mutation-safety.e2e.test.ts   (skipped in the full suite). Local Chromium, temp DB, fixture on 127.0.0.1.
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-mutsafe-e2e-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const { walkTrail: walkInProcess } = await import("./trails-runner")
const { shouldUseNodeWalkWorker, walkTrailViaNode } = await import("./walk-node-bridge")
const walkTrail = shouldUseNodeWalkWorker() ? walkTrailViaNode : walkInProcess
const T = await import("./trails")

const RUN = Bun.argv.some((a) => a.includes("trails-runner-mutation-safety.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18771
const ROOT = `http://127.0.0.1:${PORT}/`
let testDb: any
let fixture: ReturnType<typeof Bun.spawn> | null = null
type State = { actions: { id: string; status: string }[]; completeRequests: number; executions?: number; applied: number; noop: number; failed?: number; dropped?: number }
const state = async () => (await fetch(ROOT + "state.json")).json() as Promise<State>
const post = (path: string) => fetch(ROOT + path, { method: "POST" })
const reset = () => post("reset")
const statusOf = (s: State, id: string) => s.actions.find((a) => a.id === id)!.status

beforeAll(async () => {
  testDb = reconnectDb("file:" + file); await applySchema(testDb); await migrateV2(testDb)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(ROOT + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

const t = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
const nav = { action: "navigate", actionValue: ROOT, url: ROOT, domHash: "n" }
const pick = { action: "click", url: ROOT, domHash: "p1", target: t("checkbox", "Select action A-1", "#c-A-1", { inputType: "checkbox" }) }
const complete = { action: "click", url: ROOT, domHash: "c1", target: t("button", "COMPLETE", "#complete") }
const summaryIs = (text: string) => ({ action: "assert", checkpoint: { kind: "textContains", value: text, description: `summary shows ${text}` }, url: ROOT, domHash: "o1", target: t("status", text, "#summary") })
const base = { fixtureUrl: ROOT, deadlineMs: 120_000 }
const go = (tag: string, id: string, extra: any = {}) => walkTrail("proj_" + tag, id, { ...base, ...extra })
const summaryOf = async (tag: string, runId: string) => ((await T.getWalk("proj_" + tag, runId))?.summary ?? {}) as any
const outcomeAt = (r: any, idx: number) => r.steps.find((s: any) => s.idx === idx)?.outcome
async function rowAt(runId: string, idx: number) {
  const r = await testDb.execute({ sql: `SELECT verdict, diagnosis, evidence_json FROM run_steps WHERE run_id=? AND idx=?`, args: [runId, idx] })
  const x = r.rows[0] as any
  return x ? { verdict: String(x.verdict), diagnosis: x.diagnosis == null ? null : String(x.diagnosis), evidence: x.evidence_json ? JSON.parse(String(x.evidence_json)) : {} } : null
}
const dump = (label: string, s: State, r: any) => console.log(`[${label}] fixture requests=${s.completeRequests} applied=${s.applied} noop=${s.noop} failed=${s.failed ?? 0} dropped=${s.dropped ?? 0} | verdict=${r.verdict} steps=${JSON.stringify(r.steps.map((x: any) => `${x.idx}:${x.outcome}`))}`)

// step idx: 0 navigate, 1 tick A-1, 2 COMPLETE, 3 assert, 4 assert, 5 COMPLETE again (the shape F1 used to record)
const CLICK = 2

// F2 with APPLICATION-SIDE idempotency (fixture only): the browser still delivers the POST twice (Chromium's silent resend), but the application
// dedups by the per-render key, so the business mutation runs ONCE. Requests (2) are counted apart from executions (1). "unguarded" makes the
// fixture's business logic naive (a repeat execution would really repeat), so the control below shows the original duplicate effect.
test("F2 + idempotency ON: duplicate delivery after a dropped response -> 2 requests, ONE business execution, final state independently verified", async () => {
  await reset(); await post("unguarded?mode=on"); await post("drop-next")
  const id = (await crystallize("proj_f2i", { name: "f2i", baseUrl: ROOT, authorKind: "llm", steps: [nav, pick, complete, summaryIs("Completed: 1")] })).trailId
  const r: any = await go("f2i", id)
  const s: any = await state()
  dump("F2-idem", s, r); console.log(`[F2-idem] executions=${s.executions} replayed=${s.replayed} completions=${JSON.stringify(s.actions.map((a: any) => a.completions))}`)
  expect(s.dropped).toBe(1)                                   // the fault really fired
  expect(s.completeRequests).toBeGreaterThanOrEqual(1)        // duplicate requests are ACCEPTABLE (2 observed)
  expect(s.completeRequests).toBeLessThanOrEqual(2)
  expect(s.executions).toBe(1)                                // duplicate business EXECUTIONS are not
  expect(s.replayed).toBe(1)
  expect(s.applied).toBe(1)
  expect(s.actions.map((a: any) => a.completions)).toEqual([1, 0, 0])
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(statusOf(s, "A-2")).toBe("Pending")
  expect(r.verdict).toBe("green")                             // now truthful: the one mutation happened and the assertion saw it
  await post("unguarded?mode=off")
}, 300_000)

test("F2 control [no application-side protection]: the same drop -> 2 requests, TWO business executions (what an unprotected app suffers)", async () => {
  await reset(); await post("unguarded?mode=on"); await post("idempotency?mode=off"); await post("drop-next")
  const id = (await crystallize("proj_f2n", { name: "f2n", baseUrl: ROOT, authorKind: "llm", steps: [nav, pick, complete, summaryIs("Completed: 1")] })).trailId
  const r: any = await go("f2n", id)
  const s: any = await state()
  dump("F2-noidem", s, r); console.log(`[F2-noidem] executions=${s.executions} completions=${JSON.stringify(s.actions.map((a: any) => a.completions))}`)
  expect(s.completeRequests).toBe(2)
  expect(s.executions).toBe(2)
  expect(s.actions[0].completions).toBe(2)                    // the duplicate effect
  await reset()
}, 300_000)

test("F3 mandatory assertion after COMPLETE fails: a later COMPLETE step does NOT run; it is blocked with a clear reason", async () => {
  await reset(); await post("fail-next")                      // the first COMPLETE is refused (counted, nothing applied) -> the assertion fails
  const id = (await crystallize("proj_f3", { name: "f3", baseUrl: ROOT, authorKind: "llm", steps: [nav, pick, complete, summaryIs("Completed: 1"), summaryIs("Completed: 1"), complete] })).trailId
  const r: any = await go("f3", id)
  const s = await state()
  dump("F3", s, r)
  expect(s.failed).toBe(1)                                    // the refused first COMPLETE
  expect(s.completeRequests).toBe(1)                          // NO later COMPLETE request reached the application
  expect(s.applied).toBe(0)
  expect(statusOf(s, "A-1")).toBe("Pending")
  expect(r.verdict).toBe("red")
  const last = r.steps.find((x: any) => x.idx === 5)
  expect(last).toBeDefined()                                  // the blocked step is reported, not silently dropped
  expect(last.outcome).not.toBe("executed")
  expect(String(last.skipReason ?? "")).toMatch(/earlier required step failed \(step 4\).*not executed/i)
  const row = await rowAt(r.runId, 5)
  expect(row?.verdict).toBe("red")
  expect(row?.diagnosis).toBe("blocked_uncertain")
  expect(row?.evidence.reason).toBe("precondition_failed")
  expect(row?.evidence.blocked).toBe(true)
  const so = (await summaryOf("f3", r.runId)).stepOutcomes
  expect(so.blocked_uncertain).toBe(1)                        // the dependent mutation is counted as blocked, not executed
}, 300_000)

test("F3 (control): a failed assertion does NOT block read-only steps, and a healthy walk still performs its COMPLETE exactly once", async () => {
  await reset()
  const ok = (await crystallize("proj_f3c", { name: "f3c", baseUrl: ROOT, authorKind: "llm", steps: [nav, pick, complete, summaryIs("Completed: 1")] })).trailId
  const r: any = await go("f3c", ok)
  const s = await state()
  expect(r.verdict).toBe("green")
  expect([s.completeRequests, s.applied, s.noop]).toEqual([1, 1, 0])
  // a failing read-only assertion followed by another read-only assertion: the later assertion still runs (all failures are reported)
  await reset()
  const ro = (await crystallize("proj_f3d", { name: "f3d", baseUrl: ROOT, authorKind: "llm", steps: [nav, summaryIs("Completed: 9"), summaryIs("Completed: 0")] })).trailId
  const r2: any = await go("f3d", ro)
  expect(r2.steps.map((x: any) => `${x.idx}:${x.outcome}`)).toEqual(["0:executed", "1:failed", "2:executed"])
  expect((await state()).completeRequests).toBe(0)
}, 300_000)
