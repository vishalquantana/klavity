// R5: a click that fails because the BROWSER WENT AWAY must surface as exactly that (it used to be swallowed as "the click navigated away").
import { test, expect, describe } from "bun:test"
import { clickWithTransitionFallback, isConnectionLoss } from "./trails-click"

// A locator whose page state reads "before" once and then "after" (changed) - or fails outright when the browser is gone.
function fakeLocator(clickError: Error | null, browserGone: boolean) {
  let reads = 0
  const page = { evaluate: async () => { reads++; if (reads === 1) return "before"; if (browserGone) throw new Error("Target page, context or browser has been closed"); return "after" } }
  const loc: any = { first: () => loc, page: () => page, evaluate: async () => { throw new Error("no intent") }, click: async () => { if (clickError) throw clickError }, isVisible: async () => false }
  return loc
}

describe("isConnectionLoss is narrow", () => {
  test("browser/CDP transport loss matches; element and assertion timeouts do not", () => {
    for (const m of ["Target closed", "locator.click: Target page, context or browser has been closed", "Browser has been closed", "WebSocket error", "Protocol error (Input.dispatchMouseEvent): Session closed", "read ECONNRESET"])
      expect(isConnectionLoss(new Error(m))).toBe(true)
    for (const m of ["Timeout 5000ms exceeded", "locator resolved to hidden <button>", "element is not enabled", "strict mode violation"])
      expect(isConnectionLoss(new Error(m))).toBe(false)
  })
})

describe("clickWithTransitionFallback never turns a dropped browser into a successful click", () => {
  test("browser gone during the click: the error propagates (the runner records the step as blocked_uncertain)", async () => {
    await expect(clickWithTransitionFallback(fakeLocator(new Error("locator.click: Target page, context or browser has been closed"), true), 1000, 10)).rejects.toThrow(/browser has been closed/)
  })
  test("legacy behaviour kept: a NON-connection click error with a changed page is still treated as a navigation side effect", async () => {
    await expect(clickWithTransitionFallback(fakeLocator(new Error("Timeout 1000ms exceeded"), false), 1000, 10)).resolves.toBeUndefined()
  })
  test("a click error with an UNCHANGED page still propagates", async () => {
    const loc = fakeLocator(new Error("Timeout 1000ms exceeded"), false)
    const page = loc.page(); let r = 0; page.evaluate = async () => { r++; return "same" }
    await expect(clickWithTransitionFallback(loc, 1000, 10)).rejects.toThrow(/Timeout/)
  })
})
