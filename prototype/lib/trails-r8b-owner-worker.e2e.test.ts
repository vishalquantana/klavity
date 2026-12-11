// R8 Step B (#8): the ownership token reaches the ACTUAL Node walk worker process. Proof by effect, fence ON in a temp DB: a worker that received the right token
// can finish its row; a worker given a wrong token (or none) is refused by the fenced finish and the row stays 'running'. Local Chromium, disposable fixture, no real data.
// Run: bun test ./lib/trails-r8b-owner-worker.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-r8b-w-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-r8b-worker-32bytesecret").toString("base64")
const D = await import("./db")
const T = await import("./trails")
const { crystallize } = await import("./trails-crystallize")
const { walkTrailViaNode } = await import("./walk-node-bridge")

const RUN = Bun.argv.some((a) => a.includes("trails-r8b-owner-worker.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest
const PORT = 18779
const BASE = `http://127.0.0.1:${PORT}/`
let db: any; let fixture: ReturnType<typeof Bun.spawn> | null = null
beforeAll(async () => {
  db = D.reconnectDb("file:" + file); await D.applySchema(db); await D.migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { delete process.env.WALK_OWNER_FENCE; try { fixture?.kill() } catch {} })
const status = async (id: string) => String(((await db.execute({ sql: `SELECT status FROM trail_runs WHERE id=?`, args: [id] })).rows[0] as any).status)
const makeTrail = async (tag: string) => (await crystallize("proj_" + tag, { name: tag, baseUrl: BASE, authorKind: "llm", steps: [{ action: "navigate", actionValue: BASE, url: BASE, domHash: "n" }] })).trailId

test("worker with the right token finishes its row; wrong token / no token cannot (fence ON, real worker process)", async () => {
  process.env.WALK_OWNER_FENCE = "1"                       // inherited by the spawned worker through process.env
  const tag = "r8bw"; const trailId = await makeTrail(tag)
  const good = await T.startWalkOwned("proj_" + tag, trailId, "manual")
  const s1 = await walkTrailViaNode("proj_" + tag, trailId, { fixtureUrl: BASE, replay: true, runId: good.runId, _ownerId: good.ownerId, deadlineMs: 60_000 } as any)
  expect(s1.runId).toBe(good.runId)
  expect(await status(good.runId)).not.toBe("running")      // the worker's fenced finish matched owner_id => the token arrived inside the worker
  const bad = await T.startWalkOwned("proj_" + tag, trailId, "manual")
  await walkTrailViaNode("proj_" + tag, trailId, { fixtureUrl: BASE, replay: true, runId: bad.runId, _ownerId: "slotX:" + crypto.randomUUID(), deadlineMs: 60_000 } as any)
  expect(await status(bad.runId)).toBe("running")           // foreign token: finish refused by the fence, row untouched
  const none = await T.startWalkOwned("proj_" + tag, trailId, "manual")
  await walkTrailViaNode("proj_" + tag, trailId, { fixtureUrl: BASE, replay: true, runId: none.runId, deadlineMs: 60_000 } as any)
  expect(await status(none.runId)).toBe("running")          // no token (old-style caller) cannot finish an owned row
}, 150_000)
