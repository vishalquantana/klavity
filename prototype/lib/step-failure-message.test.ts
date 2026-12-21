// KD-3262: the failure message shown under a failed test step.
import { test, expect } from "bun:test"
import { stepFailureMessage } from "./step-failure-message"

const ev = (o: Record<string, unknown>) => JSON.stringify(o)

test("uses the recorded error text when there is one", () => {
  expect(stepFailureMessage(ev({ error: "locator.click: Timeout 15000ms exceeded.\nCall log:\n  - waiting for locator('#save_contact')", reason: "action_failed" })))
    .toBe("locator.click: Timeout 15000ms exceeded. Call log: - waiting for locator('#save_contact')")
})

test("strips terminal colour codes from the message", () => {
  expect(stepFailureMessage(ev({ error: "\u001b[2m  - waiting\u001b[22m for it" }))).toBe("- waiting for it")
})

test("a failed check names the check and the AI's explanation (the ticket's case: step 17 contact name check)", () => {
  const check = "Contact name test234567891 TTSS is displayed under Contact Details"
  expect(stepFailureMessage(ev({ reason: "vision_regression", checkpoint: check, rationale: "The page shows the Contact Console list, not the Contact Details panel." })))
    .toBe(`Check failed: ${check} — The page shows the Contact Console list, not the Contact Details panel.`)
  expect(stepFailureMessage(ev({ reason: "checkpoint_failed", checkpoint: check }))).toBe(`Check failed: ${check} — the page did not match what was expected.`)
  expect(stepFailureMessage(ev({ reason: "checkpoint_gone", checkpoint: check }))).toBe(`Check failed: ${check} — the element to check was not found on the page.`)
})

test("never shows a bare internal code when more is known", () => {
  expect(stepFailureMessage(ev({ reason: "vision_regression", rationale: "The Save button is missing" }))).toBe("The Save button is missing.")
  expect(stepFailureMessage(ev({ reason: "element_gone" }))).toBe("The element for this step was not found on the page.")
  expect(stepFailureMessage(ev({ reason: "ambiguous_selector" }))).toMatch(/More than one element matched/)
})

test("falls back to the block reason, then a humanized short code", () => {
  expect(stepFailureMessage(ev({ blockReason: "credentials not allowed", reason: "action_failed" }))).toBe("credentials not allowed")
  expect(stepFailureMessage(ev({ reason: "action_failed" }))).toBe("Action failed")
})

test("returns null when the evidence records no message, or is unreadable", () => {
  expect(stepFailureMessage(ev({ durationMs: 120 }))).toBeNull()
  expect(stepFailureMessage("{not json")).toBeNull()
  expect(stepFailureMessage(null)).toBeNull()
})

test("caps very long messages", () => {
  const out = stepFailureMessage(ev({ error: "x".repeat(1000) }))!
  expect(out.length).toBe(300)
  expect(out.endsWith("…")).toBe(true)
})
