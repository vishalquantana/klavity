// KD-3222: a stalled authoring run that left a partial draft also records the steps that ran (the last one marked failed) as a
// run, and saves the screencast as that run's replay video. No browser, no network: fake page + fake recording seams.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { BrowserPage, BrowserHandle } from "./trails-browser-page"
import type { AuthorModel } from "./trails-author-model"

const file = join(tmpdir(), `klav-partial-run-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-partial-run-test-32byte!").toString("base64")
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const { authorTrail } = await import("./trails-author")

const DOM = `<html><body><form><input type="email" aria-label="Email" id="email"/><button type="submit" id="send">Send</button></form></body></html>`
function makePage(): BrowserPage {
  let url = "https://example.com/login"
  return {
    url: () => url, goto: async (u: string) => { url = u }, screenshotJpeg: async () => "",
    krefSnapshot: async () => DOM.replace(/<input /g, '<input data-kref="e1" ').replace(/<button /g, '<button data-kref="e2" '),
    count: async (sel: string) => (sel === 'button[type="submit"]' ? 1 : 0),
    fingerprint: async (sel: string) => ({ domPath: sel, ariaLabel: null, tagName: "BUTTON", innerText: "", inputType: null, dataTestId: null, id: null, classNames: [], isInteractive: true }),
    stableSelector: async (sel: string) => sel,
    click: async () => { url = "https://example.com/otp" },
    fill: async () => {}, selectOption: async () => {}, hover: async () => {}, keyPress: async () => {}, clearField: async () => {},
    assertVisible: async () => {}, assertTextEquals: async () => {}, assertTextContains: async () => {}, assertUrlMatches: async () => {}, assertElementCount: async () => {},
    waitMs: async () => {}, settleNetwork: async () => {}, interceptNetwork: async () => {}, guardNavigations: async () => {},
  } as any
}
const handle = (): BrowserHandle => ({ newPage: async () => makePage(), close: async () => {}, kind: "local" } as any)

const stallAfterClick = (clicks: number): AuthorModel => {
  let n = 0
  return async () => {
    n++
    if (n <= clicks) return { action: { op: "click", selector: 'button[type="submit"]', value: null, url: null, checkpoint: null, rationale: "send the form", }, costUsd: 0 }
    return { action: { op: "stall", selector: null, value: null, url: null, checkpoint: null, rationale: "Invalid verification code" }, costUsd: 0 }
  }
}

function seams(saved: any[], opts: { persistThrows?: boolean } = {}) {
  return {
    enabled: true,
    newRecorder: () => ({ frameCount: 3, addFrame: () => {} }),
    startScreencast: async () => async () => {},
    markPending: async () => {},
    persist: async (ctx: any) => { if (opts.persistThrows) throw new Error("s3 down"); saved.push(ctx) },
    warn: () => {},
  }
}
const base = { verifier: async () => ({ achieved: false, reason: "", costUsd: 0 }), browserFactory: async () => handle(), shotUploader: async () => ({ key: "shot-key" }), sleepMs: () => Promise.resolve(), verificationVision: false as const, headless: true }

test("stall after real steps: partial draft + a red run (last step failed) + the screencast saved against that run", async () => {
  const saved: any[] = []
  const out = await authorTrail("proj_pr1", { name: "Login", objective: "log in", baseUrl: "https://example.com/login" }, { ...base, model: stallAfterClick(1), recordingSeams: seams(saved) })
  expect(out.status).toBe("stalled")
  expect(out.trailId).not.toBeNull()
  const runs = (await db.execute({ sql: "SELECT id,status,summary_json FROM trail_runs WHERE trail_id=?", args: [out.trailId] })).rows
  expect(runs).toHaveLength(1)
  expect(runs[0].status).toBe("red")
  const summary = JSON.parse(String(runs[0].summary_json))
  expect(summary).toMatchObject({ recordedDuringAuthoring: true, partial: true })
  expect(String(summary.reasons[0]).length).toBeGreaterThan(0)
  const steps = (await db.execute({ sql: "SELECT verdict FROM run_steps WHERE run_id=? ORDER BY idx", args: [runs[0].id] })).rows.map((r: any) => r.verdict)
  expect(steps.length).toBeGreaterThanOrEqual(2)
  expect(steps.slice(0, -1).every((v: string) => v === "green")).toBe(true)
  expect(steps[steps.length - 1]).toBe("red")
  expect(saved).toHaveLength(1)
  expect(saved[0]).toMatchObject({ projectId: "proj_pr1", runId: runs[0].id, stepCount: steps.length })
  expect(saved[0].failedStep).toBe(steps.length - 1)
})

test("a recording failure never changes the stalled outcome (partial run is still recorded)", async () => {
  const out = await authorTrail("proj_pr2", { name: "Login", objective: "log in", baseUrl: "https://example.com/login" }, { ...base, model: stallAfterClick(1), recordingSeams: seams([], { persistThrows: true }) })
  expect(out.status).toBe("stalled")
  expect(out.trailId).not.toBeNull()
  expect((await db.execute({ sql: "SELECT COUNT(*) n FROM trail_runs WHERE trail_id=?", args: [out.trailId] })).rows[0].n).toBe(1)
})

test("stall with only the initial navigation creates no partial draft and no run", async () => {
  const saved: any[] = []
  const out = await authorTrail("proj_pr3", { name: "Login", objective: "log in", baseUrl: "https://example.com/login" }, { ...base, model: stallAfterClick(0), recordingSeams: seams(saved) })
  expect(out.status).toBe("stalled")
  expect(out.trailId).toBeNull()
  expect(saved).toHaveLength(0)
})
