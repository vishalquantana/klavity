// Parallel AutoSims T3: one run per named test account at a time. Two runs logged in as the same account
// can log each other out or edit the same records, so the second is refused (AccountBusyError, a busy
// error the requirement-run loop retries).
import { test, expect, beforeAll, beforeEach } from "bun:test"
import { tmpdir } from "node:os"; import { join } from "node:path"
const file = join(tmpdir(), `klav-acclease-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const T = await import("./trails")
const { runWalkNow } = await import("./trails-trigger")
const { runAuthorNow, getAuthorSession } = await import("./trails-author")
const { trailAccountNames } = await import("./trails-creds")
const { leaseAccounts, AccountBusyError, WalkBusyError, walkPoolStats, isWalkInFlight, _resetWalkPoolForTest, _resetAuthorAdmissionForTest } = await import("./trails-browser")

beforeEach(() => { _resetWalkPoolForTest(3, 10, 3); _resetAuthorAdmissionForTest() })

const P = "proj_lease"
const waitFor = async (pred: () => Promise<boolean> | boolean) => { for (let i = 0; i < 150; i++) { if (await pred()) return; await new Promise(r => setTimeout(r, 20)) } throw new Error("timeout") }
function gate() { let open!: () => void; const p = new Promise<void>((r) => { open = r }); return { p, open } }
const green = { verdict: "green" as const, llmCalls: 0 }
let stepN = 0
async function trailUsing(...values: string[]) {
  const id = await T.createTrail(P, { name: "T", baseUrl: "https://app.test/", authorKind: "llm" })
  for (const [i, v] of values.entries()) await db.execute({
    sql: `INSERT INTO trail_steps (id,trail_id,project_id,idx,action,action_value,created_at) VALUES (?,?,?,?,?,?,?)`,
    args: [`st_lease_${++stepN}`, id, P, i, "type", v, Date.now()],
  })
  return id
}

test("leaseAccounts: same account blocked and named, other account free", () => {
  const rel = leaseAccounts("p", ["alice"])
  let err: any
  try { leaseAccounts("p", ["alice"]) } catch (e) { err = e }
  expect(err).toBeInstanceOf(AccountBusyError)
  expect(err).toBeInstanceOf(WalkBusyError)
  expect(err.name).toBe("WalkBusyError")
  expect(err.message).toContain('"alice"')
  expect(() => leaseAccounts("p", ["bob"])).not.toThrow()
  rel()
})

test("leaseAccounts is all-or-nothing", () => {
  leaseAccounts("p", ["alice"])
  expect(() => leaseAccounts("p", ["bob", "alice"])).toThrow(AccountBusyError)
  expect(() => leaseAccounts("p", ["bob"])).not.toThrow() // bob was not left leased by the failed call
})

test("release is idempotent, projects never collide, no names = no lease", () => {
  const rel = leaseAccounts("p", ["alice"])
  rel(); rel()
  expect(() => leaseAccounts("p", ["alice"])).not.toThrow()
  expect(() => leaseAccounts("p2", ["alice"])).not.toThrow()
  const none = leaseAccounts("p", [])
  expect(() => leaseAccounts("p", [])).not.toThrow()
  none()
})

test("trailAccountNames reads {{cred:name:field}} from recorded steps, not the project login", async () => {
  const id = await trailUsing("{{cred:alice:email}}", "{{cred:alice:password}}", "{{cred:bob:otp}}", "{{autosim_auth:email}}", "plain text")
  expect(await trailAccountNames(P, id)).toEqual(["alice", "bob"])
  expect(await trailAccountNames(P, await trailUsing("no creds here"))).toEqual([])
})

test("two replays on the same test account: second refused with no slot taken, then runs after", async () => {
  const a = await trailUsing("{{cred:alice:email}}"), b = await trailUsing("{{cred:alice:password}}")
  const g = gate()
  const ra = await runWalkNow(P, a, { walk: async () => { await g.p; return green } })
  await expect(runWalkNow(P, b, { walk: async () => green })).rejects.toBeInstanceOf(AccountBusyError)
  expect(walkPoolStats().activeWalks).toBe(1)
  g.open()
  await waitFor(async () => (await T.getWalk(P, ra.runId))?.status === "green" && !isWalkInFlight())
  const rb = await runWalkNow(P, b, { walk: async () => green })
  await waitFor(async () => (await T.getWalk(P, rb.runId))?.status === "green")
})

test("replays on different accounts run at the same time; a refused lease does not leak the trail claim", async () => {
  const a = await trailUsing("{{cred:alice:email}}"), b = await trailUsing("{{cred:bob:email}}"), c = await trailUsing("{{cred:bob:otp}}")
  const g = gate()
  const ra = await runWalkNow(P, a, { walk: async () => { await g.p; return green } })
  const rb = await runWalkNow(P, b, { walk: async () => { await g.p; return green } })
  expect(walkPoolStats().activeWalks).toBe(2)
  await expect(runWalkNow(P, c, { walk: async () => green })).rejects.toBeInstanceOf(AccountBusyError)
  g.open()
  await waitFor(async () => (await T.getWalk(P, ra.runId))?.status === "green" && (await T.getWalk(P, rb.runId))?.status === "green" && !isWalkInFlight())
  // c's trail claim was released when its lease failed: it can run now.
  const rc = await runWalkNow(P, c, { walk: async () => green })
  await waitFor(async () => (await T.getWalk(P, rc.runId))?.status === "green")
})

test("two recordings on one test account: second refused; different accounts both start", async () => {
  const g = gate()
  const holding = async () => { await g.p; return { status: "failed", trailId: null, verificationRunId: null, verificationVerdict: null, steps: [], stallReason: "released", llmCalls: 0, costUsd: 0 } as any }
  const model = async () => ({ action: { op: "done" } as any, costUsd: 0 })
  const req = (name: string, acct: string) => ({ name, objective: "o", baseUrl: "https://app.test/", testAccountName: acct })
  const s1 = await runAuthorNow(P, req("r1", "alice"), { author: holding, model })
  await expect(runAuthorNow(P, req("r2", "alice"), { author: holding, model })).rejects.toBeInstanceOf(AccountBusyError)
  const s3 = await runAuthorNow(P, req("r3", "bob"), { author: holding, model })
  expect(walkPoolStats().activeAuthors).toBe(2)
  g.open()
  await waitFor(async () => (await getAuthorSession(P, s1.sessionId))?.status !== "running" && (await getAuthorSession(P, s3.sessionId))?.status !== "running" && walkPoolStats().activeAuthors === 0)
  // Lease released when the recording ended: alice can record again.
  expect(() => leaseAccounts(P, ["alice"])()).not.toThrow()
})
