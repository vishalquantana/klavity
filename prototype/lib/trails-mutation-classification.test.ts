// F1/F3 classification used by both author auto-advance paths (commitVerbOf) and the replay gate (replayMutationVerbOf). Pure.
import { test, expect } from "bun:test"
import { commitVerbOf, replayMutationVerbOf } from "./trails-author-guards"
const c = (name: string, extra: any = {}) => ({ accessibleName: name, text: name, resolvedSelector: 'button[type="submit"]', ...extra })

test("F1: Complete, Save, Confirm, Delete (and siblings) are business-changing: auto-advance must skip them", () => {
  for (const n of ["COMPLETE", "Save", "Save changes", "Confirm", "Delete", "Remove item", "Approve", "Archive"]) expect(commitVerbOf(c(n))).not.toBeNull()
})
test("F1: navigation / auth controls are NOT business-changing: auto-advance may still use them", () => {
  for (const n of ["Continue", "Next", "Log in", "Sign in", "Send me a code", "Verify"]) expect(commitVerbOf(c(n))).toBeNull()
})
test("F1 (documented gap): an UNLABELLED submit with no verb in its id/selector is not recognised as business-changing", () => {
  expect(commitVerbOf({ resolvedSelector: 'button[type="submit"]' })).toBeNull()              // label-less control: guard cannot tell
  expect(commitVerbOf({ id: "complete", resolvedSelector: "#complete" })).toBe("complete")      // but an id/selector hint is used
})
test("F1 (documented gap): payment/publish/create verbs are replay-no-retry but NOT in the author auto-advance list", () => {
  for (const n of ["Pay now", "Publish", "Create", "Place order", "Transfer"]) { expect(commitVerbOf(c(n))).toBeNull(); expect(replayMutationVerbOf(c(n))).not.toBeNull() }
})
test("F3: gate classifier also blocks Submit/Send/Update after a failure; read-only and checkbox controls are never blocked", () => {
  for (const n of ["Submit", "Send", "Update", "COMPLETE"]) expect(replayMutationVerbOf(c(n))).not.toBeNull()
  for (const n of ["Details", "View report", "Refresh", "Filter"]) expect(replayMutationVerbOf(c(n))).toBeNull()
  expect(replayMutationVerbOf({ accessibleName: "Select action A-1", inputType: "checkbox" })).toBeNull()
})
