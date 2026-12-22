// R5: stale / dead walk-worker recovery - classification, accurate reasons + outcomes, idempotency, live-worker protection, recovery races.
// Isolated file DB, no browser.
import { test, expect, beforeAll, describe } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-r5-worker-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-r5-worker-32bytesecretx").toString("base64")

const D = await import("./db")
const T = await import("./trails")
const { classifyWorkerExit, WalkWorkerExitError } = await import("./walk-node-bridge")
let db: any
beforeAll(async () => { db = D.reconnectDb("file:" + file); await D.applySchema(db); await D.migrateV2(db) })

let n = 0
async function runningWalk(opts: { beatAgoMs?: number | null; startedAgoMs?: number; noBeat?: boolean } = {}): Promise<string> {
  const proj = "proj_r5", trail = "trl_r5_" + ++n
  await db.execute({ sql: `INSERT OR IGNORE INTO trails (id,project_id,name,intent,base_url,author_kind,status,created_at,updated_at) VALUES (?,?,'T','','https://x.test','human','active',1,1)`, args: [trail, proj] })
  const id = await T.startWalk(proj, trail, "manual")
  if (opts.startedAgoMs != null) await db.execute({ sql: `UPDATE trail_runs SET started_at=? WHERE id=?`, args: [Date.now() - opts.startedAgoMs, id] })
  if (opts.noBeat) await db.execute({ sql: `UPDATE trail_runs SET last_beat_at=NULL WHERE id=?`, args: [id] })   // legacy / pre-R7 row: no beat at all
  if (opts.beatAgoMs != null) await db.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [Date.now() - opts.beatAgoMs, id] })
  return id
}
async function step(runId: string, idx: number, verdict: string, diagnosis: string | null) {
  await db.execute({ sql: `INSERT INTO run_steps (id,run_id,trail_id,step_id,project_id,idx,tier,verdict,confidence,diagnosis,healed,created_at) VALUES (?,?,?,?,?,?, 'none',?,1,?,0,?)`,
    args: [crypto.randomUUID(), runId, "t", "s" + idx, "proj_r5", idx, verdict, diagnosis, Date.now()] })
}
const row = async (id: string) => { const r = (await db.execute({ sql: `SELECT status, finished_at, summary_json, last_beat_at FROM trail_runs WHERE id=?`, args: [id] })).rows[0] as any; return { status: String(r.status), finished: r.finished_at, beat: r.last_beat_at == null ? null : Number(r.last_beat_at), summary: r.summary_json ? JSON.parse(String(r.summary_json)) : null } }

describe("how the worker died is classified from facts, not guessed", () => {
  test("a signal / null exit code is killed from outside; a numeric exit with an error line is the worker's own failure", () => {
    expect(classifyWorkerExit(null, "SIGKILL", "walk worker produced no result").kind).toBe("worker_killed")
    expect(classifyWorkerExit(null, null, "walk worker produced no result").kind).toBe("worker_killed")
    expect(classifyWorkerExit(1, null, "walk worker produced no result").kind).toBe("worker_killed")   // taskkill /F on Windows: exit 1, nothing reported
    expect(classifyWorkerExit(1, null, "Error: boom").kind).toBe("worker_crashed")
    const c = classifyWorkerExit(1, null, "Error: boom")
    expect(c.error).toContain("exit code 1"); expect(c.error).toContain("boom")
    expect(classifyWorkerExit(null, "SIGKILL", "x").error).toContain("SIGKILL")
  })
  test("WalkWorkerExitError carries the kind (and keeps the legacy 'Node walk worker exited' prefix)", () => {
    const e = new WalkWorkerExitError("Node walk worker exited null: x", "worker_killed", null, "SIGKILL")
    expect(e instanceof Error && e.kind === "worker_killed" && e.signal === "SIGKILL").toBe(true)
    expect(e.message.startsWith("Node walk worker exited")).toBe(true)
  })
})

describe("accurate reasons and outcomes when a walk is ended as interrupted", () => {
  test("the summary names the cause, the recorded step outcomes, and says plainly the in-flight step is UNKNOWN (never executed/failed)", async () => {
    const id = await runningWalk({ beatAgoMs: 1000 })
    await step(id, 0, "green", null); await step(id, 1, "green", null); await step(id, 2, "green", "skipped_already_done"); await step(id, 3, "red", "blocked_uncertain")
    expect(await D.finalizeInterruptedWalk(db, id, { kind: "worker_killed", error: "the walk worker process was terminated from outside before it finished (signal SIGKILL)", detail: { signal: "SIGKILL" } })).toBe(true)
    const r = await row(id)
    expect(r.status).toBe("red"); expect(Number(r.finished)).toBeGreaterThan(0)
    expect(r.summary.failureKind).toBe("crash"); expect(r.summary.interruptedBy).toBe("worker_killed")
    expect(r.summary.error).toContain("terminated from outside")
    expect(r.summary.stepOutcomes).toEqual({ executed: 2, skipped_already_done: 1, failed: 0, blocked_uncertain: 1 })
    expect(r.summary.recordedSteps).toBe(4); expect(r.summary.lastRecordedStepIdx).toBe(3)
    expect(r.summary.inFlightStepUnknown).toBe(true)
    expect(r.summary.outcomeUncertain).toContain("unknown whether it was applied")
    expect(r.summary.outcomeUncertain).toContain("Nothing was retried")
    expect(r.summary.interruption).toEqual({ signal: "SIGKILL" })
  })
  test("a walk that recorded nothing says the FIRST step may have been in progress", async () => {
    const id = await runningWalk({ beatAgoMs: 1000 })
    await D.finalizeInterruptedWalk(db, id, { kind: "worker_crashed", error: "the walk worker process failed (exit code 1): boom" })
    const s = (await row(id)).summary
    expect(s.recordedSteps).toBe(0); expect(s.lastRecordedStepIdx).toBeNull(); expect(s.outcomeUncertain).toContain("the first step")
  })
})

describe("idempotent cleanup and recovery races", () => {
  test("ending the same walk twice (or after it finished) changes nothing the second time", async () => {
    const id = await runningWalk({ beatAgoMs: 1000 })
    expect(await D.finalizeInterruptedWalk(db, id, { kind: "worker_killed", error: "first" })).toBe(true)
    const first = await row(id)
    expect(await D.finalizeInterruptedWalk(db, id, { kind: "heartbeat_stale", error: "second" })).toBe(false)
    expect(await row(id)).toEqual(first)                                              // original reason preserved
    const done = await runningWalk({ beatAgoMs: 1000 })
    await T.finishWalk("proj_r5", done, { status: "green", llmCalls: 0 })
    expect(await D.finalizeInterruptedWalk(db, done, { kind: "worker_killed", error: "late" })).toBe(false)
    expect((await row(done)).status).toBe("green")                                   // a finished walk is never turned red
  })
  test("two reapers racing on one dead walk: exactly one ends it", async () => {
    const id = await runningWalk({ beatAgoMs: 10 * 60_000 })
    const res = await Promise.all([1, 2, 3, 4].map(() => D.finalizeInterruptedWalk(db, id, { kind: "heartbeat_stale", error: "race" }, "(last_beat_at IS NOT NULL AND last_beat_at < ?)", [Date.now() - 60_000])))
    expect(res.filter(Boolean)).toHaveLength(1)
    expect((await row(id)).status).toBe("red")
  })
  test("a worker that beats between the reaper's SELECT and its UPDATE is left alone", async () => {
    const id = await runningWalk({ beatAgoMs: 10 * 60_000 })                         // looked stale to the SELECT...
    await D.touchWalkHeartbeat(id, db)                                                // ...then it beat
    expect(await D.finalizeInterruptedWalk(db, id, { kind: "heartbeat_stale", error: "x" }, "(last_beat_at IS NOT NULL AND last_beat_at < ?)", [Date.now() - 60_000])).toBe(false)
    expect((await row(id)).status).toBe("running")
  })
  test("a reaped walk is not revived by its stale worker's late heartbeat (fence), and a finished one is not touched", async () => {
    const id = await runningWalk({ beatAgoMs: 10 * 60_000 })
    await D.finalizeInterruptedWalk(db, id, { kind: "heartbeat_stale", error: "x" })
    const before = await row(id)
    await D.touchWalkHeartbeat(id, db)
    expect(await row(id)).toEqual(before)
  })
})

describe("stale vs fresh heartbeat (live workers, including another deployment slot's, are protected)", () => {
  test("the periodic reaper ends a STALE-heartbeat walk with the stale reason and leaves a FRESH one running", async () => {
    const stale = await runningWalk({ beatAgoMs: 10 * 60_000 }), fresh = await runningWalk({ beatAgoMs: 5_000 })
    await D.sweepStaleWalks(db, 3 * 60_000)
    expect((await row(stale)).status).toBe("red"); expect((await row(stale)).summary.interruptedBy).toBe("heartbeat_stale")
    expect((await row(stale)).summary.error).toMatch(/stopped reporting progress/)
    const f = await row(fresh)
    expect(f.status).toBe("running"); expect(f.summary).toBeNull()
  })
  test("a worker that died BEFORE its first beat is no longer stuck until a restart: swept once older than the window, left alone while young", async () => {
    const dead = await runningWalk({ startedAgoMs: 10 * 60_000, noBeat: true }), young = await runningWalk({ startedAgoMs: 5_000, noBeat: true })
    await D.sweepStaleWalks(db, 3 * 60_000)
    expect((await row(dead)).status).toBe("red"); expect((await row(young)).status).toBe("running")
  })
  test("boot sweep: a walk with a FRESH heartbeat belongs to the other blue/green slot and is NOT cleared; stale and never-beat rows are", async () => {
    const other = await runningWalk({ beatAgoMs: 2_000 }), stale = await runningWalk({ beatAgoMs: 10 * 60_000 }), never = await runningWalk({ noBeat: true })
    await D.sweepOrphanedWalks(db, 3 * 60_000)
    expect((await row(other)).status).toBe("running")
    const s = await row(stale), nv = await row(never)
    expect([s.status, nv.status]).toEqual(["red", "red"])
    expect(s.summary.interruptedBy).toBe("server_restart"); expect(s.summary.error).toContain("server restart")   // legacy wording kept
  })
  test("the sweeps are idempotent: a second pass ends nothing and rewrites nothing", async () => {
    const id = await runningWalk({ beatAgoMs: 10 * 60_000 })
    await D.sweepStaleWalks(db, 3 * 60_000)
    const a = await row(id)
    const again = await D.sweepStaleWalks(db, 3 * 60_000)
    expect(again.swept).toBe(0); expect(await row(id)).toEqual(a)
  })
})
