// @ts-nocheck -- test-only bun preload (same convention as lib/test-tmpdb-cleanup.ts): `process`/Bun globals are untyped under the
// merge-train tsc gate; correctness is covered by lib/test-spawn-guard.test.ts and by the actual `bun test` runs.
//
// WHY THIS EXISTS (Windows test-server process leak)
// ~153 test files start the app server with `Bun.spawn(["bun", "run", "server.ts"], ...)` and stop it with `proc.kill()` in afterAll.
// On Windows the bare name "bun" resolves through PATH to the npm shim `...\npm\bun.cmd`, a batch file whose last line starts the real
// `node_modules\bun\bin\bun.exe`. So the process the test holds is `cmd.exe`; `kill()` ends only that launcher (TerminateProcess is not
// recursive and Bun adds no job object) and the REAL server keeps running, orphaned, holding its port and memory. One leaked server per
// test file; a full run exhausts memory.
//
// WHAT THIS DOES (Windows only; macOS/Linux behaviour is untouched)
//   1. Wraps Bun.spawn: a leading "bun" executable becomes `process.execPath` (the real bun.exe), for both call forms
//      `Bun.spawn(["bun", ...], opts)` and `Bun.spawn({ cmd: ["bun", ...], ...opts })`. Every other argument/option is passed through
//      unchanged. With no launcher in between, the existing `proc.kill()` calls stop the actual server.
//   2. Remembers the children it spawned (the returned handles - nothing else) and, as a safety net for a test that forgets to kill one,
//      stops any of them still running at the end of the run. Never by process name, command-line matching or enumeration.
//   3. A guarded child's `kill()` (and the end-of-run net) also takes down the child's whole process TREE (`taskkill /PID <pid> /T /F`).
//      A test-spawned server that launched a Chromium (puppeteer path) otherwise leaves the browser running when it is killed: Chromium
//      survives its parent dying. The tree kill runs while the server is still alive, so its children can be found; it is skipped for a
//      child that already exited. See killProcessTree.
//
// LIFECYCLE (verified experimentally, bun 1.3.14 / Windows): a preload's `afterAll` runs ONCE per `bun test` run, after the last file's own
// hooks - also after failing tests, test timeouts and files that throw at load. `process.on("exit")`/"beforeExit" are NOT emitted under
// `bun test`, so the exit handler below is only a best-effort fallback. There is no per-file hook available to a preload.
// LIMIT: if the runner process itself is hard-killed (TerminateProcess), no preload code runs and live children are orphaned.
import { afterAll } from "bun:test"
import { spawn, spawnSync } from "node:child_process"

/**
 * Pure: the argument list Bun.spawn should really receive. Only on win32, only when the executable is exactly "bun".
 * Returns the SAME array when nothing changes; never mutates its input.
 */
export function rewriteBunLauncher(args: any[], platform: string = process.platform, execPath: string = process.execPath): any[] {
  if (platform !== "win32") return args
  const first = args[0]
  if (Array.isArray(first)) {
    if (first[0] !== "bun") return args
    return [[execPath, ...first.slice(1)], ...args.slice(1)]
  }
  if (first && typeof first === "object" && Array.isArray(first.cmd) && first.cmd[0] === "bun") {
    return [{ ...first, cmd: [execPath, ...first.cmd.slice(1)] }, ...args.slice(1)]
  }
  return args
}

/**
 * Bun implements `node:child_process` ON TOP of `Bun.spawn`, looking it up on the live object - so a wrapper on Bun.spawn also sees every
 * child_process.spawn/exec/execFile call. Those are a different child-process API and must pass through untouched and untracked. The caller
 * frame tells them apart: inside Bun's shim it is `spawn (node:child_process:...)`, for a direct call it is the calling file.
 * `stack` is `new Error().stack` captured inside the wrapper: frame 0 is the wrapper itself, frame 1 is its caller.
 */
export function isFromNodeBuiltin(stack: string | undefined): boolean {
  // keep only real frame lines (a stack may start with an "Error" header line), so the index does not depend on that header
  const frames = String(stack ?? "").split("\n").filter((l) => /^\s*at\s/.test(l))
  return /\(node:|\bat node:|node:child_process/.test(frames[1] ?? "")      // only the IMMEDIATE caller counts
}

/** Has this child already ended? A killed child reports exitCode === null with a signalCode, so BOTH are checked. */
export function hasExited(child: any): boolean {
  return child.exitCode != null || child.signalCode != null || child.__guardExited === true
}

const owned = new Set<any>()

/** Number of children currently remembered as possibly still running (for tests / diagnostics). */
export function ownedChildCount(): number { return owned.size }

/** Remember a child handle returned by the wrapped Bun.spawn. */
export function trackChild(child: any): void {
  if (!child || typeof child.kill !== "function") return
  owned.add(child)
  const done = () => { child.__guardExited = true; owned.delete(child) }
  try { child.exited?.then?.(done, done) } catch { /* handle without .exited: the exit-state checks below still apply */ }
}

/**
 * Default tree killer: `taskkill /PID <pid> /T /F` ends that exact PID and every process below it. Windows only (see killProcessTree).
 * ASYNCHRONOUS on purpose: a synchronous spawn blocks THIS process's event loop while taskkill runs, and a test's in-process fakes (e.g. a
 * fake S3 receiving the request a doomed server just sent) then cannot handle events that were already in flight - that made
 * server.feedback-idempotency-multiproc's "CRASH mid-request" test fail. Resolves when taskkill exits (or errors, or after a 10 s cap).
 */
export function defaultTaskkill(pid: number): Promise<void> {
  return new Promise<void>((resolve) => {
    let done = false
    let timer: any
    const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve() } }
    timer = setTimeout(finish, 10_000); timer.unref?.()
    try {
      const p = spawn("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true })
      p.on("exit", finish); p.on("error", finish)
    } catch { finish() }
  })
}
/** Blocking variant, used ONLY by the process-exit fallback (no event loop left to keep free there). */
export function defaultTaskkillSync(pid: number): void {
  spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true, timeout: 10_000 })
}

/**
 * Windows: end `child` AND everything it started. Why it is needed: `child.kill()` ends only that one process. A test-spawned server that
 * owns a Chromium (AutoSim authoring / walk / preview via puppeteer) leaves the browser running when it is killed - Chromium survives its
 * parent dying (reproduced). While the server is still alive its children are findable by parent PID, so the tree must be taken down
 * BEFORE the server itself is killed.
 * Scope and safety: acts only on the exact handle it is given (its pid, and the processes below it); never by name, command line or
 * enumeration; never on a child that already ended (the handle's exit state is checked first, so a PID the OS may have reused is not
 * touched - the handle also keeps the process object open while it is alive). Returns true when a tree kill was issued.
 * `onSettled` runs once the tree killer has finished (or failed): callers use it for the follow-up plain kill, which must come AFTER the
 * tree walk - a dead parent hides its children from taskkill /T. Not Windows -> returns false and does nothing (plain kill stays).
 */
export function killProcessTree(
  child: any, platform: string = process.platform, taskkill: (pid: number) => void | Promise<void> = defaultTaskkill, onSettled?: () => void,
): boolean {
  if (platform !== "win32") return false
  if (!child || hasExited(child)) return false
  const pid = child.pid
  if (!Number.isInteger(pid) || pid <= 0) return false
  let result: any
  try { result = taskkill(pid) } catch { return false }                  // could not even start the tree kill: caller falls back to the plain kill
  Promise.resolve(result).then(() => {}, () => {}).then(() => { try { onSettled?.() } catch { /* ignore */ } })
  return true
}

/** The original (un-wrapped) kill of a guarded handle, so teardown never re-enters the tree-kill wrapper. */
const plainKillOf = (child: any): (() => void) => { const k = child.__guardPlainKill ?? child.kill; return () => k.call(child) }

/**
 * Stop every remembered child that is STILL RUNNING - its whole process tree on Windows. A child that already ended (exitCode/signalCode
 * set, or its exit was observed) is never signalled again. Works only on handles this module was given. Returns how many children were
 * stopped. `sync: true` (process-exit fallback only) blocks until each tree kill is done; the default is non-blocking.
 */
export function killOwnedChildren(opts: { sync?: boolean } = {}): number {
  let killed = 0
  for (const child of [...owned]) {
    owned.delete(child)
    if (hasExited(child)) continue
    const plain = () => { if (!hasExited(child)) { try { plainKillOf(child)() } catch { /* already gone */ } } }
    if (opts.sync) { killProcessTree(child, process.platform, defaultTaskkillSync); plain() }
    else if (!killProcessTree(child, process.platform, defaultTaskkill, plain)) plain()
    killed++
  }
  return killed
}

/**
 * Wrap `target.spawn` (default: the global Bun). Returns an uninstall function. No-op (and returns a no-op) when `platform` is not win32,
 * so macOS/Linux keep the original Bun.spawn untouched.
 */
export function installSpawnGuard(target: any = Bun, platform: string = process.platform, execPath: string = process.execPath, taskkill: (pid: number) => void | Promise<void> = defaultTaskkill): () => void {
  if (platform !== "win32") return () => {}
  if (target.spawn?.__spawnGuard) return () => {}                       // already installed on this target
  const real = target.spawn
  const wrapped = function (...args: any[]) {
    if (isFromNodeBuiltin(new Error().stack)) return real.apply(this, args)    // node:child_process: not ours - untouched, untracked
    const child = real.apply(this, rewriteBunLauncher(args, platform, execPath))
    trackChild(child)
    // The test's own `proc.kill()` must also take down what the child started (e.g. the Chromium a test-spawned server launched).
    if (child && typeof child.kill === "function" && !child.__guardTreeKill) {
      const plainKill = child.kill
      try {
        child.__guardPlainKill = plainKill
        // kill() starts the tree kill WITHOUT blocking, and the plain kill follows once taskkill has finished (the tree must be walked while the
        // parent is still alive). Callers that `await proc.exited` after kill() - all of them - are unaffected. If the tree kill cannot be
        // started (or the child already exited) the plain kill runs immediately, exactly as before.
        child.kill = function (...killArgs: any[]) {
          const issued = killProcessTree(child, platform, taskkill, () => { if (!hasExited(child)) { try { plainKill.apply(child, killArgs) } catch { /* gone */ } } })
          if (!issued) return plainKill.apply(child, killArgs)
        }
        child.__guardTreeKill = true
      } catch { /* a frozen handle keeps the plain kill; killOwnedChildren() still tree-kills at the end of the run */ }
    }
    return child
  }
  wrapped.__spawnGuard = true
  target.spawn = wrapped
  return () => { if (target.spawn === wrapped) target.spawn = real }
}

// ── wiring: Windows only ───────────────────────────────────────────────────────────────────────────────────────────────────────
if (process.platform === "win32") {
  installSpawnGuard()
  afterAll(async () => {
    const children = [...owned]
    killOwnedChildren()
    // give the OS a moment so the run does not end while a stopped server is still shutting down (bounded)
    await Promise.race([Promise.allSettled(children.map((c) => c.exited)), new Promise((r) => setTimeout(r, 5000))])
  })
  process.on("exit", () => { killOwnedChildren({ sync: true }) }) // best-effort fallback; not reliably emitted under `bun test` (see LIFECYCLE above)
}
