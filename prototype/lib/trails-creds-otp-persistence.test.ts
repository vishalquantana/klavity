// Demo OTP configuration (Option A): the resolved security code is used at FILL time only. It must never be persisted in recorded steps,
// checkpoints, the step log (steps_json / onStep) or the saved trail - those keep the `{{cred:...:otp}}` placeholder - and never written
// to the console / logs. Runs the real authorTrail against a stub page; the code is a made-up value used only inside this file.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { BrowserPage, BrowserHandle } from "./trails-browser-page"
import type { AuthorModel } from "./trails-author-model"

const file = join(tmpdir(), `klav-otp-persist-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("otp-persistence-test-32-byte-secr").toString("base64")
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const { authorTrail } = await import("./trails-author")
const { listTrailSteps } = await import("./trails")

const SECRET = "731905"
const PLACEHOLDER = "{{cred:px4:otp}}"
const URL0 = "https://example.com/login"
const DOM = `<html><body><form><input type="text" id="code" aria-label="Security code" data-kref="e1"/><button type="submit" id="go" data-kref="e2">Verify</button></form></body></html>`

function stubPage() {
  const fills: string[] = []
  const noop = async () => {}
  const page: any = {
    url: () => URL0, goto: noop, screenshotJpeg: async () => "", krefSnapshot: async () => DOM,
    count: async (s: string) => (s === "#code" || s === "#go" ? 1 : 0),
    fingerprint: async (s: string) => ({ domPath: s, inputType: "text", accessibleName: s === "#code" ? "Security code" : "Verify", text: "", id: s.slice(1) }),
    stableSelector: async (s: string) => s,
    fill: async (_s: string, v: string) => { fills.push(v) },
    fieldValue: async () => null,
    click: noop, selectOption: noop, hover: noop, keyPress: noop, clearField: noop, assertVisible: noop, assertTextEquals: noop, assertTextContains: noop,
    assertUrlMatches: noop, assertElementCount: noop, waitMs: noop, settleNetwork: noop, interceptNetwork: noop, guardNavigations: noop,
  }
  return { page: page as BrowserPage, fills }
}

test("the resolved OTP reaches only the browser fill; steps, checkpoints, step log, saved trail and console keep the placeholder", async () => {
  const { page, fills } = stubPage()
  const handle: BrowserHandle = { newPage: async () => page, close: async () => {}, kind: "local" }
  let n = 0
  const model: AuthorModel = async () => ({
    action: (n++ === 0
      ? { op: "type", selector: "#code", value: PLACEHOLDER, url: null, checkpoint: null, rationale: "enter the security code" }
      : { op: "done", selector: null, value: null, url: null, checkpoint: null, rationale: "done" }) as any,
    costUsd: 0,
  })

  const checkpoints: unknown[] = []; const stepLogs: unknown[] = []
  const logged: string[] = []
  const orig = { log: console.log, warn: console.warn, error: console.error, info: console.info }
  for (const k of ["log", "warn", "error", "info"] as const) (console as any)[k] = (...a: unknown[]) => { logged.push(a.map((x) => { try { return typeof x === "string" ? x : JSON.stringify(x) } catch { return String(x) } }).join(" ")) }
  let out: any
  try {
    out = await authorTrail("proj_otp_persist", { name: "otp persist", objective: "enter the security code", baseUrl: URL0 }, {
      model, verifier: async () => ({ achieved: true, reason: "", costUsd: 0 }), browserFactory: async () => handle, shotUploader: async () => ({ key: "test" }),
      credResolver: async (_p: string, v: string) => v.replaceAll(PLACEHOLDER, SECRET),
      onCheckpoint: (cp: unknown) => { checkpoints.push(JSON.parse(JSON.stringify(cp))) }, onStep: (l: unknown) => { stepLogs.push(JSON.parse(JSON.stringify(l))) },
      sleepMs: () => Promise.resolve(), verificationVision: false as const, headless: true,
    } as any)
  } finally { Object.assign(console, orig) }

  expect(fills).toContain(SECRET)                                    // the browser really received the resolved code (the test is meaningful)
  const persisted = JSON.stringify({ steps: out.steps, checkpoints, stepLogs })
  expect(persisted).not.toContain(SECRET)
  expect(persisted).toContain(PLACEHOLDER)                           // what IS stored is the placeholder
  if (out.trailId) {
    const trailSteps = JSON.stringify(await listTrailSteps("proj_otp_persist", out.trailId))
    expect(trailSteps).not.toContain(SECRET)
    expect(trailSteps).toContain(PLACEHOLDER)
  }
  expect(logged.join("\n")).not.toContain(SECRET)
}, 60_000)
