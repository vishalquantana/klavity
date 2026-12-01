// F2 application-side idempotency, LOCAL FIXTURE ONLY (test-fixtures/serve-pending-actions.mjs). Plain HTTP, no browser.
// Requests (completeRequests) are counted separately from business executions (executions) and per-record completions.
import { test, expect, beforeAll, afterAll, beforeEach } from "bun:test"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { rmSync } from "node:fs"

const PORT = 18772
const ROOT = `http://127.0.0.1:${PORT}/`
const STORE = join(tmpdir(), `klav-idem-${Date.now()}.json`)
let fx: ReturnType<typeof Bun.spawn> | null = null
const spawnFx = async (port = PORT) => {
  const p = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(port)], { stdout: "ignore", stderr: "ignore", env: { ...process.env, FIXTURE_IDEM_FILE: STORE } })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/state.json`)).ok) return p } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}
type S = { actions: { id: string; status: string; completions: number }[]; completeRequests: number; applied: number; noop: number; executions: number; replayed: number; joined: number; conflicts: number; uncertainRefused: number; failed?: number; dropped?: number; keys: number }
const state = async (): Promise<S> => (await fetch(ROOT + "state.json")).json() as any
const post = (path: string, init: RequestInit = {}) => fetch(ROOT + path, { method: "POST", ...init })
const complete = (ids: string[], key?: string) => post("complete", { headers: { "content-type": "application/json", ...(key ? { "idempotency-key": key } : {}) }, body: JSON.stringify({ ids }) })
const comp = (s: S, id: string) => s.actions.find((a) => a.id === id)!
beforeAll(async () => { rmSync(STORE, { force: true }); fx = await spawnFx() }, 30_000)
afterAll(() => { try { fx?.kill() } catch {}; rmSync(STORE, { force: true }) })
beforeEach(async () => { await post("reset"); await post("unguarded?mode=on") })   // naive business logic: a repeat execution would really repeat

test("1. one request: one execution, record completed once", async () => {
  const r = await complete(["A-1"], "k1"); expect(r.status).toBe(200)
  const s = await state()
  expect([s.completeRequests, s.executions, s.applied, s.replayed]).toEqual([1, 1, 1, 0])
  expect(comp(s, "A-1")).toMatchObject({ status: "Completed", completions: 1 })
})

test("2. sequential duplicate (same key): original result replayed, business mutation NOT run again", async () => {
  const a = await (await complete(["A-1"], "k1")).json() as any
  const b = await (await complete(["A-1"], "k1")).json() as any
  expect(a).toEqual({ completed: 1, replayed: false })
  expect(b).toEqual({ completed: 1, replayed: true })        // the ORIGINAL result, not "0 completed"
  const s = await state()
  expect([s.completeRequests, s.executions, s.replayed]).toEqual([2, 1, 1])
  expect(comp(s, "A-1").completions).toBe(1)
})

test("2b. control: WITHOUT a key the naive app executes twice (the original problem)", async () => {
  await complete(["A-1"]); await complete(["A-1"])
  const s = await state()
  expect([s.completeRequests, s.executions]).toEqual([2, 2])
  expect(comp(s, "A-1").completions).toBe(2)
})

test("3. concurrent duplicates (same key, overlapping): exactly one execution, all get the same success", async () => {
  await post("exec-delay?ms=400")                              // keep the first execution in flight while the duplicates arrive
  const rs = await Promise.all([1, 2, 3, 4, 5].map(() => complete(["A-1", "A-2"], "kc")))
  const bodies = await Promise.all(rs.map((r) => r.json() as Promise<any>))
  expect(rs.map((r) => r.status)).toEqual([200, 200, 200, 200, 200])
  expect(bodies.every((b) => b.completed === 2)).toBe(true)
  expect(bodies.filter((b) => !b.replayed).length).toBe(1)     // one original, four replays
  const s = await state()
  expect([s.completeRequests, s.executions, s.joined]).toEqual([5, 1, 4])
  expect([comp(s, "A-1").completions, comp(s, "A-2").completions]).toEqual([1, 1])
})

test("4. applied mutation with lost response (drop-next): the resent POST is replayed, one mutation", async () => {
  await post("drop-next")
  const first = await complete(["A-1"], "kd").then((r) => r.status, () => "reset")   // connection destroyed after applying
  expect(first).toBe("reset")
  const resend = await (await complete(["A-1"], "kd")).json() as any                  // what Chromium's transparent resend sends
  expect(resend).toMatchObject({ completed: 1, replayed: true })
  const s = await state()
  expect([s.dropped, s.completeRequests, s.executions, s.applied, s.replayed]).toEqual([1, 2, 1, 1, 1])
  expect(comp(s, "A-1")).toMatchObject({ status: "Completed", completions: 1 })
})

test("5. retry after a CONFIRMED non-application (fail-next): same key executes, then is deduped", async () => {
  await post("fail-next")
  expect((await complete(["A-1"], "kf")).status).toBe(500)
  let s = await state()
  expect([s.executions, s.applied, s.keys]).toEqual([1, 0, 0])   // nothing applied, key released
  expect(comp(s, "A-1").status).toBe("Pending")
  expect((await complete(["A-1"], "kf")).status).toBe(200)       // the retry really performs the mutation
  expect((await (await complete(["A-1"], "kf")).json() as any).replayed).toBe(true)
  s = await state()
  expect([s.completeRequests, s.executions, s.applied]).toEqual([3, 2, 1])
  expect(comp(s, "A-1").completions).toBe(1)
})

test("6. uncertain outcome (crash after apply): never reported as success, never re-executed", async () => {
  await post("crash-next")
  const first = await complete(["A-1"], "ku"); expect(first.status).toBe(409)
  const again = await complete(["A-1"], "ku"); expect(again.status).toBe(409)
  expect(((await again.json()) as any).error).toMatch(/uncertain/)
  const s = await state()
  expect([s.completeRequests, s.executions, s.uncertainRefused]).toEqual([2, 1, 1])
  expect(comp(s, "A-1").completions).toBe(1)                      // applied once; the retry did not run it again
})

test("7. different logical operations on the SAME record: a new key is a new operation and executes", async () => {
  await complete(["A-1"], "op1"); await complete(["A-1"], "op2")
  const s = await state()
  expect([s.executions, s.replayed]).toEqual([2, 0])
  expect(comp(s, "A-1").completions).toBe(2)                      // unguarded app: two intended operations, two executions
})

test("8. different records, different keys: independent; one key cannot be reused for another payload", async () => {
  await complete(["A-1"], "ka"); await complete(["A-2"], "kb")
  let s = await state()
  expect([s.executions, comp(s, "A-1").completions, comp(s, "A-2").completions, comp(s, "A-3").completions]).toEqual([2, 1, 1, 0])
  const clash = await complete(["A-3"], "ka")                     // key "ka" belongs to the A-1 operation
  expect(clash.status).toBe(422)
  s = await state()
  expect([s.conflicts, s.executions, comp(s, "A-3").status]).toEqual([1, 2, "Pending"])
})

test("9. rendered form carries a fresh key per render; form POST is deduped by it (browser-shaped delivery)", async () => {
  const key = (h: string) => /name="idem" id="idem" value="([^"]+)"/.exec(h)![1]
  const k1 = key(await (await fetch(ROOT)).text()), k2 = key(await (await fetch(ROOT)).text())
  expect(k1).not.toBe(k2)
  const body = `ids=A-1&idem=${k1}`
  const f = () => fetch(ROOT + "complete-form", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body, redirect: "manual" })
  expect((await f()).status).toBe(303); expect((await f()).status).toBe(303)
  const s = await state()
  expect([s.completeRequests, s.executions, comp(s, "A-1").completions]).toEqual([2, 1, 1])
  await post("idempotency?mode=off")
  expect(await (await fetch(ROOT)).text()).not.toContain('name="idem"')
})

test("10. keys survive a fixture restart (persisted store): replay after restart does not re-execute", async () => {
  await complete(["A-1"], "kp")
  fx!.kill(); await fx!.exited                                      // wait until the old process is really gone (port released)
  for (let i = 0; i < 40; i++) { try { await fetch(ROOT + "state.json"); await Bun.sleep(100) } catch { break } }
  fx = await spawnFx()                                             // fresh process: records reset, key store reloaded from the file
  const r = await (await complete(["A-1"], "kp")).json() as any
  expect(r).toMatchObject({ completed: 1, replayed: true })        // the stored result, not a new execution
  const s = await state()
  expect([s.executions, comp(s, "A-1").completions]).toEqual([0, 0])
})
