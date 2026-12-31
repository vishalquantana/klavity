// KD-3099: Pause / Continue for a running AutoSim (test case execution popup). The real drive loop and session rows, a stub browser.
import { test, expect, beforeAll, beforeEach } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { readFileSync } from "node:fs"
import { createAuthoringRecording } from "./authoring-recording"

const file = join(tmpdir(), `klav-pause-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-pause-test-32-bytes-sec").toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const A = await import("./trails-author")
const B = await import("./trails-browser")
beforeEach(() => { B._resetWalkPoolForTest(1, 0); B._resetAuthorAdmissionForTest() })

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function until(what: string, ok: () => unknown, ms = 8000) {
  const end = Date.now() + ms
  while (!(await ok())) { if (Date.now() > end) throw new Error("timed out waiting for: " + what); await wait(20) }
}
const act = (op: string, extra: any = {}) => ({ action: { op, selector: null, value: null, url: null, checkpoint: null, rationale: "go", ...extra }, costUsd: 0 })

/** Starts a run whose AI clicks #a, #b, then says done. onDecide(n) runs while the AI is deciding its nth action (1-based). */
async function startRun(proj: string, onDecide: (n: number, sid: string) => unknown, opts: Record<string, unknown> = {}, clickMs = 0) {
  const clicks: string[] = []; let opened = 0, closed = 0, decided = 0, sid = "", clickCount = 0
  const page: any = {
    url: () => "https://example.com/app", goto: async () => {}, screenshotJpeg: async () => "",
    krefSnapshot: async () => `<html><body><p>state ${clickCount}</p><button data-kref="e1" id="a">First</button><button data-kref="e2" id="b">Second</button></body></html>`,
    count: async () => 1, stableSelector: async (s: string) => s,
    fingerprint: async (s: string) => ({ domPath: s, ariaLabel: null, tagName: "BUTTON", innerText: s, inputType: null, dataTestId: null, id: s.slice(1), classNames: [], isInteractive: true }),
    click: async (s: string) => { clicks.push(s); if (clickMs) await wait(clickMs); clickCount++ },
    fill: async () => {}, selectOption: async () => {}, waitMs: async () => {}, settleNetwork: async () => {}, waitForSelector: async () => {},
    innerText: async () => "", bodyText: async () => "", waitForURLChange: async () => {},
  }
  const handle: any = { newPage: async () => { opened++; return page }, close: async () => { closed++ }, kind: "local" }
  const model: any = async () => {
    const n = ++decided
    await until("session id", () => sid); await onDecide(n, sid)
    return n === 1 ? act("click", { selector: "#a" }) : n === 2 ? act("click", { selector: "#b" }) : act("done")
  }
  const author: any = (p: string, r: any, o: any) => A.authorTrail(p, r, {
    ...o, model, verifier: async () => ({ achieved: true, reason: "", costUsd: 0 }), browserFactory: async () => handle,
    shotUploader: async () => ({ key: "t" }), sleepMs: () => Promise.resolve(), headless: true, ...opts,
  })
  sid = (await A.runAuthorNow(proj, { name: "P", objective: "press both buttons", baseUrl: "https://example.com/app" }, { author, model })).sessionId
  const row = async () => (await A.getAuthorSession(proj, sid))!
  return { sid, clicks, row, state: () => B.currentAuthorPause(sid), opened: () => opened, closed: () => closed, decided: () => decided,
    finished: async () => { await until("run end", async () => (await row()).status !== "running", 15000); return row() } }
}

test("pause holds BEFORE the next action; continue performs that same action in the same browser", async () => {
  const r = await startRun("proj_pause1", (n, sid) => { if (n === 2) expect(B.setCurrentAuthorPaused(sid, true)).toBe(true) })
  await until("paused", () => r.state()?.pauseState === "paused")
  await wait(600)
  expect(r.clicks).toEqual(["#a"])                 // the already decided click on #b has NOT happened
  expect((await r.row()).status).toBe("running")
  expect(r.closed()).toBe(0)
  expect(r.state()!.pausedMs).toBeGreaterThan(400)
  B.setCurrentAuthorPaused(r.sid, false)
  const end = await r.finished()
  expect(end.status).toBe("crystallized")
  expect(r.clicks).toEqual(["#a", "#b"])           // nothing repeated, nothing skipped
  expect(r.decided()).toBe(3)                      // the AI was not asked again for the held action
  expect(r.opened()).toBe(1)
  expect(r.state()).toBeNull()
}, 30_000)

test("pause takes effect at once while the AI is thinking, and its late answer is not acted on", async () => {
  let answer: () => void = () => {}
  const thinking = new Promise<void>((r) => { answer = r })
  const r = await startRun("proj_pause_fast", async (n) => { if (n === 2) await thinking })
  await until("2nd decision", () => r.decided() === 2)
  B.setCurrentAuthorPaused(r.sid, true)
  expect(r.state()!.pauseState).toBe("paused")     // same tick: no waiting for the AI
  answer(); await wait(500)
  expect(r.clicks).toEqual(["#a"])
  B.setCurrentAuthorPaused(r.sid, false)
  expect((await r.finished()).status).toBe("crystallized"); expect(r.clicks).toEqual(["#a", "#b"])
}, 30_000)

test("pause during a click: 'pausing' until that click is done, then paused; nothing after it runs", async () => {
  const r = await startRun("proj_pause_mid", () => {}, {}, 700)
  await until("1st click under way", () => r.clicks.length === 1)
  B.setCurrentAuthorPaused(r.sid, true)
  expect(r.state()!.pauseState).toBe("pausing")
  await until("paused", () => r.state()?.pauseState === "paused", 2000)
  await wait(500); expect(r.clicks).toEqual(["#a"])
  B.setCurrentAuthorPaused(r.sid, false)
  expect((await r.finished()).status).toBe("crystallized")
}, 30_000)

test("a run paused during its final check does not finish until Continue", async () => {
  let sid = ""
  const r = await startRun("proj_pause_end", (_n, s) => { sid = s }, { verifier: async () => { B.setCurrentAuthorPaused(sid, true); return { achieved: true, reason: "", costUsd: 0 } } })
  await until("paused", () => r.state()?.pauseState === "paused")
  await wait(500); expect((await r.row()).status).toBe("running")
  B.setCurrentAuthorPaused(r.sid, false)
  expect((await r.finished()).status).toBe("crystallized")
}, 30_000)

test("paused time does not use up the run's time limit", async () => {
  const r = await startRun("proj_pause2", (n, sid) => { if (n === 2) B.setCurrentAuthorPaused(sid, true) }, { driveDeadlineMs: 1500 })
  await until("paused", () => r.state()?.pauseState === "paused")
  await wait(2500)
  B.setCurrentAuthorPaused(r.sid, false)
  expect((await r.finished()).status).toBe("crystallized")
}, 30_000)

test("the watchdog does not end a paused run", async () => {
  const r = await startRun("proj_pause3", (n, sid) => { if (n === 2) B.setCurrentAuthorPaused(sid, true) }, { watchdog: { tickMs: 50, abortMs: 500 } })
  await until("paused", () => r.state()?.pauseState === "paused")
  await wait(1500)
  B.setCurrentAuthorPaused(r.sid, false)
  expect((await r.finished()).status).toBe("crystallized")
}, 30_000)

test("cancel ends a paused run at once, without performing the held action", async () => {
  const r = await startRun("proj_pause4", (n, sid) => { if (n === 2) B.setCurrentAuthorPaused(sid, true) })
  await until("paused", () => r.state()?.pauseState === "paused")
  B.cancelCurrentAuthor(r.sid)
  const end = await r.finished()
  expect(end.status).toBe("failed"); expect(end.stallReason).toBe("cancelled by user"); expect(r.clicks).toEqual(["#a"])
}, 30_000)

test("a pause past its limit frees the browser and leaves the run resumable from its checkpoint", async () => {
  const r = await startRun("proj_pause5", (n, sid) => { if (n === 2) B.setCurrentAuthorPaused(sid, true) }, { pauseMaxMs: 400 })
  const end = await r.finished()
  expect(end.status).toBe("stalled"); expect(end.stallReason).toMatch(/^paused for more than/)
  expect(r.closed()).toBeGreaterThan(0); expect(r.clicks).toEqual(["#a"])
  expect(A.resumeEligibilityError(end)).toBeNull()
}, 30_000)

test("only the session being driven can be paused, and a new run never starts paused", async () => {
  expect(B.setCurrentAuthorPaused("auth_other", true)).toBe(false)
  const r = await startRun("proj_pause6", () => {})
  expect(B.setCurrentAuthorPaused("auth_other", true)).toBe(false)
  expect((await r.finished()).status).toBe("crystallized")
}, 30_000)

test("the replay video leaves the paused time out", async () => {
  const at: number[] = []; let frame: (d: string) => void = () => {}
  const rec = createAuthoringRecording({ enabled: true, newRecorder: () => ({ addFrame: (_d, now) => { at.push(now!) }, frameCount: 1 }), startScreencast: async (_p, cb) => { frame = cb; return async () => {} } })
  await rec.start({}); frame("a")
  rec.setPaused(true); frame("held"); await wait(500); rec.setPaused(false)
  frame("b")
  expect(at.length).toBe(3); expect(at[2] - at[0]).toBeLessThan(200)   // a, the newest picture from the pause, b
})

// ── The popup ──────────────────────────────────────────────────────────────────────────────────────────────────
const src = readFileSync(join(import.meta.dir, "../public/vendor/autosim-projects.js"), "utf8")
const fn = (name: string) => {
  const i = src.indexOf("function " + name + "("), open = src.indexOf("{", i); expect(i).toBeGreaterThan(-1)
  for (let j = open, d = 0; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) return (src.slice(i - 6, i) === "async " ? "async " : "") + src.slice(i, j + 1) }
  throw new Error("unbalanced " + name)
}

test("popup: Pause / Continue sits right before Cancel run", () => {
  const h = fn("wizRunHtml")
  expect(h.indexOf('id="mwRunPause"')).toBeGreaterThan(-1)
  expect(h.indexOf('id="mwRunPause"')).toBeLessThan(h.indexOf('id="mwRunCancel"'))
})

test("popup: the run clock stands still while paused and skips the paused time afterwards", () => {
  const { runApplyPause, runNow } = new Function(`${fn("runApplyPause")};${fn("runNow")};return { runApplyPause, runNow }`)()
  const real = Date.now; let t = 1_000_000; Date.now = () => t
  try {
    const r: any = {}
    runApplyPause(r, { id: "s1", status: "running", pauseState: "paused", pausedMs: 0 }); const at = runNow(r)
    t += 5000; expect(runNow(r)).toBe(at)
    runApplyPause(r, { id: "s1", status: "running", pauseState: "paused", pausedMs: 5000 }); expect(runNow(r)).toBe(at)
    runApplyPause(r, { id: "s1", status: "running", pauseState: null, pausedMs: 5000 }); t += 1000; expect(runNow(r)).toBe(at + 1000)
    runApplyPause(r, { id: "s2", status: "running", pauseState: null, pausedMs: 0 }); expect(runNow(r)).toBe(at + 1000)   // resumed from a checkpoint: no jump
  } finally { Date.now = real }
})

test("popup: the button pauses, then continues, and a failed request restores it", async () => {
  const calls: string[] = [], toasts: string[] = []; let fail = false
  const api = async (_m: string, p: string) => { calls.push(p); if (fail) throw Object.assign(new Error("offline"), { network: true }); return { pauseState: p.endsWith("/pause") ? "paused" : null, pausedMs: 0 } }
  const toggle = new Function("api", "toast", `${fn("runApplyPause")};${fn("runTogglePause")};return runTogglePause`)(api, (m: string) => toasts.push(m))
  const r: any = { status: "running" }, seen: string[] = []
  await toggle(r, {}, "s 1", () => seen.push(r.pause)); expect(seen).toEqual(["pausing", "paused"])
  fail = true; await toggle(r, {}, "s 1", () => {}); expect(r.pause).toBe("paused"); expect(toasts.length).toBe(1)
  fail = false; await toggle(r, {}, "s 1", () => {}); expect(r.pause).toBe("")
  expect(r.pauseAt).toBeGreaterThan(0)
  expect(calls).toEqual(["/api/trails/author/s%201/pause", "/api/trails/author/s%201/continue", "/api/trails/author/s%201/continue"])
})
