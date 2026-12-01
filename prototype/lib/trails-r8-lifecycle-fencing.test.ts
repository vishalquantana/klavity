// R8 Step A: walk lifecycle + terminal-state fencing on a REAL SQLite file DB (the real functions, real UPDATE predicates; races driven concurrently and repeated).
//   D1 finishWalk fenced + lateResult   D2 runWalkNow worker-death fallback   D3 heartbeat while paused / resume refreshes beat
//   D4 resetWalkForRetry fenced          D5 resumeWalk atomic (exactly one winner)
import { test, expect, beforeAll, describe } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-r8-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-r8-lifecycle-32bytesecr").toString("base64")

const D = await import("./db")
const T = await import("./trails")
const { runWalkNow } = await import("./trails-trigger")
const { WalkWorkerExitError } = await import("./walk-node-bridge")
const { walkTrailWithBrowserRetry } = await import("./trails-runner")
const { crystallize } = await import("./trails-crystallize")
let db: any
beforeAll(async () => { db = D.reconnectDb("file:" + file); await D.applySchema(db); await D.migrateV2(db) })

const REPEAT = 50
let n = 0
async function walk(opts: { beatAgoMs?: number } = {}): Promise<{ id: string; proj: string }> {
  const proj = "proj_r8", trail = "trl_r8_" + ++n
  await db.execute({ sql: `INSERT OR IGNORE INTO trails (id,project_id,name,intent,base_url,author_kind,status,created_at,updated_at) VALUES (?,?,'T','','https://x.test','human','active',1,1)`, args: [trail, proj] })
  const id = await T.startWalk(proj, trail, "manual")
  if (opts.beatAgoMs != null) await db.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [Date.now() - opts.beatAgoMs, id] })
  return { id, proj }
}
const row = async (id: string) => { const r = (await db.execute({ sql: `SELECT status, llm_calls, finished_at, last_beat_at, paused_secret_key, summary_json FROM trail_runs WHERE id=?`, args: [id] })).rows[0] as any
  return { status: String(r.status), llm: Number(r.llm_calls), finished: r.finished_at == null ? null : Number(r.finished_at), beat: r.last_beat_at == null ? null : Number(r.last_beat_at), key: r.paused_secret_key as string | null, summary: r.summary_json ? JSON.parse(String(r.summary_json)) : null } }
const step = (runId: string, proj: string, idx: number) => db.execute({ sql: `INSERT INTO run_steps (id,run_id,trail_id,step_id,project_id,idx,tier,verdict,confidence,healed,created_at) VALUES (?,?,?,?,?,?, 'none','green',1,0,?)`, args: [crypto.randomUUID(), runId, "t", "s" + idx, proj, idx, Date.now()] })
const stepCount = async (id: string) => Number(((await db.execute({ sql: `SELECT COUNT(*) c FROM run_steps WHERE run_id=?`, args: [id] })).rows[0] as any).c)
const STALE = 3 * 60_000
const reap = (id: string) => D.finalizeInterruptedWalk(db, id, { kind: "heartbeat_stale", error: "the walk worker stopped reporting progress (no heartbeat), so the run was ended" })

describe("D1 finishWalk is fenced and reports whether it won", () => {
  test("first finish wins (true); a second finish is refused (false) and cannot overwrite verdict, status, finished_at or summary", async () => {
    const { id, proj } = await walk()
    expect(await T.finishWalk(proj, id, { status: "green", llmCalls: 2, summary: { healedCount: 1 } })).toBe(true)
    const won = await row(id)
    expect(await T.finishWalk(proj, id, { status: "red", llmCalls: 9, summary: { failureKind: "crash", error: "late boom" } })).toBe(false)
    const after = await row(id)
    expect([after.status, after.llm, after.finished]).toEqual([won.status, won.llm, won.finished]); expect(after.status).toBe("green")
    expect(after.summary.healedCount).toBe(1)
    expect(after.summary.lateResult).toMatchObject({ verdict: "red", llmCalls: 9, failureKind: "crash", error: "late boom" })
  })
  test("late finish after the reaper: reaper's terminal row stands; the late verdict is metadata only", async () => {
    const { id, proj } = await walk({ beatAgoMs: 10 * 60_000 })
    expect(await reap(id)).toBe(true)
    const reaped = await row(id)
    expect(await T.finishWalk(proj, id, { status: "green", llmCalls: 1, summary: { healedCount: 0 } })).toBe(false)
    const after = await row(id)
    expect([after.status, after.finished, after.llm]).toEqual([reaped.status, reaped.finished, reaped.llm]); expect(after.status).toBe("red")
    expect(after.summary.interruptedBy).toBe("heartbeat_stale"); expect(after.summary.error).toBe(reaped.summary.error)
    expect(after.summary.stepOutcomes).toEqual(reaped.summary.stepOutcomes)
    expect(after.summary.lateResult).toMatchObject({ verdict: "green", llmCalls: 1 })
  })
  test("repeated late attempts keep only the FIRST lateResult and never touch the terminal fields", async () => {
    const { id, proj } = await walk({ beatAgoMs: 10 * 60_000 }); await reap(id)
    const t0 = await row(id)
    for (let i = 0; i < 5; i++) await T.finishWalk(proj, id, { status: i % 2 ? "green" : "amber", llmCalls: i })
    const a = await row(id)
    expect(a.summary.lateResult).toMatchObject({ verdict: "amber", llmCalls: 0 })
    expect([a.status, a.finished, a.summary.interruptedBy]).toEqual([t0.status, t0.finished, "heartbeat_stale"])
  })
  test("a paused walk can still be finished; a missing row is a quiet false", async () => {
    const { id, proj } = await walk()
    await T.pauseWalk(proj, id, "k1")
    expect(await T.finishWalk(proj, id, { status: "red", llmCalls: 0, summary: { error: "gave up waiting" } })).toBe(true)
    expect(await T.finishWalk(proj, "walk_does_not_exist", { status: "green", llmCalls: 0 })).toBe(false)
  })
  test(`reaper vs worker finish race x${REPEAT}: exactly one terminal writer wins, the final row matches the winner, the loser leaves only metadata`, async () => {
    let finishWon = 0, reaperWon = 0
    for (let i = 0; i < REPEAT; i++) {
      const { id, proj } = await walk({ beatAgoMs: 10 * 60_000 })
      const order = i % 2 ? [T.finishWalk(proj, id, { status: "green", llmCalls: 1 }), reap(id)] : [reap(id), T.finishWalk(proj, id, { status: "green", llmCalls: 1 })]
      const res = await Promise.all(order as Promise<boolean>[])
      expect(res.filter(Boolean)).toHaveLength(1)
      const fin = i % 2 ? res[0] : res[1]
      const r = await row(id)
      if (fin) { finishWon++; expect(r.status).toBe("green"); expect(r.summary?.interruptedBy).toBeUndefined() }
      else { reaperWon++; expect(r.status).toBe("red"); expect(r.summary.interruptedBy).toBe("heartbeat_stale") }
    }
    expect(finishWon + reaperWon).toBe(REPEAT)
  })
})

describe("D2 runWalkNow worker-death fallback never overwrites a reaper's result", () => {
  test("the reaper ends the row between runWalkNow's check and its own finalize: reaper result stands, our diagnosis is metadata", async () => {
    const trailId = (await crystallize("proj_r8d2", { name: "d2", baseUrl: "https://x.test/", authorKind: "llm", steps: [{ action: "navigate", actionValue: "https://x.test/", url: "https://x.test/", domHash: "n" }] })).trailId
    let reaperRan = false
    const origExecute = db.execute.bind(db)
    db.execute = async (q: any) => {
      const sql = typeof q === "string" ? q : q.sql
      // the parent's finalizeInterruptedWalk UPDATE: let a competing reaper win first, exactly in the window
      if (!reaperRan && /^\s*UPDATE trail_runs SET status='red', finished_at=\?, summary_json=\?/.test(sql) && /interruptedBy/.test(String(q.args?.[1] ?? ""))) {
        reaperRan = true
        const id = String(q.args[2])
        await origExecute({ sql: `UPDATE trail_runs SET status='red', finished_at=?, summary_json=? WHERE id=? AND status='running'`, args: [Date.now(), JSON.stringify({ failureKind: "crash", interruptedBy: "heartbeat_stale", error: "REAPER-WROTE-THIS" }), id] })
      }
      return origExecute(q)
    }
    try {
      const { runId } = await runWalkNow("proj_r8d2", trailId, { walk: async () => { throw new WalkWorkerExitError("Node walk worker exited 1: x", "worker_killed", 1, null) } })
      for (let i = 0; i < 100 && (await row(runId)).status === "running"; i++) await Bun.sleep(50)
      await Bun.sleep(300)
      expect(reaperRan).toBe(true)
      const r = await row(runId)
      expect(r.status).toBe("red"); expect(r.summary.error).toBe("REAPER-WROTE-THIS"); expect(r.summary.interruptedBy).toBe("heartbeat_stale")
      expect(r.summary.lateResult).toMatchObject({ verdict: "red", failureKind: "crash" })      // our diagnosis kept, terminal state untouched
    } finally { db.execute = origExecute }
  })
})

describe("D3 heartbeat while paused; resume refreshes the beat", () => {
  test("a paused walk keeps taking heartbeats; a terminal walk does not", async () => {
    const { id, proj } = await walk({ beatAgoMs: 60_000 })
    await T.pauseWalk(proj, id, "k")
    const stale = (await row(id)).beat!
    await D.touchWalkHeartbeat(id, db)
    expect((await row(id)).beat!).toBeGreaterThan(stale)
    await T.finishWalk(proj, id, { status: "green", llmCalls: 0 })
    const done = (await row(id)).beat
    await Bun.sleep(5); await D.touchWalkHeartbeat(id, db)
    expect((await row(id)).beat).toBe(done)
  })
  test("a walk paused LONGER than the stale window is not reaped after a successful resume (beat refreshed in the same UPDATE)", async () => {
    const { id, proj } = await walk()
    await T.pauseWalk(proj, id, "secret-key")
    await db.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [Date.now() - 10 * 60_000, id] })   // paused for 10 minutes without beats
    expect(await T.resumeWalk(proj, id, "secret-key", "123456")).toBe(true)
    const r = await row(id)
    expect(r.status).toBe("running"); expect(Date.now() - r.beat!).toBeLessThan(5_000); expect(r.key).toBe("123456")
    await D.sweepStaleWalks(db, STALE); await D.sweepOrphanedWalks(db, STALE)
    expect((await row(id)).status).toBe("running")                                    // the reaper tick right after resume cannot catch it
  })
  test("pauseWalk cannot revive a terminal row, and a wrong key / non-paused / missing walk resume returns false without changing anything", async () => {
    const { id, proj } = await walk({ beatAgoMs: 10 * 60_000 }); await reap(id)
    const t = await row(id)
    await T.pauseWalk(proj, id, "k")
    expect(await row(id)).toEqual(t)
    expect(await T.resumeWalk(proj, id, "k", "v")).toBe(false)
    const p = await walk(); await T.pauseWalk(p.proj, p.id, "right")
    expect(await T.resumeWalk(p.proj, p.id, "wrong", "v")).toBe(false)
    expect((await row(p.id)).status).toBe("paused")
    expect(await T.resumeWalk(p.proj, "walk_nope", "k", "v")).toBe(false)
  })
})

describe("D5 resumeWalk is atomic", () => {
  test(`8 concurrent resumes x${REPEAT} rounds: exactly one winner each time, and the winner's secret is the stored one`, async () => {
    for (let i = 0; i < REPEAT; i++) {
      const { id, proj } = await walk(); await T.pauseWalk(proj, id, "k" + i)
      const res = await Promise.all(Array.from({ length: 8 }, (_, j) => T.resumeWalk(proj, id, "k" + i, "secret-" + j)))
      expect(res.filter(Boolean)).toHaveLength(1)
      const r = await row(id)
      expect(r.status).toBe("running"); expect(r.key).toBe("secret-" + res.findIndex(Boolean))
    }
  })
})

describe("D4 resetWalkForRetry is conditional", () => {
  test("re-arms a plain red attempt-1 row: running, beat fresh, summary cleared, first attempt's steps deleted", async () => {
    const { id, proj } = await walk({ beatAgoMs: 60_000 }); await step(id, proj, 0); await step(id, proj, 1)
    await T.finishWalk(proj, id, { status: "red", llmCalls: 0, summary: { reasons: ["lost the browser"] } })
    expect(await T.resetWalkForRetry(proj, id)).toBe(true)
    const r = await row(id)
    expect([r.status, r.finished, r.summary]).toEqual(["running", null, null]); expect(Date.now() - r.beat!).toBeLessThan(5_000)
    expect(await stepCount(id)).toBe(0)
  })
  test("refuses rows a reaper / worker-death path ended, green rows, running rows and missing rows - and keeps their steps", async () => {
    const reaped = await walk({ beatAgoMs: 10 * 60_000 }); await step(reaped.id, reaped.proj, 0); await reap(reaped.id)
    const green = await walk(); await step(green.id, green.proj, 0); await T.finishWalk(green.proj, green.id, { status: "green", llmCalls: 0 })
    const running = await walk(); await step(running.id, running.proj, 0)
    for (const w of [reaped, green, running]) {
      const before = await row(w.id)
      expect(await T.resetWalkForRetry(w.proj, w.id)).toBe(false)
      expect(await row(w.id)).toEqual(before); expect(await stepCount(w.id)).toBe(1)
    }
    expect(await T.resetWalkForRetry("proj_r8", "walk_nope")).toBe(false)
  })
  test(`8 concurrent resets x${REPEAT}: exactly one re-arms`, async () => {
    for (let i = 0; i < REPEAT; i++) {
      const { id, proj } = await walk(); await T.finishWalk(proj, id, { status: "red", llmCalls: 0, summary: { reasons: ["x"] } })
      const res = await Promise.all(Array.from({ length: 8 }, () => T.resetWalkForRetry(proj, id)))
      expect(res.filter(Boolean)).toHaveLength(1)
    }
  })
  test("a reset racing the reaper: whichever lands first wins; a reaped row is never revived", async () => {
    for (let i = 0; i < REPEAT; i++) {
      const { id, proj } = await walk({ beatAgoMs: 10 * 60_000 })
      await T.finishWalk(proj, id, { status: "red", llmCalls: 0, summary: { reasons: ["x"] } })
      // The periodic reaper (stale-beat predicate): against the terminal red row it is a no-op; if the re-arm lands first the beat is fresh, so it is a no-op too.
      const [reaped, reset] = await Promise.all([D.finalizeInterruptedWalk(db, id, { kind: "heartbeat_stale", error: "x" }, "(last_beat_at IS NOT NULL AND last_beat_at < ?)", [Date.now() - STALE]), T.resetWalkForRetry(proj, id)])
      expect(reaped).toBe(false); expect(reset).toBe(true)
      expect((await row(id)).status).toBe("running")
    }
    const { id, proj } = await walk({ beatAgoMs: 10 * 60_000 })
    expect(await reap(id)).toBe(true)
    expect(await T.resetWalkForRetry(proj, id)).toBe(false)
    expect((await row(id)).status).toBe("red")
  })
  test("walkTrailWithBrowserRetry: when the row was already finalized elsewhere it does NOT start a second attempt and returns the first result", async () => {
    const { id, proj } = await walk({ beatAgoMs: 10 * 60_000 }); await reap(id)
    let calls = 0
    const fn = async () => { calls++; return { runId: id, verdict: "red", llmCalls: 0, steps: [], healedCount: 0, reasons: ["lost"], browserLost: true } as any }
    const out = await walkTrailWithBrowserRetry(proj, "t", { fixtureUrl: "http://x", runId: id }, fn as any)
    expect(calls).toBe(1); expect(out.browserLost).toBe(true)
    expect((await row(id)).summary.interruptedBy).toBe("heartbeat_stale")
  })
  test("legitimate retry still happens: a plain red attempt-1 row is re-armed and attempt 2 runs", async () => {
    const { id, proj } = await walk(); await T.finishWalk(proj, id, { status: "red", llmCalls: 0, summary: { reasons: ["lost"] } })
    let calls = 0
    const fn = async (_p: string, _t: string, o: any) => { calls++; return calls === 1 ? { runId: id, verdict: "red", llmCalls: 0, steps: [], healedCount: 0, reasons: ["lost"], browserLost: true } as any : { runId: id, verdict: "green", llmCalls: 0, steps: [], healedCount: 0, reasons: [], seenPrior: !!o._priorAttempt } as any }
    const out: any = await walkTrailWithBrowserRetry(proj, "t", { fixtureUrl: "http://x", runId: id }, fn as any)
    expect(calls).toBe(2); expect(out.verdict).toBe("green"); expect(out.seenPrior).toBe(true)
    expect((await row(id)).status).toBe("running")
  })
})
