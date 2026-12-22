import { test, expect } from "bun:test"
import { buildJourney } from "./trail-journey"

const shot = (i: number) => `/api/trails/author/s1/steps/${i}/screenshot`
const base = { id: "s1", status: "crystallized", verificationVerdict: "green" as const, objectiveVerified: true }
const step = (idx: number, o: any = {}) => ({ idx, op: "click", selector: "#b" + idx, value: null, url: "https://x/p", rationale: "r" + idx, ok: true, ...o })

test("all executed + verified -> success, counts and evidence URLs", () => {
  const j = buildJourney({ ...base, steps: [step(0, { screenshotKey: "k0" }), step(1)] }, { intent: "do the thing" }, shot)
  expect(j.status).toBe("success")
  expect(j.counts).toEqual({ executed: 2, skipped: 0, failed: 0 })
  expect(j.steps[0].screenshotUrl).toBe(shot(0))
  expect(j.steps[1].screenshotUrl).toBeUndefined()
  expect(j.objective).toBe("do the thing")
})

test("a skipped step is shown as skipped (never as executed) and makes the journey partial", () => {
  const j = buildJourney({ ...base, steps: [step(0), step(1, { ok: false, outcome: "skipped", skipNote: "skipped: already clicked" })] }, { intent: "x" }, shot)
  expect(j.steps[1].outcome).toBe("skipped")
  expect(j.steps[1].skipNote).toContain("already clicked")
  expect(j.counts).toEqual({ executed: 1, skipped: 1, failed: 0 })
  expect(j.status).toBe("partial")
  expect(j.statusReason).toContain("skipped")
})

test("a failed step -> partial with the error kept; legacy steps without `outcome` still classify from ok", () => {
  const j = buildJourney({ ...base, steps: [step(0), step(1, { ok: false, error: "navigation blocked" })] }, { intent: "x" }, shot)
  expect(j.steps[1].outcome).toBe("failed")
  expect(j.steps[1].error).toBe("navigation blocked")
  expect(j.status).toBe("partial")
})

test("red verification replay -> failed; unverified objective -> partial; amber -> partial", () => {
  expect(buildJourney({ ...base, verificationVerdict: "red", steps: [step(0)] }, { intent: "x" }, shot).status).toBe("failed")
  expect(buildJourney({ ...base, objectiveVerified: false, steps: [step(0)] }, { intent: "x" }, shot).status).toBe("partial")
  expect(buildJourney({ ...base, verificationVerdict: "amber", steps: [step(0)] }, { intent: "x" }, shot).status).toBe("partial")
})

test("an authoring session that stalled/failed -> failed with its reason", () => {
  const j = buildJourney({ id: "s1", status: "stalled", stallReason: "stopped at the login wall", steps: [step(0, { ok: false, error: "boom" })] }, { name: "N" }, shot)
  expect(j.status).toBe("failed")
  expect(j.statusReason).toBe("stopped at the login wall")
  expect(j.objective).toBe("N")
})
