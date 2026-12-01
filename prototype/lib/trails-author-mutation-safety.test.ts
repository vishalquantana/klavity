// F1 (mutation safety, authoring): ONE intended business action must produce ONE executed mutation click and ONE recorded step.
//
// Reproduction (acceptance run, local stateful fixture): the model clicked the checkbox, clicked COMPLETE (the page changed), then
// asserted twice (read-only: the page does not change). Two consecutive no-change iterations tripped the no-op stagnation guard,
// whose auto-advance clicked "the most likely submit control" - `button[type="submit"]`, i.e. COMPLETE again - and pushed that click
// into the saved trail. The fixture counted two COMPLETE requests; every replay then repeated the duplicate.
//
// No browser, no network, temp DB. Mutations are counted on every click that reaches the COMPLETE control, successful or not.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { BrowserHandle } from "./trails-browser-page"
import type { AuthorModel } from "./trails-author-model"

const file = join(tmpdir(), `klav-author-mutsafe-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-mutsafe-test-32bytesecr").toString("base64")
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const { authorTrail } = await import("./trails-author")
const { listTrailSteps } = await import("./trails")

/** Stateful stub of test-fixtures/serve-pending-actions.mjs: tick A-1, press COMPLETE (a type=submit button) -> A-1 moves to Completed. */
function makeFixturePage() {
  const st = { checked: false, completed: false, completeClicks: 0, applied: 0, noop: 0 }
  const clickLog: string[] = []
  const dom = () => `<html><body><h1>Pending Actions</h1><form>
    ${st.completed ? "" : `<input type="checkbox" id="c-A-1" aria-label="Select action A-1" ${st.checked ? "checked" : ""}/> A-1 Review onboarding checklist Pending`}
    <button type="submit" id="complete">COMPLETE</button></form>
    <h2>Completed Actions</h2><p>${st.completed ? "A-1 Review onboarding checklist Completed" : "None yet"}</p>
    <p id="summary" role="status">Completed: ${st.completed ? 1 : 0} - Pending: ${st.completed ? 2 : 3}</p></body></html>`
  const isComplete = (s: string) => s === "#complete" || s === 'button[type="submit"]' || s === "form button:not([type=\"button\"])"
  const page: any = {
    url: () => "http://localhost:4400/",
    goto: async () => {}, screenshotJpeg: async () => "",
    krefSnapshot: async () => dom().replace(/<input /g, '<input data-kref="e1" ').replace(/<button /g, '<button data-kref="e2" '),
    count: async (sel: string) => (["#c-A-1", "#complete", 'button[type="submit"]', "#summary"].includes(sel) ? 1 : 0),
    fingerprint: async (sel: string) => isComplete(sel)
      ? { domPath: "form>button", accessibleName: "COMPLETE", text: "COMPLETE", innerText: "COMPLETE", tagName: "BUTTON", inputType: "submit", id: "complete", isInteractive: true }
      : sel === "#c-A-1"
        ? { domPath: "tbody>tr>td>input", accessibleName: "Select action A-1", tagName: "INPUT", inputType: "checkbox", id: "c-A-1", isInteractive: true }
        : { domPath: "p", accessibleName: "Completed: 0 - Pending: 3", tagName: "P", isInteractive: false },
    stableSelector: async (sel: string) => sel.replace(/\[data-kref="e\d+"\]/g, ""),
    isChecked: async () => st.checked,
    click: async (sel: string) => {
      clickLog.push(sel)
      if (sel === "#c-A-1") { st.checked = !st.checked; return }
      if (isComplete(sel)) {
        st.completeClicks++                                  // every request counts, applied or not
        if (st.checked && !st.completed) { st.completed = true; st.applied++ } else st.noop++
      }
    },
    fill: async () => {}, selectOption: async () => {}, hover: async () => {}, keyPress: async () => {}, clearField: async () => {},
    assertVisible: async () => {}, assertTextEquals: async () => {}, assertTextContains: async () => {}, assertUrlMatches: async () => {}, assertElementCount: async () => {},
    waitMs: async () => {}, settleNetwork: async () => {}, interceptNetwork: async () => {}, guardNavigations: async () => {},
  }
  return { page, st, clickLog }
}

const act = (op: any, selector: string | null, value: string | null, rationale: string) => ({ action: { op, selector, value, url: null, checkpoint: op === "assert" ? "A-1 is completed" : null, rationale }, costUsd: 0 })

async function author(model: AuthorModel, objective: string) {
  const { page, st, clickLog } = makeFixturePage()
  const handle: BrowserHandle = { newPage: async () => page, close: async () => {}, kind: "local" }
  const out = await authorTrail("proj_mutsafe", { name: "Complete A-1", objective, baseUrl: "http://localhost:4400/" }, {
    model, verifier: async () => ({ achieved: true, reason: "", costUsd: 0 }),
    browserFactory: async () => handle, shotUploader: async () => ({ key: "t" }), sleepMs: () => Promise.resolve(), verificationVision: false as const, headless: true,
    verificationWalk: (async () => ({ runId: "walk_stub", verdict: "green", llmCalls: 0, steps: [], healedCount: 0, reasons: [] })) as any,
  })
  const saved = out.trailId ? await listTrailSteps("proj_mutsafe", out.trailId) : []
  return { out, st, clickLog, saved }
}

const OBJECTIVE = "Tick the checkbox for action A-1 in the Pending table. Click COMPLETE. Wait until A-1 shows in the Completed table."

test("F1: tick, COMPLETE, then two read-only asserts -> exactly ONE COMPLETE click and ONE recorded COMPLETE step", async () => {
  let n = 0
  const model: AuthorModel = async () => {
    n++
    if (n === 1) return act("click", "#c-A-1", null, "tick A-1")
    if (n === 2) return act("click", "#complete", null, "press COMPLETE")
    if (n <= 4) return act("assert", "#summary", "Completed: 1 - Pending: 2", "A-1 now shows in Completed")
    return act("done", null, null, "objective achieved")
  }
  const { out, st, clickLog, saved } = await author(model, OBJECTIVE)
  expect({ status: out.status, why: out.stallReason }).toEqual({ status: "crystallized", why: null })
  // The mutation: counted per request, not only per success.
  expect(st.completeClicks).toBe(1)
  expect(st.applied).toBe(1)
  expect(st.noop).toBe(0)
  expect(clickLog.filter((s) => s === "#complete" || s === 'button[type="submit"]').length).toBe(1)
  // The saved trail records the COMPLETE click once.
  const completeSteps = saved.filter((s: any) => s.action === "click" && /complete/i.test(String(s.target?.accessibleName ?? s.target?.text ?? "")))
  expect(completeSteps.length).toBe(1)
})

test("F1 (control): the stagnation auto-advance still submits a plain, non-commit form (no regression of the login recovery)", async () => {
  // A 'Continue' submit is NOT a commit verb, so the guard may still auto-advance it when the model fixates (existing behaviour).
  const clicks: string[] = []
  const page: any = {
    url: () => "https://example.com/login", goto: async () => {}, screenshotJpeg: async () => "",
    krefSnapshot: async () => `<html><body><form><input type="email" aria-label="Email" data-kref="e1" value="a@b.c"/><button data-kref="e2" type="submit">Continue</button></form></body></html>`,
    count: async (sel: string) => (sel === 'button[type="submit"]' ? 1 : 0),
    fingerprint: async (sel: string) => ({ domPath: sel, accessibleName: sel.includes("submit") ? "Continue" : "Email", innerText: sel.includes("submit") ? "Continue" : "", tagName: sel.includes("submit") ? "BUTTON" : "INPUT", inputType: null, isInteractive: true }),
    stableSelector: async (s: string) => s, click: async (s: string) => { clicks.push(s) }, fill: async () => {},
    selectOption: async () => {}, hover: async () => {}, keyPress: async () => {}, clearField: async () => {},
    assertVisible: async () => {}, assertTextEquals: async () => {}, assertTextContains: async () => {}, assertUrlMatches: async () => {}, assertElementCount: async () => {},
    waitMs: async () => {}, settleNetwork: async () => {}, interceptNetwork: async () => {}, guardNavigations: async () => {},
  }
  const handle: BrowserHandle = { newPage: async () => page, close: async () => {}, kind: "local" }
  let n = 0
  const model: AuthorModel = async () => { n++; return n <= 3 ? act("type", 'input[aria-label="Email"]', "a@b.c", "email") : act("done", null, null, "done") }
  await authorTrail("proj_mutsafe", { name: "Login", objective: "submit the login form", baseUrl: "https://example.com/login" }, {
    model, verifier: async () => ({ achieved: true, reason: "", costUsd: 0 }), browserFactory: async () => handle, shotUploader: async () => ({ key: "t" }),
    sleepMs: () => Promise.resolve(), verificationVision: false as const, headless: true,
    verificationWalk: (async () => ({ runId: "walk_stub", verdict: "green", llmCalls: 0, steps: [], healedCount: 0, reasons: [] })) as any,
  })
  expect(clicks).toContain('button[type="submit"]')
})
