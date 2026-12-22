// R3 Advanced Replay reliability against a STATEFUL disposable fixture (test-fixtures/serve-pending-actions.mjs).
// The fixture HOLDS the records and counts every COMPLETE request, so "no duplicate mutation" is measured on the server, not inferred from the UI.
// Local Chromium via the Node walk worker (test environment), temp DB, no real data, no network beyond 127.0.0.1.
// Run: bun test ./lib/trails-runner-multi-mutation.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-multi-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const { walkTrail: walkInProcess } = await import("./trails-runner")
const { shouldUseNodeWalkWorker, walkTrailViaNode } = await import("./walk-node-bridge")
const walkTrail = shouldUseNodeWalkWorker() ? walkTrailViaNode : walkInProcess
const T = await import("./trails")

const RUN = Bun.argv.some((a) => a.includes("trails-runner-multi-mutation.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18767
const BASE = `http://127.0.0.1:${PORT}/`
let fixture: ReturnType<typeof Bun.spawn> | null = null
type State = { actions: { id: string; status: string }[]; completeRequests: number; applied: number; noop: number; failed?: number }
const state = async () => (await fetch(BASE + "state.json")).json() as Promise<State>
const reset = () => fetch(BASE + "reset", { method: "POST" })
const completeDirect = (ids: string[]) => fetch(BASE + "complete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids }) })
const statusOf = (s: State, id: string) => s.actions.find((a) => a.id === id)!.status

beforeAll(async () => {
  const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

const t = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
const pick = (id: string, n: number) => ({ action: "click", url: BASE, domHash: `p${n}`, target: t("checkbox", `Select action ${id}`, `#c-${id}`, { inputType: "checkbox" }) })
const complete = (n: number) => ({ action: "click", url: BASE, domHash: `c${n}`, target: t("button", "COMPLETE", "#complete") })
const outcome = (id: string, text: string, n: number, extra: Record<string, unknown> = {}) =>
  ({ action: "assert", checkpoint: { kind: "textContains", value: text, description: `${id} shows ${text}`, ...extra }, url: BASE, domHash: `o${n}`, target: t("cell", text, `#status-${id}`) })
const nav = { action: "navigate", actionValue: BASE, url: BASE, domHash: "n" }

async function makeTrail(tag: string, steps: any[]) {
  const { trailId } = await crystallize("proj_" + tag, { name: tag, baseUrl: BASE, authorKind: "llm", steps })
  return trailId
}
/** Two independent mutations: complete A-1 then verify A-1; complete A-2 then verify A-2. */
const twoMutations = (tag: string, o1 = "Completed", o2 = "Completed") =>
  makeTrail(tag, [nav, pick("A-1", 1), complete(1), outcome("A-1", o1, 1), pick("A-2", 2), complete(2), outcome("A-2", o2, 2)])

const go = (tag: string, trailId: string) => walkTrail("proj_" + tag, trailId, { fixtureUrl: BASE, deadlineMs: 120_000 })
const outcomesOf = async (tag: string, runId: string) => ((await T.getWalk("proj_" + tag, runId))?.summary as any)?.stepOutcomes as Record<string, number>
const errorOf = async (tag: string, runId: string) => ((await T.getWalk("proj_" + tag, runId))?.summary as any)?.error as string | undefined

test("1. two independent mutations, both pending: both execute exactly once", async () => {
  await reset()
  const id = await twoMutations("m1")
  const r = await go("m1", id)

  expect(r.verdict).toBe("green")
  const s = await state()
  expect([statusOf(s, "A-1"), statusOf(s, "A-2"), statusOf(s, "A-3")]).toEqual(["Completed", "Completed", "Pending"])
  expect(s.completeRequests).toBe(2); expect(s.applied).toBe(2); expect(s.noop).toBe(0)
  expect(r.steps.some((x: any) => x.skipped)).toBe(false)
  expect(await outcomesOf("m1", r.runId)).toEqual({ executed: 7, skipped_already_done: 0, failed: 0, blocked_uncertain: 0 })
}, 300_000)

test("2. first mutation already complete, second pending: first SKIPPED, second executed once", async () => {
  await reset(); await completeDirect(["A-1"])
  const id = await twoMutations("m2")
  const r = await go("m2", id)
  expect(r.verdict).toBe("green")
  const s = await state()
  expect([statusOf(s, "A-1"), statusOf(s, "A-2")]).toEqual(["Completed", "Completed"])
  expect(s.completeRequests).toBe(2)                       // 1 direct (setup) + exactly 1 from the replay (A-2)
  expect(s.applied).toBe(2); expect(s.noop).toBe(0)
  expect(r.steps.filter((x: any) => x.skipped).map((x: any) => x.idx)).toEqual([1, 2])
  expect(await outcomesOf("m2", r.runId)).toEqual({ executed: 5, skipped_already_done: 2, failed: 0, blocked_uncertain: 0 })
}, 300_000)

test("3. both mutations already complete: nothing is sent to the server, outcomes still verified", async () => {
  await reset(); await completeDirect(["A-1", "A-2"])
  const id = await twoMutations("m3")
  const r = await go("m3", id)
  expect(r.verdict).toBe("green")
  const s = await state()
  expect(s.completeRequests).toBe(1)                       // the single direct setup call only
  expect(s.applied).toBe(2); expect(s.noop).toBe(0)
  expect(r.steps.filter((x: any) => x.skipped).map((x: any) => x.idx)).toEqual([1, 2, 4, 5])
  expect(await outcomesOf("m3", r.runId)).toEqual({ executed: 3, skipped_already_done: 4, failed: 0, blocked_uncertain: 0 })
}, 300_000)

test("4. first complete, second outcome UNCERTAIN: first skipped, second BLOCKED (nothing clicked)", async () => {
  await reset(); await completeDirect(["A-1"]); await completeDirect(["A-2"])
  const id = await twoMutations("m4", "Completed", "Archived")   // A-2's control is gone but "Archived" is not what the page says
  const r = await go("m4", id)
  expect(r.verdict).toBe("red")
  expect((await state()).completeRequests).toBe(2)         // unchanged: only the two direct setup calls
  expect(r.reasons.join(" ")).toContain("outcome uncertain")
  expect(await errorOf("m4", r.runId)).toBe("outcome_uncertain")
  const o = await outcomesOf("m4", r.runId)
  expect(o.skipped_already_done).toBe(2); expect(o.blocked_uncertain).toBe(1); expect(o.executed).toBe(2)
  const rows = await T.listRunSteps("proj_m4", r.runId)
  const blocked = rows.find((x: any) => x.diagnosis === "blocked_uncertain")!
  expect(blocked.idx).toBe(4); expect(blocked.verdict).toBe("red"); expect((blocked.evidence as any).blocked).toBe(true)
}, 300_000)

test("5. mutation applied but the previous run died before recording it: the next replay does not repeat it", async () => {
  // The browser crash is represented by its only observable effect: the server already applied the change and no run recorded it.
  await reset()
  const id = await twoMutations("m5")
  await completeDirect(["A-1"])
  const r = await go("m5", id)
  expect(r.verdict).toBe("green")
  const s = await state()
  expect(s.applied).toBe(2); expect(s.noop).toBe(0)        // A-1 applied once (by the "crashed" run), A-2 once; no no-op duplicate
  expect(s.completeRequests).toBe(2)
}, 300_000)

test("6. replay started twice: the second replay performs no mutation and reports skipped, not executed", async () => {
  await reset()
  const id = await twoMutations("m6")
  const a = await go("m6", id)
  expect(a.verdict).toBe("green")
  expect((await state()).completeRequests).toBe(2)
  const b = await go("m6", id)
  expect(b.verdict).toBe("green")
  const s = await state()
  expect(s.completeRequests).toBe(2); expect(s.applied).toBe(2); expect(s.noop).toBe(0)
  expect((await outcomesOf("m6", b.runId)).skipped_already_done).toBe(4)
  expect((await outcomesOf("m6", b.runId)).executed).toBe(3)    // navigate + the two outcome verifications only
}, 300_000)

test("7. one mutation FAILS while another is already complete: the completed one is not repeated, even on the retry", async () => {
  await reset(); await completeDirect(["A-1"])             // A-1 already complete; A-2's request will fail on the server
  await fetch(BASE + "fail-next", { method: "POST" })
  const id = await twoMutations("m7")
  const r = await go("m7", id)
  expect(r.verdict).toBe("red")
  let s = await state()
  expect(statusOf(s, "A-1")).toBe("Completed"); expect(statusOf(s, "A-2")).toBe("Pending")
  expect(s.failed).toBe(1); expect(s.applied).toBe(1); expect(s.completeRequests).toBe(2)   // setup + the one failed A-2 request; A-1 NOT re-sent
  const o = await outcomesOf("m7", r.runId)
  expect(o.skipped_already_done).toBe(2); expect(o.failed).toBeGreaterThanOrEqual(1)
  const retry = await go("m7", id)                         // fixture healthy again
  expect(retry.verdict).toBe("green")
  s = await state()
  expect([statusOf(s, "A-1"), statusOf(s, "A-2")]).toEqual(["Completed", "Completed"])
  expect(s.completeRequests).toBe(3); expect(s.applied).toBe(2); expect(s.noop).toBe(0)     // exactly one more request (A-2)
}, 400_000)

test("8. several assertions on one shared record: skip only when ALL hold; record identity is enforced", async () => {
  await reset(); await completeDirect(["A-1"])
  const row = (id: string, text: string, n: number) => ({ action: "assert", checkpoint: { kind: "textContains", value: text, description: `${id} row`, record: { id } }, url: BASE, domHash: `r${n}`, target: t("row", text, `#row-${id}`) })
  const good = await makeTrail("m8a", [nav, pick("A-1", 1), complete(1), outcome("A-1", "Completed", 1, { record: { id: "A-1" } }), row("A-1", "Review onboarding", 1)])
  const ra = await go("m8a", good)
  expect(ra.verdict).toBe("green")
  expect((await state()).completeRequests).toBe(1)        // skipped: status AND row text AND identity all hold
  expect((await outcomesOf("m8a", ra.runId)).skipped_already_done).toBe(2)
  const bad = await makeTrail("m8b", [nav, pick("A-1", 1), complete(1), outcome("A-1", "Completed", 1, { record: { id: "A-1" } }), row("A-1", "Something that is not there", 2)])
  const rb = await go("m8b", bad)
  expect(rb.verdict).toBe("red")                           // one of the shared-record assertions fails -> uncertain, not skipped
  expect(await errorOf("m8b", rb.runId)).toBe("outcome_uncertain")
  expect((await state()).completeRequests).toBe(1)
  const wrongRecord = await makeTrail("m8c", [nav, pick("A-1", 1), complete(1), outcome("A-1", "Completed", 1, { record: { id: "A-7" } })])
  const rc = await go("m8c", wrongRecord)
  expect(rc.verdict).toBe("red")                           // "Completed" exists, but not in record A-7's row
  expect(await errorOf("m8c", rc.runId)).toBe("outcome_uncertain")
  expect((await state()).completeRequests).toBe(1)
}, 400_000)

test("8b. aggregate-only evidence (summary count) is NOT proof: control gone -> blocked, nothing sent", async () => {
  await reset(); await completeDirect(["A-1"])
  const agg = { action: "assert", checkpoint: { kind: "textContains", value: "Completed: 1", description: "summary" }, url: BASE, domHash: "agg", target: t("status", "Completed: 1 - Pending: 2", "#summary") }
  const id = await makeTrail("m8d", [nav, pick("A-1", 1), complete(1), agg])
  const r = await go("m8d", id)
  expect(r.verdict).toBe("red")
  expect(await errorOf("m8d", r.runId)).toBe("outcome_uncertain")
  expect(r.reasons.join(" ")).toContain("aggregate")
  expect((await state()).completeRequests).toBe(1)
}, 300_000)

test("9. mutation control disappeared and the expected outcome is absent: BLOCKED, no request, no heal onto another record", async () => {
  await reset(); await completeDirect(["A-1"])
  const id = await makeTrail("m9", [nav, pick("A-1", 1), complete(1), outcome("A-1", "Archived", 1)])
  const r = await go("m9", id)
  expect(r.verdict).toBe("red")
  const s = await state()
  expect(s.completeRequests).toBe(1); expect(statusOf(s, "A-2")).toBe("Pending"); expect(statusOf(s, "A-3")).toBe("Pending")
  const o = await outcomesOf("m9", r.runId)
  expect(o.blocked_uncertain).toBe(1); expect(o.skipped_already_done).toBe(0)
}, 300_000)

test("10. normal replay, nothing previously mutated, single chain: behaves exactly as before", async () => {
  await reset()
  const id = await makeTrail("m10", [nav, pick("A-1", 1), complete(1), outcome("A-1", "Completed", 1)])
  const r = await go("m10", id)
  expect(r.verdict).toBe("green")
  const s = await state()
  expect(s.completeRequests).toBe(1); expect(s.applied).toBe(1); expect(statusOf(s, "A-1")).toBe("Completed")
  expect(await outcomesOf("m10", r.runId)).toEqual({ executed: 4, skipped_already_done: 0, failed: 0, blocked_uncertain: 0 })
}, 300_000)
