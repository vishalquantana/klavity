// Replay sign-in waiting against REAL Chromium and a local disposable fixture (test-fixtures/slow-login/index.html - no network, no real data).
// Run explicitly: bun test ./lib/trails-runner-auth-wait.e2e.test.ts   (skipped in the full suite, like the other runner e2e files).
//
// Regression for session auth_ad118728: the replay clicked Login and went straight on; when the sign-in did not complete it kept going and
// attempted the business step (COMPLETE) anyway. Now: wait for a real transition; on timeout/rejection stop BEFORE any business step.
import { test as bunTest, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const file = join(tmpdir(), `klav-authwait-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.AUTOSIM_AUTH_WAIT_MS = "3000"      // the "never signs in" case must not take the production 20 s

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const { crystallize } = await import("./trails-crystallize")
const { walkTrail: walkInProcess } = await import("./trails-runner")
const { shouldUseNodeWalkWorker, walkTrailViaNode } = await import("./walk-node-bridge")
// Playwright cannot drive a browser under Bun on Windows, so (as in production) the walk runs in the Node worker there.
const walkTrail = shouldUseNodeWalkWorker() ? walkTrailViaNode : walkInProcess
const T = await import("./trails")

const RUN = Bun.argv.some((a) => a.includes("trails-runner-auth-wait.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite; run bun test ./lib/trails-runner-auth-wait.e2e.test.ts)`, ...rest)) as typeof bunTest

const page = (mode: string) => pathToFileURL(resolve(import.meta.dir, "..", "test-fixtures", "slow-login", "index.html")).href + "?mode=" + mode

async function makeTrail(tag: string, mode = "slow") {
  const base = page(mode)
  const t = (role: string, name: string, sel: string, extra: Record<string, unknown> = {}) => ({ role, accessibleName: name, text: name, resolvedSelector: sel, ...extra })
  const { trailId } = await crystallize("proj_" + tag, {
    name: tag, baseUrl: base, authorKind: "llm",
    steps: [
      { action: "type", actionValue: "demo-password", url: base, domHash: "s0", target: t("textbox", "Password", "#pw", { inputType: "password" }) },
      { action: "click", url: base, domHash: "s1", target: t("button", "Login", "#login") },
      { action: "type", actionValue: "000000", url: base, domHash: "s2", target: t("textbox", "Verification code", "#code") },
      { action: "click", url: base, domHash: "s3", target: t("button", "Submit", "#submit") },
      { action: "click", url: base, domHash: "s4", target: t("button", "COMPLETE", "#complete") },
      { action: "assert", checkpoint: { description: "completed" }, url: base, domHash: "s5", target: t("paragraph", "Completed: 1", "#done") },
    ],
  })
  return trailId
}

test("slow sign-in (code page ~1.5 s after Login, app ~0.8 s after Submit): the replay waits for each transition and finishes GREEN", async () => {
  const trailId = await makeTrail("slow")
  const summary = await walkTrail("proj_slow", trailId, { fixtureUrl: page("slow"), deadlineMs: 60_000 })
  expect(summary.verdict).toBe("green")
  expect(summary.steps.length).toBe(6)
}, 90_000)

test("sign-in that never completes: the walk stops after the Login step - the business step (COMPLETE) is never attempted", async () => {
  const trailId = await makeTrail("stuck")
  const summary = await walkTrail("proj_stuck", trailId, { fixtureUrl: page("stuck"), deadlineMs: 60_000 })
  expect(summary.verdict).toBe("red")
  expect(summary.steps.length).toBe(2)                       // type password, click Login - nothing after
  const walk = await T.getWalk("proj_stuck", summary.runId)
  expect((walk?.summary as any)?.error).toBe("auth_incomplete")
  expect(String((walk?.summary as any)?.authIncomplete)).toContain("did not complete")
  expect(summary.reasons.join(" ")).toContain("Sign-in did not complete")
}, 90_000)

test("sign-in rejected by the site (Invalid password alert): the walk stops at once with a rejection reason, before any business step", async () => {
  const trailId = await makeTrail("reject")
  const t0 = Date.now()
  const summary = await walkTrail("proj_reject", trailId, { fixtureUrl: page("reject"), deadlineMs: 60_000 })
  expect(summary.verdict).toBe("red")
  expect(summary.steps.length).toBe(2)
  const walk = await T.getWalk("proj_reject", summary.runId)
  expect(String((walk?.summary as any)?.authIncomplete)).toContain("rejected")
  expect(Date.now() - t0).toBeLessThan(2900 + 15_000)         // well before the 20 s production wait would elapse
}, 90_000)

test("a failing business click (COMPLETE disabled) is attempted ONCE - never auto-retried - and the reason says so", async () => {
  const trailId = await makeTrail("nodup", "disabled")
  const summary = await walkTrail("proj_nodup", trailId, { fixtureUrl: page("disabled"), deadlineMs: 90_000 })
  expect(summary.verdict).toBe("red")
  const failed = summary.steps.filter((x: any) => x.verdict === "red")
  expect(failed.length).toBeGreaterThanOrEqual(1)   // COMPLETE itself (+ the downstream assert cascading from it)
  // The click timed out (disabled button: one 15s actionability wait). Retryable errors get 2 extra attempts (~45s total) - a business click gets exactly one.
  const rows = await T.listRunSteps("proj_nodup", summary.runId)
  const complete = rows.find((r: any) => r.idx === 4)!
  expect(complete.verdict).toBe("red")
  expect((complete.evidence as any).durationMs).toBeLessThan(30_000)
}, 120_000)

test("a step whose secret was not stored ({{redacted:otp}}) fails with a clear reason instead of typing the marker into the page", async () => {
  const base = page("slow")
  const { trailId } = await crystallize("proj_redacted", {
    name: "redacted", baseUrl: base, authorKind: "llm",
    steps: [{ action: "type", actionValue: "{{redacted:password}}", url: base, domHash: "r0", target: { role: "textbox", accessibleName: "Password", text: "Password", resolvedSelector: "#pw", inputType: "password" } }],
  })
  const summary = await walkTrail("proj_redacted", trailId, { fixtureUrl: base, deadlineMs: 30_000 })
  expect(summary.verdict).toBe("red")
  const steps = await T.listRunSteps?.("proj_redacted", summary.runId).catch(() => null)
  if (steps) expect(JSON.stringify(steps)).toContain("saved test-account credential")
}, 60_000)
