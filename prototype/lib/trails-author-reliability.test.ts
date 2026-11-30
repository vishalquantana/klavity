// Authoring-loop regression tests for the PX4 session auth_ad118728 findings: cross-origin navigation, repeated clicks, secrets in persisted
// steps, and accurate executed/skipped/failed step recording. Hermetic: fake browser page, temp DB, no network, no real browser.
import { test, expect, beforeAll, afterEach } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { AuthorModel } from "./trails-author-model"

const file = join(tmpdir(), `klav-author-reliab-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.alloc(32, "k").toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { authorTrail, stepOutcomeOf } = await import("./trails-author")
const T = await import("./trails")
const { createTestAccount } = await import("./test-accounts")

beforeAll(async () => {
  const db = reconnectDb("file:" + file)
  await applySchema(db)
  await migrateV2(db)
})
afterEach(() => { delete process.env.AUTOSIM_TRUSTED_ORIGINS })

const BASE = "http://px4mvp.local/app/login"

type Op = { op: string; selector?: string | null; value?: string | null; url?: string | null; rationale?: string }
const script = (ops: Op[]): AuthorModel => {
  let n = 0
  return async () => {
    const o = ops[n++]
    return o
      ? { action: { op: o.op as any, selector: o.selector ?? null, value: o.value ?? null, url: o.url ?? null, checkpoint: null, rationale: o.rationale ?? "step " + n }, costUsd: 0 }
      : { action: { op: "done", selector: null, value: null, url: null, checkpoint: null, rationale: "done" }, costUsd: 0 }
  }
}

/** A fake page with a mutable DOM. `onClick(selector, st)` may change the DOM/URL like a real page would. */
function fakePage(o: { dom?: string; onClick?: (s: string, st: { dom: string; url: string }) => void; fields?: Record<string, any>; checked?: Record<string, boolean> } = {}) {
  const st = { dom: o.dom ?? `<html><body><button data-kref="e1" id="sel">Select</button></body></html>`, url: BASE }
  const clickLog: string[] = [], gotoLog: string[] = [], fills: Array<{ selector: string; value: string }> = []
  const checked = { ...(o.checked ?? {}) }
  const known = new Set<string>(["#sel", "#other", "#cb", ...Object.keys(o.fields ?? {})])
  const page: any = {
    url: () => st.url,
    goto: async (u: string) => { gotoLog.push(u); st.url = u },
    screenshotJpeg: async () => "",
    krefSnapshot: async () => st.dom,
    count: async (s: string) => (known.has(s) ? 1 : 0),
    fingerprint: async (s: string) => (o.fields?.[s] ?? (s === "#cb" ? { domPath: "td>input", inputType: "checkbox", accessibleName: "" } : { domPath: s, accessibleName: s.replace("#", ""), inputType: null })),
    stableSelector: async (s: string) => s,
    isChecked: async (s: string) => (s in checked ? checked[s] : null),
    click: async (s: string) => { clickLog.push(s); if (s in checked) checked[s] = !checked[s]; o.onClick?.(s, st) },
    fill: async (s: string, v: string) => { fills.push({ selector: s, value: v }) },
    selectOption: async () => {}, hover: async () => {}, keyPress: async () => {}, clearField: async () => {},
    assertVisible: async () => {}, assertTextEquals: async () => {}, assertTextContains: async () => {}, assertUrlMatches: async () => {}, assertElementCount: async () => {},
    waitMs: async () => {}, settleNetwork: async () => {}, interceptNetwork: async () => {}, guardNavigations: async () => {}, mockNetwork: async () => {},
  }
  const handle: any = { kind: "local", newPage: async () => page, close: async () => {} }
  return { page, handle, st, clickLog, gotoLog, fills, checked }
}

let seq = 0
async function run(tag: string, ops: Op[], fp: ReturnType<typeof fakePage>, extra: Record<string, unknown> = {}, req: Record<string, unknown> = {}) {
  const projectId = `proj_rel_${tag}_${seq++}`
  const out = await authorTrail(projectId, { name: tag, objective: "Do the thing once.", baseUrl: BASE, ...req }, {
    model: script(ops), browserFactory: async () => fp.handle, shotUploader: async () => ({ key: "k" }), sleepMs: () => Promise.resolve(),
    verifier: async () => ({ achieved: true, reason: "ok", costUsd: 0 }), verificationVision: false as const, headless: true,
    verificationWalk: async () => ({ runId: "walk_x", verdict: "green", llmCalls: 0, steps: [], healedCount: 0, reasons: [] }) as any,
    ...extra,
  })
  return { out, projectId }
}

// ── 1. cross-origin navigation ────────────────────────────────────────────────────────────────────────────────────────────────────
test("(A1) a navigation to another site is refused: never opened, the step is recorded as failed with a clear reason", async () => {
  const fp = fakePage()
  const { out } = await run("a1", [{ op: "navigate", url: "https://qa2.px4app.com/index.php/Projects/project_pending_actions/789" }], fp)
  expect(fp.gotoLog.some((u) => u.includes("qa2.px4app.com"))).toBe(false)
  const nav = out.steps[0]
  expect(nav.op).toBe("navigate")
  expect(nav.ok).toBe(false)
  expect(stepOutcomeOf(nav)).toBe("failed")
  expect(nav.error).toContain("navigation blocked")
  expect(nav.error).toContain("https://qa2.px4app.com")
})

test("(A2) a navigation inside the application (same origin, absolute or relative) is performed", async () => {
  const fp = fakePage()
  const { out } = await run("a2", [{ op: "navigate", url: "http://px4mvp.local/index.php/Projects/projects_list" }], fp)
  expect(fp.gotoLog).toContain("http://px4mvp.local/index.php/Projects/projects_list")
  expect(out.steps[0].ok).toBe(true)
  expect(stepOutcomeOf(out.steps[0])).toBe("executed")
})

test("(A3) an explicitly trusted origin is allowed (option and AUTOSIM_TRUSTED_ORIGINS); a different third site is still refused", async () => {
  const fp1 = fakePage()
  await run("a3a", [{ op: "navigate", url: "https://sso.example.com/start" }], fp1, { trustedOrigins: ["https://sso.example.com"] })
  expect(fp1.gotoLog).toContain("https://sso.example.com/start")

  process.env.AUTOSIM_TRUSTED_ORIGINS = "https://idp.example.org"
  const fp2 = fakePage()
  await run("a3b", [{ op: "navigate", url: "https://idp.example.org/auth" }], fp2)
  expect(fp2.gotoLog).toContain("https://idp.example.org/auth")

  const fp3 = fakePage()
  const { out } = await run("a3c", [{ op: "navigate", url: "https://elsewhere.example.net/" }], fp3, { trustedOrigins: ["https://sso.example.com"] })
  expect(fp3.gotoLog.some((u) => u.includes("elsewhere"))).toBe(false)
  expect(out.steps[0].error).toContain("navigation blocked")
})

// ── 2. repeated clicks ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("(B1) the same control clicked again while the page has not changed is NOT clicked again; it is recorded as skipped", async () => {
  const fp = fakePage()
  const { out } = await run("b1", [{ op: "click", selector: "#sel" }, { op: "click", selector: "#sel" }], fp)
  expect(fp.clickLog).toEqual(["#sel"])
  expect(out.steps[0]).toMatchObject({ ok: true, outcome: "executed" })
  expect(out.steps[1]).toMatchObject({ ok: false, outcome: "skipped" })
  expect(out.steps[1].skipNote).toContain("do NOT click it again")
})

test("(B2) the same control is a distinct action once the page state has changed (e.g. a reloaded list): it runs", async () => {
  let n = 0
  const fp = fakePage({ onClick: (_s, st) => { n++; st.dom = `<html><body><button data-kref="e1" id="sel">Select</button><p>row ${n}</p></body></html>` } })
  await run("b2", [{ op: "click", selector: "#sel" }, { op: "click", selector: "#sel" }], fp)
  expect(fp.clickLog).toEqual(["#sel", "#sel"])
})

test("(B3) a different control on the same unchanged page is a distinct action", async () => {
  const fp = fakePage({ dom: `<html><body><button data-kref="e1" id="sel">A</button><button data-kref="e2" id="other">B</button></body></html>` })
  await run("b3", [{ op: "click", selector: "#sel" }, { op: "click", selector: "#other" }], fp)
  expect(fp.clickLog).toEqual(["#sel", "#other"])
})

test("(B4) an objective for several records is not restricted by the repeated-click guard", async () => {
  const fp = fakePage()
  await run("b4", [{ op: "click", selector: "#sel" }, { op: "click", selector: "#sel" }], fp, {}, { objective: "Complete the first two actions: select the first two rows one after another." })
  expect(fp.clickLog).toEqual(["#sel", "#sel"])
})

test("(B5) a click that FAILED is not remembered as done: the retry is performed (no blind retry, but no wrongful block either)", async () => {
  let attempts = 0
  const fp = fakePage({ onClick: () => { attempts++; if (attempts === 1) throw new Error("click failed: element is not interactable") } })
  await run("b5", [{ op: "click", selector: "#sel" }, { op: "click", selector: "#sel" }], fp)
  expect(attempts).toBe(2)
})

// ── 4. secret redaction ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const CODE = "482913"
const PW = "S3cretPass!9"
const loginFields = {
  "#email": { domPath: "form>input:nth-of-type(1)", inputType: "email", accessibleName: "Email" },
  "#password": { domPath: "form>input:nth-of-type(2)", inputType: "password", accessibleName: "Password" },
  "#VerificationCode": { domPath: "form>input:nth-of-type(3)", inputType: "text", accessibleName: "Verification code" },
}
const loginOps: Op[] = [
  { op: "type", selector: "#email", value: "tester@example.com", rationale: "email" },
  { op: "type", selector: "#password", value: PW, rationale: "password" },
  { op: "type", selector: "#VerificationCode", value: CODE, rationale: `the page asks for the security code, entering ${CODE}` },
]

test("(D1) a literal password and security code are typed into the browser but never stored: steps, saved Trail and recorded intent carry only markers", async () => {
  const fp = fakePage({ fields: loginFields })
  const { out, projectId } = await run("d1", loginOps, fp, {}, { objective: `Sign in as tester@example.com with password ${PW}. Security code: ${CODE}.` })
  // the browser received the real values
  expect(fp.fills.find((f) => f.selector === "#password")?.value).toBe(PW)
  expect(fp.fills.find((f) => f.selector === "#VerificationCode")?.value).toBe(CODE)
  // the stored log does not
  const logJson = JSON.stringify(out.steps)
  expect(logJson).not.toContain(PW)
  expect(logJson).not.toContain(CODE)
  expect(out.steps[0].value).toBe("tester@example.com")            // a non-secret field is stored as typed
  expect(out.steps[1].value).toBe("{{redacted:password}}")
  expect(out.steps[2].value).toBe("{{redacted:otp}}")
  // the saved Trail does not
  expect(out.trailId).toBeTruthy()
  const steps = await T.listTrailSteps(projectId, out.trailId!)
  const trailJson = JSON.stringify(steps)
  expect(trailJson).not.toContain(PW)
  expect(trailJson).not.toContain(CODE)
  expect(steps.map((s: any) => s.actionValue).filter(Boolean)).toContain("{{redacted:otp}}")
  // the recorded intent does not
  const trail = await T.getTrail(projectId, out.trailId!)
  expect(JSON.stringify(trail)).not.toContain(CODE)
  expect(JSON.stringify(trail)).not.toContain(PW)
})

test("(D2) credential placeholders are preserved exactly, and the resolved secret never appears in the stored steps", async () => {
  const fp = fakePage({ fields: loginFields })
  const resolver = async (_p: string, raw: string) => (raw.includes("password") ? "Resolved-Pw-77" : raw.includes("email") ? "acct@example.com" : "123456")
  const { out } = await run("d2", [
    { op: "type", selector: "#email", value: "{{cred:default_user:email}}" },
    { op: "type", selector: "#password", value: "{{cred:default_user:password}}" },
  ], fp, { credResolver: resolver })
  expect(out.steps[0].value).toBe("{{cred:default_user:email}}")
  expect(out.steps[1].value).toBe("{{cred:default_user:password}}")
  expect(fp.fills.find((f) => f.selector === "#password")?.value).toBe("Resolved-Pw-77")
  expect(JSON.stringify(out.steps)).not.toContain("Resolved-Pw-77")
})

test("(D3) with a test account, a typed code is stored as that account's otp placeholder and a matching password as its password placeholder", async () => {
  const projectId = `proj_rel_d3_${seq++}`
  await createTestAccount(projectId, { name: "default_user", loginEmail: "tester@example.com", password: PW })
  const fp = fakePage({ fields: loginFields })
  const out = await authorTrail(projectId, { name: "d3", objective: "Sign in.", baseUrl: BASE, testAccountName: "default_user" }, {
    model: script(loginOps), browserFactory: async () => fp.handle, shotUploader: async () => ({ key: "k" }), sleepMs: () => Promise.resolve(),
    verifier: async () => ({ achieved: true, reason: "ok", costUsd: 0 }), verificationVision: false as const, headless: true,
    verificationWalk: async () => ({ runId: "walk_x", verdict: "green", llmCalls: 0, steps: [], healedCount: 0, reasons: [] }) as any,
  })
  expect(out.steps[1].value).toBe("{{cred:default_user:password}}")    // the typed password equals the account's password
  expect(out.steps[2].value).toBe("{{cred:default_user:otp}}")
  expect(JSON.stringify(out.steps)).not.toContain(PW)
  expect(JSON.stringify(out.steps)).not.toContain(CODE)
})

test("(D4) a password that is NOT the test account's password is never stored, not even as the account placeholder", async () => {
  const projectId = `proj_rel_d4_${seq++}`
  await createTestAccount(projectId, { name: "default_user", loginEmail: "tester@example.com", password: "the-real-one" })
  const fp = fakePage({ fields: loginFields })
  const out = await authorTrail(projectId, { name: "d4", objective: "Sign in.", baseUrl: BASE, testAccountName: "default_user" }, {
    model: script([{ op: "type", selector: "#password", value: "a-different-password" }]), browserFactory: async () => fp.handle, shotUploader: async () => ({ key: "k" }),
    sleepMs: () => Promise.resolve(), verifier: async () => ({ achieved: true, reason: "ok", costUsd: 0 }), verificationVision: false as const, headless: true,
    verificationWalk: async () => ({ runId: "walk_x", verdict: "green", llmCalls: 0, steps: [], healedCount: 0, reasons: [] }) as any,
  })
  expect(out.steps[0].value).toBe("{{redacted:password}}")
  expect(JSON.stringify(out.steps)).not.toContain("a-different-password")
})

// ── 5. step outcomes ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("(E1) every stored step has an outcome; a skipped checkbox click is NOT stored as a successful execution", async () => {
  const fp = fakePage({ dom: `<html><body><input type="checkbox" data-kref="e1" id="cb"/></body></html>`, checked: { "#cb": false } })
  const { out } = await run("e1", [{ op: "click", selector: "#cb" }, { op: "click", selector: "#cb" }], fp)
  expect(fp.clickLog).toEqual(["#cb"])                       // clicked once; stays selected
  expect(fp.checked["#cb"]).toBe(true)
  expect(out.steps.map((s) => s.outcome)).toEqual(["executed", "skipped"])
  expect(out.steps[1].ok).toBe(false)
  expect(out.steps.every((s) => s.outcome)).toBe(true)
})

test("(E2) a failed step is stored as failed", async () => {
  const fp = fakePage({ onClick: () => { throw new Error("boom") } })
  const { out } = await run("e2", [{ op: "click", selector: "#sel" }], fp)
  expect(out.steps[0]).toMatchObject({ ok: false, outcome: "failed" })
})

test("(E3) stepOutcomeOf reads old sessions that have no outcome field: ok -> executed, not ok -> failed", () => {
  expect(stepOutcomeOf({ ok: true })).toBe("executed")
  expect(stepOutcomeOf({ ok: false })).toBe("failed")
  expect(stepOutcomeOf({ ok: false, outcome: "skipped" })).toBe("skipped")
})

test("(E4) a skipped step is not recorded in the saved Trail (only what really ran is replayed)", async () => {
  const fp = fakePage({ dom: `<html><body><input type="checkbox" data-kref="e1" id="cb"/></body></html>`, checked: { "#cb": false } })
  const { out, projectId } = await run("e4", [{ op: "click", selector: "#cb" }, { op: "click", selector: "#cb" }], fp)
  const steps = await T.listTrailSteps(projectId, out.trailId!)
  expect(steps.filter((s: any) => s.action === "click").length).toBe(1)
})

// ── Stronger outcome checkpoints ────────────────────────────────────────────────────────────────────────────────────────────
test("(F1) an assert that carries expected text is verified as text and recorded as a textContains checkpoint; a plain assert stays a visibility checkpoint", async () => {
  const checks: string[] = []
  const fp = fakePage()
  ;(fp.page as any).count = async () => 1
  ;(fp.page as any).assertTextContains = async (sel: string, text: string) => { checks.push(`${sel}=${text}`) }
  const { out, projectId } = await run("f1", [
    { op: "assert", selector: "#status-A-1", value: "Completed", checkpoint: "A-1 shows Completed" },
    { op: "assert", selector: "#heading", checkpoint: "page is shown" },
  ], fp)
  expect(checks).toEqual(["#status-A-1=Completed"])           // verified for real on the page at authoring time
  const steps = await T.listTrailSteps(projectId, out.trailId!)
  const asserts = steps.filter((s) => s.action === "assert")
  expect(asserts[0].checkpoint).toMatchObject({ kind: "textContains", value: "Completed" })
  expect(asserts[1].checkpoint?.kind ?? "visible").toBe("visible")
  expect(asserts[1].checkpoint?.value).toBeUndefined()
})

test("(F2) an authoring-time text assert that does not hold fails the step (nothing is recorded as an outcome that was not seen)", async () => {
  const fp = fakePage()
  ;(fp.page as any).count = async () => 1
  ;(fp.page as any).assertTextContains = async () => { throw new Error("text not found") }
  const { out } = await run("f2", [{ op: "assert", selector: "#status-A-1", value: "Completed" }], fp)
  expect(out.steps[0]).toMatchObject({ ok: false, outcome: "failed" })
})
