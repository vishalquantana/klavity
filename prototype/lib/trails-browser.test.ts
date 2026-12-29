import { test, expect, beforeEach } from "bun:test"
import { withWalkSlot, withAuthorSlot, withPdfSlot, isWalkInFlight, WalkBusyError, AuthorBusyError, PdfBusyError, CHROMIUM_PROD_ARGS, cancelCurrentWalk, setCurrentWalkRunId, getCurrentWalkAbortSignal, currentWalkRunId, walkPoolStats, _resetWalkPoolForTest, _resetAuthorAdmissionForTest, _resetPdfAdmissionForTest, setCurrentAuthorSessionId, getCurrentAuthorAbortSignal, cancelCurrentAuthor, TrailBusyError, AccountBusyError, busyBody } from "./trails-browser"

// Isolate pool state between tests. Use a very short PDF timeout so timeout tests run fast.
beforeEach(() => { _resetWalkPoolForTest(3, 10); _resetAuthorAdmissionForTest(); _resetPdfAdmissionForTest(5000) })

test("withWalkSlot runs the fn and clears the slot after", async () => {
  expect(isWalkInFlight()).toBe(false)
  const r = await withWalkSlot(async () => { expect(isWalkInFlight()).toBe(true); return 42 })
  expect(r).toBe(42)
  expect(isWalkInFlight()).toBe(false)
})

// ── KLAVITYKLA-346: walkPoolStats busy-check (deploy drain) ─────────────────────

test("walkPoolStats reports idle when nothing is in flight", () => {
  const s = walkPoolStats()
  expect(s.busy).toBe(0)
  expect(s.activeWalks).toBe(0)
  expect(s.queuedWalks).toBe(0)
  expect(s.authorActive).toBe(false)
  expect(s.pdfActive).toBe(false)
})

test("walkPoolStats.busy counts in-flight AND queued walks, then returns to 0", async () => {
  _resetWalkPoolForTest(1, 5)
  let rel!: () => void
  const gate = new Promise<void>((r) => { rel = r })

  const s1 = withWalkSlot(async () => { await gate; return "s1" }) // takes the 1 slot
  const s2 = withWalkSlot(async () => "s2")                        // queues behind it
  await Promise.resolve(); await Promise.resolve()

  const mid = walkPoolStats()
  expect(mid.activeWalks).toBe(1)
  expect(mid.queuedWalks).toBe(1)
  expect(mid.busy).toBe(2)

  rel()
  await Promise.all([s1, s2])
  expect(walkPoolStats().busy).toBe(0)
})

// ── Pool concurrency tests ─────────────────────────────────────────────────────

test("concurrent walks up to the pool size all run simultaneously", async () => {
  _resetWalkPoolForTest(3, 0)
  let active = 0; let maxSeen = 0
  const gates: Array<() => void> = []
  const slots = [0, 1, 2].map(() => withWalkSlot(async () => {
    active++; maxSeen = Math.max(maxSeen, active)
    await new Promise<void>((r) => { gates.push(r) })
    active--
  }))
  // Yield twice so all three acquire their slots
  await Promise.resolve(); await Promise.resolve()
  expect(active).toBe(3)
  expect(maxSeen).toBe(3)
  gates.forEach((r) => r())
  await Promise.all(slots)
  expect(isWalkInFlight()).toBe(false)
})

test("a walk beyond pool size queues and runs when a slot frees", async () => {
  _resetWalkPoolForTest(2, 5)
  let rel1!: () => void, rel2!: () => void
  const g1 = new Promise<void>((r) => { rel1 = r })
  const g2 = new Promise<void>((r) => { rel2 = r })

  const s1 = withWalkSlot(async () => { await g1; return "s1" })
  const s2 = withWalkSlot(async () => { await g2; return "s2" })
  await Promise.resolve(); await Promise.resolve()
  expect(isWalkInFlight()).toBe(true)

  // 3rd call queues (does NOT throw — pool=2, maxQueue=5)
  const s3 = withWalkSlot(async () => "s3")
  // Release slot 1 → queued s3 should pick it up
  rel1()
  expect(await s1).toBe("s1")
  expect(await s3).toBe("s3")
  rel2()
  expect(await s2).toBe("s2")
  expect(isWalkInFlight()).toBe(false)
})

test("WalkBusyError when both pool and queue are exhausted", async () => {
  _resetWalkPoolForTest(1, 1)
  let release!: () => void
  const gate = new Promise<void>((r) => { release = r })
  const first = withWalkSlot(async () => { await gate; return "a" })
  await Promise.resolve()
  // 2nd: queues (pool=1 full, queue has 1 slot)
  const second = withWalkSlot(async () => "b")
  // 3rd: pool full + queue full → WalkBusyError
  await expect(withWalkSlot(async () => "c")).rejects.toBeInstanceOf(WalkBusyError)
  release()
  expect(await first).toBe("a")
  expect(await second).toBe("b")
  expect(isWalkInFlight()).toBe(false)
})

test("a second concurrent withWalkSlot throws WalkBusyError when maxQueue=0", async () => {
  _resetWalkPoolForTest(1, 0)
  let release: () => void = () => {}
  const gate = new Promise<void>((res) => { release = res })
  const first = withWalkSlot(async () => { await gate; return "a" })
  await Promise.resolve() // let `first` acquire the slot
  await expect(withWalkSlot(async () => "b")).rejects.toBeInstanceOf(WalkBusyError)
  release()
  expect(await first).toBe("a")
  expect(isWalkInFlight()).toBe(false)
})

test("the slot is released even if fn throws", async () => {
  await expect(withWalkSlot(async () => { throw new Error("boom") })).rejects.toThrow("boom")
  expect(isWalkInFlight()).toBe(false)
})

test("CHROMIUM_PROD_ARGS carries the low-memory flags", () => {
  for (const a of ["--single-process", "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--no-zygote"]) {
    expect(CHROMIUM_PROD_ARGS).toContain(a)
  }
  for (const a of ["--disable-extensions", "--disable-background-networking", "--disable-renderer-backgrounding"]) {
    expect(CHROMIUM_PROD_ARGS).toContain(a)
  }
})

test("withAuthorSlot rejects a concurrent authoring session at pool 1 (default)", async () => {
  _resetWalkPoolForTest(1, 10)
  let release!: () => void
  const gate = new Promise<void>((r) => { release = r })
  const first = withAuthorSlot(async () => { await gate; return "first" })
  await Promise.resolve()
  await expect(withAuthorSlot(async () => "second")).rejects.toBeInstanceOf(AuthorBusyError)
  release()
  expect(await first).toBe("first")
  expect(await withAuthorSlot(async () => "after")).toBe("after")
})

// ── Parallel AutoSims T1: recordings take a pool slot, fail fast, cancel per session ──────────────

function gate() { let open!: () => void; const p = new Promise<void>((r) => { open = r }); return { p, open } }

test("T1: three recordings for three projects run at once at pool 3", async () => {
  const g = gate()
  let active = 0
  const runs = ["p1", "p2", "p3"].map((p) => withAuthorSlot(async () => { active++; await g.p; active-- }, p))
  await Promise.resolve(); await Promise.resolve()
  expect(active).toBe(3)
  expect(walkPoolStats().activeAuthors).toBe(3)
  expect(walkPoolStats().authorActive).toBe(true)
  g.open(); await Promise.all(runs)
  expect(walkPoolStats().activeAuthors).toBe(0)
  expect(walkPoolStats().busy).toBe(0)
})

test("T1: pool full -> a 4th recording fails fast, a 4th replay queues", async () => {
  const g = gate()
  const runs = ["p1", "p2", "p3"].map((p) => withAuthorSlot(async () => { await g.p }, p))
  await Promise.resolve()
  await expect(withAuthorSlot(async () => "x", "p4")).rejects.toBeInstanceOf(AuthorBusyError)
  const replay = withWalkSlot(async () => "replayed", "p4")
  await Promise.resolve()
  expect(walkPoolStats().queuedWalks).toBe(1)
  g.open(); await Promise.all(runs)
  expect(await replay).toBe("replayed")
})

test("T1: per-project cap 1 -> a 2nd recording for the same project fails fast", async () => {
  _resetWalkPoolForTest(3, 10, 1)
  const g = gate()
  const first = withAuthorSlot(async () => { await g.p }, "p1")
  await Promise.resolve()
  await expect(withAuthorSlot(async () => "x", "p1")).rejects.toBeInstanceOf(AuthorBusyError)
  expect(await withAuthorSlot(async () => "other", "p2")).toBe("other")
  g.open(); await first
})

test("T1: cancelCurrentAuthor aborts only its own session among three", async () => {
  const g = gate()
  const signals: Record<string, AbortSignal | null> = {}
  const runs = ["s1", "s2", "s3"].map((sid, i) => withAuthorSlot(async () => {
    setCurrentAuthorSessionId(sid)
    signals[sid] = getCurrentAuthorAbortSignal()
    await g.p
  }, `p${i}`))
  await Promise.resolve(); await Promise.resolve()
  expect(cancelCurrentAuthor("s2")).toBe(true)
  expect(signals.s1?.aborted).toBe(false)
  expect(signals.s2?.aborted).toBe(true)
  expect(signals.s3?.aborted).toBe(false)
  expect(cancelCurrentAuthor("nope")).toBe(false)
  g.open(); await Promise.all(runs)
})

test("T1: a throwing recording frees its slot and its author count", async () => {
  await expect(withAuthorSlot(async () => { throw new Error("boom") }, "p1")).rejects.toThrow("boom")
  expect(walkPoolStats().activeAuthors).toBe(0)
  expect(isWalkInFlight()).toBe(false)
})

test("T1: outside any slot the author helpers are inert", () => {
  expect(getCurrentAuthorAbortSignal()).toBeNull()
  expect(cancelCurrentAuthor("s1")).toBe(false)
})

// ── KLA-100 cancel helpers ─────────────────────────────────────────────────────

test("cancelCurrentWalk returns false when no walk is in flight", () => {
  expect(isWalkInFlight()).toBe(false)
  expect(cancelCurrentWalk("walk_any")).toBe(false)
})

test("cancelCurrentWalk returns false for a mismatched runId", async () => {
  let release: () => void = () => {}
  const gate = new Promise<void>((r) => { release = r })
  const slot = withWalkSlot(async () => { setCurrentWalkRunId("walk_correct"); await gate })
  await Promise.resolve() // let slot acquire
  expect(cancelCurrentWalk("walk_wrong")).toBe(false)
  expect(isWalkInFlight()).toBe(true)
  release()
  await slot
})

test("cancelCurrentWalk fires the signal for the matching runId", async () => {
  let capturedSignal: AbortSignal | null = null
  let release: () => void = () => {}
  const gate = new Promise<void>((r) => { release = r })
  const slot = withWalkSlot(async () => {
    setCurrentWalkRunId("walk_cancel_me")
    capturedSignal = getCurrentWalkAbortSignal()
    await gate
  })
  await Promise.resolve() // let slot acquire
  // currentWalkRunId() uses AsyncLocalStorage — returns null outside the slot's async context
  expect(currentWalkRunId()).toBe(null)
  expect(isWalkInFlight()).toBe(true)
  expect(capturedSignal?.aborted).toBe(false)
  const result = cancelCurrentWalk("walk_cancel_me")
  expect(result).toBe(true)
  expect(capturedSignal?.aborted).toBe(true)
  release()
  await slot
  expect(isWalkInFlight()).toBe(false)
  expect(getCurrentWalkAbortSignal()).toBe(null)
})

test("cancelCurrentWalk can target a specific slot in a concurrent pool", async () => {
  _resetWalkPoolForTest(2, 0)
  let rel1!: () => void, rel2!: () => void
  let sig1: AbortSignal | null = null, sig2: AbortSignal | null = null
  const g1 = new Promise<void>((r) => { rel1 = r })
  const g2 = new Promise<void>((r) => { rel2 = r })
  const s1 = withWalkSlot(async () => { setCurrentWalkRunId("run_1"); sig1 = getCurrentWalkAbortSignal(); await g1 })
  const s2 = withWalkSlot(async () => { setCurrentWalkRunId("run_2"); sig2 = getCurrentWalkAbortSignal(); await g2 })
  await Promise.resolve(); await Promise.resolve()
  expect(cancelCurrentWalk("run_1")).toBe(true)
  expect(sig1?.aborted).toBe(true)
  expect(sig2?.aborted).toBe(false)
  rel1(); rel2()
  await Promise.all([s1, s2])
  expect(isWalkInFlight()).toBe(false)
})

test("getCurrentWalkAbortSignal returns null outside a slot and non-null inside", async () => {
  expect(getCurrentWalkAbortSignal()).toBe(null)
  let inner: AbortSignal | null = null
  await withWalkSlot(async () => { inner = getCurrentWalkAbortSignal() })
  expect(inner).not.toBe(null)
  expect(getCurrentWalkAbortSignal()).toBe(null)
})

test("currentWalkRunId is scoped to the slot's async context", async () => {
  expect(currentWalkRunId()).toBe(null)
  let seenInside: string | null = null
  await withWalkSlot(async () => { setCurrentWalkRunId("walk_xyz"); seenInside = currentWalkRunId() })
  expect(seenInside).toBe("walk_xyz")
  expect(currentWalkRunId()).toBe(null) // AsyncLocalStorage: null outside the slot context
})

test("withPdfSlot serializes concurrent PDF renders (second waits for first)", async () => {
  // KLAVITYKLA-207: concurrent PDF renders queue rather than 409-fail immediately.
  let release!: () => void
  const gate = new Promise<void>((r) => { release = r })
  const order: string[] = []
  const first = withPdfSlot(async () => { await gate; order.push("first"); return "first" })
  await Promise.resolve()
  // Second call queues behind the first — does NOT throw immediately.
  const second = withPdfSlot(async () => { order.push("second"); return "second" })
  release()
  expect(await first).toBe("first")
  expect(await second).toBe("second")
  // Execution order must be sequential: first completes before second starts.
  expect(order).toEqual(["first", "second"])
  // Slot should be free after both complete.
  expect(await withPdfSlot(async () => "after")).toBe("after")
})

test("withPdfSlot throws PdfBusyError when the queue wait times out", async () => {
  // Override timeout to 50ms so the test runs in <200ms.
  _resetPdfAdmissionForTest(50)
  let release!: () => void
  const gate = new Promise<void>((r) => { release = r })
  const first = withPdfSlot(async () => { await gate; return "first" })
  await Promise.resolve()
  // Second call will time out after 50ms because first never releases during that window.
  await expect(withPdfSlot(async () => "timed-out")).rejects.toBeInstanceOf(PdfBusyError)
  release()
  expect(await first).toBe("first")
})

test("a PDF render can run concurrently while a walk holds the walk slot", async () => {
  _resetWalkPoolForTest(1, 0)
  let releaseWalk!: () => void
  const walkGate = new Promise<void>((r) => { releaseWalk = r })
  const walkSlot = withWalkSlot(async () => { await walkGate; return "walk-done" })
  await Promise.resolve() // let walk acquire its slot
  expect(isWalkInFlight()).toBe(true)

  // PDF render does not use the walk slot, so it should run successfully concurrently!
  const pdfResult = await withPdfSlot(async () => "pdf-done")
  expect(pdfResult).toBe("pdf-done")

  // Release the walk slot
  releaseWalk()
  expect(await walkSlot).toBe("walk-done")
})

test("busyBody: every busy error maps to {error, code} and is still a WalkBusyError (T5)", () => {
  const cases: [WalkBusyError, string][] = [[new WalkBusyError(), "queue_full"], [new AuthorBusyError(), "slots_busy"], [new TrailBusyError(), "autosim_running"], [new AccountBusyError("alice"), "account_busy"]]
  for (const [e, code] of cases) {
    expect(e instanceof WalkBusyError).toBe(true)
    expect(busyBody(e)).toEqual({ error: e.message, code })
  }
  expect(busyBody(new AccountBusyError("alice")).error).toContain("alice")
})
