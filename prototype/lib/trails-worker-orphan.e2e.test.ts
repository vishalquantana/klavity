// B-02: a Node walk worker must not outlive the server. REAL worker process (lib/walk-worker.ts bundled for Node) + real Chromium + the replay-baseline fixture.
// The server's end of the worker's stdin is closed (what the OS does when the server stops, crashes or is killed): the worker must ABORT the walk (it ends at the
// next step boundary, red, "cancelled") and exit, instead of silently finishing the whole walk unattended (observed on Linux; on Windows the OS killed it with the server).
// Only the worker THIS test spawned is involved. Local Chromium (test environment), temp DB, fixture on 127.0.0.1, no real data.
// Run: bun test ./lib/trails-worker-orphan.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { spawn } from "node:child_process"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-worker-orphan-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.from("autosims-orphan-32bytesecretxxxxx").toString("base64")
await import("./test-walk")   // FIRST: blanks the S3 env (hermetic)
const D = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const T = await import("./trails")
const { ensureWorkerBundle } = await import("./walk-node-bridge")

const RUN = Bun.argv.some((a) => a.includes("trails-worker-orphan.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const PORT = 18783
const ROOT = `http://127.0.0.1:${PORT}/`
let db: any
let fixture: ReturnType<typeof Bun.spawn> | null = null
beforeAll(async () => {
  db = D.reconnectDb("file:" + file); await D.applySchema(db); await D.migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-replay-baseline.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(ROOT + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

const tgt = (name: string, sel: string) => ({ role: "status", accessibleName: name, text: name, resolvedSelector: sel })
const nav = (path: string) => ({ action: "navigate", actionValue: ROOT + path, url: ROOT + path, domHash: "n" })
const assertOk = (path: string) => ({ action: "assert", url: ROOT + path, domHash: "a", checkpoint: { kind: "textEquals", value: "slow-arrived", description: "slow page arrived" }, target: tgt("slow-arrived", "#ok") })

async function until(cond: () => Promise<boolean>, ms: number, step = 100) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await cond()) return true; await Bun.sleep(step) } return false }

test("[REGRESSION B-02] the server's end of the worker pipe closes mid-walk: the worker aborts the walk (red 'cancelled', later steps NOT run) and exits; it does not finish the walk unattended", async () => {
  const projectId = "proj_orphan_1"
  // 5 steps, each a 3 s page: an unattended walk would take ~15 s and end GREEN; an aborted one stops at a step boundary soon after the pipe closes.
  const steps = [nav("slow?ms=3000"), assertOk("slow?ms=3000"), nav("slow?ms=3000"), assertOk("slow?ms=3000"), nav("slow?ms=3000")]
  const { trailId } = await crystallize(projectId, { name: "orphan", baseUrl: ROOT, authorKind: "llm", steps })
  await T.setTrailStatus(projectId, trailId, "active")
  const bundle = await ensureWorkerBundle()
  const protoDir = resolve(import.meta.dir, "..")
  const child = spawn(process.env.NODE_BIN || "node", [bundle], {
    cwd: protoDir, stdio: ["pipe", "pipe", "pipe"], windowsHide: true,
    env: { ...process.env, KLAV_WALK_LIB_DIR: import.meta.dir, KLAV_TEST_PARENT: "1", KLAV_WALK_ORPHAN_GRACE_MS: "20000" },
  })
  let out = "", err = ""
  child.stdout.on("data", (d) => { out += d }); child.stderr.on("data", (d) => { err += d })
  const exited = new Promise<{ code: number | null }>((r) => child.on("close", (code) => r({ code })))
  child.stdin.write(JSON.stringify({ projectId, trailId, opts: { fixtureUrl: ROOT, deadlineMs: 120_000 } }) + "\n")
  const rowOf = async () => (await db.execute({ sql: `SELECT id, status, summary_json FROM trail_runs WHERE trail_id=? ORDER BY started_at DESC LIMIT 1`, args: [trailId] })).rows[0] as any
  expect(await until(async () => { const r = await rowOf(); return !!r && String(r.status) === "running" }, 30_000)).toBe(true)
  // let the first slow page start, then simulate the server going away
  await Bun.sleep(1500)
  const t0 = Date.now()
  child.stdin.end()
  const ended = await Promise.race([exited, Bun.sleep(45_000).then(() => null)])
  console.log(`[orphan] worker exit after pipe close: ${ended ? `code ${ended.code} after ${Date.now() - t0} ms` : "STILL RUNNING after 45 s"}; stderr tail: ${err.trim().split("\n").slice(-2).join(" | ").slice(0, 200)}`)
  if (!ended) { try { child.kill("SIGKILL") } catch {} }
  expect(ended).not.toBeNull()
  const row = await rowOf()
  const summary = row.summary_json ? JSON.parse(String(row.summary_json)) : {}
  expect(String(row.status)).toBe("red")                       // NOT green: the walk was aborted, not finished unattended (before the fix this was green after ~15 s)
  expect(String(summary.error ?? "")).toMatch(/cancel/i)
  const done = await db.execute({ sql: `SELECT COUNT(*) AS c FROM run_steps WHERE run_id=?`, args: [String(row.id)] })
  expect(Number((done.rows[0] as any).c)).toBeLessThan(5)      // later steps never ran
  expect(Date.now() - t0).toBeLessThan(30_000)
}, 120_000)
