// Layer D: Tier-2 vision heal / regression / low-confidence, end-to-end against REAL Chromium.
// The VisionResolver is INJECTED as a mock — NO real network. Proves the runner's Tier-0/1-exhausted
// handoff becomes a real AMBER heal (never green), a grounded regression finding, or a queue-only
// amber_heal — and that with NO resolver the behavior is the unchanged Layer C RED + needsVision.
import { test as bunTest, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const file = join(tmpdir(), `klav-runner-vision-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })

const T = await import("./trails")
const { crystallize } = await import("./trails-crystallize")
const { inProcessWalkOnly } = await import("./test-walk")   // hermetic local-disk storage (see test-walk.ts)
const inproc = await inProcessWalkOnly()   // EVERY test here injects a vision FUNCTION: in-process walk only, so the file is skipped on bun+win32 (runs on Linux CI)
const walkTrail = inproc.walkTrail
const test = (inproc.skip ? ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped on bun+win32: ${inproc.reason})`, ...rest)) : bunTest) as typeof bunTest
import type { VisionResolver } from "./trails-vision"

// Helper: crystallize + activate (domain: just-crystallized → draft; only active trails file findings).
async function crystallizeActive(proj: string, traj: Parameters<typeof crystallize>[1]) {
  const result = await crystallize(proj, traj)
  await T.setTrailStatus(proj, result.trailId, "active")
  return result
}

const FIX = (name: string) => pathToFileURL(resolve(import.meta.dir, "..", "test-fixtures", name)).href
const PROJ = "proj_vis"

// A single-step trail whose Sign-in target resolves Tier-0 (#signin) on the BASELINE fixture, but is
// undiscoverable by Tier-0/1 on the MOVED/REMOVED fixtures (id/testid/role-name/text/structure all
// changed or gone) — so ONLY the (mock) vision can place it. Mirrors the real crystallize signature:
// crystallize(projectId, Trajectory{ steps[].target.resolvedSelector }).
async function seedTrail(): Promise<string> {
  const { trailId } = await crystallizeActive(PROJ, {
    name: "Sign in",
    baseUrl: FIX("checkout-mockup.html"),
    authorKind: "llm",
    steps: [
      { action: "click", intent: "click the Sign in button", url: FIX("checkout-mockup.html"), domHash: "h0",
        target: { role: "button", accessibleName: "Sign in", text: "Sign in", testId: "signin-btn", resolvedSelector: "#signin" } },
    ],
  } as any)
  return trailId
}

// A single-step ASSERT trail whose checkpoint target resolves Tier-0 (#signin) on the BASELINE
// fixture but is gone from every Tier-0/1 anchor on the moved/removed fixtures — so it reaches the
// vision tier. §6.5: an assert whose target is gone is a HARD checkpoint failure and must NEVER be
// vision-downgraded to amber_heal, regardless of what the model classifies.
async function seedAssertTrail(): Promise<string> {
  const { trailId } = await crystallizeActive(PROJ, {
    name: "Sign in visible",
    baseUrl: FIX("checkout-mockup.html"),
    authorKind: "llm",
    steps: [
      { action: "assert", intent: "the Sign in button is visible", url: FIX("checkout-mockup.html"), domHash: "h0",
        checkpoint: { description: "Sign in button visible" },
        target: { role: "button", accessibleName: "Sign in", text: "Sign in", testId: "signin-btn", resolvedSelector: "#signin" } },
    ],
  } as any)
  return trailId
}

// A 2-step trail: step 0 clicks the (vision-resolved) Sign in; step 1 types into #email which still
// exists Tier-0 on the moved fixture. Used to prove the walk CONTINUES past a failing vision step.
async function seedTwoStepTrail(): Promise<string> {
  const { trailId } = await crystallizeActive(PROJ, {
    name: "Sign in then type",
    baseUrl: FIX("checkout-mockup.html"),
    authorKind: "llm",
    steps: [
      { action: "click", intent: "click the Sign in button", url: FIX("checkout-mockup.html"), domHash: "h0",
        target: { role: "button", accessibleName: "Sign in", text: "Sign in", testId: "signin-btn", resolvedSelector: "#signin" } },
      { action: "type", intent: "type the email", url: FIX("checkout-mockup.html"), domHash: "h1", actionValue: "a@b.test",
        target: { role: "textbox", accessibleName: "Email", text: "", testId: "email-input", resolvedSelector: "#email" } },
    ],
  } as any)
  return trailId
}

// A 2-step trail proving the heal is a TRUE end-to-end action, not a resolve-and-click no-op: step 0
// heals+clicks the (moved) Sign in; clicking #totally-new-id un-hides #checkout. Step 1 asserts the
// now-revealed #add-plan is visible — Tier-0 on the moved fixture, so it only passes if the healed
// click actually fired its onclick.
async function seedHealThenEffectTrail(): Promise<string> {
  const { trailId } = await crystallizeActive(PROJ, {
    name: "Sign in then checkout visible",
    baseUrl: FIX("checkout-mockup.html"),
    authorKind: "llm",
    steps: [
      { action: "click", intent: "click the Sign in button", url: FIX("checkout-mockup.html"), domHash: "h0",
        target: { role: "button", accessibleName: "Sign in", text: "Sign in", testId: "signin-btn", resolvedSelector: "#signin" } },
      { action: "assert", intent: "the Add plan button is visible after sign in", url: FIX("checkout-mockup.html"), domHash: "h1",
        checkpoint: { description: "Add plan visible" },
        target: { role: "button", accessibleName: "Add the $20 plan", text: "Add $20 plan", testId: "add-plan-btn", resolvedSelector: "#add-plan" } },
    ],
  } as any)
  return trailId
}

// Resolver that throws — simulates a timed-out / malformed / network-erroring vision call.
const visionThrows: VisionResolver = async () => { throw new Error("vision upstream 503 / timeout") }

const visionHeal: VisionResolver = async () => ({ found: true, selector: "#totally-new-id", confidence: 0.95, classification: "moved", rationale: "the Sign in button moved into the top bar" })
const visionRemoved: VisionResolver = async () => ({ found: false, selector: null, confidence: 0.9, classification: "removed", rationale: "no Sign in affordance exists anymore" })
const visionLowConf: VisionResolver = async () => ({ found: true, selector: "#maybe", confidence: 0.6, classification: "moved", rationale: "unsure" })

test("Tier-2 heal → AMBER (never green), selector persisted, llmCalls=1, no finding", async () => {
  const trailId = await seedTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-moved.html"), vision: visionHeal })
  expect(walk.verdict).toBe("amber")
  expect(walk.llmCalls).toBe(1)
  const steps = await T.listRunSteps(PROJ, walk.runId)
  expect(steps[0].verdict).toBe("amber"); expect(steps[0].tier).toBe("vision"); expect(steps[0].healed).toBe(true)
  expect((steps[0].evidence as any).toSelector).toBe("#totally-new-id")
  expect(await T.listFindings(PROJ)).toHaveLength(0) // a heal is not a bug
  // The healed selector is persisted so the next walk is Tier 0 again.
  const cache = await T.getCacheForStep(PROJ, steps[0].stepId)
  expect(cache?.resolvedSelector).toBe("#totally-new-id")
  expect(cache?.source).toBe("heal")
})

test("Tier-2 heal is a true end-to-end action (its click has the intended observable DOM effect)", async () => {
  const trailId = await seedHealThenEffectTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-moved.html"), vision: visionHeal })
  const steps = await T.listRunSteps(PROJ, walk.runId)
  // Step 0 healed via vision (AMBER click).
  const s0 = steps.find((s) => s.idx === 0)!
  expect(s0.healed).toBe(true); expect(s0.verdict).toBe("amber")
  // Step 1 asserts #add-plan (revealed only by the healed click's onclick) is visible → GREEN.
  // If the heal were a resolve-and-click no-op, #checkout stays hidden and this assert would be RED.
  const s1 = steps.find((s) => s.idx === 1)!
  expect(s1.verdict).toBe("green")
})

test("Tier-2 regression → RED + grounded finding (auto-file-eligible kind)", async () => {
  const trailId = await seedTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-removed.html"), vision: visionRemoved })
  expect(walk.verdict).toBe("red"); expect(walk.llmCalls).toBe(1)
  const fs = await T.listFindings(PROJ, { status: "queued" })
  const f = fs.find((x) => x.kind === "regression")
  expect(f).toBeTruthy()
  expect(f!.groundQuote).toContain("Sign in")
})

// [KNOWN D-1 stale expectation] This test predates the sign-in transition wait. Its only step clicks a button labelled "Sign in"; with a low-confidence vision answer the click is NOT
// performed (correct), so the page still shows the sign-in screen and the runner now ends the walk RED after 20 s ("Sign-in did not complete ... stopped before any business step") instead
// of the AMBER this test expected. Identical on pristine Dev a4a5dcf8 (Linux), so it is not caused by the AutoSims working tree. Phase 0 records the CURRENT behaviour; whether the
// walk should be amber here or the fixture should use a non-login control is a product/test decision (roadmap D-1). Everything else the test protected is still asserted.
test("[KNOWN D-1] Tier-2 low confidence: element NOT acted on, 1 vision call, finding queued; the walk ends RED at the sign-in wait (was AMBER before the sign-in wait existed)", async () => {
  const trailId = await seedTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-moved.html"), vision: visionLowConf })
  expect(walk.verdict).toBe("red")
  expect(walk.reasons.join(" ")).toMatch(/Sign-in did not complete/)
  expect(walk.llmCalls).toBe(1)
  const steps = await T.listRunSteps(PROJ, walk.runId)
  expect(steps[0].healed).toBe(false) // an unconfirmed target is never acted on / persisted
  const fs = await T.listFindings(PROJ)
  expect(fs.some((x) => x.kind === "amber_heal")).toBe(true)
})

// ── §6.5 trust guardrail: a gone-assert is ALWAYS a hard RED regression, never amber_heal ──
// Even when the vision model says "moved" (would-be heal) OR returns low-confidence, an ASSERT whose
// target could not be deterministically resolved is a checkpoint failure. It must short-circuit to
// RED + a kind 'regression' finding and never resolve to amber_heal / never be acted on.
test("gone ASSERT under visionHeal('moved') → RED regression, NEVER amber heal", async () => {
  const trailId = await seedAssertTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-moved.html"), vision: visionHeal })
  expect(walk.verdict).toBe("red")
  const steps = await T.listRunSteps(PROJ, walk.runId)
  expect(steps[0].verdict).toBe("red")
  expect(steps[0].healed).toBe(false)
  expect(steps[0].diagnosis).toBe("regression")
  // Findings are project-scoped & accumulate across tests — scope assertions to THIS run's step.
  const fs = (await T.listFindings(PROJ)).filter((x) => x.stepId === steps[0].stepId && x.runId === walk.runId)
  expect(fs.some((x) => x.kind === "regression")).toBe(true)
  expect(fs.some((x) => x.kind === "amber_heal")).toBe(false)
})

test("gone ASSERT under visionLowConf → RED regression, NEVER amber heal", async () => {
  const trailId = await seedAssertTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-moved.html"), vision: visionLowConf })
  expect(walk.verdict).toBe("red")
  const steps = await T.listRunSteps(PROJ, walk.runId)
  expect(steps[0].verdict).toBe("red")
  expect(steps[0].diagnosis).toBe("regression")
  const fs = (await T.listFindings(PROJ)).filter((x) => x.stepId === steps[0].stepId && x.runId === walk.runId)
  expect(fs.some((x) => x.kind === "regression")).toBe(true)
  expect(fs.some((x) => x.kind === "amber_heal")).toBe(false)
})

// ── Per-step resilience: a throwing resolver fails only ITS step; the walk still finalizes & continues ──
test("throwing vision resolver → that step RED with error evidence, walk continues + finalizes", async () => {
  const trailId = await seedTwoStepTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-moved.html"), vision: visionThrows })
  // The run must be finalized (not left 'running') and roll up RED.
  expect(walk.verdict).toBe("red")
  const run = await T.getWalk(PROJ, walk.runId)
  expect(run?.status).not.toBe("running")
  const steps = await T.listRunSteps(PROJ, walk.runId)
  // The walk did NOT abort after the failing step 0 — step 1 ran too.
  expect(steps.length).toBe(2)
  const s0 = steps.find((s) => s.idx === 0)!
  expect(s0.verdict).toBe("red")
  expect(s0.tier).toBe("vision")
  expect((s0.evidence as any).needsVision).toBe(true)
  expect((s0.evidence as any).error).toContain("503")
  // Step 1 (#email exists Tier-0 on the moved fixture) still ran GREEN — the walk continued.
  const s1 = steps.find((s) => s.idx === 1)!
  expect(s1.verdict).toBe("green")
})

test("no vision resolver → unchanged RED + needsVision (backward compatible)", async () => {
  const trailId = await seedTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-removed.html") })
  expect(walk.verdict).toBe("red")
  expect(walk.llmCalls).toBe(0)
  const steps = await T.listRunSteps(PROJ, walk.runId)
  expect((steps[0].evidence as any).needsVision).toBe(true)
})

// ── Kref fallback chain: structuralPathFor fires when element has no id/testid/aria-label ──
// The vision model returns a kref selector for a bare button. stableSelectorFor returns null
// (no stable handle). fp is null (bare trail seeded without a fingerprint). structuralPathFor
// must fire as the last resort: the persisted cache row must contain NO "data-kref" substring.
test("kref heal on bare element (no id/testid/aria-label, null fp) → structural path in cache, no kref", async () => {
  const FIX_BARE = pathToFileURL(resolve(import.meta.dir, "..", "test-fixtures", "checkout-mockup-bare.html")).href
  // Seed a 1-step trail pointing to a selector that will NOT resolve on the bare fixture
  // (forces Tier-0/1 exhaustion → vision tier).  No target fingerprint stored (null fp).
  const { trailId } = await crystallizeActive(PROJ, {
    name: "Bare button heal",
    baseUrl: FIX_BARE,
    authorKind: "llm",
    steps: [
      { action: "click", intent: "click the Confirm button", url: FIX_BARE, domHash: "h0",
        // resolvedSelector is a gone id so Tier 0 misses; no fingerprint signals for Tier 1.
        target: { resolvedSelector: "#gone-selector" } },
    ],
  } as any)

  // Vision resolver: capture the kref snapshot and return the kref for the bare "Confirm" button.
  const visionKrefBare: VisionResolver = async (input) => {
    // The bare button has no stable handle, so it appears in the snapshot by role+text only.
    const ref = input.domSnapshot.match(/button "Confirm" \[ref=(e\d+)\]/)?.[1]
    if (!ref) throw new Error(`"Confirm" button not found in kref snapshot:\n${input.domSnapshot}`)
    return { found: true, selector: `[data-kref="${ref}"]`, confidence: 0.92, classification: "moved", rationale: "bare confirm button found by snapshot ref" }
  }

  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX_BARE, vision: visionKrefBare })
  // Walk must be AMBER (healed) — not RED (failed) or GREEN (impossible for a vision heal).
  expect(walk.verdict).toBe("amber")
  expect(walk.llmCalls).toBe(1)

  const steps = await T.listRunSteps(PROJ, walk.runId)
  const healStep = steps.find((s: any) => s.healed)
  expect(healStep).toBeTruthy()

  // The cache row must NOT contain any "data-kref" substring — the structural path fallback fired.
  const cache = await T.getCacheForStep(PROJ, healStep!.stepId)
  expect(cache).toBeTruthy()
  expect(cache!.resolvedSelector).not.toContain("data-kref")
  // The structural path is a tag:nth-of-type CSS path.
  expect(cache!.resolvedSelector).toMatch(/nth-of-type/)

  // Evidence toSelector must also be free of raw kref.
  expect(JSON.stringify(healStep!.evidence)).not.toContain('[data-kref=')
}, 30000)

test("Tier-2 heal via kref selector persists a STABLE selector to cache + evidence", async () => {
  // Fixture: cached selector #signin is gone from Tier-0/1; the real button is
  // <a id="totally-new-id" ... role="button" aria-label="Account access">Enter</a>.
  // The mock resolver receives the kref snapshot (not raw HTML) and returns a kref selector.
  const visionKref: VisionResolver = async (input) => {
    expect(input.domSnapshot).toContain("[ref=")         // model sees the kref snapshot
    expect(input.domSnapshot).not.toContain("<html")      // not raw HTML
    // Parse the kref ref for the "Account access" button in the snapshot.
    const ref = input.domSnapshot.match(/button "Account access" \[ref=(e\d+)\]/)?.[1]
    if (!ref) throw new Error(`button "Account access" not found in snapshot:\n${input.domSnapshot}`)
    return { found: true, selector: `[data-kref="${ref}"]`, confidence: 0.95, classification: "moved", rationale: "same sign-in affordance moved to nav" }
  }
  const trailId = await seedTrail()
  const walk = await walkTrail(PROJ, trailId, { fixtureUrl: FIX("checkout-mockup-moved.html"), vision: visionKref })
  expect(walk.verdict).toBe("amber")
  // Healed selector persisted as a STABLE selector (not a kref ephemeral).
  const steps = await T.listRunSteps(PROJ, walk.runId)
  const healStep = steps.find((s: any) => s.healed)
  expect(healStep).toBeTruthy()
  const cache = await T.getCacheForStep(PROJ, healStep!.stepId)
  expect(cache!.resolvedSelector).toBe("#totally-new-id")        // converted from kref to #id
  expect(cache!.resolvedSelector).not.toContain("data-kref")
  // Evidence toSelector must also be stable.
  expect(JSON.stringify(healStep!.evidence)).not.toContain("data-kref")
}, 30000)
