// Parallel AutoSims T2: one run per AutoSim (trail) at a time, queued or running. With 3 slots and a
// per-project cap of 3, two clicks on Run must not start the same trail twice.
import { test, expect, beforeAll, beforeEach } from "bun:test"
import { tmpdir } from "node:os"; import { join } from "node:path"
const file = join(tmpdir(), `klav-trailguard-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const T = await import("./trails")
const { runWalkNow } = await import("./trails-trigger")
const { TrailBusyError, WalkBusyError, walkPoolStats, isWalkInFlight, claimTrail, _resetWalkPoolForTest } = await import("./trails-browser")

beforeEach(() => { _resetWalkPoolForTest(3, 10, 3) })

const seed = (name = "T") => T.createTrail("proj_g", { name, baseUrl: "https://app.test/", authorKind: "llm" })
const waitFor = async (pred: () => Promise<boolean> | boolean) => { for (let i = 0; i < 150; i++) { if (await pred()) return; await new Promise(r => setTimeout(r, 20)) } throw new Error("timeout") }
function gate() { let open!: () => void; const p = new Promise<void>((r) => { open = r }); return { p, open } }
const green = { verdict: "green" as const, llmCalls: 0 }

test("claimTrail: second claim throws, release frees it, release is idempotent", () => {
  const rel = claimTrail("p", "t")
  expect(() => claimTrail("p", "t")).toThrow(TrailBusyError)
  expect(() => claimTrail("p", "t2")).not.toThrow()
  expect(() => claimTrail("p2", "t")).not.toThrow()
  rel(); rel()
  expect(() => claimTrail("p", "t")).not.toThrow()
})

test("TrailBusyError is a WalkBusyError named WalkBusyError (existing 409 handlers + retry loop catch it)", () => {
  const e = new TrailBusyError()
  expect(e).toBeInstanceOf(WalkBusyError)
  expect(e.name).toBe("WalkBusyError")
})

test("same AutoSim twice while running -> TrailBusyError, no second slot taken", async () => {
  const trail = await seed()
  const g = gate()
  const first = await runWalkNow("proj_g", trail, { walk: async () => { await g.p; return green } })
  await expect(runWalkNow("proj_g", trail, { walk: async () => green })).rejects.toBeInstanceOf(TrailBusyError)
  expect(walkPoolStats().activeWalks).toBe(1)
  g.open()
  await waitFor(async () => (await T.getWalk("proj_g", first.runId))?.status === "green")
})

test("two different AutoSims run at the same time", async () => {
  const a = await seed("A"), b = await seed("B")
  const g = gate()
  const ra = await runWalkNow("proj_g", a, { walk: async () => { await g.p; return green } })
  const rb = await runWalkNow("proj_g", b, { walk: async () => { await g.p; return green } })
  expect(walkPoolStats().activeWalks).toBe(2)
  g.open()
  await waitFor(async () => (await T.getWalk("proj_g", ra.runId))?.status === "green" && (await T.getWalk("proj_g", rb.runId))?.status === "green")
})

test("after a run finishes the AutoSim can run again", async () => {
  const trail = await seed()
  const r1 = await runWalkNow("proj_g", trail, { walk: async () => green })
  await waitFor(async () => (await T.getWalk("proj_g", r1.runId))?.status === "green" && !isWalkInFlight())
  const r2 = await runWalkNow("proj_g", trail, { walk: async () => green })
  expect(r2.runId).not.toBe(r1.runId)
  await waitFor(async () => (await T.getWalk("proj_g", r2.runId))?.status === "green")
})

test("after a run throws the claim is released", async () => {
  const trail = await seed()
  const r1 = await runWalkNow("proj_g", trail, { walk: async () => { throw new Error("kaboom") } })
  await waitFor(async () => (await T.getWalk("proj_g", r1.runId))?.status === "red" && !isWalkInFlight())
  const r2 = await runWalkNow("proj_g", trail, { walk: async () => green })
  await waitFor(async () => (await T.getWalk("proj_g", r2.runId))?.status === "green")
})

test("a queued run also holds the claim; a full queue releases it", async () => {
  _resetWalkPoolForTest(1, 1, 1)
  const busyTrail = await seed("busy"), queued = await seed("queued"), third = await seed("third")
  const g = gate()
  const r0 = await runWalkNow("proj_g", busyTrail, { walk: async () => { await g.p; return green } })
  // `queued` waits in the project's queue (runWalkNow only resolves once admitted).
  const pending = runWalkNow("proj_g", queued, { walk: async () => green })
  await waitFor(() => walkPoolStats().queuedWalks === 1)
  await expect(runWalkNow("proj_g", queued, { walk: async () => green })).rejects.toBeInstanceOf(TrailBusyError)
  // Queue full (1): `third` gets the plain queue-full WalkBusyError, and its claim must not leak.
  await expect(runWalkNow("proj_g", third, { walk: async () => green })).rejects.toBeInstanceOf(WalkBusyError)
  expect(() => claimTrail("proj_g", third)()).not.toThrow()
  g.open()
  const rq = await pending
  await waitFor(async () => (await T.getWalk("proj_g", r0.runId))?.status === "green" && (await T.getWalk("proj_g", rq.runId))?.status === "green")
})
