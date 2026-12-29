// Pure unit tests for lib/trails-author-guards.ts (cross-origin navigation, repeated clicks, secret redaction helpers).
import { test, expect, describe } from "bun:test"
import {
  originOf, trustedOriginsFromEnv, checkNavigationOrigin, domStateKey, clickRepeatKey, isRepeatedClick, isStepBacktrack, isStepSkipAhead,
  normalizeExpectText, assertRepeatKey, findPassedAssert, verifiedCheckpointNote,
  classifySecretField, isPlaceholderValue, redactedValueFor, scrubLiterals, isTextEntryField,
  type PassedAssert,
} from "./trails-author-guards"

const BASE = "http://px4mvp.local/"

// ── 1. cross-origin navigation ────────────────────────────────────────────────────────────────────────────────────────────────────
test("originOf: scheme+host+port for http(s); relative URLs resolve against the base; other schemes are not usable", () => {
  expect(originOf("https://qa2.px4app.com/index.php/x")).toBe("https://qa2.px4app.com")
  expect(originOf("/index.php/Projects", BASE)).toBe("http://px4mvp.local")
  expect(originOf("http://localhost:4317/a")).toBe("http://localhost:4317")
  expect(originOf("javascript:alert(1)")).toBeNull()
  expect(originOf("data:text/html,hi")).toBeNull()
  expect(originOf("file:///etc/passwd")).toBeNull()
  expect(originOf("not a url")).toBeNull()
})

test("checkNavigationOrigin: the base origin and relative targets are allowed", () => {
  expect(checkNavigationOrigin("http://px4mvp.local/index.php/Projects/project_pending_actions/789", BASE).allowed).toBe(true)
  expect(checkNavigationOrigin("/index.php/Projects", BASE).allowed).toBe(true)
  expect(checkNavigationOrigin("http://px4mvp.local", "http://px4mvp.local/app/login").allowed).toBe(true)
})

test("checkNavigationOrigin: the PX4 case - another host is rejected with a clear reason, and the URL is not rewritten", () => {
  const r = checkNavigationOrigin("https://qa2.px4app.com/index.php/Projects/project_pending_actions/789", BASE)
  expect(r.allowed).toBe(false)
  if (r.allowed) throw new Error("unreachable")
  expect(r.reason).toContain("navigation blocked")
  expect(r.reason).toContain("https://qa2.px4app.com")
  expect(r.reason).toContain("http://px4mvp.local")
  expect(r.reason).toContain("AUTOSIM_TRUSTED_ORIGINS")
})

test("checkNavigationOrigin: scheme, port and host are all part of the origin", () => {
  expect(checkNavigationOrigin("https://px4mvp.local/", BASE).allowed).toBe(false)      // scheme differs
  expect(checkNavigationOrigin("http://px4mvp.local:8080/", BASE).allowed).toBe(false)  // port differs
  expect(checkNavigationOrigin("http://px4mvp.local.evil.test/", BASE).allowed).toBe(false)
  expect(checkNavigationOrigin("http://evil.test/?u=http://px4mvp.local/", BASE).allowed).toBe(false)
})

test("checkNavigationOrigin: non-web schemes are rejected", () => {
  for (const t of ["javascript:alert(1)", "data:text/html,x", "file:///c:/x", "about:blank", "chrome://settings"]) {
    const r = checkNavigationOrigin(t, BASE)
    expect(r.allowed).toBe(false)
  }
})

test("checkNavigationOrigin: an explicitly trusted origin is allowed; a different one still is not", () => {
  const trusted = ["https://sso.example.com"]
  expect(checkNavigationOrigin("https://sso.example.com/login", BASE, trusted).allowed).toBe(true)
  expect(checkNavigationOrigin("https://other.example.com/", BASE, trusted).allowed).toBe(false)
})

test("trustedOriginsFromEnv: comma/space separated full origins; invalid entries ignored; paths normalised away", () => {
  expect(trustedOriginsFromEnv({ AUTOSIM_TRUSTED_ORIGINS: "https://a.test, http://b.test:81/x  nonsense javascript:1" })).toEqual(["https://a.test", "http://b.test:81"])
  expect(trustedOriginsFromEnv({})).toEqual([])
})

// ── 2. repeated clicks ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const domA = `<table><tr><td><button data-kref="e1" id="sel">Select</button></td></tr></table>`

test("domStateKey ignores kref renumbering but sees real content changes", () => {
  expect(domStateKey(domA)).toBe(domStateKey(domA.replace('data-kref="e1"', 'data-kref="e77"')))
  expect(domStateKey(domA)).not.toBe(domStateKey(domA.replace("Select", "Selected")))
})

test("isRepeatedClick: same control + same page + unchanged page state = repeat", () => {
  const key = clickRepeatKey("#sel", "http://x/select-company")
  const last = { key, domKey: domStateKey(domA), url: "http://x/select-company" }
  expect(isRepeatedClick(last, key, domStateKey(domA))).toBe(true)
})

test("isRepeatedClick: a changed page state, another control, or another page is a distinct action", () => {
  const key = clickRepeatKey("#sel", "http://x/list")
  const last = { key, domKey: domStateKey(domA), url: "http://x/list" }
  expect(isRepeatedClick(last, key, domStateKey(domA + "<p>new row</p>"))).toBe(false)             // list reloaded / new content
  expect(isRepeatedClick(last, clickRepeatKey("#other", "http://x/list"), domStateKey(domA))).toBe(false)
  expect(isRepeatedClick(last, clickRepeatKey("#sel", "http://x/next"), domStateKey(domA))).toBe(false)
  expect(isRepeatedClick(null, key, domStateKey(domA))).toBe(false)
})

// ── 3. repeated checks ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const DASH = "http://x/dashboard"
const domDash = "<main><h1 data-kref=\"e3\">Dashboard</h1><a data-kref=\"e7\">Dashboard</a></main>"
/** The check that already passed: the Dashboard landing check from the reported login run. */
function dashPassed(over: Partial<PassedAssert> = {}): PassedAssert {
  return {
    key: assertRepeatKey("#dash-heading", DASH, "Dashboard"),
    domKey: domStateKey(domDash),
    description: "User is on Dashboard page after successful login",
    ...over,
  }
}

test("normalizeExpectText: case, padding and collapsed whitespace do not make a different check", () => {
  expect(normalizeExpectText("  Dashboard  ")).toBe("dashboard")
  expect(normalizeExpectText("Welcome\n   back")).toBe("welcome back")
  expect(normalizeExpectText(null)).toBe("")
  expect(assertRepeatKey("#a", DASH, " Dashboard ")).toBe(assertRepeatKey("#a", DASH, "dashboard"))
})

test("findPassedAssert: the reported case - the same check on an unchanged page is a repeat", () => {
  const passed = [dashPassed()]
  const key = assertRepeatKey("#dash-heading", DASH, "Dashboard")
  expect(findPassedAssert(passed, key, domStateKey(domDash))?.description).toBe("User is on Dashboard page after successful login")
})

test("findPassedAssert: a renumbered kref is deduplicated because the caller passes the STABILIZED selector", () => {
  // The loop never passes the raw `[data-kref="e9"]`: persistSelector = stableSelector() ?? fingerprint.domPath ?? the raw selector,
  // all element-derived. So one element named by two different kref numbers arrives here as one key.
  const passed = [dashPassed()]
  expect(findPassedAssert(passed, assertRepeatKey("#dash-heading", DASH, "Dashboard"), domStateKey(domDash))).not.toBeNull()
  // A genuinely different stabilized selector is a different check, and runs.
  expect(findPassedAssert(passed, assertRepeatKey("#other-heading", DASH, "Dashboard"), domStateKey(domDash))).toBeNull()
})

test("findPassedAssert: the same expected text on a DIFFERENT element is NOT merged (two table rows are two checks)", () => {
  const rows = "<tr id=r1><td>Completed</td></tr><tr id=r2><td>Completed</td></tr>"
  const url = "http://x/orders"
  const passed: PassedAssert[] = [{
    key: assertRepeatKey("#r1 td", url, "Completed"),
    domKey: domStateKey(rows),
    description: "row 1 status is Completed",
  }]
  expect(findPassedAssert(passed, assertRepeatKey("#r2 td", url, "Completed"), domStateKey(rows))).toBeNull()
})

test("findPassedAssert: two structurally identical widgets are NOT merged (their shared 4-level domPath is never the key)", () => {
  // fingerprintBody() builds domPath from the element's last 4 levels only, so panel A and panel B share it. Keying on that merged two
  // different assertions; the stabilized selector keeps them apart.
  const url = "http://x/report", dom = domStateKey("<section id=panelA>Completed</section><section id=panelB>Completed</section>")
  const passed: PassedAssert[] = [{ key: assertRepeatKey("#panelA .status", url, "Completed"), domKey: dom, description: "panel A status is Completed" }]
  expect(findPassedAssert(passed, assertRepeatKey("#panelB .status", url, "Completed"), dom)).toBeNull()
})

test("findPassedAssert: a changed page, another page, or a different expected text re-opens the check", () => {
  const passed = [dashPassed()]
  const key = assertRepeatKey("#dash-heading", DASH, "Dashboard")
  // DOM changed since it passed - a legitimate re-verification after a mutation.
  expect(findPassedAssert(passed, key, domStateKey(domDash + "<div>new widget</div>"))).toBeNull()
  // Another page.
  expect(findPassedAssert(passed, assertRepeatKey("#dash-heading", "http://x/reports", "Dashboard"), domStateKey(domDash))).toBeNull()
  // Same element, different expected text = a different assertion.
  expect(findPassedAssert(passed, assertRepeatKey("#dash-heading", DASH, "Reports"), domStateKey(domDash))).toBeNull()
  // Nothing has passed yet.
  expect(findPassedAssert([], key, domStateKey(domDash))).toBeNull()
})

test("findPassedAssert: a visibility check (no expected text) dedupes on the same element, and never across elements", () => {
  const passed: PassedAssert[] = [{ key: assertRepeatKey("#banner", DASH, ""), domKey: domStateKey(domDash), description: "the banner is visible" }]
  expect(findPassedAssert(passed, assertRepeatKey("#banner", DASH, ""), domStateKey(domDash))).not.toBeNull()
  expect(findPassedAssert(passed, assertRepeatKey("#sidebar", DASH, ""), domStateKey(domDash))).toBeNull()
})

test("findPassedAssert: krefs renumbering alone is not a page change (domStateKey masks them)", () => {
  const passed = [dashPassed()]
  const renumbered = domDash.replace('data-kref="e3"', 'data-kref="e11"').replace('data-kref="e7"', 'data-kref="e12"')
  expect(findPassedAssert(passed, assertRepeatKey("#dash-heading", DASH, "Dashboard"), domStateKey(renumbered))).not.toBeNull()
})

test("verifiedCheckpointNote: concise, names the page, and allows re-checking after a change", () => {
  const n = verifiedCheckpointNote("User is on Dashboard page after successful login", DASH)!
  expect(n).toContain("User is on Dashboard page after successful login")
  expect(n).toContain(DASH)
  expect(n).toContain("Do NOT check it again")
  expect(n.toLowerCase()).toContain("navigate")
  expect(verifiedCheckpointNote("   ", DASH)).toBeNull()
})

// ── 4. secret redaction ───────────────────────────────────────────────────────────────────────────────────────────────────────────
test("classifySecretField: password inputs, code/OTP fields (by id/name/label/autocomplete); ordinary fields are not secrets", () => {
  expect(classifySecretField({ inputType: "password" })).toBe("password")
  expect(classifySecretField({ selector: "#password" })).toBe("password")
  expect(classifySecretField({ selector: "#VerificationCode" })).toBe("otp")
  expect(classifySecretField({ placeholder: "Enter security code" })).toBe("otp")
  expect(classifySecretField({ accessibleName: "One-time passcode" })).toBe("otp")
  expect(classifySecretField({ autocomplete: "one-time-code" })).toBe("otp")
  expect(classifySecretField({ inputType: "email", selector: "#email" })).toBeNull()
  expect(classifySecretField({ inputType: "text", accessibleName: "Customer name", selector: "#name" })).toBeNull()
  expect(classifySecretField(null)).toBeNull()
})

test("isPlaceholderValue / redactedValueFor: placeholders are kept, the stored replacement never holds the literal", () => {
  expect(isPlaceholderValue("{{cred:default_user:password}}")).toBe(true)
  expect(isPlaceholderValue("{{redacted:otp}}")).toBe(true)
  expect(isPlaceholderValue("hunter2")).toBe(false)
  expect(redactedValueFor("otp", "default_user")).toBe("{{cred:default_user:otp}}")
  expect(redactedValueFor("password", "default_user")).toBe("{{cred:default_user:password}}")
  expect(redactedValueFor("otp", null)).toBe("{{redacted:otp}}")
  expect(redactedValueFor("password", undefined)).toBe("{{redacted:password}}")
})

test("scrubLiterals: removes every occurrence, ignores very short literals", () => {
  expect(scrubLiterals("typed 482913 then 482913 again", ["482913"])).toBe("typed [redacted] then [redacted] again")
  expect(scrubLiterals("ab ab", ["ab"])).toBe("ab ab")
  expect(scrubLiterals(null, ["482913"])).toBe("")
})

import { replayMutationVerbOf, commitVerbOf as cvo } from "./trails-author-guards"
describe("replay business-mutation classifier (no auto-retry)", () => {
  test("business-changing labels are flagged", () => {
    for (const n of ["COMPLETE", "Save", "Submit", "Delete", "Approve", "Place order", "Pay now"]) expect(replayMutationVerbOf({ accessibleName: n })).not.toBeNull()
  })
  test("navigation / selection controls are not", () => {
    for (const n of ["Completed actions", "Next", "Open", "Search"]) expect(replayMutationVerbOf({ accessibleName: n })).toBeNull()
    expect(replayMutationVerbOf({ accessibleName: "Complete", inputType: "checkbox" })).toBeNull()
  })
  test("the authoring classifier stays narrow (submit is not a commit there)", () => {
    expect(cvo({ accessibleName: "Submit" })).toBeNull()
    expect(cvo({ accessibleName: "Complete" })).toBe("complete")
  })
})

test("isTextEntryField: focusing a text field is not a commit; buttons/checkboxes/submits are not text fields", () => {
  expect(isTextEntryField({ inputType: "text" })).toBe(true)
  expect(isTextEntryField({ inputType: "email" })).toBe(true)
  expect(isTextEntryField({ domPath: "div:nth-of-type(1)>textarea:nth-of-type(1)" })).toBe(true)
  expect(isTextEntryField({ inputType: "submit" })).toBe(false)
  expect(isTextEntryField({ inputType: "checkbox" })).toBe(false)
  expect(isTextEntryField({ domPath: "div:nth-of-type(1)>button:nth-of-type(1)" })).toBe(false)
  expect(isTextEntryField(null)).toBe(false)
})

// ── 2b. going back to a finished user step ─────────────────────────────────────────────────────────────────────────────────────────
test("isStepBacktrack: a click/navigate tagged with an earlier step than the furthest reached is a backtrack", () => {
  expect(isStepBacktrack("click", 5, 8)).toBe(true)      // re-clicking "+ Create Task" while filling step 8 of the form
  expect(isStepBacktrack("navigate", 2, 8)).toBe(true)
  expect(isStepBacktrack("click", 8, 8)).toBe(false)     // same step
  expect(isStepBacktrack("click", 9, 8)).toBe(false)     // moving forward
  expect(isStepBacktrack("select", 7, 8)).toBe(false)    // re-setting one field throws nothing away
  expect(isStepBacktrack("type", 7, 8)).toBe(false)
  expect(isStepBacktrack("click", null, 8)).toBe(false)  // untagged
  expect(isStepBacktrack("click", 3, null)).toBe(false)  // nothing reached yet
})

test("isStepSkipAhead: jumping more than a few steps past the furthest reached is questioned", () => {
  expect(isStepSkipAhead(25, 8)).toBe(true)    // Charantra: from Investor Deal straight to the All Tasks search
  expect(isStepSkipAhead(11, 8)).toBe(false)   // small jumps over header / wait steps are fine
  expect(isStepSkipAhead(9, 8)).toBe(false)
  expect(isStepSkipAhead(1, null)).toBe(false) // first tag of the run
  expect(isStepSkipAhead(null, 8)).toBe(false)
})
