// KD-2255: AutoSim Projects hierarchy — deletion rules, tenant isolation, author-session stamping.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-asp-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.alloc(32, 7).toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })

const asp = await import("./autosim-projects")
const { createTrail } = await import("./trails")
const { createTestAccount, listTestAccounts } = await import("./test-accounts")
const { createAuthorSession, updateAuthorSession } = await import("./trails-author")

const P = "proj_a", OTHER = "proj_b"
const trailRow = async (id: string) => (await db.execute({ sql: "SELECT autosim_project_id, test_case_id FROM trails WHERE id=?", args: [id] })).rows[0]

test("hierarchy counts, group delete ungroups, test case delete unlinks, project delete never deletes trails/creds", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Website", description: "d" })
  const g = await asp.createGroup(P, ap, { name: "Login" })
  const tc = await asp.createTestCase(P, ap, { name: "Valid login", groupId: g })
  const trail = await createTrail(P, { name: "t1", baseUrl: "https://x.test" })
  await asp.setTrailTestCase(P, trail, await asp.getTestCase(P, tc))
  await createTestAccount(P, { name: "admin", loginEmail: "a@x.test", password: "pw", autosimProjectId: ap })

  let p = (await asp.getAutosimProject(P, ap))!
  expect([p.groupCount, p.testCaseCount, p.trailCount]).toEqual([1, 1, 1])
  expect((await asp.getTestCase(P, tc))!.trailCount).toBe(1)

  // move test case out of its group → AutoSim link intact
  await asp.updateTestCase(P, ap, tc, { groupId: null })
  expect((await trailRow(trail)).test_case_id).toBe(tc)

  // group delete → test case survives, ungrouped
  await asp.updateTestCase(P, ap, tc, { groupId: g })
  expect(await asp.deleteGroup(P, ap, g)).toBe(true)
  expect((await asp.getTestCase(P, tc))!.groupId).toBeNull()

  // test case delete → trail kept, unlinked from test case, still in project
  expect(await asp.deleteTestCase(P, ap, tc)).toBe(true)
  expect(await trailRow(trail)).toMatchObject({ test_case_id: null, autosim_project_id: ap })

  // project delete → trail + credential survive, unlinked
  expect(await asp.deleteAutosimProject(P, ap)).toBe(true)
  expect(await trailRow(trail)).toMatchObject({ test_case_id: null, autosim_project_id: null })
  const accs = await listTestAccounts(P)
  expect(accs.find((a) => a.name === "admin")?.autosimProjectId).toBeNull()
})

test("tenant isolation: other Klavity project cannot read or mutate", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Isolated" })
  const tc = await asp.createTestCase(P, ap, { name: "tc" })
  expect(await asp.getAutosimProject(OTHER, ap)).toBeNull()
  expect(await asp.getTestCase(OTHER, tc)).toBeNull()
  expect(await asp.updateAutosimProject(OTHER, ap, { name: "pwned" })).toBe(false)
  expect(await asp.deleteAutosimProject(OTHER, ap)).toBe(false)
  expect(await asp.deleteTestCase(OTHER, ap, tc)).toBe(false)
  expect((await asp.getAutosimProject(P, ap))!.name).toBe("Isolated")
})

test("author session with a test case stamps the crystallized trail (and resumes inherit it)", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Authoring" })
  const tc = await asp.createTestCase(P, ap, { name: "Checkout" })
  const parent = await createAuthorSession(P, { name: "a", objective: "do a thing", baseUrl: "https://x.test", testCaseId: tc })
  const child = await createAuthorSession(P, { name: "a", objective: "do a thing", baseUrl: "https://x.test" }, parent)
  const trail = await createTrail(P, { name: "crystallized", baseUrl: "https://x.test" })
  await updateAuthorSession(P, child, { trailId: trail, status: "crystallized" })
  expect(await trailRow(trail)).toMatchObject({ test_case_id: tc, autosim_project_id: ap })

  // a session without a test case leaves the trail unassigned (existing workflow unchanged)
  const plain = await createAuthorSession(P, { name: "b", objective: "do a thing", baseUrl: "https://x.test" })
  const t2 = await createTrail(P, { name: "plain", baseUrl: "https://x.test" })
  await updateAuthorSession(P, plain, { trailId: t2, status: "crystallized" })
  expect(await trailRow(t2)).toMatchObject({ test_case_id: null, autosim_project_id: null })
})

test("test case credential choice round-trips and is reported by testCasesUsingAccount", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Creds choice" })
  const tc = await asp.createTestCase(P, ap, { name: "Login", testAccountId: "tacc_x" })
  expect((await asp.getTestCase(P, tc))!.testAccountId).toBe("tacc_x")
  expect(await asp.testCasesUsingAccount(P, "tacc_x")).toEqual(["Login"])
  expect(await asp.testCasesUsingAccount(OTHER, "tacc_x")).toEqual([])
  await asp.updateTestCase(P, ap, tc, { testAccountId: null })
  expect((await asp.getTestCase(P, tc))!.testAccountId).toBeNull()
})

test("test case category: defaults to functional, round-trips through update, and an unrecognized stored value falls back to functional", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Categorization" })
  const noCategory = await asp.createTestCase(P, ap, { name: "No category given" })
  expect((await asp.getTestCase(P, noCategory))!.category).toBe("functional")

  const api = await asp.createTestCase(P, ap, { name: "Login endpoint", category: "api" })
  expect((await asp.getTestCase(P, api))!.category).toBe("api")
  await asp.updateTestCase(P, ap, api, { category: "regression" })
  expect((await asp.getTestCase(P, api))!.category).toBe("regression")

  // A row carrying a value outside TEST_CASE_CATEGORIES (legacy data, bad migration, etc.) reads back
  // as "functional" instead of surfacing garbage to the UI.
  await db.execute({ sql: "UPDATE autosim_test_cases SET category=? WHERE id=?", args: ["bogus", api] })
  expect((await asp.getTestCase(P, api))!.category).toBe("functional")
})

test("inferTestCaseCategory: keyword guess for AI-generated test cases, most-specific signal wins", () => {
  const f = asp.inferTestCaseCategory
  expect(f("Valid login", "1. Open the login page\n2. Enter credentials\n3. Click sign in", "", "Dashboard loads")).toBe("functional")
  expect(f("Smoke test: app loads", "1. Open the homepage", "", "Page renders")).toBe("smoke")
  expect(f("Regression: checkout still works after the pricing change", "1. Add item to cart\n2. Checkout", "", "Order placed")).toBe("regression")
  expect(f("Create user via API", "1. POST /api/users with a JSON payload\n2. Check the response body", "", "Response status code is 201")).toBe("api")
  // no signal at all → safe default, never throws
  expect(f("", "", "", "")).toBe("functional")
})

test("one AutoSim per test case: successful re-record archives the old one, stalled drafts never replace it, history spans both", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Rerecord" })
  const tc = await asp.createTestCase(P, ap, { name: "Login" })
  const sess1 = await createAuthorSession(P, { name: "a", objective: "log in and check", baseUrl: "https://x.test", testCaseId: tc })
  const v1 = await createTrail(P, { name: "v1", baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess1, { trailId: v1, status: "crystallized" })
  expect(await asp.currentTrailId(P, tc)).toBe(v1)
  // a run of v1
  await db.execute({ sql: "INSERT INTO trail_runs (id,trail_id,project_id,trigger,status,llm_calls,started_at,finished_at) VALUES ('run_v1',?,?,'manual','red',0,1000,5000)", args: [v1, P] })
  for (const [i, v] of [["a", "green"], ["b", "red"]]) await db.execute({ sql: "INSERT INTO run_steps (id,run_id,trail_id,step_id,project_id,idx,verdict,healed,created_at) VALUES (?, 'run_v1', ?, ?, ?, 0, ?, 0, 1)", args: ["rs_" + i, v1, "st_" + i, P, v] })

  // a STALLED re-record (partial draft) does not replace v1
  const sess2 = await createAuthorSession(P, { name: "a", objective: "log in and check", baseUrl: "https://x.test", testCaseId: tc })
  const partial = await createTrail(P, { name: "partial", baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess2, { trailId: partial, status: "stalled" })
  expect(await asp.currentTrailId(P, tc)).toBe(v1)

  // a SUCCESSFUL re-record replaces it; v1 is archived but its runs stay in the test case history
  const sess3 = await createAuthorSession(P, { name: "a", objective: "log in and check", baseUrl: "https://x.test", testCaseId: tc })
  const v2 = await createTrail(P, { name: "v2", baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess3, { trailId: v2, status: "crystallized" })
  expect(await asp.currentTrailId(P, tc)).toBe(v2)
  expect((await db.execute({ sql: "SELECT status FROM trails WHERE id=?", args: [v1] })).rows[0].status).toBe("archived")
  const runs = await asp.testCaseRuns(P, tc)
  expect(runs).toHaveLength(1)
  expect(runs[0]).toMatchObject({ runId: "run_v1", current: false, status: "red", steps: 2, passed: 1, failed: 1, durationMs: 4000, aiCalls: 0 })
  expect(await asp.testCaseRuns(OTHER, tc)).toEqual([])
})

test("duplicate project name in the same Klavity project is rejected, allowed across projects", async () => {
  await asp.createAutosimProject(P, { name: "Dup" })
  await expect(asp.createAutosimProject(P, { name: "Dup" })).rejects.toThrow(/UNIQUE/i)
  await asp.createAutosimProject(OTHER, { name: "Dup" })
})

// Bug: "9/12 passed · 3 fixed" / "10/17 passed · 3 failed · 3 fixed" didn't add up. Agreed formula: denominator =
// the AutoSim's total steps; numerator = executed steps; fixed (self-healed) counts as executed.
test("execution results: executed/total, with passed + fixed + needs review + failed = executed", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Counts" })
  const tc = await asp.createTestCase(P, ap, { name: "Counts tc" })
  const sess = await createAuthorSession(P, { name: "c", objective: "count the steps", baseUrl: "https://x.test", testCaseId: tc })
  const trail = await createTrail(P, { name: "counts", baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess, { trailId: trail, status: "crystallized" })
  const addSteps = async (n: number) => { for (let i = 0; i < n; i++) await db.execute({ sql: "INSERT INTO trail_steps (id,trail_id,project_id,idx,action,created_at) VALUES (?,?,?,?,'click',1)", args: [`cst_${trail}_${i}`, trail, P, i] }) }
  const addRun = async (id: string, verdicts: Array<[string, number]>) => {
    await db.execute({ sql: "INSERT INTO trail_runs (id,trail_id,project_id,trigger,status,llm_calls,started_at,finished_at) VALUES (?,?,?,'manual','amber',0,?,?)", args: [id, trail, P, Date.now(), Date.now()] })
    let i = 0
    for (const [v, healed] of verdicts) { await db.execute({ sql: "INSERT INTO run_steps (id,run_id,trail_id,step_id,project_id,idx,verdict,healed,created_at) VALUES (?,?,?,?,?,?,?,?,1)", args: [`${id}_${i}`, id, trail, `cst_${trail}_${i}`, P, i, v, healed] }); i++ }
  }
  await addSteps(17)
  // 9 clean + 3 fixed (one healed green, two healed amber) — ticket example 1 (on a 12-step slice of a 17-step AutoSim)
  await addRun("cnt_a", [...Array(9).fill(["green", 0]), ["green", 1], ["amber", 1], ["amber", 1]] as any)
  // 10 clean + 3 failed + 3 fixed + 1 skipped — ticket example 2
  await addRun("cnt_b", [...Array(10).fill(["green", 0]), ...Array(3).fill(["red", 0]), ...Array(3).fill(["amber", 1]), ["skip", 0]] as any)
  const runs = await asp.testCaseRuns(P, tc)
  const a = runs.find(r => r.runId === "cnt_a")!, b = runs.find(r => r.runId === "cnt_b")!
  expect(a).toMatchObject({ steps: 17, executed: 12, passed: 9, healed: 3, review: 0, failed: 0, notRun: 5 })
  expect(b).toMatchObject({ steps: 17, executed: 16, passed: 10, healed: 3, review: 0, failed: 3, skipped: 1, notRun: 1 })
  for (const r of [a, b]) expect(r.passed + r.healed + r.review + r.failed).toBe(r.executed)
})

// Session replay discoverability: the execution-results table needs to know which runs HAVE a replay (rrweb session) or a recording (video),
// so it can offer "Replay" only where something exists. Project-scoped: a replay stored under another project never counts.
test("[REGRESSION replay-link] testCaseRuns reports hasReplay / hasRecording per run, scoped to the project", async () => {
  const { saveRecordingManifest } = await import("./trails-recording")
  const ap = await asp.createAutosimProject(P, { name: "ReplayFlags" })
  const tc = await asp.createTestCase(P, ap, { name: "Replay flags tc" })
  const sess = await createAuthorSession(P, { name: "r", objective: "replay flags", baseUrl: "https://x.test", testCaseId: tc })
  const trail = await createTrail(P, { name: "rf", baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess, { trailId: trail, status: "crystallized" })
  const addRun = (id: string, at: number) => db.execute({ sql: "INSERT INTO trail_runs (id,trail_id,project_id,trigger,status,llm_calls,started_at,finished_at) VALUES (?,?,?,'manual','green',0,?,?)", args: [id, trail, P, at, at + 1000] })
  await addRun("rf_replay", 3000); await addRun("rf_video", 2000); await addRun("rf_none", 1000); await addRun("rf_foreign", 500)
  await db.execute({ sql: "INSERT INTO walk_replays (id,run_id,project_id,segments_gz,n_segments,n_events,created_at) VALUES ('wr_1','rf_replay',?,'x',1,10,1)", args: [P] })
  await saveRecordingManifest({ projectId: P, runId: "rf_video", webmKey: "k.webm", gifKey: null, pngKey: null, contentType: "video/webm", durationMs: 1000, frameCount: 3, stepCount: 1, failedStep: null, format: "webm", createdAt: 1 } as any)
  // same run id, but stored under ANOTHER project: must not leak into this project's flags
  await db.execute({ sql: "INSERT INTO walk_replays (id,run_id,project_id,segments_gz,n_segments,n_events,created_at) VALUES ('wr_2','rf_foreign',?,'x',1,10,1)", args: [OTHER] })
  const runs = await asp.testCaseRuns(P, tc)
  const by = (id: string) => runs.find((r) => r.runId === id)!
  expect([by("rf_replay").hasReplay, by("rf_replay").hasRecording]).toEqual([true, false])
  expect([by("rf_video").hasReplay, by("rf_video").hasRecording]).toEqual([false, true])
  expect([by("rf_none").hasReplay, by("rf_none").hasRecording]).toEqual([false, false])
  expect([by("rf_foreign").hasReplay, by("rf_foreign").hasRecording]).toEqual([false, false])
})

// The video is encoded + uploaded AFTER the run is marked finished (it can take a minute or more), so the dashboard needs an honest state for the gap: "processing" while the
// recording is on its way, "ready" once it is saved, "failed" when it could not be, and nothing for a run that never captured frames. A marker that never resolves (the process
// died mid-encode) must not read as "processing" forever.
test("[REGRESSION replay-processing] testCaseRuns reports recordingStatus: ready / processing / failed / none, a stale pending marker is not 'processing', scoped to the project", async () => {
  const { saveRecordingManifest, markRecordingPending, settleRecording } = await import("./trails-recording")
  const ap = await asp.createAutosimProject(P, { name: "ReplayProcessing" })
  const tc = await asp.createTestCase(P, ap, { name: "Replay processing tc" })
  const sess = await createAuthorSession(P, { name: "r", objective: "replay processing", baseUrl: "https://x.test", testCaseId: tc })
  const trail = await createTrail(P, { name: "rp", baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess, { trailId: trail, status: "crystallized" })
  const addRun = (id: string, at: number) => db.execute({ sql: "INSERT INTO trail_runs (id,trail_id,project_id,trigger,status,llm_calls,started_at,finished_at) VALUES (?,?,?,'manual','green',0,?,?)", args: [id, trail, P, at, at + 1000] })
  for (const [i, id] of ["rp_ready", "rp_processing", "rp_failed", "rp_stale", "rp_none", "rp_foreign", "rp_settled_ok"].entries()) await addRun(id, 9000 - i * 100)
  await saveRecordingManifest({ projectId: P, runId: "rp_ready", webmKey: "k.webm", gifKey: null, pngKey: null, contentType: "video/webm", durationMs: 1000, frameCount: 3, stepCount: 1, failedStep: null, format: "webm", createdAt: 1 } as any)
  await markRecordingPending(P, "rp_ready")                                    // a leftover marker must never beat a saved recording
  await markRecordingPending(P, "rp_processing")
  await markRecordingPending(P, "rp_failed"); await settleRecording(P, "rp_failed", false)
  await db.execute({ sql: "INSERT INTO walk_artifacts (id,project_id,trail_id,run_id,kind,artifact_gz,byte_size,created_at) VALUES ('wa_stale',?,NULL,'rp_stale','recording_pending','x',1,?)", args: [P, Date.now() - 20 * 60_000] })
  await markRecordingPending(OTHER, "rp_foreign")                              // same run id under ANOTHER project must not leak
  await markRecordingPending(P, "rp_settled_ok"); await settleRecording(P, "rp_settled_ok", true)   // success clears the marker without leaving a failure behind
  const by = (id: string, runs: any[]) => runs.find((r) => r.runId === id)!
  const runs = await asp.testCaseRuns(P, tc)
  expect(by("rp_ready", runs).recordingStatus).toBe("ready")
  expect(by("rp_ready", runs).hasRecording).toBe(true)
  expect(by("rp_processing", runs).recordingStatus).toBe("processing")
  expect(by("rp_failed", runs).recordingStatus).toBe("failed")
  expect(by("rp_stale", runs).recordingStatus).toBe("failed")                  // gave up waiting: say so instead of spinning forever
  expect(by("rp_none", runs).recordingStatus).toBe("none")
  expect(by("rp_foreign", runs).recordingStatus).toBe("none")
  expect(by("rp_settled_ok", runs).recordingStatus).toBe("none")
  // resolving the pending run flips it
  await saveRecordingManifest({ projectId: P, runId: "rp_processing", webmKey: "k2.webm", gifKey: null, pngKey: null, contentType: "video/webm", durationMs: 1000, frameCount: 3, stepCount: 1, failedStep: null, format: "webm", createdAt: 2 } as any)
  await settleRecording(P, "rp_processing", true)
  expect(by("rp_processing", await asp.testCaseRuns(P, tc)).recordingStatus).toBe("ready")
})
