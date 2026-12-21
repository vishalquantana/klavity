// Repeated-check (assertion) de-duplication in the authoring loop — no browser, no network, no real DB.
//
// The bug (reported from a live AutoSim run): one login test case ran "Check: User is on Dashboard page after successful login"
// FOUR times in a row. Clicks had repeat protection (isRepeatedClick); checks did not, so each time the model re-proposed the
// check it had just made, the runner executed it again and only the generic LOOP_STALL_N guard reacted — after the damage.
//
// These tests drive the REAL authorTrail loop with a stub page and a scripted model, and verify:
//   (1) the reported case: the same check proposed repeatedly on an unchanged page executes exactly ONCE
//   (2) the duplicates are recorded as skipped, not failed, and never reach the trajectory (so the results list is clean)
//   (3) Layer 2: the model is told the checkpoint is verified, on every later turn
//   (4) a genuine page change re-opens the check
//   (5) a DIFFERENT check on the same page still runs
//   (6) a FAILED check is never remembered as passed — the retry executes it again

import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { BrowserPage, BrowserHandle } from "./trails-browser-page"
import type { TrailViewport } from "./trails-types"
import type { AuthorModel, AuthorAction } from "./trails-author-model"

const file = join(tmpdir(), `klav-assert-dedup-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-assert-dedup-32bytesecr").toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })

const { authorTrail } = await import("./trails-author")

const DASH_DOM = `<html><body><main>
  <h1 id="pageTitle">Dashboard</h1>
  <a id="navDash" href="/dashboard">Dashboard</a>
  <span id="userName">Raghu</span>
</main></body></html>`

interface StubPage extends BrowserPage {
  assertVisibleCalls: string[]
  assertTextCalls: Array<{ selector: string; text: string }>
  mutate: (extraHtml: string) => void
}

/**
 * A dashboard page that never changes on its own. `mutate()` lets a test make a real page change so the
 * guard's "unchanged page" condition stops holding. Assertions are counted, and may be scripted to fail.
 */
function makeDashboardPage(opts: { failAssertUntilCall?: number } = {}): StubPage {
  let dom = DASH_DOM
  let url = "https://app.test/dashboard"
  let assertCallNo = 0
  const page = {
    assertVisibleCalls: [] as string[],
    assertTextCalls: [] as Array<{ selector: string; text: string }>,
    mutate: (extraHtml: string) => { dom = dom.replace("</main>", `${extraHtml}</main>`) },
    url: () => url,
    goto: async (u: string) => { url = u },
    screenshotJpeg: async () => "",
    krefSnapshot: async () => dom
      .replace(/<h1 /g, '<h1 data-kref="e1" ')
      .replace(/<a /g, '<a data-kref="e2" ')
      .replace(/<span /g, '<span data-kref="e3" '),
    // Every selector these tests use resolves to exactly one element.
    count: async () => 1,
    fingerprint: async (selector: string) => ({
      // domPath is the ELEMENT's identity — two different selector strings for the same element share it.
      domPath: selector.includes("pageTitle") || selector.includes("e1") ? "main>h1#pageTitle"
        : selector.includes("navDash") || selector.includes("e2") ? "main>a#navDash"
        : "main>span#userName",
      ariaLabel: null, tagName: "DIV", innerText: "", inputType: null,
      dataTestId: null, id: null, classNames: [], isInteractive: false,
    }),
    // Mirrors production: a kref selector is stabilized to a durable anchor before it is used or persisted.
    stableSelector: async (selector: string) =>
      selector === '[data-kref="e1"]' ? "#pageTitle"
        : selector === '[data-kref="e2"]' ? "#navDash"
          : selector.replace(/\[data-kref="e\d+"\]/g, ""),
    click: async () => {},
    fill: async () => {},
    selectOption: async () => {},
    hover: async () => {},
    keyPress: async () => {},
    clearField: async () => {},
    assertVisible: async (selector: string) => {
      assertCallNo++
      page.assertVisibleCalls.push(selector)
      if (opts.failAssertUntilCall && assertCallNo < opts.failAssertUntilCall) throw new Error("element not visible yet")
    },
    assertTextContains: async (selector: string, text: string) => {
      assertCallNo++
      page.assertTextCalls.push({ selector, text })
      if (opts.failAssertUntilCall && assertCallNo < opts.failAssertUntilCall) throw new Error("text not found yet")
    },
    assertTextEquals: async () => {},
    assertUrlMatches: async () => {},
    assertElementCount: async () => {},
    waitMs: async () => {},
    settleNetwork: async () => {},
    interceptNetwork: async () => {},
    guardNavigations: async () => {},
  } as unknown as StubPage
  return page
}

function handleFor(page: BrowserPage): BrowserHandle {
  return { newPage: async (_v?: TrailViewport | null) => page, close: async () => {}, kind: "local" } as BrowserHandle
}

const noSleep = { sleepMs: () => Promise.resolve() }

/** Drive authorTrail with a fixed script of actions; returns the run plus every history the model was given. */
async function drive(projectId: string, page: BrowserPage, script: AuthorAction[]) {
  const histories: string[][] = []
  let i = 0
  const model: AuthorModel = async (input) => {
    histories.push([...input.history])
    const action = script[Math.min(i, script.length - 1)]!
    i++
    return { action, costUsd: 0 }
  }
  const out = await authorTrail(projectId, { name: "Login", objective: "Verify successful login and landing on Dashboard page", baseUrl: "https://app.test/dashboard" }, {
    model,
    verifier: async () => ({ achieved: true, reason: "", costUsd: 0 }),
    browserFactory: async () => handleFor(page),
    shotUploader: async () => ({ key: "k" }),
    ...noSleep,
    verificationVision: false as const,
    headless: true,
  })
  return { out, histories, modelCalls: i }
}

const assertOn = (selector: string, value: string | null, checkpoint: string): AuthorAction =>
  ({ op: "assert", selector, value, url: null, checkpoint, rationale: `checking ${checkpoint}`, target: null } as unknown as AuthorAction)
const DONE: AuthorAction = { op: "done", selector: null, value: null, url: null, checkpoint: null, rationale: "objective achieved" } as unknown as AuthorAction

// ── (1) the reported case ─────────────────────────────────────────────────────────────────────────

test("(1) the reported case: the same check proposed 3× on an unchanged page executes ONCE", async () => {
  const page = makeDashboardPage()
  const check = assertOn("#pageTitle", "Dashboard", "User is on Dashboard page after successful login")
  const { out } = await drive("proj_dedup_1", page, [check, check, check, DONE])

  expect(page.assertTextCalls.length).toBe(1)
  expect(page.assertTextCalls[0]).toEqual({ selector: "#pageTitle", text: "Dashboard" })
  expect(out.status).toBe("crystallized")
})

test("(1b) the same element proposed through a renumbered kref selector is still one execution", async () => {
  const page = makeDashboardPage()
  // Same heading, but the model names it by its (ephemeral) kref the second and third time.
  const { out } = await drive("proj_dedup_1b", page, [
    assertOn("#pageTitle", "Dashboard", "User is on Dashboard page after successful login"),
    assertOn('[data-kref="e1"]', "Dashboard", "User is on Dashboard page after successful login"),
    assertOn('[data-kref="e1"]', "Dashboard", "Dashboard is displayed"),
    DONE,
  ])
  expect(page.assertTextCalls.length).toBe(1)
  expect(out.status).toBe("crystallized")
})

// ── (2) skipped, not failed; and absent from the trajectory ───────────────────────────────────────

test("(2) a de-duplicated check is recorded as skipped (never failed) and does not reach the saved steps", async () => {
  const page = makeDashboardPage()
  const check = assertOn("#pageTitle", "Dashboard", "User is on Dashboard page after successful login")
  const { out } = await drive("proj_dedup_2", page, [check, check, check, DONE])

  const asserts = out.steps.filter((s: any) => s.op === "assert")
  expect(asserts.length).toBe(3)                                    // all three proposals are logged
  expect(asserts.filter((s: any) => s.outcome === "executed").length).toBe(1)
  const skipped = asserts.filter((s: any) => s.outcome === "skipped")
  expect(skipped.length).toBe(2)
  // Skipped, never failed — the checkpoint stands.
  expect(skipped.every((s: any) => /already passed/i.test(String(s.skipNote ?? "")))).toBe(true)
  expect(asserts.some((s: any) => s.outcome === "failed")).toBe(false)
})

// ── (3) Layer 2: the model is told the checkpoint is verified ─────────────────────────────────────

test("(3) Layer 2: after a check passes, every later model turn carries the verified-checkpoint note", async () => {
  const page = makeDashboardPage()
  const check = assertOn("#pageTitle", "Dashboard", "User is on Dashboard page after successful login")
  const { histories } = await drive("proj_dedup_3", page, [check, check, DONE])

  // Turn 1 cannot know anything yet.
  expect(histories[0]!.some((h) => /^\(verified:/.test(h))).toBe(false)
  // Every turn after the check passed names the checkpoint and tells the model not to repeat it.
  const later = histories.slice(1)
  expect(later.length).toBeGreaterThan(0)
  for (const h of later) {
    const note = h.find((line) => /^\(verified:/.test(line))
    expect(note).toBeDefined()
    expect(note!).toContain("User is on Dashboard page after successful login")
    expect(note!).toContain("Do NOT check it again")
  }
})

// ── (4) a real page change re-opens the check ─────────────────────────────────────────────────────

test("(4) a genuine page change re-opens the same check — re-verification still runs", async () => {
  const page = makeDashboardPage()
  const check = assertOn("#pageTitle", "Dashboard", "User is on Dashboard page after successful login")
  let turn = 0
  const model: AuthorModel = async () => {
    turn++
    // The loop snapshots the DOM at the TOP of each iteration, before calling the model. Mutating during turn 1
    // therefore lands in the snapshot that turn 2's check is judged against — a real change between the two checks.
    if (turn === 1) page.mutate('<div id="toast">Saved</div>')
    return { action: turn >= 3 ? DONE : check, costUsd: 0 }
  }
  const out = await authorTrail("proj_dedup_4", { name: "Login", objective: "Verify successful login and landing on Dashboard page", baseUrl: "https://app.test/dashboard" }, {
    model,
    verifier: async () => ({ achieved: true, reason: "", costUsd: 0 }),
    browserFactory: async () => handleFor(page),
    shotUploader: async () => ({ key: "k" }),
    ...noSleep,
    verificationVision: false as const,
    headless: true,
  })
  expect(page.assertTextCalls.length).toBe(2)                      // ran before the change and again after it
  expect(out.status).toBe("crystallized")
})

// ── (4b) navigation clears the registry ───────────────────────────────────────────────────────────

test("(4b) navigating away and back re-opens the check — the registry is cleared on navigate", async () => {
  // The URL and the DOM are IDENTICAL either side of the round trip, so only `passedAsserts = []` on navigate
  // can explain a second execution. Without it the key and the domKey would both match and the check be skipped.
  const page = makeDashboardPage()
  const check = assertOn("#pageTitle", "Dashboard", "User is on Dashboard page after successful login")
  const goto = (u: string): AuthorAction => ({ op: "navigate", selector: null, value: null, url: u, checkpoint: null, rationale: "go" } as unknown as AuthorAction)
  const { out } = await drive("proj_dedup_4b", page, [check, goto("https://app.test/reports"), goto("https://app.test/dashboard"), check, DONE])

  expect(page.assertTextCalls.length).toBe(2)
  expect(out.status).toBe("crystallized")
})

// ── (5) different checks on one page are independent ──────────────────────────────────────────────

test("(5) a DIFFERENT check on the same unchanged page still executes normally", async () => {
  const page = makeDashboardPage()
  const { out } = await drive("proj_dedup_5", page, [
    assertOn("#pageTitle", "Dashboard", "the Dashboard heading is shown"),
    assertOn("#userName", "Raghu", "the signed-in user's name is shown"),   // different element, different text
    assertOn("#pageTitle", "Dashboard", "the Dashboard heading is shown"),  // repeat of the first — skipped
    DONE,
  ])
  expect(page.assertTextCalls.length).toBe(2)
  expect(page.assertTextCalls.map((c) => c.selector)).toEqual(["#pageTitle", "#userName"])
  expect(out.status).toBe("crystallized")
})

test("(5b) two visibility checks (no expected text) on different elements both execute", async () => {
  const page = makeDashboardPage()
  await drive("proj_dedup_5b", page, [
    assertOn("#pageTitle", null, "the heading is visible"),
    assertOn("#navDash", null, "the Dashboard link is visible"),
    assertOn("#pageTitle", null, "the heading is visible"),   // repeat — skipped
    DONE,
  ])
  expect(page.assertVisibleCalls).toEqual(["#pageTitle", "#navDash"])
})

// ── (6) a failed check is never remembered as passed ──────────────────────────────────────────────

test("(6) a check that FAILED is not remembered as verified — the retry executes it again", async () => {
  const page = makeDashboardPage({ failAssertUntilCall: 2 })    // the first call throws, the second succeeds
  const check = assertOn("#pageTitle", "Dashboard", "User is on Dashboard page after successful login")
  await drive("proj_dedup_6", page, [check, check, check, DONE])

  // The failure must NOT have been recorded as a pass, so the next proposal really ran.
  expect(page.assertTextCalls.length).toBeGreaterThanOrEqual(2)
})
