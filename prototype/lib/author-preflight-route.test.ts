import { test, expect, describe } from "bun:test"
import { runRoutePreflight, sanitizeClarifications } from "./author-preflight-route"

const deps = (names: string[]) => ({ listAccountNames: async () => names })
const LOGIN = "Log in and open Projects, select a project and complete the first pending action."

describe("shared route pre-flight (used by POST /api/trails/author and POST /api/v1/authored-runs)", () => {
  test("missing inputs -> not ok, questions are renderable controls with options from the project's saved accounts", async () => {
    const r = await runRoutePreflight({ objective: LOGIN }, deps(["qa-admin", "qa-viewer"]))
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.payload.needsClarification).toBe(true)
    const byKey = Object.fromEntries(r.payload.questions.map((q) => [q.key, q]))
    expect(byKey.credentials.type).toBe("select")
    expect(byKey.credentials.options!.map((o) => o.value)).toEqual(["qa-admin", "qa-viewer"])
    expect(byKey.target.type).toBe("text")
    expect(r.payload.error).toContain("More information is needed")
    expect(r.payload.plan.length).toBeGreaterThan(0)
  })

  test("no saved accounts: credentials question has no options and says to add one (never invents one)", async () => {
    const r = await runRoutePreflight({ objective: LOGIN }, deps([]))
    if (r.ok) throw new Error("expected clarification")
    const q = r.payload.questions.find((x) => x.key === "credentials")!
    expect(q.options).toEqual([])
    expect(q.why).toContain("add one")
  })

  test("answers: an existing account becomes the test account; other answers fold into the objective; ready", async () => {
    const r = await runRoutePreflight({ objective: LOGIN, clarifications: { credentials: "qa-admin", target: "Disposable Demo 7" } }, deps(["qa-admin"]))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.testAccount).toBe("qa-admin")
    expect(r.objective).toContain("Disposable Demo 7")
    expect(r.objective).not.toContain("qa-admin")     // account selection is a reference, not folded text
  })

  test("a credentials answer that is NOT an existing saved account is not accepted (no free-text/secret credentials)", async () => {
    for (const bad of ["hunter2", "password: abc12345", "123456"]) {
      const r = await runRoutePreflight({ objective: LOGIN, clarifications: { credentials: bad, target: "Demo 7" } }, deps(["qa-admin"]))
      expect(r.ok).toBe(false)
    }
  })

  test("a literal code/secret in ANY sensitive answer is refused and never reaches the objective", async () => {
    const obj = "Sign in with {{cred:qa:email}} / {{cred:qa:password}}, enter the verification code, and open Reports."
    const r = await runRoutePreflight({ objective: obj, clarifications: { otp: "147852" } }, deps([]))
    expect(r.ok).toBe(false)
    const ok = await runRoutePreflight({ objective: obj, clarifications: { otp: "Pause and ask me for the code when the code page appears" } }, deps([]))
    expect(ok.ok).toBe(true)
    if (ok.ok) expect(ok.objective).not.toMatch(/\d{6}/)
  })

  test("sufficient objective -> ok, unchanged, no questions", async () => {
    const obj = "Open the invoice named \"INV-1042\" and approve it, then verify the status shows Approved."
    const r = await runRoutePreflight({ objective: obj, testAccount: "qa" }, deps(["qa"]))
    expect(r).toEqual({ ok: true, objective: obj, testAccount: "qa" })
  })

  test("AUTOSIM_PREFLIGHT=0 disables the pre-flight", async () => {
    process.env.AUTOSIM_PREFLIGHT = "0"
    try { expect((await runRoutePreflight({ objective: LOGIN }, deps([]))).ok).toBe(true) } finally { delete process.env.AUTOSIM_PREFLIGHT }
  })

  // Same text as wizTagHint(n) in public/vendor/autosim-projects.js (the Test Cases run view appends it to every objective).
  const TAG_HINT = (n: number) => '\n\n(Progress tagging: the numbered steps above are steps 1 to ' + n + '. Begin the "rationale" of every action with "[Step N] " where N is the number, as written above, of the step whose goal that action carries out (for example every action needed to sign in, including the sign-in button, belongs to the sign-in step). Finish step N before starting step N+1 and never skip ahead.)'

  test("the Test Cases progress-tagging hint's 'sign in' example does not demand a test account", async () => {
    const obj = "1. visit amazon website\n2. search for a dress for a woman\n3. open detail of any dress under 500" + TAG_HINT(3)
    const r = await runRoutePreflight({ objective: obj }, deps([]))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.objective).toBe(obj)   // the agent still receives the hint
  })

  test("a real login step still asks for a test account when the hint is appended", async () => {
    const r = await runRoutePreflight({ objective: "1. Log in\n2. Open Reports" + TAG_HINT(2) }, deps(["qa"]))
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.payload.questions.map((q) => q.key)).toEqual(["credentials"])
      expect(r.payload.plan.join(" ")).not.toContain("Progress tagging")
    }
  })

  test("'Execute without credentials' chosen: a login objective is not blocked by the account question", async () => {
    const obj = "1. Log in to the application with the attached credentials.\n2. Click Projects on the dashboard nav bar." + TAG_HINT(2)
    const blocked = await runRoutePreflight({ objective: obj }, deps(["qa"]))
    expect(blocked.ok).toBe(false)                                   // default unchanged (API callers keep the question)
    const r = await runRoutePreflight({ objective: obj, withoutCredentials: true }, deps(["qa"]))
    expect(r.ok).toBe(true)
    if (r.ok) { expect(r.testAccount).toBeUndefined(); expect(r.objective).toBe(obj) }   // no account is invented
  })

  test("'Execute without credentials' also skips the sign-in code question, but not the 'which record' question", async () => {
    const otp = await runRoutePreflight({ objective: "Sign in, enter the verification code, and open Reports." }, deps([]))
    expect(otp.ok).toBe(false)
    expect((await runRoutePreflight({ objective: "Sign in, enter the verification code, and open Reports.", withoutCredentials: true }, deps([]))).ok).toBe(true)
    const target = await runRoutePreflight({ objective: LOGIN, withoutCredentials: true }, deps(["qa"]))
    expect(target.ok).toBe(false)
    if (!target.ok) expect(target.payload.questions.map((q) => q.key)).toEqual(["target"])
  })

  test("sanitizeClarifications: caps keys/length, drops odd keys and non-objects", () => {
    expect(sanitizeClarifications("x")).toBeNull()
    expect(sanitizeClarifications([1])).toBeNull()
    const big = Object.fromEntries(Array.from({ length: 30 }, (_, i) => ["k" + i, "v"]))
    expect(Object.keys(sanitizeClarifications(big)!).length).toBe(10)
    expect(sanitizeClarifications({ "bad key!": "x", ok: "y".repeat(900) })!.ok.length).toBe(500)
  })
})
