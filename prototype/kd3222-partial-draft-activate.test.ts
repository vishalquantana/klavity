// KD-3222 regression: activating a stalled "partial draft" must make it the test case's AutoSim.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { readFileSync } from "node:fs"
const file = join(tmpdir(), `klav-kd3222-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.alloc(32, 7).toString("base64")
const { reconnectDb, applySchema, migrateV2 } = await import("./lib/db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const asp = await import("./lib/autosim-projects")
const { createTrail, setTrailStatus, getTrail } = await import("./lib/trails")
const { createAuthorSession, updateAuthorSession } = await import("./lib/trails-author")
const P = "proj_a", OTHER = "proj_b"
const status = async (id: string) => (await getTrail(P, id))!.status

// Same two steps the approve route performs.
async function approve(project: string, trailId: string) { await asp.stampPartialDraftOnApprove(project, trailId); await setTrailStatus(project, trailId, "active") }

async function stalledPartial(tc: string, name = "p") {
  const sess = await createAuthorSession(P, { name, objective: "o", baseUrl: "https://x.test", testCaseId: tc })
  const partial = await createTrail(P, { name, baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess, { trailId: partial, status: "stalled" })
  return partial
}

test("first recording stalls, partial draft activated -> it becomes the test case's AutoSim", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Site" })
  const tc = await asp.createTestCase(P, ap, { name: "Checkout" })
  const partial = await stalledPartial(tc)
  expect(await asp.currentTrailId(P, tc)).toBeNull()            // not filed while it is only a draft (KD-2255)
  await approve(P, partial)
  expect(await status(partial)).toBe("active")
  expect(await asp.currentTrailId(P, tc)).toBe(partial)
  expect((await asp.getTestCase(P, tc))!.trailCount).toBe(1)
})

test("stalled re-record: the working AutoSim is untouched until the draft is activated, then it becomes a DRAFT (not archived)", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Rerec" })
  const tc = await asp.createTestCase(P, ap, { name: "Login" })
  const s1 = await createAuthorSession(P, { name: "a", objective: "o", baseUrl: "https://x.test", testCaseId: tc })
  const v1 = await createTrail(P, { name: "v1", baseUrl: "https://x.test" })
  await updateAuthorSession(P, s1, { trailId: v1, status: "crystallized" })
  await setTrailStatus(P, v1, "active")
  const partial = await stalledPartial(tc, "v2")
  expect(await asp.currentTrailId(P, tc)).toBe(v1)
  await approve(P, partial)
  expect(await asp.currentTrailId(P, tc)).toBe(partial)
  expect(await status(v1)).toBe("draft")                       // old active script is demoted to draft, still reviewable
  expect(await asp.currentTrailId(P, tc)).toBe(partial)         // the active one stays the test case's AutoSim
})

test("no-ops: trail without an author session, already-linked trail, another project's trail", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Noop" })
  const tc = await asp.createTestCase(P, ap, { name: "T" })
  const loose = await createTrail(P, { name: "loose", baseUrl: "https://x.test" })
  expect(await asp.stampPartialDraftOnApprove(P, loose)).toBe(false)
  const linked = await createTrail(P, { name: "linked", baseUrl: "https://x.test" })
  await asp.setTrailTestCase(P, linked, await asp.getTestCase(P, tc))
  expect(await asp.stampPartialDraftOnApprove(P, linked)).toBe(false)
  const partial = await stalledPartial(tc, "iso")
  expect(await asp.stampPartialDraftOnApprove(OTHER, partial)).toBe(false)   // project-scoped
  expect(await asp.currentTrailId(P, tc)).toBe(linked)
})

test("the approve route files a partial draft before activating it", () => {
  const s = readFileSync(new URL("./server.ts", import.meta.url), "utf8")
  const i = s.indexOf("stampPartialDraftOnApprove(projectId, trail.id)")
  expect(i).toBeGreaterThan(0)
  expect(s.indexOf('setTrailStatus(projectId, trail.id, "active")', i)).toBeGreaterThan(i)
})

test("the draft-review Activate button refreshes the AutoSim projects pane after activating", () => {
  const h = readFileSync(new URL("./public/dashboard.html", import.meta.url), "utf8")
  expect(h).toContain("window.klavAsp.refresh()")
})

test("activating a partial draft saves the steps' security code on the test account (overwriting the old one); no label / no account -> untouched", async () => {
  const TA = await import("./lib/test-accounts")
  const { resolveCredRefs } = await import("./lib/trails-creds")
  delete process.env.NODE_ENV; delete process.env.KLAV_ENV
  await TA.createTestAccount(P, { name: "acct-otp", loginEmail: "a@test.local", password: "pw", otpCode: "111111" })
  await TA.createTestAccount(P, { name: "acct-keep", loginEmail: "k@test.local", password: "pw", otpCode: "222222" })
  const ap = await asp.createAutosimProject(P, { name: "Codes" })
  const mk = async (name: string, objective: string, account: string) => {
    const tc = await asp.createTestCase(P, ap, { name })
    const sess = await createAuthorSession(P, { name, objective, baseUrl: "https://x.test", testCaseId: tc, testAccountName: account })
    const trail = await createTrail(P, { name, baseUrl: "https://x.test" })
    await updateAuthorSession(P, sess, { trailId: trail, status: "stalled" })
    return trail
  }
  await approve(P, await mk("with code", "Log in. Enter the security code: 147853. Select the company.", "acct-otp"))
  expect(await resolveCredRefs(P, "{{cred:acct-otp:otp}}")).toBe("147853")       // replaced the old 111111
  await approve(P, await mk("no label", "Log in and open the dashboard", "acct-keep"))
  expect(await resolveCredRefs(P, "{{cred:acct-keep:otp}}")).toBe("222222")      // steps carry no code: unchanged
})

test("run list: an activated partial draft shows its never-recorded steps as FAILED; a normal recording still passes", async () => {
  const { addTrailStep, startWalkOwned, addRunStep, finishWalk, listTrailSteps } = await import("./lib/trails")
  const intent = "1. Log in\n2. Enter the security code\n3. Select the company\n4. Wait for the dashboard"
  const ap = await asp.createAutosimProject(P, { name: "Steps" })
  async function scenario(name: string, sessionStatus: "stalled" | "crystallized") {
    const tc = await asp.createTestCase(P, ap, { name })
    const trail = await createTrail(P, { name, intent, baseUrl: "https://x.test" })
    await addTrailStep(P, trail, { idx: 0, action: "navigate", actionValue: "https://x.test", userStep: 1 })
    await addTrailStep(P, trail, { idx: 1, action: "click", userStep: 2 })      // steps 3 and 4 were never recorded
    const sess = await createAuthorSession(P, { name, objective: intent, baseUrl: "https://x.test", testCaseId: tc })
    await updateAuthorSession(P, sess, { trailId: trail, status: sessionStatus })
    await asp.setTrailTestCase(P, trail, await asp.getTestCase(P, tc))
    const { runId, ownerId } = await startWalkOwned(P, trail, "manual", null)
    for (const st of await listTrailSteps(P, trail)) await addRunStep(P, { runId, trailId: trail, stepId: st.id, idx: st.idx, tier: "none", verdict: "green", confidence: 1, healed: false })
    await finishWalk(P, runId, { status: "green", llmCalls: 0 }, ownerId)
    return (await asp.testCaseRuns(P, tc))[0]
  }
  const partial = await scenario("partial", "stalled")
  expect(partial).toMatchObject({ steps: 4, passed: 2, failed: 2, notRun: 0, status: "red" })
  const normal = await scenario("normal", "crystallized")
  expect(normal).toMatchObject({ steps: 4, passed: 4, failed: 0, status: "green" })
})

test("live run of a partial draft: unrecorded steps are pending (not passed) until the run finishes, then failed", async () => {
  const { addTrailStep, startWalkOwned, addRunStep, listTrailSteps } = await import("./lib/trails")
  const intent = "1. Log in\n2. Enter the security code\n3. Select the company\n4. Wait for the dashboard"
  const ap = await asp.createAutosimProject(P, { name: "Live" })
  const tc = await asp.createTestCase(P, ap, { name: "live" })
  const trail = await createTrail(P, { name: "live", intent, baseUrl: "https://x.test" })
  await addTrailStep(P, trail, { idx: 0, action: "navigate", actionValue: "https://x.test", userStep: 1 })
  await addTrailStep(P, trail, { idx: 1, action: "click", userStep: 2 })
  const sess = await createAuthorSession(P, { name: "live", objective: intent, baseUrl: "https://x.test", testCaseId: tc })
  await updateAuthorSession(P, sess, { trailId: trail, status: "stalled" })
  await asp.setTrailTestCase(P, trail, await asp.getTestCase(P, tc))
  const { runId } = await startWalkOwned(P, trail, "manual", null)               // still running
  for (const st of await listTrailSteps(P, trail)) await addRunStep(P, { runId, trailId: trail, stepId: st.id, idx: st.idx, tier: "none", verdict: "green", confidence: 1, healed: false })
  const live = (await asp.testCaseRuns(P, tc))[0]
  expect(live.status).toBe("running")
  expect(live.failed).toBe(0)
  expect(live.passed).toBe(2)                                                    // steps 3 and 4 are NOT counted as passed while live
  expect(live.notRun).toBe(2)
})

test("a rejected security code fails the step that submitted it (the click itself worked), so the user step shows failed", async () => {
  const { addTrailStep, startWalkOwned, addRunStep, finishWalk, listTrailSteps, failRunStep } = await import("./lib/trails")
  const intent = "1. Log in\n2. Enter the security code\n3. Select the company\n4. Wait for the dashboard"
  const ap = await asp.createAutosimProject(P, { name: "Code" })
  const tc = await asp.createTestCase(P, ap, { name: "code" })
  const trail = await createTrail(P, { name: "code", intent, baseUrl: "https://x.test" })
  await addTrailStep(P, trail, { idx: 0, action: "navigate", actionValue: "https://x.test", userStep: 1 })
  await addTrailStep(P, trail, { idx: 1, action: "type", actionValue: "{{cred:user:otp}}", userStep: 2 })
  await addTrailStep(P, trail, { idx: 2, action: "click", userStep: 2 })                       // Submit
  await asp.setTrailTestCase(P, trail, await asp.getTestCase(P, tc))
  const { runId, ownerId } = await startWalkOwned(P, trail, "manual", null)
  const steps = await listTrailSteps(P, trail)
  for (const st of steps) await addRunStep(P, { runId, trailId: trail, stepId: st.id, idx: st.idx, tier: "none", verdict: "green", confidence: 1, healed: false })
  expect(await failRunStep(P, runId, steps[2].id, "code rejected")).toBe(true)                 // what the runner does when sign-in does not complete
  expect(await failRunStep(P, runId, "no_such_step", "x")).toBe(false)
  await finishWalk(P, runId, { status: "red", llmCalls: 0, summary: { error: "auth_incomplete" } }, ownerId)
  const run = (await asp.testCaseRuns(P, tc))[0]
  expect(run.status).toBe("red")
  expect(run.passed).toBe(1)          // step 1 only
  expect(run.failed).toBeGreaterThanOrEqual(1)   // step 2 (security code) now fails, and so do the never-reached steps
})
