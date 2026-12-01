// Replay mutation safety against a STATEFUL disposable fixture (test-fixtures/serve-pending-actions.mjs): the fixture counts every COMPLETE request,
// so "no duplicate mutation" is measured on the server, not inferred from the UI. Local Chromium via the Node walk worker, temp DB, no real data.
// Run: bun test ./lib/trails-runner-idempotency.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-idem-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const { walkTrail: walkInProcess } = await import("./trails-runner")
const { shouldUseNodeWalkWorker, walkTrailViaNode } = await import("./walk-node-bridge")
const walkTrail = shouldUseNodeWalkWorker() ? walkTrailViaNode : walkInProcess
const T = await import("./trails")

const RUN = Bun.argv.some((a) => a.includes("trails-runner-idempotency.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18766
const BASE = `http://127.0.0.1:${PORT}/`
let fixture: ReturnType<typeof Bun.spawn> | null = null
const state = async () => (await fetch(BASE + "state.json")).json() as Promise<{ actions: { id: string; status: string }[]; completeRequests: number; applied: number; noop: number }>
const reset = () => fetch(BASE + "reset", { method: "POST" })

beforeAll(async () => {
  const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

const t = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
async function makeTrail(tag: string, outcomeText: string) {
  const { trailId } = await crystallize("proj_" + tag, {
    name: tag, baseUrl: BASE, authorKind: "llm",
    steps: [
      { action: "navigate", actionValue: BASE, url: BASE, domHash: "n" },
      { action: "click", url: BASE, domHash: "s1", target: t("checkbox", "Select action A-1", "#c-A-1", { inputType: "checkbox" }) },
      { action: "click", url: BASE, domHash: "s2", target: t("button", "COMPLETE", "#complete") },
      { action: "assert", checkpoint: { kind: "textContains", value: outcomeText, description: `A-1 shows ${outcomeText}` }, url: BASE, domHash: "s3", target: t("cell", outcomeText, "#status-A-1") },
    ],
  })
  return trailId
}

test("first replay performs the mutation ONCE; a second replay (already complete) SKIPS the selection + COMPLETE, records why, and the server sees no second COMPLETE", async () => {
  await reset()
  const trailId = await makeTrail("idem1", "Completed")

  const first = await walkTrail("proj_idem1", trailId, { fixtureUrl: BASE, deadlineMs: 90_000 })
  expect(first.verdict).toBe("green")
  let s = await state()
  expect(s.completeRequests).toBe(1)
  expect(s.actions.find((a) => a.id === "A-1")!.status).toBe("Completed")
  expect(first.steps.some((x: any) => x.skipped)).toBe(false)             // everything executed

  const second = await walkTrail("proj_idem1", trailId, { fixtureUrl: BASE, deadlineMs: 90_000 })
  expect(second.verdict).toBe("green")                                      // the outcome assertion still passes: read-only verification
  s = await state()
  expect(s.completeRequests).toBe(1)                                        // NO second COMPLETE reached the server
  expect(s.applied).toBe(1)

  const skipped = second.steps.filter((x: any) => x.skipped)
  expect(skipped.map((x: any) => x.idx)).toEqual([1, 2])                    // the checkbox selection and the COMPLETE click
  expect(String(skipped[0].skipReason)).toContain("already complete")
  const walk = await T.getWalk("proj_idem1", second.runId)
  expect((walk?.summary as any)?.skippedSteps?.length).toBe(2)
  const rows = await T.listRunSteps("proj_idem1", second.runId)
  const complete = rows.find((r: any) => r.idx === 2)!
  expect((complete.evidence as any).skipped).toBe(true)                     // stored as skipped, not as an executed click
  expect(complete.diagnosis).toBe("skipped_already_done")
  expect(rows.find((r: any) => r.idx === 3)!.verdict).toBe("green")        // the outcome check itself ran
}, 240_000)

test("control gone but the expected outcome is NOT present: the walk STOPS (outcome uncertain), never heals onto another record, and sends no COMPLETE", async () => {
  await reset()
  await fetch(BASE + "complete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: ["A-1"] }) })   // A-1 done by someone else
  const before = await state()
  expect(before.completeRequests).toBe(1)
  const trailId = await makeTrail("idem2", "Archived")                      // this Trail expects "Archived", which is not what the page says
  const summary = await walkTrail("proj_idem2", trailId, { fixtureUrl: BASE, deadlineMs: 90_000 })
  expect(summary.verdict).toBe("red")
  expect((await state()).completeRequests).toBe(1)                           // unchanged: nothing was clicked
  expect(summary.reasons.join(" ")).toContain("outcome uncertain")
  const walk = await T.getWalk("proj_idem2", summary.runId)
  expect((walk?.summary as any)?.error).toBe("outcome_uncertain")
}, 240_000)

test("control still available (nothing done yet): replay proceeds and executes normally - existing Trails behave as before", async () => {
  await reset()
  const trailId = await makeTrail("idem3", "Completed")
  const r = await walkTrail("proj_idem3", trailId, { fixtureUrl: BASE, deadlineMs: 90_000 })
  expect(r.verdict).toBe("green")
  const s = await state()
  expect(s.completeRequests).toBe(1)
  expect(s.applied).toBe(1)
  expect(r.steps.some((x: any) => x.skipped)).toBe(false)
}, 240_000)
