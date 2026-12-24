// Concurrency pool + PER-PROJECT walk queue (KLA-266). Up to KLAV_WALK_CONCURRENCY (default 1) walks
// run simultaneously ACROSS ALL projects (a global cap that protects the 1GB box / Steel budget), but
// waiters are queued PER PROJECT and dispatched ROUND-ROBIN so no single project can starve the others.
// A per-project cap (default 1) means one project never holds >1 concurrent slot, guaranteeing fairness
// even when it floods the queue. Additional requests queue up to KLAV_WALK_QUEUE PER PROJECT (default
// 10); when a project's queue is full, WalkBusyError is thrown for THAT project only (→ HTTP 409) —
// it no longer blocks or fills up other projects' queues. Per-slot context (AbortController, runId) is
// propagated via AsyncLocalStorage so callers inside a slot see THEIR walk's signal/runId.
//
// Recordings (withAuthorSlot, parallel AutoSims T1) take one slot of this same pool and FAIL FAST with
// AuthorBusyError when it cannot admit them; their author session id is the slot's runId, so cancel,
// abort signal and live watch are per session. Replays queue. Set KLAV_WALK_CONCURRENCY=3 for 3 at once.
//
// This replaces the old single global FIFO waiter list (the "global browser slot") where one project's
// burst of walks would sit ahead of every other project in one shared queue and serialize globally.
//
// PDF rendering (withPdfSlot / KLAVITYKLA-207): PDF reports use a SEPARATE single-slot serializing
// queue that is FULLY INDEPENDENT of the walk pool. PDF requests never contend with walk/author/CI
// browser capacity. Concurrent PDFs serialize (FIFO) rather than 409ing immediately; requests that
// wait longer than PDF_QUEUE_TIMEOUT_MS throw PdfBusyError so a stuck render never hangs forever.
//
// NOTE: this is PER-PROCESS (in-memory). The runner is a single long-lived process, so in-memory queue
// state is correct + simplest. Running >1 worker process would need a DB advisory lock / persisted queue.
import { AsyncLocalStorage } from "node:async_hooks"

/** Why a run could not start (parallel AutoSims T5). Returned as `code` in every 409 so the UI and CI clients can tell them apart. */
export type BusyCode = "queue_full" | "slots_busy" | "autosim_running" | "account_busy"

export class WalkBusyError extends Error {
  code: BusyCode = "queue_full"
  constructor(msg = "Walk queue is full — try again shortly") { super(msg); this.name = "WalkBusyError" }
}

export class AuthorBusyError extends WalkBusyError {
  constructor(msg = "Another AutoSim is already running and no slot is free — try again in a minute") {
    super(msg)
    this.name = "AuthorBusyError"
    this.code = "slots_busy"
  }
}

/** Parallel AutoSims T2: this AutoSim (trail) is already queued or running. Named WalkBusyError so every
 *  existing busy handler (409 routes, the requirement-run retry loop) treats it as busy. */
export class TrailBusyError extends WalkBusyError {
  constructor(msg = "This AutoSim is already running — wait for it to finish") { super(msg); this.name = "WalkBusyError"; this.code = "autosim_running" }
}

/** Parallel AutoSims T3: a named test account this run logs in with is leased by another run. */
export class AccountBusyError extends WalkBusyError {
  constructor(name: string) { super(`Test account "${name}" is in use by another AutoSim — try again when it finishes`); this.name = "WalkBusyError"; this.code = "account_busy" }
}

/** The 409 body for a busy error: its own message (says which of the four reasons) and its code. */
export function busyBody(e: WalkBusyError): { error: string; code: BusyCode } {
  return { error: e.message, code: e.code }
}

export class PdfBusyError extends Error {
  constructor(msg = "PDF rendering is busy — try again shortly") {
    super(msg); this.name = "PdfBusyError"
  }
}

// Per-slot context carried through the async call chain via AsyncLocalStorage.
interface SlotCtx { ac: AbortController; runId: string | null; projectKey: string }
const _als = new AsyncLocalStorage<SlotCtx>()

// Mutable so tests can reconfigure; initialised from env once at startup.
let _maxConcurrency = Math.max(1, parseInt(process.env.KLAV_WALK_CONCURRENCY ?? "1", 10) || 1)
let _maxQueue = Math.max(0, parseInt(process.env.KLAV_WALK_QUEUE ?? "10", 10) || 0)
// Per-project concurrency cap: how many slots ONE project may hold at once. When KLAV_WALK_PER_PROJECT
// is unset it defaults to the GLOBAL cap (so with the prod default KLAV_WALK_CONCURRENCY=1 a project is
// naturally limited to one in-flight walk, and multi-slot pools stay backward compatible). Set it below
// the global cap (e.g. =1 with concurrency>1) to enforce strict fairness — one busy project can then
// never grab every global slot. Kept ≥1.
let _maxPerProject = Math.max(1, parseInt(process.env.KLAV_WALK_PER_PROJECT ?? String(_maxConcurrency), 10) || _maxConcurrency)

// Projects with no explicit key (e.g. the author slot path) share this bucket so behaviour is unchanged.
const DEFAULT_PROJECT_KEY = "__default__"

let _active = 0
const _activeCtxs = new Set<SlotCtx>()
// Per-project in-flight count (for the per-project cap) and FIFO waiter queue (for ordering within a
// project). The round-robin cursor rotates over project keys so dispatch is fair across projects.
const _perProjectActive = new Map<string, number>()
interface Waiter { resolve: () => void; projectKey: string }
const _perProjectWaiters = new Map<string, Waiter[]>()
const _rrOrder: string[] = []
// The last project that was granted a slot. Round-robin dispatch starts scanning at the project
// AFTER this one in _rrOrder, so a project that just ran is deprioritised vs. everyone else — even
// projects that only joined the rotation after it started running. null = start from the front.
let _lastServedKey: string | null = null
// Parallel AutoSims T1: recordings in flight. Each one holds a walk slot whose ALS context carries its own
// AbortController and (as runId) its author session id, so there is no process-wide author state.
// ponytail: per-process count, like the pool itself; a blue/green overlap runs two pools.
let _authorCount = 0
// Parallel AutoSims T2: trails with a run queued or in flight, keyed project + trail.
// ponytail: per-process; during a blue/green overlap the other process has its own set.
const _trailsInFlight = new Set<string>()

/** Claim a trail for one run. Sync; throws TrailBusyError if it is already queued or running. Returns an idempotent release. */
export function claimTrail(projectId: string, trailId: string): () => void {
  const k = `${projectId}\u0000${trailId}`
  if (_trailsInFlight.has(k)) throw new TrailBusyError()
  _trailsInFlight.add(k)
  let done = false
  return () => { if (!done) { done = true; _trailsInFlight.delete(k) } }
}

// Parallel AutoSims T3: named test accounts leased by a queued or running run, keyed project + account name.
// ponytail: per-process lease; a blue/green overlap has two sets. Move to a DB row with a heartbeat if that bites.
const _leasedAccounts = new Set<string>()

/** Lease every named account or none. Sync; throws AccountBusyError naming the first busy one. Returns an idempotent release. */
export function leaseAccounts(projectId: string, names: string[]): () => void {
  const keys = [...new Set(names.filter(Boolean))].map((n) => `${projectId}\u0000${n}`)
  const busy = keys.find((k) => _leasedAccounts.has(k))
  if (busy) throw new AccountBusyError(busy.slice(busy.indexOf("\u0000") + 1))
  for (const k of keys) _leasedAccounts.add(k)
  let done = false
  return () => { if (!done) { done = true; for (const k of keys) _leasedAccounts.delete(k) } }
}

// ── PDF serializing queue (KLAVITYKLA-207) ───────────────────────────────────────────────────────
// INDEPENDENT of the walk pool. PDF renders queue behind each other but never contend with walk/
// author/CI capacity. Requesters wait up to PDF_QUEUE_TIMEOUT_MS before PdfBusyError is thrown.
// Configurable for tests via _resetPdfAdmissionForTest().
let _pdfRunning = false
let _pdfTimeoutMs = Math.max(1000, parseInt(process.env.KLAV_PDF_QUEUE_TIMEOUT_MS ?? "60000", 10) || 60000)
const _pdfWaiters: Array<{ resolve: () => void; reject: (e: Error) => void }> = []

/** Register the running author session (as this slot's runId) so cancelCurrentAuthor can find it. Called inside the slot. */
export function setCurrentAuthorSessionId(sid: string): void { setCurrentWalkRunId(sid) }
/** AbortSignal for the author drive in THIS slot; null outside a slot. */
export function getCurrentAuthorAbortSignal(): AbortSignal | null { return getCurrentWalkAbortSignal() }
/** Signal the author session `sessionId` to stop at its next step boundary. False when it is not running here. */
export function cancelCurrentAuthor(sessionId: string): boolean { return cancelCurrentWalk(sessionId) }

/**
 * Reset pool limits — for use in tests only. Optional perProject caps how many slots one project may
 * hold; when omitted it defaults to `concurrency` (i.e. no extra per-project restriction), so existing
 * 2-arg callers keep the pre-KLA-266 behaviour. Pass a smaller value to exercise per-project fairness.
 */
export function _resetWalkPoolForTest(concurrency: number, maxQueue: number, perProject?: number): void {
  _maxConcurrency = concurrency
  _maxQueue = maxQueue
  _maxPerProject = Math.max(1, perProject ?? concurrency)
  _active = 0
  _activeCtxs.clear()
  _perProjectActive.clear()
  _perProjectWaiters.clear()
  _rrOrder.length = 0
  _lastServedKey = null
  _trailsInFlight.clear()
  _leasedAccounts.clear()
}

/** Number of queued (not-yet-running) waiters for a project — tests/introspection only. */
export function _queuedForProject(projectId?: string | null): number {
  return _perProjectWaiters.get(projectId || DEFAULT_PROJECT_KEY)?.length ?? 0
}

/** In-flight walk count for a project — tests/introspection only. */
export function activeWalksForProject(projectId?: string | null): number {
  return _perProjectActive.get(projectId || DEFAULT_PROJECT_KEY) ?? 0
}

export function _resetAuthorAdmissionForTest(): void {
  _authorCount = 0
}

/**
 * Reset PDF queue state for tests. Optionally override the queue timeout (milliseconds).
 * Rejects any outstanding waiters so tests start clean.
 */
export function _resetPdfAdmissionForTest(timeoutMs?: number): void {
  _pdfRunning = false
  if (timeoutMs !== undefined) _pdfTimeoutMs = Math.max(1, timeoutMs)
  // Drain any leftover waiters from previous test so they don't bleed across.
  while (_pdfWaiters.length > 0) {
    const w = _pdfWaiters.shift()!
    w.reject(new PdfBusyError("PDF queue reset (test cleanup)"))
  }
}

export function isWalkInFlight(): boolean { return _active > 0 }

/**
 * KLAVITYKLA-346 — aggregate in-flight/queued work for the deploy busy-check + drain.
 * The zero-downtime autodeploy polls this (via GET /api/health/busy) on the OLD slot before it is
 * stopped, and drains until `busy === 0` (or a cap) so an in-flight AutoSim/Sim run is never killed
 * mid-flight by a slot flip.
 *   activeWalks  — walks/AutoSim runs currently executing (holding a slot)
 *   queuedWalks  — waiters admitted to the queue but not yet started
 *   authorActive — at least one Trail-author drive is in flight
 *   activeAuthors — how many author drives are in flight (each also holds one of activeWalks)
 *   pdfActive    — a PDF render is in flight
 *   busy         — total unit of in-flight+queued work; 0 means safe to stop this slot
 */
export function walkPoolStats(): {
  activeWalks: number
  queuedWalks: number
  authorActive: boolean
  activeAuthors: number
  pdfActive: boolean
  busy: number
} {
  let queued = 0
  for (const arr of _perProjectWaiters.values()) queued += arr.length
  // A recording already counts in _active (it holds a walk slot), so it is not added again.
  const busy = _active + queued + (_pdfRunning ? 1 : 0)
  return { activeWalks: _active, queuedWalks: queued, authorActive: _authorCount > 0, activeAuthors: _authorCount, pdfActive: _pdfRunning, busy }
}

/** runId registered in the CURRENT slot (null outside a slot or before setCurrentWalkRunId). */
export function currentWalkRunId(): string | null { return _als.getStore()?.runId ?? null }

/** Register the runId for this slot so cancelCurrentWalk can find it. Called inside the slot. */
export function setCurrentWalkRunId(runId: string): void {
  const ctx = _als.getStore()
  if (ctx) ctx.runId = runId
}

/** AbortSignal for the current slot's walk; null when called outside a slot. */
export function getCurrentWalkAbortSignal(): AbortSignal | null {
  return _als.getStore()?.ac.signal ?? null
}

/**
 * Abort the walk identified by runId across all active slots.
 * Returns true when the signal was fired, false when not found.
 */
/** B-02: abort every in-flight walk in this process (server shutdown). Each walk stops at its next step boundary; a Node walk worker receives "abort". Returns how many were signalled. */
export function abortAllWalks(): number {
  let n = 0
  for (const ctx of _activeCtxs) { try { ctx.ac.abort(); n++ } catch { /* already aborted */ } }
  return n
}

export function cancelCurrentWalk(runId: string): boolean {
  for (const ctx of _activeCtxs) {
    if (ctx.runId === runId) { ctx.ac.abort(); return true }
  }
  return false
}

/** True when a project may take a slot right now: global cap free AND its per-project cap free. */
function _canAdmit(projectKey: string): boolean {
  return _active < _maxConcurrency && (_perProjectActive.get(projectKey) ?? 0) < _maxPerProject
}

/** Mark one slot as taken for a project (global + per-project counters). Records this project as the
 *  last-served so the next dispatch prefers a DIFFERENT project (this is the fairness rotation). */
function _enter(projectKey: string): void {
  _active++
  _perProjectActive.set(projectKey, (_perProjectActive.get(projectKey) ?? 0) + 1)
  _lastServedKey = projectKey
}

/** Release one slot for a project (global + per-project counters). */
function _leave(projectKey: string): void {
  _active--
  const n = (_perProjectActive.get(projectKey) ?? 1) - 1
  if (n <= 0) _perProjectActive.delete(projectKey)
  else _perProjectActive.set(projectKey, n)
}

/**
 * ROUND-ROBIN dispatcher. After a slot frees up, rotate over the project keys (starting just after the
 * last-served project) and wake the head-of-queue waiter of the FIRST project that can currently be
 * admitted. This is what makes projects interleave: a project that just finished a walk goes to the
 * BACK of the rotation, so a different project gets the freed slot before the busy one runs again.
 * Loops so that a single free slot can hand off to the next project even if the first-picked was
 * blocked by its per-project cap.
 */
function _dispatch(): void {
  if (_rrOrder.length === 0) return
  // Keep filling free slots until the global cap is hit or no queued project can be admitted.
  // Each pass scans a full rotation starting at the project AFTER the last-served one; admitting a
  // project records it as last-served (via _enter), so the next pass prefers a different project.
  while (_active < _maxConcurrency) {
    const startIdx = _lastServedKey ? (_rrOrder.indexOf(_lastServedKey) + 1) : 0
    let admitted = false
    for (let scanned = 0; scanned < _rrOrder.length; scanned++) {
      const key = _rrOrder[(startIdx + scanned) % _rrOrder.length]
      const q = _perProjectWaiters.get(key)
      if (q && q.length > 0 && _canAdmit(key)) {
        const w = q.shift()!
        // Reserve the slot NOW (before the woken waiter runs) so a concurrent release can't
        // double-book; _enter records this project as last-served for the next rotation.
        _enter(key)
        w.resolve()
        admitted = true
        break
      }
    }
    if (!admitted) return
  }
}

/** Ensure a project key participates in the round-robin rotation. */
function _ensureInOrder(key: string): void {
  if (!_rrOrder.includes(key)) _rrOrder.push(key)
}

async function _runInSlot<T>(fn: () => Promise<T>, ctx: SlotCtx): Promise<T> {
  _activeCtxs.add(ctx)
  try {
    return await _als.run(ctx, fn)
  } finally {
    _activeCtxs.delete(ctx)
    _leave(ctx.projectKey)
    // A slot freed up — hand it to the next fair project (round-robin), not necessarily this one.
    _dispatch()
  }
}

/**
 * Run fn inside a walk slot, keyed by `projectId` for fairness. Global concurrency is capped at
 * _maxConcurrency across ALL projects; a single project may hold at most _maxPerProject slots. When
 * neither cap admits the request immediately, it queues in the project's own FIFO (up to _maxQueue
 * deep PER project) and is dispatched round-robin. Throws WalkBusyError when THIS project's queue is
 * full — other projects are unaffected.
 *
 * projectId is optional for backward compatibility; unkeyed callers (e.g. the author slot) share one
 * default bucket, preserving prior single-slot behaviour for that path.
 */
export async function withWalkSlot<T>(fn: () => Promise<T>, projectId?: string | null): Promise<T> {
  const projectKey = projectId || DEFAULT_PROJECT_KEY
  _ensureInOrder(projectKey)
  if (_canAdmit(projectKey)) {
    _enter(projectKey)
    return _runInSlot(fn, { ac: new AbortController(), runId: null, projectKey })
  }
  const q = _perProjectWaiters.get(projectKey) ?? []
  if (q.length >= _maxQueue) throw new WalkBusyError()
  if (!_perProjectWaiters.has(projectKey)) _perProjectWaiters.set(projectKey, q)
  // Queue in THIS project's FIFO; _dispatch (on a slot release) reserves the slot then resolves us.
  await new Promise<void>((resolve) => { q.push({ resolve, projectKey }) })
  // Slot already reserved for us by _dispatch (_enter was called there); just run.
  return _runInSlot(fn, { ac: new AbortController(), runId: null, projectKey })
}

/**
 * Run an author drive (recording) in one slot of the shared walk pool, keyed by project. Recordings
 * FAIL FAST: when the pool cannot admit this project right now, AuthorBusyError is thrown instead of
 * queueing, so no hidden poll session ever waits for a browser (callers such as requirement runs retry).
 * The check and the slot entry happen in the same tick (withWalkSlot admits synchronously when
 * _canAdmit is true), so two concurrent calls can never both pass on the last free slot.
 * Inside fn, setCurrentAuthorSessionId / getCurrentAuthorAbortSignal / cancelCurrentAuthor act on THIS slot.
 */
export async function withAuthorSlot<T>(fn: () => Promise<T>, projectId?: string | null): Promise<T> {
  if (!_canAdmit(projectId || DEFAULT_PROJECT_KEY)) throw new AuthorBusyError()
  _authorCount++
  try {
    return await withWalkSlot(fn, projectId)
  } finally {
    _authorCount--
  }
}

/**
 * Run fn inside the PDF rendering slot. The PDF slot is FULLY INDEPENDENT of the walk/author/CI
 * concurrency pool — a PDF render never contends with an active walk and vice versa (KLAVITYKLA-207).
 *
 * Concurrency model: only ONE PDF render executes at a time (Chromium + A4 layout is heavy and
 * serialising is cheaper than spinning up two browsers simultaneously on the 1GB box). Additional
 * callers queue in FIFO order and are admitted as soon as the current render finishes. Callers that
 * wait longer than KLAV_PDF_QUEUE_TIMEOUT_MS (default 60s) receive PdfBusyError — this bounds the
 * wait so a stuck render can't make every subsequent request hang indefinitely.
 *
 * Steel/CDP compatibility: PDF renders use chromium.launch() (Playwright local) rather than
 * acquireBrowser (Puppeteer/CDP path used by walk/author). This is intentional — the PDF HTML page
 * is pre-built server-side and doesn't need the kref/element-tree machinery, so a fresh local
 * Chromium context is the simplest compatible path regardless of AUTOSIM_CDP_URL.
 */
export async function withPdfSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (!_pdfRunning) {
    // Fast path: no current render — acquire immediately.
    _pdfRunning = true
    try {
      return await fn()
    } finally {
      _pdfRunning = false
      _pdfDispatch()
    }
  }
  // Queue path: wait for the slot to free up, subject to timeout.
  await new Promise<void>((resolve, reject) => {
    let settled = false
    // Keep a stable reference to THIS waiter object so the timeout removes exactly it.
    // (The stored `resolve` is a wrapper, so the old identity match `w.resolve === resolve`
    //  never hit — a timed-out waiter lingered in the queue and, when later shifted by
    //  _pdfDispatch, flipped _pdfRunning=true without ever running or releasing the slot,
    //  wedging PDF rendering permanently so every later report 429'd. KLA-59 regression.)
    const waiter = {
      resolve: () => { if (!settled) { settled = true; clearTimeout(timer); resolve() } },
      reject,
    }
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      // Remove from queue so a later dispatch doesn't wake a timed-out waiter.
      const idx = _pdfWaiters.indexOf(waiter)
      if (idx >= 0) _pdfWaiters.splice(idx, 1)
      reject(new PdfBusyError(`PDF render queue timed out after ${_pdfTimeoutMs}ms — try again shortly`))
    }, _pdfTimeoutMs)
    _pdfWaiters.push(waiter)
  })
  // Slot handed to us by _pdfDispatch — run and release.
  try {
    return await fn()
  } finally {
    _pdfRunning = false
    _pdfDispatch()
  }
}

/** Wake the next PDF waiter. Called whenever _pdfRunning transitions to false. */
function _pdfDispatch(): void {
  const next = _pdfWaiters.shift()
  if (next) {
    _pdfRunning = true
    next.resolve()
  }
}

// Low-memory / single-process Chromium flags for the shared 1GB prod box (spec §5.2). Headless, one
// page, no sandbox (the box is already an isolated VM), no zygote/GPU/dev-shm pressure.
export const CHROMIUM_PROD_ARGS: string[] = [
  "--single-process", "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--no-zygote",
  "--disable-extensions", "--disable-background-networking", "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding", "--disable-sync", "--metrics-recording-only", "--mute-audio",
]
