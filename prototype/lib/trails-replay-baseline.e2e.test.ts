// PHASE 0 — Replay Mode regression + stability BASELINE (real Chromium, Node walk worker where required, test-only fixture).
// Purpose: pin what Replay does TODAY, scenario by scenario, so later fixes can be proven against it.
//   * Tests named "[BASELINE]" assert behaviour that is correct and must keep working.
//   * Tests named "[KNOWN <id>]" assert the CURRENT (buggy or limited) behaviour of an audited finding (docs/autosims-audit/*.md). They are
//     characterisation tests: when the finding is fixed, the test fails on purpose and is updated to the new, desired behaviour. They
//     never assert a fix. Product code is NOT changed by Phase 0.
// Requirement map (Phase 0 list in docs/autosims-regression-test-plan.md): 1 flow, 2 session, 3 navigation, 5 dynamic/stale, 6 waits/timeouts,
// 7 login, 8 evidence, 9 persistence, 11 failure/retry, 13 concurrency. (4, 10, 12, 14 are covered by the existing e2e files and
// server.trails-replay.route.test.ts; see the plan.)
// Run: bun test ./lib/trails-replay-baseline.e2e.test.ts --timeout 120000   (skipped in the full suite unless KLAV_E2E=1)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-replay-baseline-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { pickWalkTrail, inProcessWalkBlocked } = await import("./test-walk")   // FIRST: blanks the S3 env so storage is local-disk (hermetic; see test-walk.ts)
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const T = await import("./trails")
const walkTrail = await pickWalkTrail()

const RUN = process.env.KLAV_E2E === "1" || Bun.argv.some((a) => a.includes("trails-replay-baseline.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18780
const ROOT = `http://127.0.0.1:${PORT}/`
let db: any
let fixture: ReturnType<typeof Bun.spawn> | null = null
type Fx = { hits: Record<string, number>; loginSubmits: number; loginOk: number; appViews: number; appDenied: number; clicks: number }
const fx = async (): Promise<Fx> => (await fetch(ROOT + "state.json")).json() as Promise<Fx>
const reset = () => fetch(ROOT + "reset", { method: "POST" })

beforeAll(async () => {
  db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-replay-baseline.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  fixture.exited.then((c) => console.log(`[fixture] exited code=${c} signal=${fixture?.signalCode ?? "-"}`))   // diagnostics: a fixture that dies mid-file shows up here
  for (let i = 0; i < 40; i++) { try { if ((await fetch(ROOT + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("replay-baseline fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

// ── trail builders (same step shape the other e2e files use) ──────────────────────────────────────────────────────────────────────────────
const tgt = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
const nav = (path: string, extra: any = {}) => ({ action: "navigate", actionValue: ROOT + path, url: ROOT + path, domHash: "n", ...extra })
const click = (path: string, role: string, name: string, sel: string, extra: any = {}) => ({ action: "click", url: ROOT + path, domHash: "c", target: tgt(role, name, sel), ...extra })
const type = (path: string, name: string, sel: string, value: string) => ({ action: "type", actionValue: value, url: ROOT + path, domHash: "t", target: tgt("textbox", name, sel) })
const assert = (path: string, sel: string, kind: "visible" | "textEquals" | "textContains", value: string | null, extra: any = {}) =>
  ({ action: "assert", url: ROOT + path, domHash: "a", checkpoint: { kind, ...(value != null ? { value } : {}), description: `${sel} ${kind} ${value ?? ""}` }, target: tgt("status", value ?? sel, sel), ...extra })

let n = 0
async function mk(label: string, steps: any[]) {
  const projectId = `proj_rb_${label}_${++n}`
  const { trailId } = await crystallize(projectId, { name: label, baseUrl: ROOT, authorKind: "llm", steps })
  await T.setTrailStatus(projectId, trailId, "active")   // a draft trail suppresses findings; replays of real, activated trails record them
  return { projectId, trailId }
}
const go = (p: { projectId: string; trailId: string }, extra: any = {}) => walkTrail(p.projectId, p.trailId, { fixtureUrl: ROOT, deadlineMs: 120_000, ...extra }) as Promise<any>
async function runSteps(runId: string) {
  const r = await db.execute({ sql: `SELECT idx, verdict, diagnosis, evidence_json FROM run_steps WHERE run_id=? ORDER BY idx`, args: [runId] })
  return r.rows.map((x: any) => ({ idx: Number(x.idx), verdict: String(x.verdict), diagnosis: x.diagnosis == null ? null : String(x.diagnosis), evidence: x.evidence_json ? JSON.parse(String(x.evidence_json)) : {} }))
}
const seq = (r: any) => r.steps.map((s: any) => `${s.idx}:${s.verdict}`)

// ── 1. complete flow: saved journey -> execution -> completion, persisted ────────────────────────────────────────────────────────────────
test("[BASELINE] 1/9 saved journey runs start to finish: navigation + click + assertion GREEN, every step persisted, run row terminal", async () => {
  await reset()
  const p = await mk("flow", [nav(""), click("", "link", "Next page", "#to-next"), assert("next", "#ok", "textEquals", "arrived")])
  const r = await go(p)
  expect(r.verdict).toBe("green")
  expect(seq(r)).toEqual(["0:green", "1:green", "2:green"])
  expect(r.llmCalls).toBe(0)
  const rows = await runSteps(r.runId)
  expect(rows.map((x: any) => x.idx)).toEqual([0, 1, 2])                           // one persisted row per step
  expect(rows.every((x: any) => x.verdict === "green")).toBe(true)
  const walk: any = await T.getWalk(p.projectId, r.runId)
  expect(walk.status).toBe("green")                                                // terminal, not left 'running'
  expect(walk.finishedAt ?? walk.finished_at).toBeTruthy()
  expect(((await fx()).hits["/next"] ?? 0)).toBeGreaterThanOrEqual(1)             // the page was really loaded
}, 120_000)

// ── 3. navigation / page loading ─────────────────────────────────────────────────────────────────────────────────────────────────────
test("[BASELINE] 3 a slow page (3 s) loads within the step budget and the walk is GREEN", async () => {
  await reset()
  const p = await mk("slowok", [nav("slow?ms=3000"), assert("slow", "#ok", "textEquals", "slow-arrived")])
  const r = await go(p)
  expect(r.verdict).toBe("green")
}, 120_000)

test("[KNOWN N-2] 3/6 a navigate step ignores its own timeoutMs: a 6 s page with timeoutMs 1500 still loads and the walk is GREEN (current behaviour recorded)", async () => {
  await reset()
  const p = await mk("slowfail", [nav("slow?ms=6000", { timeoutMs: 1500 }), assert("slow", "#ok", "textEquals", "slow-arrived")])
  const r = await go(p)
  expect(r.verdict).toBe("green")                                                  // desired behaviour is undecided (Phase 3 note): step.timeoutMs is not applied to navigate
  expect((await T.getWalk(p.projectId, r.runId) as any).status).toBe("green")
}, 120_000)

test("[BASELINE] 3 a page that never answers within the walk's navigation bound ends RED with a reason and the walk finalizes (no hang)", async () => {
  await reset()
  const p = await mk("hang", [nav("slow?ms=60000"), assert("slow", "#ok", "textEquals", "slow-arrived")])
  const t0 = Date.now(); const r = await go(p, { deadlineMs: 20_000 })
  expect(r.verdict).toBe("red")
  expect(r.reasons.length).toBeGreaterThan(0)                                      // never a silent/blank RED
  expect(Date.now() - t0).toBeLessThan(100_000)                                    // bounded by the walk deadline, not by the page
  expect((await T.getWalk(p.projectId, r.runId) as any).status).toBe("red")
}, 150_000)

// ── 5. dynamic elements + stale elements ─────────────────────────────────────────────────────────────────────────────────────────────
test("[BASELINE] 5a an element that appears 1.5 s after load is waited for and the walk is GREEN", async () => {
  await reset()
  const p = await mk("late", [nav("late?ms=1500"), click("late", "button", "Late action", "#late"), assert("late", "#out", "textEquals", "late-clicked")])
  const r = await go(p)
  expect(r.verdict).toBe("green")
}, 120_000)

test("[BASELINE] 5c control: a handler button that hides itself after the click is invoked exactly ONCE", async () => {
  await reset()
  const p = await mk("oneshot", [nav("oneshot"), click("oneshot", "button", "One shot action", "#once"), assert("oneshot", "#out", "textEquals", "once-clicked")])
  const r = await go(p)
  expect(r.verdict).toBe("green")
  expect((await fx()).clicks).toBe(1)
}, 120_000)

// ── N-1 (P1, found in Phase 0, FIXED): one click step used to run a still-visible button's onclick handler TWICE ─────────────────────────────────────────
// Cause (lib/trails-click.ts, "panel transition fallback"): after the real click, if the button was still visible the runner called h.onclick(...) a second
// time, whether or not the real click had already run it. A replay that pressed Save/Pay/Send executed the business action twice while the walk was GREEN.
// Fix: the runner records whether the page's own onclick RAN for the real click (capture-time probe) and invokes the fallback only when it did not.
// History: these were [KNOWN N-1 characterisation] tests asserting 2 executions and [DESIRED N-1] test.failing twins asserting 1; the characterisation
// twins were rewritten to 1 and the .failing twins were removed when the fix landed (nothing was deleted without an equivalent assertion).
const N1_CASES = [
  { label: "late-rendered button (JS onclick property)", name: "n1late", steps: () => [nav("late?ms=1500"), click("late", "button", "Late action", "#late"), assert("late", "#out", "textEquals", "late-clicked")] },
  { label: "button destroyed and re-created every 120 ms", name: "n1rerender", steps: () => [nav("rerender?ms=2500"), click("rerender", "button", "Re-rendered action", "#rr"), assert("rerender", "#out", "textEquals", "rerender-clicked")] },
  { label: "legacy inline onclick=\"...\" attribute that leaves the button on screen", name: "n1inline", steps: () => [nav("inline"), click("inline", "button", "Inline action", "#inl"), assert("inline", "#out", "textEquals", "inline-clicked")] },
]
for (const c of N1_CASES) {
  test(`[REGRESSION N-1] 5 ${c.label}: ONE click step invokes the handler exactly ONCE and the walk is GREEN`, async () => {
    await reset()
    const p = await mk(c.name, c.steps())
    const r = await go(p)
    expect(r.verdict).toBe("green")                                                // success...
    expect((await fx()).clicks).toBe(1)                                            // ...with the application's handler run exactly once (was 2 before the fix)
  }, 120_000)
}
test("[REGRESSION N-1] 5b a capture guard swallows the real click: the fallback still reaches the handler, exactly once (KLA-58 behaviour preserved)", async () => {
  await reset()
  const p = await mk("n1guarded", [nav("guarded"), click("guarded", "button", "Guarded action", "#grd"), assert("guarded", "#out", "textEquals", "guarded-clicked")])
  const r = await go(p)
  expect(r.verdict).toBe("green")
  expect((await fx()).clicks).toBe(1)
}, 120_000)

// ── 6. wait conditions + timeouts ────────────────────────────────────────────────────────────────────────────────────────────────────────
test("[KNOWN RB-10] 6a assertion on text that becomes true after 1.5 s: the assertion is single-shot after the element is visible (current behaviour recorded)", async () => {
  await reset()
  const p = await mk("asynctext", [nav("async-text?ms=1500"), assert("async-text", "#status", "textEquals", "Done")])
  const r = await go(p)
  console.log(`[async-text] verdict=${r.verdict} steps=${JSON.stringify(seq(r))} reasons=${JSON.stringify(r.reasons).slice(0, 200)}`)
  // Characterisation: either outcome is recorded; what must hold is that the walk terminates and says why when it is red.
  expect(["green", "red"]).toContain(r.verdict)
  if (r.verdict === "red") expect(r.reasons.length).toBeGreaterThan(0)
}, 120_000)

test("[BASELINE] 6b a click target that appears later than the step timeout fails RED quickly (does not wait for the walk deadline)", async () => {
  await reset()
  const p = await mk("latefail", [nav("late?ms=9000"), click("late", "button", "Late action", "#late", { timeoutMs: 1500 })])
  const t0 = Date.now(); const r = await go(p)
  expect(r.verdict).toBe("red")
  expect(Date.now() - t0).toBeLessThan(60_000)
  expect((await fx()).clicks).toBe(0)                                              // nothing was clicked
}, 120_000)

// ── 7. login-dependent and non-login journeys; 2. session management ────────────────────────────────────────────────────────────────────
const loginSteps = (pw: string) => [nav("login"), type("login", "Email", "#email", "qa@test.dev"), type("login", "Password", "#password", pw), click("login", "button", "Sign in", "#signin")]

test("[BASELINE] 7a login-dependent journey WITH login steps: signs in, reaches the dashboard, GREEN", async () => {
  await reset()
  const p = await mk("loginok", [...loginSteps("pw"), assert("app", "#welcome", "textEquals", "Welcome back")])
  const r = await go(p)
  expect(r.verdict).toBe("green")
  const s = await fx(); expect([s.loginSubmits, s.loginOk, s.appViews]).toEqual([1, 1, 1])
}, 120_000)

test("[BASELINE] 7b rejected login: the walk is RED and the dashboard is never reached", async () => {
  await reset()
  const p = await mk("loginbad", [...loginSteps("wrong"), assert("app", "#welcome", "textEquals", "Welcome back")])
  const r = await go(p)
  expect(r.verdict).toBe("red")
  const s = await fx(); expect([s.loginOk, s.appViews]).toEqual([0, 0])
}, 120_000)

test("[KNOWN RB-04] 2/7 session isolation + a trail WITHOUT login steps replays signed out: every dependent step fails (current behaviour recorded)", async () => {
  await reset()
  // first a walk that signs in (proves the fixture cookie exists in THAT browser session) ...
  const a = await mk("sess_a", [...loginSteps("pw"), assert("app", "#welcome", "textEquals", "Welcome back")])
  const ra = await go(a)
  if (ra.verdict !== "green") console.log(`[sess_a diagnostics] verdict=${ra.verdict} steps=${JSON.stringify(seq(ra))} reasons=${JSON.stringify(ra.reasons).slice(0, 300)} fixture=${JSON.stringify(await fx())}`)
  expect(ra.verdict).toBe("green")
  // ... then a trail authored "already signed in": it starts at /app with no login steps. A new walk gets a NEW browser session.
  const b = await mk("sess_b", [nav("app"), assert("app", "#welcome", "textEquals", "Welcome back"), assert("app", "#welcome", "visible", null)])
  const t0 = Date.now(); const r = await go(b)
  const s = await fx()
  console.log(`[signed-out replay] verdict=${r.verdict} steps=${JSON.stringify(seq(r))} elapsedMs=${Date.now() - t0} appDenied=${s.appDenied}`)
  expect(s.appDenied).toBeGreaterThanOrEqual(1)                                    // the session did NOT carry over between walks (good: isolation)
  expect(s.appViews).toBe(1)                                                       // only the first walk ever saw the dashboard
  expect(r.verdict).toBe("red")                                                    // KNOWN RB-04: no auth preflight; fails step by step
  expect(r.steps.filter((x: any) => x.verdict === "red").length).toBeGreaterThanOrEqual(2)   // current: each dependent step fails separately (desired: one fast needs_auth)
}, 180_000)

// ── 8. screenshots + execution log; 9. result and finding persistence ────────────────────────────────────────────────────────────────────
test("[BASELINE] 8/9 a RED walk persists evidence: per-step run_steps rows with a reason, a failure screenshot key, a finding, and a run summary", async () => {
  await reset()
  const p = await mk("evidence", [nav("next"), assert("next", "#does-not-exist", "visible", null)])
  const r = await go(p, { stepShots: true })
  expect(r.verdict).toBe("red")
  const rows = await runSteps(r.runId)
  const bad = rows.find((x: any) => x.verdict === "red")!
  expect(bad).toBeDefined()
  expect(typeof bad.evidence.reason).toBe("string")                                // WHY it failed is recorded
  const shot = bad.evidence.screenshotKey
  console.log(`[evidence] failing-step evidence keys=${Object.keys(bad.evidence).join(",")} screenshotKey=${shot ? "present" : "absent"}`)
  expect(shot).toBeTruthy()                                                        // failure screenshot collected
  const fr = await db.execute({ sql: `SELECT COUNT(*) AS c FROM findings WHERE run_id=?`, args: [r.runId] })
  expect(Number((fr.rows[0] as any).c)).toBeGreaterThanOrEqual(1)                  // the regression was persisted as a finding
  const walk: any = await T.getWalk(p.projectId, r.runId)
  expect(walk.status).toBe("red"); expect(walk.summary).toBeTruthy()
}, 120_000)


// ── N-3 (P2, FIXED): the Node walk worker used to lose every step/failure screenshot when object storage was configured ──────────────────────────────
// Cause: the worker is bundled with `bun`'s S3Client replaced by a stub that throws (lib/walk-node-bridge.ts); lib/s3.ts takes the S3 path whenever the four S3 env vars are
// set, so every upload threw inside a best-effort try/catch and the walk recorded NO screenshotKey, silently. Fix: the worker no longer uploads; it sends the bytes to the
// server over the worker protocol and the SERVER uploads them (the caller's shotUploader, else the real S3/local-disk one), and a failure is logged instead of silent.
// Only meaningful when the worker is the walk path (Bun on Windows or AUTOSIM_NODE_WALK=1); on Linux the in-process walk uses the real client, so these are skipped there.
const workerPath = await inProcessWalkBlocked()
const testWorkerOnly = (workerPath ? test : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped: walk runs in-process here, not in the Node worker)`, ...rest))) as typeof bunTest
const withDummyS3 = async <T,>(fn: () => Promise<T>): Promise<T> => {           // DUMMY values: the worker must not need them at all any more
  const keys = ["S3_ENDPOINT", "S3_BUCKET", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"] as const
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]))
  process.env.S3_ENDPOINT = "http://127.0.0.1:9"; process.env.S3_BUCKET = "dummy-bucket"; process.env.AWS_ACCESS_KEY_ID = "dummy"; process.env.AWS_SECRET_ACCESS_KEY = "dummy"
  try { return await fn() } finally { for (const k of keys) process.env[k] = saved[k] ?? "" }
}
const redStep = (r: any) => runSteps(r.runId).then((rows: any[]) => rows.find((x) => x.verdict === "red")!)
testWorkerOnly("[REGRESSION N-3] 8a a RED walk through the Node worker with S3 configured saves the failure screenshot (uploaded by the SERVER, bytes are a real JPEG)", async () => {
  await reset()
  const got: Array<{ n: number; ct: string; head: number[] }> = []
  const shotUploader = async (bytes: Uint8Array, ct: string) => { got.push({ n: bytes.length, ct, head: [bytes[0], bytes[1]] }); return { key: `fake/n3-${got.length}.jpg` } }
  await withDummyS3(async () => {
    const p = await mk("n3", [nav("next"), assert("next", "#does-not-exist", "visible", null)])
    const r = await go(p, { stepShots: true, shotUploader })
    expect(r.verdict).toBe("red")
    const bad = await redStep(r)
    expect(typeof bad.evidence.reason).toBe("string")
    expect(String(bad.evidence.screenshotKey)).toMatch(/^fake\/n3-\d+\.jpg$/)    // was undefined before the fix
  })
  expect(got.length).toBeGreaterThanOrEqual(1)
  expect(got[0].ct).toBe("image/jpeg"); expect(got[0].n).toBeGreaterThan(500); expect(got[0].head).toEqual([0xff, 0xd8])   // the real screenshot bytes crossed the process boundary intact
}, 120_000)
testWorkerOnly("[REGRESSION N-3] 8b through the worker with the DEFAULT uploader (no injected one, S3 unconfigured) a RED walk still gets a screenshotKey", async () => {
  await reset()
  const p = await mk("n3default", [nav("next"), assert("next", "#does-not-exist", "visible", null)])
  const r = await go(p, { stepShots: true })
  expect(r.verdict).toBe("red")
  expect(typeof (await redStep(r)).evidence.screenshotKey).toBe("string")
}, 120_000)
testWorkerOnly("[REGRESSION N-3] 8c when the server-side upload FAILS the walk still finishes RED with its reason, the missing screenshot is reported (not hung, not green)", async () => {
  await reset()
  const warns: string[] = []; const ow = console.warn; console.warn = (...a: any[]) => { warns.push(a.join(" ")) }
  try {
    const p = await mk("n3fail", [nav("next"), assert("next", "#does-not-exist", "visible", null)])
    const r = await go(p, { stepShots: true, shotUploader: async () => { throw new Error("storage down") } })
    expect(r.verdict).toBe("red")
    const bad = await redStep(r)
    expect(typeof bad.evidence.reason).toBe("string"); expect(bad.evidence.screenshotKey).toBeUndefined()
    expect(warns.some((w) => /screenshot upload failed: storage down/.test(w))).toBe(true)   // reported, not silent
  } finally { console.warn = ow }
}, 120_000)

// ── 11. failed execution + retry behaviour ───────────────────────────────────────────────────────────────────────────────────────────────
test("[BASELINE] 11 a failing non-mutation click is not retried into a loop: one red step, the later read-only step still runs, walk finalizes", async () => {
  await reset()
  const p = await mk("failcont", [nav("next"), click("next", "button", "Missing", "#missing", { timeoutMs: 1500 }), assert("next", "#ok", "textEquals", "arrived")])
  const r = await go(p)
  expect(r.verdict).toBe("red")
  expect(seq(r)).toEqual(["0:green", "1:red", "2:green"])                          // later read-only step is still executed and reported
  expect((await fx()).clicks).toBe(0)
}, 120_000)

// ── 13. concurrent replay (trigger path: slot + queue) ────────────────────────────────────────────────────────────────────────────────────
test("[KNOWN B-01] 13 two replays triggered at once on one project are SERIALISED by the in-memory queue; the 2nd trigger only returns after the 1st finished", async () => {
  await reset()
  const { runWalkNow } = await import("./trails-trigger")
  const p1 = await mk("conc1", [nav("slow?ms=4000"), assert("slow", "#ok", "textEquals", "slow-arrived")])
  const { trailId: t2 } = await crystallize(p1.projectId, { name: "conc2", baseUrl: ROOT, authorKind: "llm", steps: [nav("slow?ms=4000"), assert("slow", "#ok", "textEquals", "slow-arrived")] })
  const deps = { walk: async (projectId: string, trailId: string, runId: string) => { const s: any = await walkTrail(projectId, trailId, { fixtureUrl: ROOT, runId, deadlineMs: 120_000 }); return { verdict: s.verdict, llmCalls: s.llmCalls, summary: s } } }
  const t0 = Date.now()
  const a = runWalkNow(p1.projectId, p1.trailId, deps as any).then((x) => ({ ...x, at: Date.now() - t0 }))
  await Bun.sleep(300)
  const b = runWalkNow(p1.projectId, t2, deps as any).then((x) => ({ ...x, at: Date.now() - t0 })).catch((e) => ({ runId: "", at: Date.now() - t0, error: String(e?.name || e) }))
  const [ra, rb] = await Promise.all([a, b])
  console.log(`[concurrency] first returned at ${ra.at} ms, second at ${rb.at} ms, second=${JSON.stringify(rb).slice(0, 120)}`)
  expect(ra.runId).toMatch(/^walk_/)
  expect(rb.at).toBeGreaterThan(ra.at + 1500)                                      // KNOWN: the second trigger is held until the first walk released the slot (no 409, no immediate runId)
  // let both background walks finish and check neither was left running
  for (let i = 0; i < 60; i++) { const w1: any = await T.getWalk(p1.projectId, ra.runId); const w2: any = rb.runId ? await T.getWalk(p1.projectId, rb.runId) : { status: "x" }; if (w1?.status !== "running" && w2?.status !== "running") break; await Bun.sleep(1000) }
  const w1: any = await T.getWalk(p1.projectId, ra.runId)
  expect(w1.status).not.toBe("running")
}, 240_000)
