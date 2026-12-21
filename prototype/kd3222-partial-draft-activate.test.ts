// KD-3222 regression: activating a stalled "partial draft" must make it the test case's AutoSim.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { readFileSync } from "node:fs"
const file = join(tmpdir(), `klav-kd3222-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.alloc(32, 7).toString("base64")
const { reconnectDb, applySchema, migrateV2 } = await import("./lib/db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const asp = await import("./lib/autosim-projects")
const { createTrail, setTrailStatus, getTrail } = await import("./lib/trails")
const { createAuthorSession, updateAuthorSession } = await import("./lib/trails-author")
const P = "proj_a", OTHER = "proj_b"
const status = async (id: string) => (await getTrail(P, id))!.status

// Same two steps the approve route performs.
async function approve(project: string, trailId: string) { await asp.stampPartialDraftOnApprove(project, trailId); await setTrailStatus(project, trailId, "active") }

async function stalledPartial(tc: string, name = "p") {
  const sess = await createAuthorSession(P, { name, objective: "o", baseUrl: "https://x.test", testCaseId: tc })
  const partial = await createTrail(P, { name, baseUrl: "https://x.test" })
  await updateAuthorSession(P, sess, { trailId: partial, status: "stalled" })
  return partial
}

test("first recording stalls, partial draft activated -> it becomes the test case's AutoSim", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Site" })
  const tc = await asp.createTestCase(P, ap, { name: "Checkout" })
  const partial = await stalledPartial(tc)
  expect(await asp.currentTrailId(P, tc)).toBeNull()            // not filed while it is only a draft (KD-2255)
  await approve(P, partial)
  expect(await status(partial)).toBe("active")
  expect(await asp.currentTrailId(P, tc)).toBe(partial)
  expect((await asp.getTestCase(P, tc))!.trailCount).toBe(1)
})

test("stalled re-record: the working AutoSim is untouched until the draft is activated, then archived", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Rerec" })
  const tc = await asp.createTestCase(P, ap, { name: "Login" })
  const s1 = await createAuthorSession(P, { name: "a", objective: "o", baseUrl: "https://x.test", testCaseId: tc })
  const v1 = await createTrail(P, { name: "v1", baseUrl: "https://x.test" })
  await updateAuthorSession(P, s1, { trailId: v1, status: "crystallized" })
  await setTrailStatus(P, v1, "active")
  const partial = await stalledPartial(tc, "v2")
  expect(await asp.currentTrailId(P, tc)).toBe(v1)
  await approve(P, partial)
  expect(await asp.currentTrailId(P, tc)).toBe(partial)
  expect(await status(v1)).toBe("archived")
})

test("no-ops: trail without an author session, already-linked trail, another project's trail", async () => {
  const ap = await asp.createAutosimProject(P, { name: "Noop" })
  const tc = await asp.createTestCase(P, ap, { name: "T" })
  const loose = await createTrail(P, { name: "loose", baseUrl: "https://x.test" })
  expect(await asp.stampPartialDraftOnApprove(P, loose)).toBe(false)
  const linked = await createTrail(P, { name: "linked", baseUrl: "https://x.test" })
  await asp.setTrailTestCase(P, linked, await asp.getTestCase(P, tc))
  expect(await asp.stampPartialDraftOnApprove(P, linked)).toBe(false)
  const partial = await stalledPartial(tc, "iso")
  expect(await asp.stampPartialDraftOnApprove(OTHER, partial)).toBe(false)   // project-scoped
  expect(await asp.currentTrailId(P, tc)).toBe(linked)
})

test("the approve route files a partial draft before activating it", () => {
  const s = readFileSync(new URL("./server.ts", import.meta.url), "utf8")
  const i = s.indexOf("stampPartialDraftOnApprove(projectId, trail.id)")
  expect(i).toBeGreaterThan(0)
  expect(s.indexOf('setTrailStatus(projectId, trail.id, "active")', i)).toBeGreaterThan(i)
})

test("the draft-review Activate button refreshes the AutoSim projects pane after activating", () => {
  const h = readFileSync(new URL("./public/dashboard.html", import.meta.url), "utf8")
  expect(h).toContain("window.klavAsp.refresh()")
})
