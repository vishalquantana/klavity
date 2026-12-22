// Regression tests for lib/test-spawn-guard.ts (Windows test-server process leak). See that file's header for the mechanism.
// These tests only ever signal processes THEY started (by handle or by the pid that process reported about itself) - never anything
// found by name or enumeration - and never touch existing user processes.
import { describe, test, expect } from "bun:test"
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { spawn as nodeSpawn } from "node:child_process"
import * as G from "./test-spawn-guard"

const GUARD_FILE = resolve(import.meta.dir, "test-spawn-guard.ts")
const WIN = process.platform === "win32"
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch { return false } }
async function waitDead(pid: number, ms = 5000) { for (let t = 0; t < ms; t += 50) { if (!alive(pid)) return true; await sleep(50) } return !alive(pid) }
/** A tiny stand-in "server": reports its OWN pid and port on stdout, then serves until killed. */
const SERVER_SRC = `const s = Bun.serve({ port: 0, fetch: () => new Response("ok") }); console.log(JSON.stringify({ pid: process.pid, port: s.port }))`
async function readJsonLine(child: any): Promise<{ pid: number; port: number }> {
  const reader = child.stdout.getReader(); const dec = new TextDecoder(); let buf = ""
  for (let i = 0; i < 100; i++) { const { value, done } = await reader.read(); if (value) buf += dec.decode(value); if (buf.includes("\n") || done) break }
  reader.releaseLock()
  return JSON.parse(buf.trim().split("\n")[0])
}
async function portOpen(port: number) { try { await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(1500) }); return true } catch { return false } }

describe("1/2. launcher rewriting (pure function, any platform)", () => {
  const EXE = "C:\\tools\\bun\\bun.exe"
  test("win32: a leading \"bun\" becomes process.execPath in the ARRAY form; other arguments and options are preserved", () => {
    const opts = { cwd: "C:\\repo", env: { A: "1" }, stdout: "pipe" }
    const out = G.rewriteBunLauncher([["bun", "run", "server.ts"], opts], "win32", EXE)
    expect(out[0]).toEqual([EXE, "run", "server.ts"])
    expect(out[1]).toBe(opts)                                   // the very same options object
    expect(out).toHaveLength(2)
  })
  test("win32: the OBJECT form { cmd: [...] } is rewritten the same way; all other options survive and the input is not mutated", () => {
    const input = { cmd: ["bun", "run", "server.ts"], cwd: "C:\\repo", env: { A: "1" }, stdout: "pipe", stderr: "pipe" }
    const snapshot = JSON.stringify(input)
    const out = G.rewriteBunLauncher([input], "win32", EXE)
    expect(out[0]).toEqual({ cmd: [EXE, "run", "server.ts"], cwd: "C:\\repo", env: { A: "1" }, stdout: "pipe", stderr: "pipe" })
    expect(JSON.stringify(input)).toBe(snapshot)                // original untouched
  })
  test("win32: ONLY an exact leading \"bun\" is rewritten; other executables, look-alikes and non-spawn shapes pass through as the same array", () => {
    for (const a of [[["node", "x.js"]], [[EXE, "run", "x"]], [["bunx", "y"]], [["./bun", "y"]], [[" bun", "y"]], [["BUN", "y"]], [["cmd", "/c", "bun"]], [[]], [{ cmd: ["node"] }], [{ nocmd: 1 }], [undefined]]) {
      expect(G.rewriteBunLauncher(a as any, "win32", EXE)).toBe(a)
    }
  })
})

describe("7. macOS / Linux behaviour is unchanged", () => {
  for (const platform of ["darwin", "linux"]) {
    test(`${platform}: rewriteBunLauncher returns the identical arguments`, () => {
      const a = [["bun", "run", "server.ts"], { cwd: "/x" }]
      expect(G.rewriteBunLauncher(a, platform, "/usr/local/bin/bun")).toBe(a)
      const b = [{ cmd: ["bun", "run", "server.ts"] }]
      expect(G.rewriteBunLauncher(b, platform, "/usr/local/bin/bun")).toBe(b)
    })
    test(`${platform}: installSpawnGuard leaves the target's spawn function untouched and tracks nothing`, () => {
      const calls: any[] = []; const real = (...a: any[]) => { calls.push(a); return { kill() {}, exited: Promise.resolve(0), exitCode: 0 } }
      const target: any = { spawn: real }
      const before = G.ownedChildCount()
      const off = G.installSpawnGuard(target, platform, "/usr/local/bin/bun")
      expect(target.spawn).toBe(real)                            // same reference: not wrapped
      target.spawn(["bun", "run", "server.ts"])
      expect(calls[0][0]).toEqual(["bun", "run", "server.ts"])   // passed through verbatim
      expect(G.ownedChildCount()).toBe(before)
      off()
    })
  }
})

describe("wrapper wiring (fake spawn target, any platform)", () => {
  test("win32 wrapper rewrites both call forms, forwards the options, tracks the returned handle, and uninstalls cleanly", () => {
    const seen: any[] = []; const handle = { kill() {}, exited: new Promise(() => {}), exitCode: null }
    const real = function (...a: any[]) { seen.push(a); return handle }
    const target: any = { spawn: real }
    const off = G.installSpawnGuard(target, "win32", "X:\\bun.exe")
    expect(target.spawn).not.toBe(real)
    const before = G.ownedChildCount()
    expect(target.spawn(["bun", "a"], { cwd: "c" })).toBe(handle)            // returns the real handle
    target.spawn({ cmd: ["bun", "b"], env: { E: "1" } })
    expect(seen[0]).toEqual([["X:\\bun.exe", "a"], { cwd: "c" }])
    expect(seen[1]).toEqual([{ cmd: ["X:\\bun.exe", "b"], env: { E: "1" } }])
    expect(G.ownedChildCount()).toBe(before + 1)                              // same handle twice -> remembered once
    G.killOwnedChildren()
    off()
    expect(target.spawn).toBe(real)
    expect(G.installSpawnGuard(target, "win32")).toBeInstanceOf(Function)      // idempotent: a second install on a wrapped target is a no-op
  })
})

describe.skipIf(!WIN)("end to end on Windows (real processes started by this test only)", () => {
  test("PREMISE: the unguarded name \"bun\" resolves to a launcher shim, so the held handle is NOT the server (the root cause)", async () => {
    const shim = Bun.which("bun")
    if (!shim || !/\.(cmd|bat)$/i.test(shim)) return                       // this machine has bun.exe on PATH directly: nothing to demonstrate
    // pass the resolved shim path (not the bare name) so the guard does not rewrite it
    const child = Bun.spawn([shim, "-e", SERVER_SRC], { stdout: "pipe", stderr: "ignore" })
    let selfPid = 0
    try {
      const info = await readJsonLine(child); selfPid = info.pid
      expect(selfPid).not.toBe(child.pid)                                  // the handle is cmd.exe; the server is its child
    } finally {
      if (selfPid) { try { process.kill(selfPid) } catch {} }              // stop exactly the process this test started (by its own reported pid)
      try { child.kill() } catch {}
      await child.exited.catch(() => {})
    }
  }, 30_000)

  test("3. with the guard, Bun.spawn([\"bun\", ...]) holds the REAL server: its handle pid is the server's own pid", async () => {
    const child = Bun.spawn(["bun", "-e", SERVER_SRC], { stdout: "pipe", stderr: "ignore" })
    let pid = 0
    try {
      const info = await readJsonLine(child); pid = info.pid
      expect(child.pid).toBe(info.pid)                                     // no launcher in between
      expect(await portOpen(info.port)).toBe(true)
    } finally { try { child.kill() } catch {}; await child.exited.catch(() => {}) }
    expect(await waitDead(pid)).toBe(true)
  }, 30_000)

  test("3b. normal test cleanup (`proc.kill()`, exactly what the 153 files do) terminates the actual server process and frees its port", async () => {
    const child = Bun.spawn({ cmd: ["bun", "-e", SERVER_SRC], stdout: "pipe", stderr: "ignore" })   // object call form, too
    const info = await readJsonLine(child)
    expect(await portOpen(info.port)).toBe(true)
    child.kill()
    await child.exited
    expect(await waitDead(info.pid)).toBe(true)                            // the real server process is gone
    expect(await portOpen(info.port)).toBe(false)                          // and its port no longer answers
  }, 30_000)

  test("4. a FORGOTTEN child is stopped by killOwnedChildren() (what the preload's run-wide afterAll calls)", async () => {
    const child = Bun.spawn(["bun", "-e", SERVER_SRC], { stdout: "pipe", stderr: "ignore" })
    const info = await readJsonLine(child)
    expect(alive(info.pid)).toBe(true)
    expect(G.killOwnedChildren()).toBeGreaterThanOrEqual(1)
    expect(await waitDead(info.pid)).toBe(true)
  }, 30_000)

  test("4b. the preload TEARDOWN really runs in a `bun test` run, even after a failing test: a forgotten server is dead when the run ends", async () => {
    const dir = mkdtempSync(join(tmpdir(), "guard-e2e-"))
    try {
      const pidFile = join(dir, "pid.txt")
      writeFileSync(join(dir, "forgetful.test.ts"), `
        import { test, expect } from "bun:test"
        import { writeFileSync } from "node:fs"
        test("starts a server, never kills it, then FAILS", async () => {
          const child = Bun.spawn(["bun", "-e", ${JSON.stringify(SERVER_SRC)}], { stdout: "pipe", stderr: "ignore" })
          const reader = child.stdout.getReader()
          let buf = ""; while (!buf.includes("\\n")) { const { value } = await reader.read(); buf += new TextDecoder().decode(value) }
          writeFileSync(${JSON.stringify(pidFile)}, String(JSON.parse(buf.trim()).pid))
          expect(1).toBe(2)
        })
      `)
      const runner = Bun.spawn([process.execPath, "test", "--preload", GUARD_FILE, join(dir, "forgetful.test.ts")], { cwd: dir, stdout: "ignore", stderr: "ignore" })
      await runner.exited                                                  // the nested run has ended (and its teardown has run)
      expect(existsSync(pidFile)).toBe(true)
      const serverPid = Number(readFileSync(pidFile, "utf8"))
      expect(serverPid).toBeGreaterThan(0)
      expect(await waitDead(serverPid, 8000)).toBe(true)                   // not leaked
    } finally { rmSync(dir, { recursive: true, force: true }) }
  }, 90_000)
})

describe("5. an already-exited child is never terminated again", () => {
  test("a child that exited on its own is not killed again (and is dropped from the set)", async () => {
    const child = nodeFreeExit()
    G.trackChild(child.fake)
    await child.fake.exited
    const before = G.ownedChildCount()
    expect(G.killOwnedChildren()).toBe(0)
    expect(child.killCalls()).toBe(0)
    expect(G.ownedChildCount()).toBeLessThanOrEqual(before)
  })
  test("a child already killed by its test (exitCode null, signalCode set) is not killed again - the Windows PID-reuse guard", () => {
    let calls = 0
    G.trackChild({ exitCode: null, signalCode: "SIGTERM", killed: true, kill() { calls++ }, exited: new Promise(() => {}) })
    expect(G.killOwnedChildren()).toBe(0)
    expect(calls).toBe(0)
  })
  test("a still-running child IS killed exactly once, and a second teardown does nothing", () => {
    let calls = 0
    G.trackChild({ exitCode: null, signalCode: null, kill() { calls++ }, exited: new Promise(() => {}) })
    expect(G.killOwnedChildren()).toBe(1)
    expect(G.killOwnedChildren()).toBe(0)
    expect(calls).toBe(1)
  })
  test.skipIf(!WIN)("real process: a child that exits by itself and is then tracked-teardown is left alone", async () => {
    const child = Bun.spawn(["bun", "-e", "0"], { stdout: "ignore", stderr: "ignore" })
    await child.exited
    expect(child.exitCode).toBe(0)
    expect(G.killOwnedChildren()).toBe(0)
  }, 30_000)
})

describe("6. unrelated processes are never touched", () => {
  test("isFromNodeBuiltin: Bun's node:child_process shim frames are recognised, a direct caller is not", () => {
    const wrapperFrame = "at <anonymous> (C:/repo/prototype/lib/test-spawn-guard.ts:120:9)"
    expect(G.isFromNodeBuiltin([wrapperFrame, "at spawn (node:child_process:679:35)", "at spawn (node:child_process:14:39)"].join("\n"))).toBe(true)
    expect(G.isFromNodeBuiltin([wrapperFrame, "at execFile (node:child_process:59:20)"].join("\n"))).toBe(true)
    expect(G.isFromNodeBuiltin([wrapperFrame, "at <anonymous> (C:/repo/prototype/server.attribution.test.ts:157:14)"].join("\n"))).toBe(false)
    expect(G.isFromNodeBuiltin([wrapperFrame, "at beforeAll (C:/repo/prototype/x.test.ts:5:1)", "at <anonymous> (node:child_process:1:1)"].join("\n"))).toBe(false)  // only the immediate caller counts
    expect(G.isFromNodeBuiltin(["Error", wrapperFrame, "at spawn (node:child_process:679:35)"].join("\n"))).toBe(true)     // with an "Error" header line
    expect(G.isFromNodeBuiltin(["Error", wrapperFrame, "at <anonymous> (C:/repo/x.test.ts:1:1)"].join("\n"))).toBe(false)
    expect(G.isFromNodeBuiltin(undefined)).toBe(false)                                   // no stack: treated as a direct call
    expect(G.isFromNodeBuiltin("")).toBe(false)
  })
  test("a process started OUTSIDE Bun.spawn (node:child_process) is neither tracked nor touched by the guard's teardown", async () => {
    const trackedBefore = G.ownedChildCount()
    const other = nodeSpawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "ignore" })
    try {
      await sleep(300)
      expect(G.ownedChildCount()).toBe(trackedBefore)                                    // the wrapper passed it through untracked
      expect(alive(other.pid!)).toBe(true)
      G.killOwnedChildren()                                                 // guard teardown
      await sleep(300)
      expect(alive(other.pid!)).toBe(true)                                  // still running
    } finally { other.kill(); await waitDead(other.pid!) }                  // stop exactly the one this test started
  }, 30_000)
  test("the guard only ever acts on handles it was given: tracking nothing means killing nothing", () => {
    expect(G.killOwnedChildren()).toBe(0)
  })
  test.skipIf(!WIN)("a child started by Bun.spawn whose test already cleaned it up is not re-signalled, while a different live child is unaffected", async () => {
    const mine = Bun.spawn(["bun", "-e", SERVER_SRC], { stdout: "pipe", stderr: "ignore" })
    const mineInfo = await readJsonLine(mine)
    const bystander = nodeSpawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "ignore" })
    try {
      mine.kill(); await mine.exited
      G.killOwnedChildren()
      expect(await waitDead(mineInfo.pid)).toBe(true)
      expect(alive(bystander.pid!)).toBe(true)
    } finally { bystander.kill(); await waitDead(bystander.pid!) }
  }, 30_000)
})

/** A fake handle that already exited with code 0; counts kill() calls. */
function nodeFreeExit() {
  let calls = 0
  const fake: any = { exitCode: 0, signalCode: null, kill() { calls++ } }
  fake.exited = Promise.resolve(0)
  return { fake, killCalls: () => calls }
}

// ── process-tree cleanup (Windows): a guarded child's kill() / the end-of-run net also take down what the child started ───────────────
// The real leak: a test-spawned server launches a Chromium (puppeteer) and the test kills the server; Chromium survives its parent dying.
// The real-Chromium tests below use a stand-in "server" that does exactly that, and are skipped when Chromium is not installed.
// Everything they signal is a process THIS test started, found through the pids that process reported about itself.
function chromePath(): string | null {
  try { const p = require("playwright").chromium.executablePath(); return p && existsSync(p) ? p : null } catch { return null }
}
const CHROME = WIN ? chromePath() : null
const PROTO_PKG = resolve(import.meta.dir, "..", "package.json")
const FAKE_SERVER_SRC = (chrome: string) => `
  import { createRequire } from "node:module"
  const puppeteer = createRequire(${JSON.stringify(PROTO_PKG)})("puppeteer-core")
  const browser = await puppeteer.launch({ executablePath: ${JSON.stringify(chrome)}, headless: true, defaultViewport: null, timeout: 30000 })
  console.log(JSON.stringify({ pid: process.pid, chrome: browser.process().pid }))
  setInterval(() => {}, 1000)
`
async function readLine(child: any, ms = 45_000): Promise<string> {
  const reader = child.stdout.getReader(); const dec = new TextDecoder(); let buf = ""
  const deadline = Date.now() + ms
  while (!buf.includes("\n") && Date.now() < deadline) { const { value, done } = await reader.read(); if (value) buf += dec.decode(value); if (done) break }
  reader.releaseLock()
  return buf.trim().split("\n")[0]
}
/** Stop exactly the processes THIS test started, by the pids they reported (never by name). */
function taskkillTree(pid: number) { try { require("node:child_process").spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" }) } catch {} }
async function withFakeServer<T>(fn: (child: any, info: { pid: number; chrome: number }) => Promise<T>, spawnIt: (file: string) => any): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), "guard-tree-")); const file = join(dir, "fake-server.ts"); writeFileSync(file, FAKE_SERVER_SRC(CHROME!))
  const child = spawnIt(file); let info: any = null
  try { info = JSON.parse(await readLine(child)); return await fn(child, info) }
  finally { if (info) { taskkillTree(info.chrome); taskkillTree(info.pid) } try { child.kill() } catch {}; rmSync(dir, { recursive: true, force: true }) }
}

describe("process-tree: guarded kill() takes the whole tree (real Chromium owned by a test-spawned server)", () => {
  test.skipIf(!CHROME)("process-tree PREMISE: a PLAIN kill of the owning process leaves its Chromium running (the root cause)", async () => {
    await withFakeServer(async (child, info) => {
      Object.getPrototypeOf(child).kill.call(child)                        // exactly what an unguarded test's kill() does
      await child.exited
      expect(await waitDead(info.pid)).toBe(true)                          // the server is gone ...
      await sleep(1500)
      expect(alive(info.chrome)).toBe(true)                                // ... its Chromium is not: the leak
    }, (file) => Bun.spawn(["bun", file], { stdout: "pipe", stderr: "ignore" }))
  }, 120_000)

  test.skipIf(!CHROME)("process-tree 1: with the guard, proc.kill() ends the server AND its Chromium", async () => {
    await withFakeServer(async (child, info) => {
      expect(alive(info.chrome)).toBe(true)
      child.kill()                                                         // the tests' own cleanup call, unchanged
      await child.exited
      expect(await waitDead(info.pid)).toBe(true)
      expect(await waitDead(info.chrome)).toBe(true)                       // no orphaned browser
    }, (file) => Bun.spawn(["bun", file], { stdout: "pipe", stderr: "ignore" }))
  }, 120_000)

  test.skipIf(!CHROME)("process-tree 2: a FORGOTTEN server is taken down with its Chromium by killOwnedChildren() (the end-of-run net)", async () => {
    await withFakeServer(async (child, info) => {
      expect(alive(info.chrome)).toBe(true)
      expect(G.killOwnedChildren()).toBeGreaterThanOrEqual(1)
      expect(await waitDead(info.pid)).toBe(true)
      expect(await waitDead(info.chrome)).toBe(true)
    }, (file) => Bun.spawn({ cmd: ["bun", file], stdout: "pipe", stderr: "ignore" }))   // object call form
  }, 120_000)
})

describe("process-tree: scoping and safety (fake handles, injected taskkill, any platform)", () => {
  const wrapOn = (platform: string) => {
    const calls: number[] = []
    let plain = 0
    const handle: any = { pid: 4242, exitCode: null, signalCode: null, exited: new Promise(() => {}), kill() { plain++ } }
    const target: any = { spawn: () => handle }
    const off = G.installSpawnGuard(target, platform, "X:\\bun.exe", (pid) => { calls.push(pid) })
    return { target, handle, calls, plainKills: () => plain, off }
  }
  test("process-tree 3: win32 - the handle's kill() issues ONE tree kill for exactly that pid, then the plain kill; nothing else is signalled", async () => {
    const { target, calls, plainKills, off } = wrapOn("win32")
    const h = target.spawn(["bun", "x"])
    h.kill()
    expect(calls).toEqual([4242])                                          // the tree kill starts inside kill()
    await sleep(10)
    expect(plainKills()).toBe(1)                                           // the plain kill follows once the tree kill has finished
    off(); Object.assign(h, { exitCode: 0 }); G.killOwnedChildren()
  })
  test("process-tree 3b: the plain kill waits for the tree kill - a dead parent would hide its children from taskkill /T", async () => {
    let finish!: () => void; const slow = new Promise<void>((r) => { finish = r })
    let plain = 0; const calls: number[] = []
    const handle: any = { pid: 4242, exitCode: null, signalCode: null, exited: new Promise(() => {}), kill() { plain++ } }
    const target: any = { spawn: () => handle }
    const off = G.installSpawnGuard(target, "win32", "X:\\bun.exe", (pid) => { calls.push(pid); return slow })
    const h = target.spawn(["bun", "x"])
    h.kill()
    await sleep(30)
    expect(calls).toEqual([4242]); expect(plain).toBe(0)                   // tree kill still running: the parent has NOT been killed yet
    finish(); await sleep(10)
    expect(plain).toBe(1)                                                  // now it is
    off(); handle.exitCode = 0; G.killOwnedChildren()
  })
  test("process-tree 3c: if the tree kill fails or cannot start, the plain kill still happens (a child is never left alive)", async () => {
    for (const mode of ["rejects", "throws"]) {
      let plain = 0
      const handle: any = { pid: 4242, exitCode: null, signalCode: null, exited: new Promise(() => {}), kill() { plain++ } }
      const target: any = { spawn: () => handle }
      const off = G.installSpawnGuard(target, "win32", "X:\\bun.exe", (() => { if (mode === "throws") throw new Error("spawn failed"); return Promise.reject(new Error("taskkill failed")) }) as any)
      const h = target.spawn(["bun", "x"]); h.kill()
      await sleep(10)
      expect(plain).toBe(1)
      off(); handle.exitCode = 0; G.killOwnedChildren()
    }
  })
  test("process-tree 3d: the tree kill does NOT block the event loop (a synchronous taskkill starved in-process fakes and broke the multiproc crash test)", async () => {
    // The default tree killer must return long before taskkill finishes; a blocking spawnSync cannot. Measured against spawnSync on the same target.
    const { spawnSync } = await import("node:child_process")
    const unusedPid = 2_000_000_000                                         // no such process: taskkill fails fast either way
    const t0 = performance.now(); spawnSync("taskkill", ["/PID", String(unusedPid), "/T", "/F"], { stdio: "ignore", windowsHide: true }); const blocking = performance.now() - t0
    let tickedDuring = false
    const t1 = performance.now(); const pending = G.defaultTaskkill(unusedPid); const callTime = performance.now() - t1
    setImmediate(() => { tickedDuring = true })
    expect(callTime).toBeLessThan(blocking)                                 // returned without waiting for taskkill
    await pending
    expect(tickedDuring).toBe(true)                                         // the loop was free to run other work while taskkill ran
  }, 30_000)
  test("process-tree 3e: the process-exit fallback is synchronous: plain kill happens immediately, once, and only for running children", () => {
    let plain = 0
    G.trackChild({ exitCode: null, signalCode: null, kill() { plain++ }, exited: new Promise(() => {}) })
    G.trackChild({ exitCode: 0, signalCode: null, kill() { plain += 100 }, exited: Promise.resolve(0) })     // already exited: untouched
    expect(G.killOwnedChildren({ sync: true })).toBe(1)
    expect(plain).toBe(1)
  })
  test("process-tree 4: an ALREADY-EXITED child (exit code, signal, or observed exit) is never tree-killed - the PID-reuse guard", () => {
    for (const state of [{ exitCode: 0, signalCode: null }, { exitCode: null, signalCode: "SIGTERM" }, { exitCode: null, signalCode: null, __guardExited: true }]) {
      const { target, handle, calls, off } = wrapOn("win32")
      const h = target.spawn(["bun", "x"]); Object.assign(handle, state)
      h.kill()
      expect(calls).toEqual([])                                            // no taskkill on a pid the OS may have handed to someone else
      off(); G.killOwnedChildren()
    }
    // and with a REAL live unrelated process whose pid a stale exited handle claims
    const other = nodeSpawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "ignore" })
    try {
      const stale: any = { pid: other.pid, exitCode: 0, signalCode: null, kill() {}, exited: Promise.resolve(0) }
      G.trackChild(stale)
      G.killOwnedChildren()
      expect(G.killProcessTree(stale, "win32")).toBe(false)
      expect(alive(other.pid!)).toBe(true)                                 // the bystander is untouched
    } finally { other.kill() }
  })
  test("process-tree 5: a child without a valid pid is never tree-killed (no taskkill on undefined / 0 / negative)", () => {
    const calls: number[] = []
    for (const pid of [undefined, 0, -1, 1.5, "12", null]) expect(G.killProcessTree({ pid, exitCode: null, signalCode: null }, "win32", (p) => { calls.push(p) })).toBe(false)
    expect(calls).toEqual([])
  })
  for (const platform of ["darwin", "linux"]) {
    test(`process-tree 6: ${platform} - no tree kill, no wrapper, kill() is the original function`, () => {
      const calls: number[] = []
      expect(G.killProcessTree({ pid: 4242, exitCode: null, signalCode: null }, platform, (p) => { calls.push(p) })).toBe(false)
      expect(calls).toEqual([])
      const { target, handle, off } = wrapOn(platform)
      const h = target.spawn(["bun", "x"])
      expect(h).toBe(handle)
      expect(h.__guardTreeKill).toBeUndefined()                           // untouched
      off()
    })
  }
  test("process-tree 7: killing one guarded child does not touch a sibling or an unrelated node:child_process process", async () => {
    const a = nodeSpawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "ignore" })     // unrelated, not Bun.spawn
    const { target, calls, off } = wrapOn("win32")
    const sib: any = { pid: 7777, exitCode: null, signalCode: null, exited: new Promise(() => {}), kill() {} }
    try {
      const h = target.spawn(["bun", "x"]); G.trackChild(sib)
      h.kill()
      expect(calls).toEqual([4242])                                        // only the killed child's pid
      expect(alive(a.pid!)).toBe(true)
    } finally { a.kill(); off(); sib.exitCode = 0; G.killOwnedChildren() }
  })
})
