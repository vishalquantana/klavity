// KD-3336: a recording stopped with "Stopped: Attempted to use detached Frame '<id>'. Please start a new run." Puppeteer (the Steel
// path) says this on every call once the tab or browser it was driving has been closed, so the same page never answers again.
// The run now opens the last page again and carries on. Hermetic: fake browser pages, temp DB, no network, no real browser.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-detached-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.alloc(32, "k").toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { authorTrail, isBrowserGoneError, isTransientSnapshotError } = await import("./trails-author")
const { listTrailSteps } = await import("./trails")
const { userFacingStallReason } = await import("./author-checkpoint")
const { createAuthoringRecording } = await import("./authoring-recording")

beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })

const DETACHED = "Attempted to use detached Frame 'B46244D2B96C4917E3562AF60389CA30'."
const BASE = "http://px4mvp.local/app/projects"
type World = { url: string; clicks: string[]; gotos: string[]; pages: number; browsers: number; loginOnNewBrowser?: boolean }

/** A page that can be killed: from then on every call fails the way Puppeteer's does, for good. */
function makePage(w: World, onClick: (sel: string, kill: () => void) => void, alwaysDead = false) {
  let dead = alwaysDead
  const live = <T>(f: (...a: any[]) => T) => async (...a: any[]) => { if (dead) throw new Error(DETACHED); return f(...a) }
  const names: Record<string, string> = { "#cb": "Agree", "#next": "Open tab", "#save": "Save" }
  return {
    url: () => w.url, goto: live((u: string) => { w.gotos.push(u); w.url = u }),
    screenshotJpeg: live(() => ""), krefSnapshot: live(() => `<html><body><button data-kref="e1">Page ${w.clicks.length}</button></body></html>`),
    count: live((s: string) => (names[s] ? 1 : 0)), fingerprint: live((s: string) => ({ domPath: s, accessibleName: names[s], inputType: null })),
    stableSelector: live((s: string) => s), isChecked: live(() => null),
    click: live((s: string) => { w.clicks.push(s); onClick(s, () => { dead = true }); if (dead && s === "#save") throw new Error(DETACHED) }),
    waitMs: async () => {}, settleNetwork: async () => {}, guardNavigations: async () => {},
  } as any
}
const model = (ops: string[], seen: string[][] = []) => { let n = 0; return async (i: any) => { seen.push([...i.history]); const s = ops[n++]
  return { action: { op: s ? "click" : "done", selector: s ?? null, value: null, url: null, checkpoint: null, rationale: "step" } as any, costUsd: 0 } } }

let seq = 0
async function drive(ops: string[], o: { kill?: string; sameBrowserWorks?: boolean; alwaysDead?: boolean; takenOver?: boolean; login?: boolean } = {}) {
  const w: World = { url: BASE, clicks: [], gotos: [], pages: 0, browsers: 0 }, seen: string[][] = [], P = `p_det_${seq++}`
  let killed = false
  const onClick = (s: string, kill: () => void) => { if (s === o.kill && (!killed || o.alwaysDead)) { killed = true; kill() } }
  const browserFactory = async () => {
    const mine = ++w.browsers
    return { kind: "steel:test", close: async () => {}, takenOver: () => !!o.takenOver, newPage: async () => {
      w.pages++
      const p = makePage(w, onClick, mine === 1 && killed && !o.sameBrowserWorks)
      if (o.login && mine > 1) p.goto = async (u: string) => { w.gotos.push(u); w.url = "http://px4mvp.local/app/login" }
      return p
    } } as any
  }
  const out = await authorTrail(P, { name: "t", objective: "Do it.", baseUrl: BASE }, {
    model: model(ops, seen), browserFactory, shotUploader: async () => ({ key: "k" }), sleepMs: async () => {}, headless: true,
    verifier: async () => ({ achieved: true, reason: "ok", costUsd: 0 }), verificationVision: false as const,
  })
  return { out, w, seen, P }
}

test("the tab closes mid-run: it is reopened in the same browser and every step completes", async () => {
  const { out, w, seen } = await drive(["#next", "#cb"], { kill: "#next", sameBrowserWorks: true })
  expect(out.status).toBe("crystallized")
  expect(w.clicks).toEqual(["#next", "#cb"])
  expect(w.browsers).toBe(1)
  expect(w.gotos).toEqual([BASE, BASE])
  expect(seen[1].at(-1)).toContain("the browser page had closed and was reloaded")
  expect(JSON.stringify(out.steps)).not.toContain("detached")
})

test("the whole browser is gone: a new one is opened and the run completes", async () => {
  const { out, w } = await drive(["#next", "#cb"], { kill: "#next" })
  expect(out.status).toBe("crystallized")
  expect(w.browsers).toBe(2)
  expect(w.clicks).toEqual(["#next", "#cb"])
})

test("unsaved changes on the page are lost with it, so the saved trail reloads the page at that point too", async () => {
  const { out, P } = await drive(["#cb", "#cb", "#next"], { kill: "#cb", sameBrowserWorks: true })
  expect(out.status).toBe("crystallized")
  expect((await listTrailSteps(P, out.trailId!)).map((s) => s.action)).toEqual(["navigate", "click", "navigate", "click", "click"])
})

test("the page dies while Save is being sent: it is never sent again, the run pauses with Resume", async () => {
  const { out, w } = await drive(["#next", "#save", "#save"], { kill: "#save", sameBrowserWorks: true })
  expect(w.clicks).toEqual(["#next", "#save"])
  expect(out.status).toBe("stalled")
  const checkpoint = { traj: [{ action: "click" }], history: [], stepIdx: 3, llmCalls: 4, costUsd: 0, lastUrl: BASE }
  expect(userFacingStallReason(out.stallReason, { status: out.status, checkpoint })).toBe("The browser closed unexpectedly while AutoSim was working. You can resume it.")
})

test("a browser that keeps dying is reopened twice, then paused", async () => {
  const { out, w } = await drive(["#next", "#next", "#next", "#next"], { kill: "#next", alwaysDead: true, sameBrowserWorks: true })
  expect(out.status).toBe("stalled")
  expect(w.pages).toBe(3)
})

test("another run owns the shared browser: it is not taken back", async () => {
  const { out, w } = await drive(["#next", "#cb"], { kill: "#next", takenOver: true })
  expect(out.status).toBe("stalled")
  expect([w.pages, w.browsers]).toEqual([1, 1])
})

test("the new browser lands on the login page: the run stops with a clear reason", async () => {
  const { out, w } = await drive(["#next", "#cb"], { kill: "#next", login: true })
  expect(out.status).toBe("stalled")
  expect(out.stallReason).toContain("asked to log in again")
  expect(w.clicks).toEqual(["#next"])
})

test("a detached frame means the browser is gone, not a page that is still loading", () => {
  for (const m of [DETACHED, "Navigating frame was detached", "Protocol error (Runtime.callFunctionOn): Target closed"]) {
    expect(isBrowserGoneError(m)).toBe(true)
    expect(isTransientSnapshotError(m)).toBe(false)
  }
  expect(isBrowserGoneError("Execution context was destroyed, most likely because of a navigation.")).toBe(false)
})

test("the video continues on the reopened page and is still stopped once", async () => {
  const frames: string[] = [], stops: number[] = []; let n = 0, send: (d: string) => void = () => {}
  const rec = createAuthoringRecording({ enabled: true, newRecorder: () => ({ addFrame: (d) => { frames.push(d) }, get frameCount() { return frames.length } }),
    startScreencast: async (_p, on) => { const id = ++n; send = on; return async () => { stops.push(id) } } })
  await rec.start({}); send("a"); await rec.reattach({}); send("b"); await rec.stop(); await rec.stop()
  expect(frames).toEqual(["a", "b"])
  expect(stops).toEqual([2])
})
