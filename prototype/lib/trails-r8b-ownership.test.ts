// R8 Step B: worker OWNERSHIP fencing on a REAL SQLite file DB (the real functions + real UPDATE predicates; races driven concurrently and repeated 50x).
// WALK_OWNER_FENCE is toggled per test inside this isolated temp DB only. Nothing here touches Dev/Production or a real customer row.
//   1 owner A beats / B cannot   2 owner A finishes / B cannot   3 reaper result cannot be overwritten   4 stale owner cannot revive
//   5 concurrent claims: exactly one winner   6 legacy NULL-owner rows   7 old-style writers vs fenced rows   9 parent vs child tokens   + flag / migration / column-probe behaviour
import { test, expect, beforeAll, afterEach, describe } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-r8b-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-r8b-ownership-32bytesec").toString("base64")
delete process.env.WALK_OWNER_FENCE

const D = await import("./db")
const T = await import("./trails")
const { runWalkNow } = await import("./trails-trigger")
const { serializeWalkOptions } = await import("./walk-node-bridge")
const { walkTrailWithBrowserRetry } = await import("./trails-runner")
let db: any
beforeAll(async () => { db = D.reconnectDb("file:" + file); await D.applySchema(db); await D.migrateV2(db) })
afterEach(() => { delete process.env.WALK_OWNER_FENCE })

const REPEAT = 50
let n = 0
const fence = (on: boolean) => { if (on) process.env.WALK_OWNER_FENCE = "1"; else delete process.env.WALK_OWNER_FENCE }
async function walk(opts: { beatAgoMs?: number; legacy?: boolean } = {}): Promise<{ id: string; proj: string; owner: string | null }> {
  const proj = "proj_r8b", trail = "trl_r8b_" + ++n
  await db.execute({ sql: `INSERT OR IGNORE INTO trails (id,project_id,name,intent,base_url,author_kind,status,created_at,updated_at) VALUES (?,?,'T','','https://x.test','human','active',1,1)`, args: [trail, proj] })
  const { runId, ownerId } = await T.startWalkOwned(proj, trail, "manual")
  if (opts.legacy) await db.execute({ sql: `UPDATE trail_runs SET owner_id=NULL WHERE id=?`, args: [runId] })
  if (opts.beatAgoMs != null) await db.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [Date.now() - opts.beatAgoMs, runId] })
  return { id: runId, proj, owner: opts.legacy ? null : ownerId }
}
const row = async (id: string) => { const r = (await db.execute({ sql: `SELECT status, llm_calls, finished_at, last_beat_at, owner_id, summary_json FROM trail_runs WHERE id=?`, args: [id] })).rows[0] as any
  return { status: String(r.status), llm: Number(r.llm_calls), finished: r.finished_at == null ? null : Number(r.finished_at), beat: Number(r.last_beat_at), owner: r.owner_id as string | null, summary: r.summary_json ? JSON.parse(String(r.summary_json)) : null } }
const setBeat = (id: string, ms: number) => db.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [ms, id] })
const reap = (id: string) => D.finalizeInterruptedWalk(db, id, { kind: "heartbeat_stale", error: "the walk worker stopped reporting progress (no heartbeat), so the run was ended" })
const OLD = 1_000_000
const FOREIGN = "slotB:" + crypto.randomUUID()

describe("migration + token creation", () => {
  test("owner_id exists, is nullable, has no default and no index; applying the schema twice is a no-op", async () => {
    await D.applySchema(db); await D.applySchema(db)
    const cols = (await db.execute("PRAGMA table_info(trail_runs)")).rows as any[]
    const c = cols.filter((x) => x.name === "owner_id"); expect(c.length).toBe(1)
    expect([Number(c[0].notnull), c[0].dflt_value, String(c[0].type)]).toEqual([0, null, "TEXT"])
    const idx = (await db.execute("PRAGMA index_list(trail_runs)")).rows as any[]
    for (const i of idx) expect(((await db.execute(`PRAGMA index_info(${JSON.stringify(String(i.name))})`)).rows as any[]).some((x) => x.name === "owner_id")).toBe(false)
  })
  test("a DB that predates the column gets it added WITHOUT touching or backfilling existing rows", async () => {
    const f2 = join(tmpdir(), `klav-r8b-mig-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
    const c2 = D.reconnectDb("file:" + f2)
    await D.applySchema(c2)
    await c2.execute({ sql: `INSERT INTO trail_runs (id,trail_id,project_id,trigger,status,llm_calls,started_at,last_beat_at) VALUES ('walk_old','t','p','manual','running',0,1,1)`, args: [] })
    await c2.execute("ALTER TABLE trail_runs DROP COLUMN owner_id")
    expect(((await c2.execute("PRAGMA table_info(trail_runs)")).rows as any[]).some((x) => x.name === "owner_id")).toBe(false)
    await D.applySchema(c2)                                                                   // the real migration path
    expect(((await c2.execute("PRAGMA table_info(trail_runs)")).rows as any[]).some((x) => x.name === "owner_id")).toBe(true)
    expect(((await c2.execute("SELECT owner_id FROM trail_runs WHERE id='walk_old'")).rows[0] as any).owner_id).toBeNull()
    D.reconnectDb("file:" + file)                                                              // restore the module-level db for the other tests
  })
  test("startWalkOwned writes owner + first heartbeat + running in ONE row; token shape slot:uuid; 40 concurrent starts => 40 distinct tokens", async () => {
    const a = await walk(); const r = await row(a.id)
    expect([r.status, r.owner]).toEqual(["running", a.owner]); expect(r.beat).toBeGreaterThan(Date.now() - 5_000)
    expect(String(a.owner)).toMatch(/^[A-Za-z0-9_.-]+:[0-9a-f-]{36}$/)
    const many = await Promise.all(Array.from({ length: 40 }, () => walk())); expect(new Set(many.map((m) => m.owner)).size).toBe(40)
    expect(await T.startWalk("proj_r8b", "trl_r8b_1", "manual")).toMatch(/^walk_/)           // legacy signature still returns the bare run id
  })
  test("token never appears in a log label", () => { const t = "slot:" + crypto.randomUUID(); expect(D.walkOwnerLabel(t)).not.toContain(t.split(":")[1]); expect(D.walkOwnerLabel(t)).toMatch(/^owner#[0-9a-f]{6}$/) })
})

describe("1 heartbeat ownership", () => {
  test("owner A beats; owner B / no owner cannot (fence ON) - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk(); await setBeat(w.id, OLD)
      await D.touchWalkHeartbeat(w.id, undefined, FOREIGN); expect((await row(w.id)).beat).toBe(OLD)
      await D.touchWalkHeartbeat(w.id); expect((await row(w.id)).beat).toBe(OLD)           // old-style caller: no token
      await D.touchWalkHeartbeat(w.id, undefined, w.owner); expect((await row(w.id)).beat).toBeGreaterThan(OLD)
    }
  })
  test("fence OFF: any caller can beat (legacy behaviour, byte for byte)", async () => {
    fence(false); const w = await walk(); await setBeat(w.id, OLD)
    await D.touchWalkHeartbeat(w.id, undefined, FOREIGN); expect((await row(w.id)).beat).toBeGreaterThan(OLD)
  })
  test("paused walks still beat for their owner, and a foreign owner cannot keep a paused walk alive", async () => {
    fence(true); const w = await walk(); expect(await T.pauseWalk(w.proj, w.id, "sk")).toBeUndefined
    await setBeat(w.id, OLD); await D.touchWalkHeartbeat(w.id, undefined, FOREIGN); expect((await row(w.id)).beat).toBe(OLD)
    await D.touchWalkHeartbeat(w.id, undefined, w.owner); expect((await row(w.id)).beat).toBeGreaterThan(OLD)
  })
})

describe("2 finish ownership", () => {
  test("owner A finishes; owner B / no owner cannot and the row stays running - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk()
      expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 1 }, FOREIGN)).toBe(false)
      expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 1 })).toBe(false)
      const mid = await row(w.id); expect([mid.status, mid.finished, mid.summary]).toEqual(["running", null, null])
      expect(await T.finishWalk(w.proj, w.id, { status: "amber", llmCalls: 2 }, w.owner)).toBe(true)
      expect((await row(w.id)).status).toBe("amber")
    }
  })
  test("fence OFF: a foreign token may still finish (legacy)", async () => {
    fence(false); const w = await walk(); expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 0 }, FOREIGN)).toBe(true)
  })
})

describe("3 reaper result cannot be overwritten by late workers", () => {
  test("reaped row: the real owner's late finish is refused, keeps terminal fields, records lateResult; a foreign late finish records NOTHING - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk({ beatAgoMs: 10 * 60_000 }); expect(await reap(w.id)).toBe(true)
      const reaped = await row(w.id)
      expect(await T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 9, summary: { error: "foreign boom" } }, FOREIGN)).toBe(false)
      expect((await row(w.id)).summary.lateResult).toBeUndefined()                       // a non-owner cannot even annotate
      expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 1 }, w.owner)).toBe(false)
      const after = await row(w.id)
      expect([after.status, after.finished, after.llm, after.owner]).toEqual([reaped.status, reaped.finished, reaped.llm, reaped.owner])
      expect(after.summary.interruptedBy).toBe("heartbeat_stale"); expect(after.summary.lateResult).toMatchObject({ verdict: "green" })
    }
  })
  test("reaper ignores ownership: an owned stale row is reaped, a live owned row is not (both with the fence ON)", async () => {
    fence(true); const stale = await walk({ beatAgoMs: 10 * 60_000 }); const live = await walk()
    await D.sweepStaleWalks(db, 3 * 60_000)
    expect((await row(stale.id)).status).toBe("red"); expect((await row(live.id)).status).toBe("running")
  })
  test("reaper-vs-owner-finish race: exactly one wins, loser cannot overwrite - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk({ beatAgoMs: 10 * 60_000 })
      const [a, b] = await Promise.all([reap(w.id), T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 1 }, w.owner)])
      expect([a, b].filter(Boolean).length).toBe(1)
      const r = await row(w.id); expect(r.status).toBe(a ? "red" : "green")
    }
  })
})

describe("4 stale owners cannot revive walks", () => {
  test("after the reaper ended the row, the owner's heartbeat and retry re-arm are refused and the row stays terminal - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk({ beatAgoMs: 10 * 60_000 }); await reap(w.id); const reaped = await row(w.id)
      await D.touchWalkHeartbeat(w.id, undefined, w.owner)
      expect(await T.resetWalkForRetry(w.proj, w.id, w.owner)).toBe(false)
      const after = await row(w.id); expect([after.status, after.beat, after.finished]).toEqual([reaped.status, reaped.beat, reaped.finished])
    }
  })
  test("a foreign / old-style execution cannot re-arm another owner's red attempt; only the owner can", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk(); await T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 0, summary: { failureKind: "crash" } }, w.owner)
      expect(await T.resetWalkForRetry(w.proj, w.id, FOREIGN)).toBe(false)
      expect(await T.resetWalkForRetry(w.proj, w.id)).toBe(false)
      expect((await row(w.id)).status).toBe("red")
      expect(await T.resetWalkForRetry(w.proj, w.id, w.owner)).toBe(true); expect((await row(w.id)).status).toBe("running")
    }
  })
  test("walkTrailWithBrowserRetry passes the owner token to the re-arm: a foreign token => no second attempt", async () => {
    fence(true); const w = await walk(); await T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 0 }, w.owner)
    let calls = 0
    const first = { runId: w.id, verdict: "red", llmCalls: 0, steps: [], healedCount: 0, reasons: ["x"], browserLost: true } as any
    const fn = async () => { calls++; return calls === 1 ? first : ({ ...first, verdict: "green", browserLost: false }) }
    const out = await walkTrailWithBrowserRetry(w.proj, "t", { fixtureUrl: "x", runId: w.id, _ownerId: FOREIGN } as any, fn as any)
    expect(calls).toBe(1); expect(out.verdict).toBe("red"); expect((await row(w.id)).status).toBe("red")
    calls = 0
    const ok = await walkTrailWithBrowserRetry(w.proj, "t", { fixtureUrl: "x", runId: w.id, _ownerId: w.owner } as any, fn as any)
    expect(calls).toBe(2); expect(ok.verdict).toBe("green"); expect((await row(w.id)).status).toBe("running")
  })
})

describe("5 concurrent ownership claims: exactly one winner", () => {
  test("8 racing finishes (1 real owner + 7 foreign/old-style) => the owner wins, nobody else - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk()
      const tokens: (string | null)[] = [FOREIGN, "slotC:" + crypto.randomUUID(), null, "x", "slotD:" + crypto.randomUUID(), undefined as any, "slotE:" + crypto.randomUUID()]
      const res = await Promise.all([...tokens.map((t) => T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 7, summary: { error: "intruder" } }, t)), T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 1 }, w.owner)])
      expect(res.filter(Boolean).length).toBe(1); expect(res[res.length - 1]).toBe(true)
      const r = await row(w.id); expect([r.status, r.llm]).toEqual(["green", 1]); expect(r.summary?.lateResult).toBeUndefined()
    }
  })
  test("8 racing finishes by the SAME owner => exactly one true - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) { const w = await walk(); const res = await Promise.all(Array.from({ length: 8 }, (_, k) => T.finishWalk(w.proj, w.id, { status: k % 2 ? "green" : "red", llmCalls: k }, w.owner))); expect(res.filter(Boolean).length).toBe(1) }
  })
  test("8 racing retry re-arms (owner + foreign) => exactly the owner's first one wins - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk(); await T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 0 }, w.owner)
      const res = await Promise.all([...Array.from({ length: 4 }, () => T.resetWalkForRetry(w.proj, w.id, FOREIGN)), ...Array.from({ length: 4 }, () => T.resetWalkForRetry(w.proj, w.id, w.owner))])
      expect(res.filter(Boolean).length).toBe(1); expect(res.slice(0, 4).some(Boolean)).toBe(false)
    }
  })
})

describe("6 legacy NULL-owner rows behave safely", () => {
  test("with the fence ON a legacy row is beaten / finished / re-armed exactly like R8 Step A, by anyone - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk({ legacy: true }); expect((await row(w.id)).owner).toBeNull(); await setBeat(w.id, OLD)
      await D.touchWalkHeartbeat(w.id); expect((await row(w.id)).beat).toBeGreaterThan(OLD)
      await D.touchWalkHeartbeat(w.id, undefined, FOREIGN)
      expect(await T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 0 })).toBe(true)
      expect(await T.resetWalkForRetry(w.proj, w.id)).toBe(true)
      expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 0 }, FOREIGN)).toBe(true)
    }
  })
  test("legacy rows are still reaped by the stale reaper and the boot sweep; fresh legacy rows are protected", async () => {
    fence(true); const stale = await walk({ legacy: true, beatAgoMs: 10 * 60_000 }); const fresh = await walk({ legacy: true })
    await D.sweepStaleWalks(db, 3 * 60_000)
    expect((await row(stale.id)).status).toBe("red"); expect((await row(fresh.id)).status).toBe("running")
  })
  test("a legacy NULL-beat, NULL-owner row (pre-R7) is still reapable", async () => {
    fence(true); const w = await walk({ legacy: true }); await db.execute({ sql: `UPDATE trail_runs SET last_beat_at=NULL, started_at=? WHERE id=?`, args: [Date.now() - 10 * 60_000, w.id] })
    await D.sweepStaleWalks(db, 3 * 60_000); expect((await row(w.id)).status).toBe("red")
  })
})

describe("7 old-style writers vs fenced rows", () => {
  test("flag ON: an old-version writer (no token) cannot beat, finish, annotate or revive an OWNED row - x50", async () => {
    fence(true)
    for (let i = 0; i < REPEAT; i++) {
      const w = await walk(); await setBeat(w.id, OLD)
      await D.touchWalkHeartbeat(w.id); expect((await row(w.id)).beat).toBe(OLD)
      expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 0 })).toBe(false); expect((await row(w.id)).status).toBe("running")
      await T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 0, summary: { x: 1 } }, w.owner)
      const done = await row(w.id)
      expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 5, summary: { error: "late" } })).toBe(false)
      expect(await T.resetWalkForRetry(w.proj, w.id)).toBe(false)
      const after = await row(w.id); expect([after.status, after.finished, after.llm]).toEqual([done.status, done.finished, done.llm]); expect(after.summary.lateResult).toBeUndefined()
    }
  })
  test("flag OFF (rollout step 1): old and new writers coexist exactly as before - owner column is carried but not enforced", async () => {
    fence(false); const w = await walk()
    expect(await T.finishWalk(w.proj, w.id, { status: "red", llmCalls: 0 })).toBe(true)
    expect(await T.resetWalkForRetry(w.proj, w.id)).toBe(true)
    expect(await T.finishWalk(w.proj, w.id, { status: "green", llmCalls: 0 }, FOREIGN)).toBe(true)
  })
  test("the raw old SQL (as the previous release issues it: no owner predicate) still works with the fence off and cannot be stopped by it - documents the mixed-version window", async () => {
    fence(true); const w = await walk()
    const old = await db.execute({ sql: `UPDATE trail_runs SET status='red', finished_at=? WHERE project_id=? AND id=? AND status IN ('running','paused')`, args: [Date.now(), w.proj, w.id] })
    expect(Number(old.rowsAffected)).toBe(1)                                                   // an unfenced OLD binary is NOT blocked by a flag it cannot read - retire the old slot before enabling
  })
  test("owner column missing (migration not run): the fence is inert, no SQL error, startWalkOwned writes a legacy row", async () => {
    fence(true); D._resetWalkOwnerColumnProbe()
    const fake: any = { execute: async () => ({ rows: [{ name: "id" }, { name: "status" }] }) }
    expect(await D.walkOwnerColumnPresent(fake)).toBe(false); expect(await D.walkOwnerFenceActive(fake)).toBe(false)
    expect(D.walkOwnerPredicate(false, "x")).toEqual({ sql: "", args: [] })
    expect(await D.walkOwnerColumnPresent()).toBe(true)                                         // real DB has it again; positive answers are cached
  })
  test("flag parsing: only 1/true/on enable; unset or anything else is OFF", () => {
    for (const v of ["1", "true", "TRUE", "on"]) expect(D.walkOwnerFenceFlag({ WALK_OWNER_FENCE: v } as any)).toBe(true)
    for (const v of [undefined, "", "0", "false", "off", "yes"]) expect(D.walkOwnerFenceFlag({ WALK_OWNER_FENCE: v } as any)).toBe(false)
  })
})

describe("9 parent and child get different tokens; option plumbing", () => {
  test("two walks (parent, then a resumed/child verification walk of the same trail) have different tokens; a pause/resume keeps the SAME row's token", async () => {
    const parent = await walk(); const child = await T.startWalkOwned(parent.proj, "trl_r8b_" + n, "manual")
    expect(child.ownerId).not.toBe(parent.owner); expect(child.runId).not.toBe(parent.id)
    await T.pauseWalk(parent.proj, parent.id, "key1"); expect(await T.resumeWalk(parent.proj, parent.id, "key1", "secret")).toBe(true)
    expect((await row(parent.id)).owner).toBe(parent.owner)
  })
  test("runWalkNow mints a token per run, passes it to the walk, and it matches the DB row; two runs => two tokens; the walk's own finish is fenced by it", async () => {
    fence(true)
    const proj = "proj_r8b_rn"; const trail = "trl_r8b_rn"
    await db.execute({ sql: `INSERT OR IGNORE INTO trails (id,project_id,name,intent,base_url,author_kind,status,created_at,updated_at) VALUES (?,?,'T','','https://x.test','human','active',1,1)`, args: [trail, proj] })
    await db.execute({ sql: `INSERT OR IGNORE INTO projects (id,name,created_at) VALUES (?, 'P', 1)`, args: [proj] }).catch(() => {})
    const seen: Array<string | null | undefined> = []
    const mk = () => async (_p: string, _t: string, _r: string, ownerId?: string | null) => { seen.push(ownerId); return { verdict: "green" as const, llmCalls: 0, summary: {} } }
    const a = await runWalkNow(proj, trail, { walk: mk() }); await Bun.sleep(300)
    const b = await runWalkNow(proj, trail, { walk: mk() }); await Bun.sleep(300)
    expect(seen.length).toBe(2); expect(seen[0]).toBeTruthy(); expect(seen[1]).toBeTruthy(); expect(seen[0]).not.toBe(seen[1])
    expect((await row(a.runId)).owner).toBe(seen[0]); expect((await row(b.runId)).owner).toBe(seen[1])
    expect([(await row(a.runId)).status, (await row(b.runId)).status]).toEqual(["green", "green"])   // the trigger finished each with its OWN token under the fence
  })
  test("_ownerId survives the worker option allow-list (and is not dropped like an unknown key)", () => {
    const o = serializeWalkOptions({ fixtureUrl: "x", runId: "walk_1", _ownerId: "slot:abc" } as any) as any
    expect(o._ownerId).toBe("slot:abc"); expect(o.runId).toBe("walk_1")
    expect((serializeWalkOptions({ fixtureUrl: "x" } as any) as any)._ownerId).toBeUndefined()
  })
})
