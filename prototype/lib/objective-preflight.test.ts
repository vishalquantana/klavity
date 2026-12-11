import { test, expect, describe } from "bun:test"
import { analyzeObjective, applyClarifications, planOf, outcomeOf } from "./objective-preflight"

describe("objective pre-flight", () => {
  test("complete objective with sufficient information -> no questions, plan + outcome extracted", () => {
    const obj = "1. Sign in with {{cred:qa:email}} and {{cred:qa:password}}.\n2. Open the invoice named \"INV-1042\" and click Approve.\n3. Verify the status shows Approved."
    const r = analyzeObjective(obj)
    expect(r.ready).toBe(true)
    expect(r.missing).toEqual([])
    expect(r.plan.length).toBe(3)
    expect(r.plan[0].startsWith("Sign in")).toBe(true)      // list markers stripped, order preserved
    expect(r.expectedOutcome).toContain("Verify the status shows Approved")
  })

  test("a picked test account satisfies credentials (no question)", () => {
    const r = analyzeObjective("Log in and open the dashboard, then verify the welcome banner appears.", { testAccountName: "qa-admin" })
    expect(r.missing).toEqual([])
  })

  test("login with no account and no placeholder -> asks which test account (never invents credentials)", () => {
    const r = analyzeObjective("Log in and open the dashboard, then verify the welcome banner appears.")
    expect(r.ready).toBe(false)
    expect(r.missing.map((m) => m.key)).toEqual(["credentials"])
    expect(r.missing[0].question).toContain("test account")
  })

  test("MFA mentioned without a code source -> asks how the code is supplied", () => {
    const r = analyzeObjective("Sign in, enter the verification code, and open Reports.", { testAccountName: null, clarifications: { credentials: "qa-admin" } })
    expect(r.missing.map((m) => m.key)).toEqual(["otp"])
  })

  test("OTP placeholder present -> no OTP question", () => {
    const r = analyzeObjective("Sign in as {{cred:qa:email}} / {{cred:qa:password}}, then the code {{cred:qa:otp}}, and open Reports.")
    expect(r.missing).toEqual([])
  })

  test("business-changing action on a generic target -> asks which record; concrete target -> does not", () => {
    const vague = analyzeObjective("Open the project and click COMPLETE on the pending action.", { testAccountName: "qa" })
    expect(vague.missing.map((m) => m.key)).toEqual(["target"])
    const concrete = analyzeObjective("Open the project named \"Disposable Demo 7\" and click COMPLETE on the pending action.", { testAccountName: "qa" })
    expect(concrete.missing).toEqual([])
  })

  test("read-only objective on a generic target is NOT questioned (no unnecessary questions)", () => {
    expect(analyzeObjective("Open the project list and verify the page loads with a table.", { testAccountName: "qa" }).missing).toEqual([])
  })

  test("user clarification clears the question and is folded into the objective", () => {
    const obj = "Open the project and click COMPLETE on the pending action."
    const first = analyzeObjective(obj, { testAccountName: "qa" })
    expect(first.ready).toBe(false)
    const answers = { target: "Disposable Demo 7" }
    expect(analyzeObjective(obj, { testAccountName: "qa", clarifications: answers }).ready).toBe(true)
    const merged = applyClarifications(obj, answers, first.missing)
    expect(merged).toContain("Clarifications provided by the user:")
    expect(merged).toContain("Disposable Demo 7")
  })

  test("a literal code given as the OTP answer is rejected: still asks, warns, and is never folded into the objective", () => {
    const obj = "Sign in with {{cred:qa:email}} / {{cred:qa:password}}, enter the verification code, and open Reports."
    const r = analyzeObjective(obj, { clarifications: { otp: "147852" } })
    expect(r.missing.map((m) => m.key)).toEqual(["otp"])
    expect(r.warnings.join(" ")).toContain("literal secret/code")
    expect(applyClarifications(obj, { otp: "147852" })).toBe(obj)
  })

  test("a literal code inside the objective produces a warning (not a block)", () => {
    const r = analyzeObjective("Sign in with {{cred:qa:email}}, enter the verification code 123456, then open Reports.")
    expect(r.warnings.join(" ")).toContain("literal verification code")
    expect(r.missing).toEqual([])
  })

  test("helpers: planOf / outcomeOf", () => {
    expect(planOf("Do A. Then do B.\nFinally verify C is shown.")).toEqual(["Do A.", "Then do B.", "Finally verify C is shown."])
    expect(outcomeOf("Do A. Then verify B is shown.")).toBe("Then verify B is shown.")
  })
})

import { planStepsOf, looksLikeSecret } from "./objective-preflight"
describe("plan classification + secret detection", () => {
  test("steps are classified read-only vs business-changing, with confirmation flags and expected outcomes", () => {
    const steps = planStepsOf("Open the pending actions page.\nSelect the first action.\nClick COMPLETE.\nDelete the draft report.\nVerify the action shows as Completed.")
    expect(steps.map((s) => s.kind)).toEqual(["read-only", "read-only", "business-changing", "business-changing", "read-only"])
    expect(steps.map((s) => s.requiresConfirmation)).toEqual([false, false, false, true, false])
    expect(steps[2].expectedOutcome).toContain("Verify the action shows as Completed")   // tied to the next verification
    expect(steps[4].expectedOutcome).toContain("Completed")                               // a verification step is its own outcome
    expect(steps.map((s) => s.n)).toEqual([1, 2, 3, 4, 5])
  })
  test("analysis returns planSteps alongside the plain plan", () => {
    const r = analyzeObjective("Open the invoice named \"INV-1\" and approve it. Verify it shows Approved.", { testAccountName: "qa" })
    expect(r.planSteps.length).toBe(r.plan.length)
    expect(r.planSteps[0].kind).toBe("business-changing")
    expect(r.planSteps[0].requiresConfirmation).toBe(true)
  })
  test("looksLikeSecret: typed codes and 'password: x' / 'token=x' pairs are refused; plain words are not", () => {
    for (const bad of ["147852", "password: hunter2", "Password = abc12345", "api key: sk-123", "token=abcdef"]) expect(looksLikeSecret(bad)).toBe(true)
    for (const ok of ["qa-admin", "Disposable Demo 7", "Pause and ask me when the code page appears", "use the saved account password"]) expect(looksLikeSecret(ok)).toBe(false)
  })
})

describe("plan classification: compound sentences", () => {
  test("'click COMPLETE, then verify ...' in ONE sentence is business-changing and carries its verify clause as the expected outcome", () => {
    const [s] = planStepsOf("Open the pending actions page, select the first action and click COMPLETE, then verify that action shows as Completed.")
    expect(s.kind).toBe("business-changing")
    expect(s.expectedOutcome).toBe("verify that action shows as Completed.")
  })
  test("a sentence that starts with a verify verb stays read-only even if it mentions a change word", () => {
    const [s] = planStepsOf("Verify the draft was deleted from the list.")
    expect(s.kind).toBe("read-only")
  })
})
