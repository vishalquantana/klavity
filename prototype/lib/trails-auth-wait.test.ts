// Unit tests for lib/trails-auth-wait.ts: the in-browser probe (against a minimal fake DOM) and the wait logic (against a scripted fake page).
import { test, expect } from "bun:test"
import { probeAuthStateInPage, detectAuthState, isAuthSubmitLabel, waitForAuthTransition, type AuthState } from "./trails-auth-wait"

// ── the in-browser probe, run against a tiny fake document ─────────────────────────────────────────────────────────────────────────
function withFakeDom<T>(inputs: Array<Record<string, any>>, alerts: string[], fn: () => T): T {
  const g = globalThis as any
  const prev = { document: g.document, getComputedStyle: g.getComputedStyle }
  const mk = (o: Record<string, any>) => ({
    type: o.type ?? "text", id: o.id ?? "", name: o.name ?? "", placeholder: o.placeholder ?? "",
    getAttribute: (k: string) => (o as any)[k] ?? null,
    getBoundingClientRect: () => ({ width: o.hidden ? 0 : 10, height: o.hidden ? 0 : 10 }),
  })
  g.document = {
    querySelectorAll: (sel: string) => (sel.startsWith("input") ? inputs.map(mk) : alerts.map((t) => ({ textContent: t, getBoundingClientRect: () => ({ width: 10, height: 10 }) }))),
  }
  g.getComputedStyle = () => ({ visibility: "visible", display: "block" })
  try { return fn() } finally { g.document = prev.document; g.getComputedStyle = prev.getComputedStyle }
}

test("probe: email, password, otp, signed-in app and explicit rejection are told apart", () => {
  expect(withFakeDom([{ type: "email", id: "email" }], [], probeAuthStateInPage)).toBe("email")
  expect(withFakeDom([{ type: "password", id: "password" }], [], probeAuthStateInPage)).toBe("password")
  expect(withFakeDom([{ type: "text", id: "VerificationCode" }], [], probeAuthStateInPage)).toBe("otp")
  expect(withFakeDom([{ type: "text", autocomplete: "one-time-code" }], [], probeAuthStateInPage)).toBe("otp")
  expect(withFakeDom([], [], probeAuthStateInPage)).toBe("app")
  expect(withFakeDom([{ type: "search", id: "q" }], [], probeAuthStateInPage)).toBe("app")
  expect(withFakeDom([{ type: "password" }], ["Invalid password, please try again"], probeAuthStateInPage)).toBe("error")
})

test("probe: hidden inputs do not count", () => {
  expect(withFakeDom([{ type: "password", hidden: true }], [], probeAuthStateInPage)).toBe("app")
})

test("isAuthSubmitLabel: sign-in style buttons only", () => {
  for (const n of ["Login", "Log in", "Sign in", "Submit", "Verify", "Continue", "Next", "Send me a code", "Confirm"]) expect(isAuthSubmitLabel(n)).toBe(true)
  for (const n of ["COMPLETE", "SAVE", "Select", "check_box Completed actions", "Delete", "", null, undefined]) expect(isAuthSubmitLabel(n as any)).toBe(false)
})

// ── the wait logic ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** A fake page whose probe returns the scripted states in order (the last one repeats). Time is virtual: each sleep advances the clock. */
function scripted(states: AuthState[], urls: string[] = []) {
  let i = 0, t = 0
  const page = {
    url: () => urls[Math.min(i, urls.length - 1)] ?? "http://x/login",
    evaluate: async () => states[Math.min(i++, states.length - 1)] as any,
  }
  return { page, sleep: async (ms: number) => { t += ms }, now: () => t }
}
const before = (state: "email" | "password" | "otp" = "password") => ({ state, url: "http://x/login" })

test("wait: a click on a non-auth page is not waited on", async () => {
  const s = scripted(["app"])
  const r = await waitForAuthTransition(s.page, { state: "app" as any, url: "http://x/a" }, { timeoutMs: 5000, sleep: s.sleep, now: s.now })
  expect(r).toMatchObject({ ok: true, reason: "not-an-auth-page" })
})

test("wait: password page -> OTP page (after a slow transition) is recognised, not treated as failure", async () => {
  const s = scripted(["password", "password", "password", "otp"])
  const r = await waitForAuthTransition(s.page, before("password"), { timeoutMs: 20000, sleep: s.sleep, now: s.now })
  expect(r).toMatchObject({ ok: true, state: "otp", reason: "otp-page" })
})

test("wait: reaching the signed-in app needs two consecutive observations (a mid-navigation blank page does not count)", async () => {
  const blip = scripted(["app", "password", "password"])      // one blank blip, then still the login page
  const r1 = await waitForAuthTransition(blip.page, before("password"), { timeoutMs: 1000, sleep: blip.sleep, now: blip.now })
  expect(r1.ok).toBe(false)
  const steady = scripted(["app", "app"])
  const r2 = await waitForAuthTransition(steady.page, before("otp"), { timeoutMs: 5000, sleep: steady.sleep, now: steady.now })
  expect(r2).toMatchObject({ ok: true, reason: "signed-in" })
})

test("wait: a redirect (URL change) counts as a transition", async () => {
  const s = scripted(["password", "password"], ["http://x/login", "http://x/verification-code"])
  const r = await waitForAuthTransition(s.page, before("password"), { timeoutMs: 5000, sleep: s.sleep, now: s.now })
  expect(r).toMatchObject({ ok: true, reason: "redirect" })
})

test("wait: an explicit rejection fails safely with a clear message", async () => {
  const s = scripted(["password", "error"])
  const r = await waitForAuthTransition(s.page, before("password"), { timeoutMs: 5000, sleep: s.sleep, now: s.now })
  expect(r.ok).toBe(false)
  if (r.ok) throw new Error("unreachable")
  expect(r.reason).toBe("rejected")
  expect(r.message).toContain("rejected")
})

test("wait: still on the same screen at the timeout fails safely - no transition is invented", async () => {
  const s = scripted(["password"])
  const r = await waitForAuthTransition(s.page, before("password"), { timeoutMs: 3000, pollMs: 250, sleep: s.sleep, now: s.now })
  expect(r.ok).toBe(false)
  if (r.ok) throw new Error("unreachable")
  expect(r.reason).toBe("timeout")
  expect(r.message).toContain("did not complete")
  expect(r.message).toContain("before any business step")
})

test("detectAuthState never throws: a failing probe is 'unknown'", async () => {
  expect(await detectAuthState({ url: () => "x", evaluate: async () => { throw new Error("context destroyed") } } as any)).toBe("unknown")
})
