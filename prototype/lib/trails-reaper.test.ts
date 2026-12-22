// KLA-55: crash reaper + heartbeat — tests for boot recovery and stale-heartbeat sweep.
// All tests use an isolated file-based DB (standard test pattern).
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-reaper-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-reaper-test-32bytesecrr").toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const {
  sweepOrphanedWalks, sweepOrphanedAuthorSessions,
  sweepStaleWalks, sweepStaleAuthorSessions,
  touchWalkHeartbeat, touchAuthorHeartbeat,
} = await import("./db")
const T = await import("./trails")

// db is captured here so tests always use the client set up by beforeAll — NOT the module
// singleton (which is undefined at top-level-await time, before beforeAll runs).
let testDb: any
beforeAll(async () => { testDb = reconnectDb("file:" + file); await applySchema(testDb); await migrateV2(testDb) })

// ── helpers ───────────────────────────────────────────────────────────────────────────────────────

async function insertRunningWalk(projectId: string, trailId: string): Promise<string> {
  // Insert a trail first (FK-less but keeps data consistent)
  await testDb.execute({ sql: `INSERT OR IGNORE INTO trails (id,project_id,name,intent,base_url,author_kind,status,created_at,updated_at) VALUES (?,?,'T','','https://x.test','human','active',1,1)`, args: [trailId, projectId] })
  return await T.startWalk(projectId, trailId, "manual")
}

async function insertRunningAuthorSession(projectId: string): Promise<string> {
  const id = "auth_" + crypto.randomUUID()
  const now = Date.now()
  await testDb.execute({
    sql: `INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,created_by,created_at,updated_at) VALUES (?,?,'N','O','https://x.test','running',null,?,?)`,
    args: [id, projectId, now, now],
  })
  return id
}

async function walkStatus(runId: string): Promise<string | null> {
  const r = await testDb.execute({ sql: `SELECT status FROM trail_runs WHERE id=?`, args: [runId] })
  return r.rows.length ? String((r.rows[0] as any).status) : null
}
async function sessionStatus(id: string): Promise<string | null> {
  const r = await testDb.execute({ sql: `SELECT status FROM author_sessions WHERE id=?`, args: [id] })
  return r.rows.length ? String((r.rows[0] as any).status) : null
}
async function walkLastBeat(runId: string): Promise<number | null> {
  const r = await testDb.execute({ sql: `SELECT last_beat_at FROM trail_runs WHERE id=?`, args: [runId] })
  if (!r.rows.length) return null
  const v = (r.rows[0] as any).last_beat_at
  return v == null ? null : Number(v)
}
async function sessionLastBeat(id: string): Promise<number | null> {
  const r = await testDb.execute({ sql: `SELECT last_beat_at FROM author_sessions WHERE id=?`, args: [id] })
  if (!r.rows.length) return null
  const v = (r.rows[0] as any).last_beat_at
  return v == null ? null : Number(v)
}

async function ageWalk(runId: string, agoMs = 60 * 60_000) {
  await testDb.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [Date.now() - agoMs, runId] })
}

// ── Boot recovery: walks ──────────────────────────────────────────────────────────────────────────

test("sweepOrphanedWalks: running walks become red with error message on boot", async () => {
  const runId = await insertRunningWalk("proj_boot", "trl_boot1")
  expect(await walkStatus(runId)).toBe("running")
  await ageWalk(runId)   // R7: a walk is born with a fresh heartbeat; "left by a previous process" means its beat went stale
  const { swept } = await sweepOrphanedWalks(testDb)
  expect(swept).toBeGreaterThanOrEqual(1)
  expect(await walkStatus(runId)).toBe("red")
  // finishWalk should have set finished_at
  const r = await testDb.execute({ sql: `SELECT finished_at, summary_json FROM trail_runs WHERE id=?`, args: [runId] })
  const row = r.rows[0] as any
  expect(Number(row.finished_at)).toBeGreaterThan(0)
  expect(String(row.summary_json)).toContain("restart")
})

test("sweepOrphanedWalks: already-finished walks are not touched", async () => {
  const runId = await insertRunningWalk("proj_boot", "trl_boot2")
  // Manually finish it first
  await T.finishWalk("proj_boot", runId, { status: "green", llmCalls: 0 })
  const { swept } = await sweepOrphanedWalks(testDb)
  // Still green — not re-swept
  expect(await walkStatus(runId)).toBe("green")
})

test("sweepOrphanedWalks: returns swept count of 0 when nothing is running", async () => {
  // Drain any remaining running walks first (R7: fresh-beat rows belong to a live slot, so age them to model the previous process's walks)
  await testDb.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE status='running'`, args: [Date.now() - 60 * 60_000] })
  await sweepOrphanedWalks(testDb)
  const { swept } = await sweepOrphanedWalks(testDb)
  expect(swept).toBe(0)
})

// ── Boot recovery: author sessions ───────────────────────────────────────────────────────────────

test("sweepOrphanedAuthorSessions: running sessions become failed on boot", async () => {
  const sid = await insertRunningAuthorSession("proj_boot2")
  const { swept } = await sweepOrphanedAuthorSessions(testDb)
  expect(swept).toBeGreaterThanOrEqual(1)
  expect(await sessionStatus(sid)).toBe("failed")
  const r = await testDb.execute({ sql: `SELECT stall_reason FROM author_sessions WHERE id=?`, args: [sid] })
  expect(String((r.rows[0] as any).stall_reason)).toContain("restart")
})

// R1 (A1/A4): a checkpointed session must stay resumable; a live peer's session must not be swept.
// A real legacy-format (KLA-57, six required fields) checkpoint - the shared rule in lib/author-checkpoint.ts accepts it.
const USABLE_CP = JSON.stringify({ traj: [{ action: "navigate", actionValue: "https://x.test", url: "https://x.test", domHash: "h" }], history: ["navigate"], stepIdx: 0, llmCalls: 1, costUsd: 0, lastUrl: "https://x.test" })
async function setSession(id: string, patch: { checkpoint?: string; beat?: number }) {
  if (patch.checkpoint !== undefined) await testDb.execute({ sql: `UPDATE author_sessions SET checkpoint_json=? WHERE id=?`, args: [patch.checkpoint, id] })
  if (patch.beat !== undefined) await testDb.execute({ sql: `UPDATE author_sessions SET last_beat_at=? WHERE id=?`, args: [patch.beat, id] })
}

test("R1 sweepOrphanedAuthorSessions: running session WITH checkpoint becomes stalled (resumable)", async () => {
  const sid = await insertRunningAuthorSession("proj_r1a")
  await setSession(sid, { checkpoint: USABLE_CP })
  await sweepOrphanedAuthorSessions(testDb)
  expect(await sessionStatus(sid)).toBe("stalled")
})

test("R1 sweepOrphanedAuthorSessions: session WITHOUT checkpoint still becomes failed", async () => {
  const sid = await insertRunningAuthorSession("proj_r1b")
  await sweepOrphanedAuthorSessions(testDb)
  expect(await sessionStatus(sid)).toBe("failed")
})

test("R1 sweepOrphanedAuthorSessions: fresh heartbeat (other blue/green slot) is NOT swept", async () => {
  const sid = await insertRunningAuthorSession("proj_r1c")
  await setSession(sid, { beat: Date.now() - 5_000 })
  await sweepOrphanedAuthorSessions(testDb)
  expect(await sessionStatus(sid)).toBe("running")
})

test("R1 sweepOrphanedAuthorSessions: stale heartbeat IS swept", async () => {
  const sid = await insertRunningAuthorSession("proj_r1d")
  await setSession(sid, { beat: Date.now() - 60 * 60 * 1000 })
  await sweepOrphanedAuthorSessions(testDb)
  expect(await sessionStatus(sid)).toBe("failed")
})

test("R1 sweepStaleAuthorSessions: stale session WITH checkpoint becomes stalled, without becomes failed", async () => {
  const a = await insertRunningAuthorSession("proj_r1e")
  const b = await insertRunningAuthorSession("proj_r1e")
  const old = Date.now() - 60 * 60 * 1000
  await setSession(a, { checkpoint: USABLE_CP, beat: old })
  await setSession(b, { beat: old })
  await sweepStaleAuthorSessions(testDb, 3 * 60 * 1000)
  expect(await sessionStatus(a)).toBe("stalled")
  expect(await sessionStatus(b)).toBe("failed")
})

// R1: a fresh heartbeat is protected at boot, and the SAME session is recovered by the stale reaper once it ages out.
test("R1 lifecycle: fresh heartbeat survives boot sweep, then the stale reaper recovers it as stalled with checkpoint intact", async () => {
  const sid = await insertRunningAuthorSession("proj_r1life")
  const cp = JSON.stringify({ traj: [{ action: "navigate", actionValue: "https://x.test", url: "https://x.test", domHash: "h" }], history: ["navigate"], stepIdx: 1, llmCalls: 1, costUsd: 0, lastUrl: "https://x.test" })
  await setSession(sid, { checkpoint: cp })
  await touchAuthorHeartbeat(sid, testDb)                       // heartbeat "now" (live peer)
  await sweepOrphanedAuthorSessions(testDb, 5_000)              // boot sweep of a restarting sibling: must leave it alone
  expect(await sessionStatus(sid)).toBe("running")
  await new Promise((r) => setTimeout(r, 350))                  // the peer dies; its heartbeat ages
  await sweepStaleAuthorSessions(testDb, 200)                   // reaper tick with a (test-sized) stale threshold
  expect(await sessionStatus(sid)).toBe("stalled")
  const row = (await testDb.execute({ sql: `SELECT checkpoint_json, stall_reason FROM author_sessions WHERE id=?`, args: [sid] })).rows[0] as any
  expect(String(row.checkpoint_json)).toBe(cp)                  // checkpoint untouched by the sweep
  expect(String(row.stall_reason)).toMatch(/Resume/)
})

test("R1 lifecycle: boot sweep keeps checkpoint contents when it stalls a session", async () => {
  const sid = await insertRunningAuthorSession("proj_r1keep")
  const cp = JSON.stringify({ traj: [{ action: "click", url: "https://x.test/p", domHash: "h" }], history: ["click"], stepIdx: 3, llmCalls: 2, costUsd: 0.5, lastUrl: "https://x.test/p" })
  await setSession(sid, { checkpoint: cp })
  await sweepOrphanedAuthorSessions(testDb)
  expect(await sessionStatus(sid)).toBe("stalled")
  const row = (await testDb.execute({ sql: `SELECT checkpoint_json FROM author_sessions WHERE id=?`, args: [sid] })).rows[0] as any
  expect(String(row.checkpoint_json)).toBe(cp)
})

// R1: a checkpoint that is not valid JSON is not resumable -> the sweeps must not leave such a session 'stalled'.
test("R1 sweeps: corrupt (non-JSON) checkpoint is failed, not stalled - boot sweep and stale reaper", async () => {
  const a = await insertRunningAuthorSession("proj_r1corrupt")
  const b = await insertRunningAuthorSession("proj_r1corrupt")
  await setSession(a, { checkpoint: "{not json" })
  await setSession(b, { checkpoint: "{not json", beat: Date.now() - 60 * 60 * 1000 })
  await sweepOrphanedAuthorSessions(testDb)        // boot sweep: a has no heartbeat -> swept; b has a stale one -> swept
  expect(await sessionStatus(a)).toBe("failed")
  expect(await sessionStatus(b)).toBe("failed")
  const c = await insertRunningAuthorSession("proj_r1corrupt")
  await setSession(c, { checkpoint: "garbage", beat: Date.now() - 60 * 60 * 1000 })
  await sweepStaleAuthorSessions(testDb, 3 * 60 * 1000)
  expect(await sessionStatus(c)).toBe("failed")
})

// ── Heartbeat: touches ────────────────────────────────────────────────────────────────────────────

test("touchWalkHeartbeat sets last_beat_at on the walk row", async () => {
  const runId = await insertRunningWalk("proj_beat", "trl_beat1")
  const born = await walkLastBeat(runId)
  expect(born).not.toBeNull()                       // R7: born alive - the first beat is written by the creating INSERT
  await Bun.sleep(5)
  const before = Date.now()
  await touchWalkHeartbeat(runId, testDb)
  const beat = await walkLastBeat(runId)
  expect(beat!).toBeGreaterThanOrEqual(before)
  expect(beat!).toBeGreaterThan(born!)
})

test("touchWalkHeartbeat is a no-op on finished walks (does not throw)", async () => {
  const runId = await insertRunningWalk("proj_beat", "trl_beat2")
  await T.finishWalk("proj_beat", runId, { status: "green", llmCalls: 0 })
  // Should not throw
  await expect(touchWalkHeartbeat(runId, testDb)).resolves.toBeUndefined()
})

test("touchAuthorHeartbeat sets last_beat_at on the session row", async () => {
  const sid = await insertRunningAuthorSession("proj_beat2")
  expect(await sessionLastBeat(sid)).toBeNull()
  const before = Date.now()
  await touchAuthorHeartbeat(sid, testDb)
  const beat = await sessionLastBeat(sid)
  expect(beat).not.toBeNull()
  expect(beat!).toBeGreaterThanOrEqual(before)
})

// ── Stale-heartbeat reaper ────────────────────────────────────────────────────────────────────────

test("sweepStaleWalks: reaps running walk with old heartbeat", async () => {
  const runId = await insertRunningWalk("proj_stale", "trl_stale1")
  // Manually set an ancient beat
  const ancient = Date.now() - 10 * 60 * 1000  // 10 minutes ago
  await testDb.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [ancient, runId] })
  const { swept } = await sweepStaleWalks(testDb, 3 * 60 * 1000)
  expect(swept).toBeGreaterThanOrEqual(1)
  expect(await walkStatus(runId)).toBe("red")
})

test("sweepStaleWalks: does NOT reap running walk with recent heartbeat", async () => {
  const runId = await insertRunningWalk("proj_stale", "trl_stale2")
  await touchWalkHeartbeat(runId, testDb)  // fresh beat
  const { swept } = await sweepStaleWalks(testDb, 3 * 60 * 1000)
  // This walk should survive (beat is < 3min ago)
  expect(await walkStatus(runId)).toBe("running")
})

test("sweepStaleWalks: does NOT reap running walk with NO heartbeat (pre-KLA-55 row)", async () => {
  const runId = await insertRunningWalk("proj_stale", "trl_stale3")
  // No beat set — leave it null
  const { swept } = await sweepStaleWalks(testDb, 3 * 60 * 1000)
  // Pre-heartbeat rows are exempt from the stale sweep (only boot sweep handles them)
  expect(await walkStatus(runId)).toBe("running")
})

test("sweepStaleWalks: reaper sets finished_at and summary error message", async () => {
  const runId = await insertRunningWalk("proj_stale", "trl_stale4")
  const ancient = Date.now() - 10 * 60 * 1000
  await testDb.execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=?`, args: [ancient, runId] })
  await sweepStaleWalks(testDb, 3 * 60 * 1000)
  const r = await testDb.execute({ sql: `SELECT finished_at, summary_json FROM trail_runs WHERE id=?`, args: [runId] })
  const row = r.rows[0] as any
  expect(Number(row.finished_at)).toBeGreaterThan(0)
  expect(String(row.summary_json)).toMatch(/crash|stale|heartbeat|process/i)
})

test("sweepStaleAuthorSessions: reaps running session with stale heartbeat", async () => {
  const sid = await insertRunningAuthorSession("proj_stale2")
  const ancient = Date.now() - 10 * 60 * 1000
  await testDb.execute({ sql: `UPDATE author_sessions SET last_beat_at=? WHERE id=?`, args: [ancient, sid] })
  const { swept } = await sweepStaleAuthorSessions(testDb, 3 * 60 * 1000)
  expect(swept).toBeGreaterThanOrEqual(1)
  expect(await sessionStatus(sid)).toBe("failed")
})

test("sweepStaleAuthorSessions: does NOT reap session with recent heartbeat", async () => {
  const sid = await insertRunningAuthorSession("proj_stale2")
  await touchAuthorHeartbeat(sid, testDb)  // fresh beat
  await sweepStaleAuthorSessions(testDb, 3 * 60 * 1000)
  expect(await sessionStatus(sid)).toBe("running")
})

test("sweepStaleAuthorSessions: does NOT reap session with no heartbeat (pre-KLA-55)", async () => {
  const sid = await insertRunningAuthorSession("proj_stale2")
  // No beat
  await sweepStaleAuthorSessions(testDb, 3 * 60 * 1000)
  expect(await sessionStatus(sid)).toBe("running")
})

test("sweepStaleAuthorSessions: sets stall_reason on reaped session", async () => {
  const sid = await insertRunningAuthorSession("proj_stale3")
  const ancient = Date.now() - 10 * 60 * 1000
  await testDb.execute({ sql: `UPDATE author_sessions SET last_beat_at=? WHERE id=?`, args: [ancient, sid] })
  await sweepStaleAuthorSessions(testDb, 3 * 60 * 1000)
  const r = await testDb.execute({ sql: `SELECT stall_reason FROM author_sessions WHERE id=?`, args: [sid] })
  expect(String((r.rows[0] as any).stall_reason)).toMatch(/crash|stale|heartbeat/i)
})

// ── startCrashReaper returns a clearable handle ───────────────────────────────────────────────────

test("startCrashReaper returns an object with a stop() method", async () => {
  const { startCrashReaper } = await import("./trails-reaper")
  const handle = startCrashReaper(testDb, 60_000)
  expect(typeof handle.stop).toBe("function")
  handle.stop()  // must not throw
})

// ── R7: the first-heartbeat race ─────────────────────────────────────────────────────────────────
// A walk is born ALIVE (startWalk writes the first beat in the creating INSERT), so another deployment slot's boot sweep can never see
// "running + no heartbeat" for a live walk. Rows with no beat (legacy rows from before this change) and stale rows are still swept.
const beatOf = async (id: string) => await walkLastBeat(id)

test("R7: a newly created walk already has a heartbeat (atomic with the INSERT) and is not swept by another slot's boot sweep", async () => {
  const before = Date.now()
  const runId = await insertRunningWalk("proj_r7", "trl_r7_new")
  const beat = await beatOf(runId)
  expect(beat).not.toBeNull(); expect(beat!).toBeGreaterThanOrEqual(before)
  const row = (await testDb.execute({ sql: `SELECT started_at, last_beat_at FROM trail_runs WHERE id=?`, args: [runId] })).rows[0] as any
  expect(Number(row.last_beat_at)).toBe(Number(row.started_at))          // one timestamp, one statement
  expect((await sweepOrphanedWalks(testDb)).swept).toBe(0)
  expect(await walkStatus(runId)).toBe("running")
  expect((await sweepStaleWalks(testDb)).swept).toBe(0)                   // nor by the periodic reaper
  expect(await walkStatus(runId)).toBe("running")
})

test("R7: a live walk that keeps beating survives repeated boot sweeps", async () => {
  const runId = await insertRunningWalk("proj_r7", "trl_r7_live")
  for (let i = 0; i < 3; i++) { await touchWalkHeartbeat(runId, testDb); await sweepOrphanedWalks(testDb) }
  expect(await walkStatus(runId)).toBe("running")
})

test("R7: an old orphaned walk (stale beat) is swept at boot with the restart reason", async () => {
  const runId = await insertRunningWalk("proj_r7", "trl_r7_old")
  await ageWalk(runId, 10 * 60_000)
  await sweepOrphanedWalks(testDb)
  expect(await walkStatus(runId)).toBe("red")
  const r = (await testDb.execute({ sql: `SELECT summary_json FROM trail_runs WHERE id=?`, args: [runId] })).rows[0] as any
  expect(JSON.parse(String(r.summary_json)).interruptedBy).toBe("server_restart")
})

test("R7: a legacy walk with NO heartbeat is swept at boot, and by the periodic reaper once older than the stale window (never while young)", async () => {
  const legacy = await insertRunningWalk("proj_r7", "trl_r7_legacy")
  await testDb.execute({ sql: `UPDATE trail_runs SET last_beat_at=NULL WHERE id=?`, args: [legacy] })
  const old = await insertRunningWalk("proj_r7", "trl_r7_legacy_old")
  await testDb.execute({ sql: `UPDATE trail_runs SET last_beat_at=NULL, started_at=? WHERE id=?`, args: [Date.now() - 10 * 60_000, old] })
  await sweepStaleWalks(testDb)                                           // periodic reaper: only the OLD no-beat row
  expect(await walkStatus(old)).toBe("red"); expect(await walkStatus(legacy)).toBe("running")
  await sweepOrphanedWalks(testDb)                                        // boot sweep: no beat at all => not provably alive
  expect(await walkStatus(legacy)).toBe("red")
})

test("R7: periodic reaper still ends an abandoned walk (stale beat) and leaves a fresh one", async () => {
  const dead = await insertRunningWalk("proj_r7", "trl_r7_dead"), live = await insertRunningWalk("proj_r7", "trl_r7_alive")
  await ageWalk(dead, 10 * 60_000)
  await sweepStaleWalks(testDb)
  expect(await walkStatus(dead)).toBe("red"); expect(await walkStatus(live)).toBe("running")
})

test("R7: boot sweep racing a heartbeat - the beat wins whenever it lands first, and a late beat never revives a swept row", async () => {
  // beat lands before the sweep's UPDATE: row survives (many interleavings)
  for (let i = 0; i < 5; i++) {
    const id = await insertRunningWalk("proj_r7", "trl_r7_race" + i)
    await ageWalk(id)
    await Promise.all([touchWalkHeartbeat(id, testDb), sweepOrphanedWalks(testDb)])
    const st = await walkStatus(id)
    // either order is legal, but the outcome must be self-consistent: running => beat is fresh; red => stays red after a further beat
    if (st === "running") expect(Date.now() - (await beatOf(id))!).toBeLessThan(10_000)
    else { const b = await beatOf(id); await touchWalkHeartbeat(id, testDb); expect(await walkStatus(id)).toBe("red"); expect(await beatOf(id)).toBe(b) }
  }
})

test("R7: repeated sweeps are idempotent", async () => {
  const id = await insertRunningWalk("proj_r7", "trl_r7_idem")
  await ageWalk(id)
  await sweepOrphanedWalks(testDb)
  const row = async () => JSON.stringify((await testDb.execute({ sql: `SELECT status, finished_at, summary_json FROM trail_runs WHERE id=?`, args: [id] })).rows[0])
  const a = await row()
  const s1 = await sweepOrphanedWalks(testDb), s2 = await sweepStaleWalks(testDb)
  expect([s1.swept, s2.swept]).toEqual([0, 0]); expect(await row()).toBe(a)
})
