// Modules board: the per-module counters the Cards / Table views read — credentials, Walk health,
// test cases bucketed by their latest verdict, and the hosts behind the Env filter.
// Every number here is DERIVED, so each test seeds the rows it measures and nothing else.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-modboard-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.alloc(32, 7).toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })

const asp = await import("./autosim-projects")
const { createTrail } = await import("./trails")
const { createTestAccount } = await import("./test-accounts")

const P = "proj_board"
let n = 0
/** One finished-or-not Walk of `trailId`. `agoMs` back-dates it so the 24 h window can be tested. */
const run = (trailId: string, status: string, agoMs = 0) => db.execute({
  sql: `INSERT INTO trail_runs (id,trail_id,project_id,trigger,status,started_at) VALUES (?,?,?,?,?,?)`,
  args: ["run_" + (++n), trailId, P, "manual", status, Date.now() - agoMs],
})
/** Put a Trail in a module directly. The product does this through a test case; these tests measure
 *  the module counters, so they seed the link rather than the path that creates it. */
const attach = (trailId: string, apId: string) => db.execute({
  sql: `UPDATE trails SET autosim_project_id=? WHERE project_id=? AND id=?`, args: [apId, P, trailId],
})
/** Put a Trail in a module AND point it at a test case — createTrail takes neither. */
const link = async (trailId: string, apId: string, tcId: string) => db.execute({
  sql: `UPDATE trails SET autosim_project_id=?, test_case_id=? WHERE project_id=? AND id=?`, args: [apId, tcId, P, trailId],
})
const find = async (id: string) => (await asp.listAutosimProjects(P)).find((x) => x.id === id)!

test("credentialCount counts only the Test Accounts attached to THIS module", async () => {
  const mine = await asp.createAutosimProject(P, { name: "Creds mine" })
  const other = await asp.createAutosimProject(P, { name: "Creds other" })
  await createTestAccount(P, { name: "qa-1", loginEmail: "a@x.test", password: "pw", autosimProjectId: mine })
  await createTestAccount(P, { name: "qa-2", loginEmail: "b@x.test", password: "pw", autosimProjectId: mine })
  await createTestAccount(P, { name: "qa-3", loginEmail: "c@x.test", password: "pw", autosimProjectId: other })
  await createTestAccount(P, { name: "loose", loginEmail: "d@x.test", password: "pw" })   // workspace-wide, no module
  expect((await find(mine)).credentialCount).toBe(2)
  expect((await find(other)).credentialCount).toBe(1)
})

test("Walk health: finished vs passed vs in-flight, and the 24 h window", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Health" })
  const trail = await createTrail(P, { name: "t", baseUrl: "https://x.test" })
  await attach(trail, ap)
  await run(trail, "green"); await run(trail, "green"); await run(trail, "green")
  await run(trail, "red")                       // finished, did not pass
  await run(trail, "amber")                     // finished, did not pass
  await run(trail, "running"); await run(trail, "queued")   // in flight: not finished
  await run(trail, "green", 36 * 3600_000)      // yesterday: finished + passed, but NOT "today"
  const p = await find(ap)
  expect(p.runsFinished).toBe(6)                // 3 green + red + amber + yesterday's green
  expect(p.runsPassed).toBe(4)
  expect(p.runsActive).toBe(2)
  expect(p.runsToday).toBe(7)                   // every Walk above except the 36 h-old one
})

test("a module's counters never include another module's Walks", async () => {
  const mine = await asp.createAutosimProject(P, { name: "Walks mine" })
  const other = await asp.createAutosimProject(P, { name: "Walks other" })
  const a = await createTrail(P, { name: "a", baseUrl: "https://x.test" })
  const b = await createTrail(P, { name: "b", baseUrl: "https://x.test" })
  await attach(a, mine)
  await attach(b, other)
  await run(a, "green"); await run(b, "red"); await run(b, "red")
  expect((await find(mine)).runsFinished).toBe(1)
  expect((await find(mine)).runsPassed).toBe(1)
  expect((await find(other)).runsFinished).toBe(2)
  expect((await find(other)).runsPassed).toBe(0)
})

test("a test case is bucketed by its LATEST finished Walk, and in-flight Walks do not re-bucket it", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Verdicts" })
  const mk = async (name: string, verdicts: string[]) => {
    const tc = await asp.createTestCase(P, ap, { name })
    const trail = await createTrail(P, { name: name + " trail", baseUrl: "https://x.test" })
    await asp.setTrailTestCase(P, trail, await asp.getTestCase(P, tc))
    for (const v of verdicts) { await run(trail, v, 0); await Bun.sleep(2) }   // distinct started_at, oldest first
    return trail
  }
  await mk("was red, now green", ["red", "green"])
  await mk("was green, now red", ["green", "red"])
  await mk("flaky", ["green", "amber"])
  const t = await mk("green, then started again", ["green"])
  await run(t, "running", -5000)                      // newest row, but NOT a finished verdict
  await asp.createTestCase(P, ap, { name: "never run" })
  const p = await find(ap)
  expect(p.testCaseCount).toBe(5)
  expect(p.testCasesPassing).toBe(2)                  // "was red, now green" + the one now re-running
  expect(p.testCasesFailing).toBe(1)
  expect(p.testCasesFlaky).toBe(1)
  // The never-run test case is in no bucket, so the three never have to add up to testCaseCount.
  expect(p.testCasesPassing + p.testCasesFailing + p.testCasesFlaky).toBe(4)
})

test("envs lists each distinct start-URL host once, sorted, and skips URLs with no host", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Envs" })
  await asp.createTestCase(P, ap, { name: "a", startUrl: "https://staging.shop.test/cart" })
  await asp.createTestCase(P, ap, { name: "b", startUrl: "https://staging.shop.test/checkout" })   // same host
  await asp.createTestCase(P, ap, { name: "c", startUrl: "https://APP.shop.test/login" })          // case-folded
  await asp.createTestCase(P, ap, { name: "d", startUrl: "/relative/path" })                       // no host
  await asp.createTestCase(P, ap, { name: "e" })                                                   // no URL at all
  expect((await find(ap)).envs).toEqual(["app.shop.test", "staging.shop.test"])
})

test("startUrlHost returns the host, or \"\" for anything it cannot parse — it never throws", () => {
  expect(asp.startUrlHost("https://Shop.Example.com:8443/x?y=1")).toBe("shop.example.com")
  expect(asp.startUrlHost("http://10.0.0.5/app")).toBe("10.0.0.5")
  for (const bad of ["", "   ", null, undefined, "not a url", "/just/a/path", "javascript:alert(1)"]) {
    expect(asp.startUrlHost(bad as any)).toBe("")
  }
})

test("a module with nothing in it reports zeroes, not nulls — the board renders without guards", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Empty" })
  const p = await find(ap)
  expect([p.credentialCount, p.runsFinished, p.runsPassed, p.runsActive, p.runsToday,
    p.testCasesPassing, p.testCasesFailing, p.testCasesFlaky]).toEqual([0, 0, 0, 0, 0, 0, 0, 0])
  expect(p.envs).toEqual([])
})

// ── module numbers ───────────────────────────────────────────────────────────────────────────
// These run in their own workspace so the numbering starts at 1 and nothing above can shift it.
test("modules are numbered 1, 2, 3 in the order they were created", async () => {
  const W = "proj_seq_order"
  const a = await asp.createAutosimProject(W, { name: "first" })
  const b = await asp.createAutosimProject(W, { name: "second" })
  const c = await asp.createAutosimProject(W, { name: "third" })
  const seq = Object.fromEntries((await asp.listAutosimProjects(W)).map((p) => [p.name, p.seq]))
  expect(seq).toEqual({ first: 1, second: 2, third: 3 })
  expect([a, b, c].every(Boolean)).toBe(true)
})

test("deleting a module never renumbers the others, and its number is not handed out again", async () => {
  // This is the whole reason the number is stored rather than counted at read time: a number
  // quoted in a ticket has to keep pointing at the same module.
  const W = "proj_seq_delete"
  await asp.createAutosimProject(W, { name: "one" })
  const two = await asp.createAutosimProject(W, { name: "two" })
  await asp.createAutosimProject(W, { name: "three" })
  await asp.deleteAutosimProject(W, two)
  const after = Object.fromEntries((await asp.listAutosimProjects(W)).map((p) => [p.name, p.seq]))
  expect(after).toEqual({ one: 1, three: 3 })       // "three" is still 3, not 2
  await asp.createAutosimProject(W, { name: "four" })
  const final = Object.fromEntries((await asp.listAutosimProjects(W)).map((p) => [p.name, p.seq]))
  expect(final).toEqual({ one: 1, three: 3, four: 4 })   // 2 is retired, not reissued
})

test("numbering is per workspace: each one starts again at 1", async () => {
  const [x, y] = ["proj_seq_tenant_x", "proj_seq_tenant_y"]
  await asp.createAutosimProject(x, { name: "x1" })
  await asp.createAutosimProject(y, { name: "y1" })
  await asp.createAutosimProject(x, { name: "x2" })
  expect((await asp.listAutosimProjects(x)).map((p) => p.seq).sort()).toEqual([1, 2])
  expect((await asp.listAutosimProjects(y)).map((p) => p.seq)).toEqual([1])
})

test("rows that predate the column are backfilled in creation order, newest number highest", async () => {
  const W = "proj_seq_backfill"
  // Three rows inserted the old way — no seq — with deliberately out-of-order creation times.
  const mk = (id: string, name: string, createdAt: number) => db.execute({
    sql: `INSERT INTO autosim_projects (id,project_id,name,description,created_by,created_at,updated_at) VALUES (?,?,?,'',NULL,?,?)`,
    args: [id, W, name, createdAt, createdAt],
  })
  await mk("asp_old_c", "oldest", 1_000)
  await mk("asp_old_a", "middle", 2_000)
  await mk("asp_old_b", "newest", 3_000)
  expect((await asp.listAutosimProjects(W)).map((p) => p.seq)).toEqual([0, 0, 0])   // before the backfill
  const { applySchema: reapply } = await import("./db")
  await reapply(db)   // idempotent, and where the backfill lives
  const seq = Object.fromEntries((await asp.listAutosimProjects(W)).map((p) => [p.name, p.seq]))
  expect(seq).toEqual({ oldest: 1, middle: 2, newest: 3 })
  // and the next new module continues from the highest, it does not collide
  await asp.createAutosimProject(W, { name: "brand new" })
  expect((await asp.listAutosimProjects(W)).find((p) => p.name === "brand new")!.seq).toBe(4)
})

// ── per-test-case columns the list shows: number, pass rate, last run ───────────────────────────
test("each test case gets its own number, in creation order, counting from 1 per module", async () => {
  const a = await asp.createAutosimProject(P, { name: "Numbered A" })
  const b = await asp.createAutosimProject(P, { name: "Numbered B" })
  const t1 = await asp.createTestCase(P, a, { name: "one" })
  const t2 = await asp.createTestCase(P, a, { name: "two" })
  const t3 = await asp.createTestCase(P, b, { name: "elsewhere" })
  const seqOf = async (apId: string) => Object.fromEntries(
    (await asp.autosimProjectDetail(P, apId))!.testCases.map((t: any) => [t.name, t.seq]))
  expect(await seqOf(a)).toEqual({ one: 1, two: 2 })
  expect(await seqOf(b)).toEqual({ elsewhere: 1 })     // each module counts from 1
  expect([t1, t2, t3].every(Boolean)).toBe(true)
})
// MAX+1 is the whole contract: delete one in the middle and its number is gone for good, because
// a higher number still exists; delete the NEWEST and its number is handed out again. Both below,
// so the second is a known property rather than a surprise.
test("a test case number in the middle is retired for good", async () => {
  const m = await asp.createAutosimProject(P, { name: "Retire middle" })
  await asp.createTestCase(P, m, { name: "one" })
  const two = await asp.createTestCase(P, m, { name: "two" })
  await asp.createTestCase(P, m, { name: "three" })
  await asp.deleteTestCase(P, m, two)
  await asp.createTestCase(P, m, { name: "four" })
  const got = Object.fromEntries((await asp.autosimProjectDetail(P, m))!.testCases.map((t: any) => [t.name, t.seq]))
  expect(got).toEqual({ one: 1, three: 3, four: 4 })     // 2 never comes back; 3 does not shift
})
test("deleting the newest hands its number to the next test case created", async () => {
  const m = await asp.createAutosimProject(P, { name: "Retire newest" })
  await asp.createTestCase(P, m, { name: "one" })
  const two = await asp.createTestCase(P, m, { name: "two" })
  await asp.deleteTestCase(P, m, two)
  await asp.createTestCase(P, m, { name: "replacement" })
  const got = Object.fromEntries((await asp.autosimProjectDetail(P, m))!.testCases.map((t: any) => [t.name, t.seq]))
  expect(got).toEqual({ one: 1, replacement: 2 })         // MAX+1: 2 was the top, so 2 is free again
})
test("pass rate counts finished runs only, and never-run is not zero per cent", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Rate" })
  const ran = await asp.createTestCase(P, ap, { name: "ran" })
  await asp.createTestCase(P, ap, { name: "never" })
  const trail = await createTrail(P, { name: "t", baseUrl: "https://x.test" })
  await link(trail, ap, ran)
  await run(trail, "green"); await run(trail, "green"); await run(trail, "green")
  await run(trail, "red"); await run(trail, "amber")
  await run(trail, "running")                       // in flight: not finished, not failed
  const by = Object.fromEntries((await asp.autosimProjectDetail(P, ap))!.testCases.map((t: any) => [t.name, t]))
  expect(by.ran.runsFinished).toBe(5)
  expect(by.ran.runsPassed).toBe(3)
  expect(by.never.runsFinished).toBe(0)
  expect(by.never.runsPassed).toBe(0)
  expect(by.never.lastRunAt).toBe(null)             // never run, so the list says so instead of 0%
})
test("lastRunAt is the most recent run to START, finished or not", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Last" })
  const tc = await asp.createTestCase(P, ap, { name: "tc" })
  const trail = await createTrail(P, { name: "t", baseUrl: "https://x.test" })
  await link(trail, ap, tc)
  await run(trail, "green", 3 * 3600_000)
  await run(trail, "running", 60_000)               // newest, and not finished
  const got = (await asp.autosimProjectDetail(P, ap))!.testCases.find((t: any) => t.name === "tc")!
  expect(Math.abs(got.lastRunAt! - (Date.now() - 60_000))).toBeLessThan(5000)
  expect(got.runsFinished).toBe(1)                  // the running one still does not count as finished
})
test("a test case's runs are its own: another test case's Walks never leak in", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Isolated" })
  const mine = await asp.createTestCase(P, ap, { name: "mine" })
  const theirs = await asp.createTestCase(P, ap, { name: "theirs" })
  const t1 = await createTrail(P, { name: "a", baseUrl: "https://x.test" })
  const t2 = await createTrail(P, { name: "b", baseUrl: "https://x.test" })
  await link(t1, ap, mine); await link(t2, ap, theirs)
  await run(t1, "green")
  await run(t2, "red"); await run(t2, "red")
  const by = Object.fromEntries((await asp.autosimProjectDetail(P, ap))!.testCases.map((t: any) => [t.name, t]))
  expect([by.mine.runsFinished, by.mine.runsPassed]).toEqual([1, 1])
  expect([by.theirs.runsFinished, by.theirs.runsPassed]).toEqual([2, 0])
})
