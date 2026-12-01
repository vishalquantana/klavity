// Demo-stability Task 2 (B): the SERVER decides whether an author session can be resumed and WHICH session to resume.
//   - a paused session (stalled / needs_auth) that passes the engine's rule resumes ITSELF;
//   - a FAILED resume child is not resumable itself, but if R2 restored its prior (the recoverable parent) to a resumable state,
//     the parent is the target;
//   - a user-cancelled resume, a consumed prior, an ordinary failed run, a running / finished run: not resumable.
// Plus the user-facing wording of resume refusals: never raw engine/database text.
// Real (temp) database; no browser, no network.
import { describe, test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-resumability-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-resumability-test-32bytes").toString("base64")

const D = await import("./db")
let dbc: any
beforeAll(async () => { dbc = D.reconnectDb("file:" + file); await D.applySchema(dbc); await D.migrateV2(dbc) })
const A = await import("./trails-author")
const C = await import("./author-checkpoint")

const U = "https://example.com/start"
const cp = { traj: [{ action: "navigate", actionValue: U, url: U, domHash: "h0" }], history: ["navigate"], stepIdx: 0, llmCalls: 1, costUsd: 0.01, lastUrl: U }
const req = { name: "n", objective: "do the thing", baseUrl: U }
const DAY = 24 * 3600_000

async function mk(proj: string, o: { status: string; checkpoint?: unknown; resumedFrom?: string | null; resumedBy?: string | null; reason?: string; updatedAt?: number }) {
  const id = await A.createAuthorSession(proj, req, o.resumedFrom ?? null)
  await dbc.execute({
    sql: "UPDATE author_sessions SET status=?, checkpoint_json=?, resumed_by=?, stall_reason=?, updated_at=? WHERE id=?",
    args: [o.status, o.checkpoint === undefined ? JSON.stringify(cp) : (o.checkpoint === null ? null : JSON.stringify(o.checkpoint)), o.resumedBy ?? null, o.reason ?? "x", o.updatedAt ?? Date.now(), id],
  })
  return (await A.getAuthorSession(proj, id))!
}

describe("resumabilityOf: which session may be resumed, and which one is the target", () => {
  test("a stalled session with a usable checkpoint resumes ITSELF", async () => {
    const proj = "proj_rb_1"; const s = await mk(proj, { status: "stalled" })
    expect(await A.resumabilityOf(proj, s)).toEqual({ resumable: true, resumeTargetId: s.id })
  })
  test("a needs_auth session with a usable checkpoint resumes ITSELF", async () => {
    const proj = "proj_rb_2"; const s = await mk(proj, { status: "needs_auth" })
    expect(await A.resumabilityOf(proj, s)).toEqual({ resumable: true, resumeTargetId: s.id })
  })
  test("a FAILED resume child points at its restored (stalled) parent, never at itself", async () => {
    const proj = "proj_rb_3"
    const parent = await mk(proj, { status: "stalled" })                                  // R2 restored the prior to stalled
    const child = await mk(proj, { status: "failed", resumedFrom: parent.id, checkpoint: null, reason: "browser/page problem" })
    expect(await A.resumabilityOf(proj, child)).toEqual({ resumable: true, resumeTargetId: parent.id })
  })
  test("a failed child whose parent is a restored needs_auth session also points at the parent", async () => {
    const proj = "proj_rb_3b"
    const parent = await mk(proj, { status: "needs_auth" })
    const child = await mk(proj, { status: "failed", resumedFrom: parent.id, checkpoint: null })
    expect(await A.resumabilityOf(proj, child)).toEqual({ resumable: true, resumeTargetId: parent.id })
  })
  test("a user-CANCELLED resume is terminal: the parent was failed by the cancel, so nothing is resumable", async () => {
    const proj = "proj_rb_4"
    const parent = await mk(proj, { status: "failed", reason: "resume cancelled by user" })
    const child = await mk(proj, { status: "failed", resumedFrom: parent.id, checkpoint: null, reason: "cancelled by user" })
    expect(await A.resumabilityOf(proj, child)).toEqual({ resumable: false, resumeTargetId: null })
    expect(await A.resumabilityOf(proj, parent)).toEqual({ resumable: false, resumeTargetId: null })
  })
  test("a failed child whose parent is still CLAIMED (resuming) is not resumable: the claim belongs to another attempt", async () => {
    const proj = "proj_rb_5"
    const parent = await mk(proj, { status: "resuming", resumedBy: "auth_other_attempt" })
    const child = await mk(proj, { status: "failed", resumedFrom: parent.id, checkpoint: null })
    expect(await A.resumabilityOf(proj, child)).toEqual({ resumable: false, resumeTargetId: null })
  })
  test("a failed child whose parent is too old / has no usable checkpoint is not resumable", async () => {
    const proj = "proj_rb_6"
    const old = await mk(proj, { status: "stalled", updatedAt: Date.now() - 8 * DAY })
    const noCp = await mk(proj, { status: "stalled", checkpoint: { v: 1 } })
    for (const parent of [old, noCp]) {
      const child = await mk(proj, { status: "failed", resumedFrom: parent.id, checkpoint: null })
      expect(await A.resumabilityOf(proj, child)).toEqual({ resumable: false, resumeTargetId: null })
    }
  })
  test("an ordinary failed run (no parent), a running run and a crystallized run are not resumable", async () => {
    const proj = "proj_rb_7"
    for (const status of ["failed", "running", "crystallized", "resuming"]) {
      const s = await mk(proj, { status })
      expect(await A.resumabilityOf(proj, s)).toEqual({ resumable: false, resumeTargetId: null })
    }
  })
  test("a stalled session with a missing / corrupt / too-old checkpoint is not resumable", async () => {
    const proj = "proj_rb_8"
    const cases = [await mk(proj, { status: "stalled", checkpoint: null }), await mk(proj, { status: "needs_auth", checkpoint: { v: 1 } }), await mk(proj, { status: "stalled", updatedAt: Date.now() - 8 * DAY })]
    for (const s of cases) expect(await A.resumabilityOf(proj, s)).toEqual({ resumable: false, resumeTargetId: null })
  })
  test("a parent in ANOTHER project is never offered (project scoping)", async () => {
    const parent = await mk("proj_rb_9a", { status: "stalled" })
    const child = await mk("proj_rb_9b", { status: "failed", resumedFrom: parent.id, checkpoint: null })
    expect(await A.resumabilityOf("proj_rb_9b", child)).toEqual({ resumable: false, resumeTargetId: null })
  })
})

describe("userFacingResumeError: plain language, never raw engine or database text", () => {
  const E = C.userFacingResumeError
  test("each engine refusal maps to a clear sentence that says what to do", () => {
    expect(E("resume session is not paused")).toMatch(/not paused/i)
    expect(E("resume session is too old")).toMatch(/too old/i)
    expect(E("resume session has no usable checkpoint")).toMatch(/no usable checkpoint/i)
    expect(E("resume session is already being resumed")).toMatch(/already being resumed/i)
    expect(E("resume session is already claimed")).toMatch(/another resume/i)
    for (const m of ["resume session is not paused", "resume session is too old", "resume session has no usable checkpoint"]) expect(E(m)).toMatch(/new run/i)
  })
  test("unknown / raw messages are replaced by a generic sentence (no SQL, stack or path leaks)", () => {
    for (const raw of ["SQLITE_BUSY: database is locked", "TypeError: x is not a function\n    at foo (C:\\Node\\klavity\\server.ts:1:1)", "", "UNIQUE constraint failed: author_sessions.id"]) {
      const out = E(raw)
      expect(out).toMatch(/can't be resumed|can.t be resumed right now/i)
      expect(out).not.toMatch(/SQLITE|constraint|TypeError|server\.ts|at foo|database/i)
    }
  })
})
