// Sims navigation + page-scoped findings.
//
// Three defects, confirmed by tracing the live code:
//   A. FULL-PAGE navigation — a reload and a navigation both start a new JS context, so planManagedSync's deliberate
//      "no review on reload" rule swallowed real navigations too and the new page was never analysed.
//   B. SPA navigation — the 30s min-interval throttle and the `busy` flag each drop a navigation outright, and nothing
//      reschedules it: a navigation fires ONCE per route change, so a refused one is lost for good.
//   C. FINDINGS — observation dedup was keyed `simId::text` with no URL and cleared only in undeploy(), so a finding on
//      one route silently suppressed a similar finding on the next, which reads as "the new page was never analysed".
//
// Scenario numbers map to the acceptance list in the ticket.
import { describe, it, expect, vi, afterEach } from "vitest"
import { planLandingReview } from "./sims-select-modal"
import { startSimsWatch } from "./sims-watch"
import { pageKeyOf, pageLabelOf } from "./sims-live"

// ── A. full-page navigation (scenarios 1-4) ───────────────────────────────────────────────

describe("full-page navigation: planLandingReview", () => {
  const RUNNING = ["sim_a", "sim_b"]

  it("(1) first visit to a page with running Sims triggers analysis", () => {
    expect(planLandingReview({ firstSync: true, lastPage: "", pageNow: "/dashboard", fresh: [], running: RUNNING }))
      .toEqual(RUNNING)
  })

  it("(2) refreshing the SAME page does not trigger another analysis", () => {
    expect(planLandingReview({ firstSync: true, lastPage: "/dashboard", pageNow: "/dashboard", fresh: [], running: RUNNING }))
      .toEqual([])
  })

  it("(3) a full-page navigation to a different page triggers analysis", () => {
    expect(planLandingReview({ firstSync: true, lastPage: "/dashboard", pageNow: "/reports", fresh: [], running: RUNNING }))
      .toEqual(RUNNING)
    // query string is part of the page identity — the dashboard's ?project= switches count as different pages
    expect(planLandingReview({ firstSync: true, lastPage: "/d?project=a", pageNow: "/d?project=b", fresh: [], running: RUNNING }))
      .toEqual(RUNNING)
  })

  it("(4) storage unavailable falls back safely — nothing extra runs", () => {
    expect(planLandingReview({ firstSync: true, lastPage: null, pageNow: "/reports", fresh: [], running: RUNNING }))
      .toEqual([])
  })

  it("preserves the existing paths: a Sim started elsewhere still reviews; a later sync adds nothing", () => {
    expect(planLandingReview({ firstSync: false, lastPage: "/x", pageNow: "/reports", fresh: ["sim_c"], running: RUNNING }))
      .toEqual(["sim_c"])                      // fresh wins, unchanged behaviour
    expect(planLandingReview({ firstSync: false, lastPage: "/x", pageNow: "/reports", fresh: [], running: RUNNING }))
      .toEqual([])                             // a poll tick mid-session must not re-review
  })
})

// ── B. SPA navigation (scenarios 5-8, 12) ─────────────────────────────────────────────────

function spaHarness(loc: { pathname: string; title: string; docHeight: number }) {
  const handlers: Record<string, Array<() => void>> = {}
  vi.stubGlobal("document", {
    get title() { return loc.title },
    get documentElement() { return { scrollHeight: loc.docHeight } },
    get body() { return { scrollHeight: loc.docHeight } },
    getElementById: () => null,
    querySelectorAll: () => [],
  })
  vi.stubGlobal("window", {
    scrollY: 0, scrollX: 0, innerWidth: 1280, innerHeight: 800,
    addEventListener: (ev: string, fn: () => void) => { (handlers[ev] ||= []).push(fn) },
    removeEventListener: vi.fn(),
    KlavitySims: { renderFeedback: vi.fn(), setRunStatus: vi.fn() },
  })
  vi.stubGlobal("location", {
    get href() { return "https://app.test" + loc.pathname },
    get pathname() { return loc.pathname },
    search: "", hash: "",
  })
  vi.stubGlobal("history", { pushState: vi.fn(), replaceState: vi.fn() })
  return { fire: (ev: string) => (handlers[ev] || []).forEach((f) => f()) }
}

describe("SPA navigation: startSimsWatch", () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it("(5) a navigation bypasses the 30s throttle instead of being dropped", async () => {
    vi.useFakeTimers()
    const loc = { pathname: "/dashboard", title: "Dashboard", docHeight: 1200 }
    spaHarness(loc)
    const seen: string[] = []
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init?: RequestInit) => {
      seen.push(JSON.parse(String(init!.body)).url)
      return { ok: true, json: async () => ({ ok: true, reviews: [] }) } as unknown as Response
    }))
    // PRODUCTION CONFIG: widget.ts passes no minIntervalMs, so the 30s default applies.
    const ctrl = startSimsWatch({
      backendUrl: "https://klavity.test", projectId: "p1",
      captureViewport: async () => "data:image/png;base64,ZmFrZQ==",
    })
    history.pushState({}, "", "/dashboard")
    await vi.advanceTimersByTimeAsync(50)
    expect(seen.length).toBe(1)

    // 5s later — well inside the 30s window — the user clicks a nav link.
    await vi.advanceTimersByTimeAsync(5000)
    loc.pathname = "/reports"; loc.title = "Reports"; loc.docHeight = 3400
    history.pushState({}, "", "/reports")
    await vi.advanceTimersByTimeAsync(50)

    expect(seen.length).toBe(2)
    expect(seen[1]).toContain("/reports")
    ctrl.stop()
  })

  it("keeps the AI cost guards: scroll is still throttled, and an unchanged page is not re-reviewed", async () => {
    vi.useFakeTimers()
    const loc = { pathname: "/dashboard", title: "Dashboard", docHeight: 1200 }
    const h = spaHarness(loc)
    const seen: string[] = []
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init?: RequestInit) => {
      seen.push(JSON.parse(String(init!.body)).url)
      return { ok: true, json: async () => ({ ok: true, reviews: [] }) } as unknown as Response
    }))
    const ctrl = startSimsWatch({
      backendUrl: "https://klavity.test", projectId: "p1",
      captureViewport: async () => "data:image/png;base64,ZmFrZQ==",
    })
    history.pushState({}, "", "/dashboard")
    await vi.advanceTimersByTimeAsync(50)
    expect(seen.length).toBe(1)

    h.fire("scroll")                                  // inside the throttle window
    await vi.advanceTimersByTimeAsync(1000)
    expect(seen.length).toBe(1)                       // still throttled — cost guard intact

    await vi.advanceTimersByTimeAsync(40_000)         // throttle expired, but the page is unchanged
    loc.pathname = "/reports"; loc.title = "Reports"; loc.docHeight = 3400
    history.pushState({}, "", "/reports")
    await vi.advanceTimersByTimeAsync(50)
    loc.pathname = "/dashboard"; loc.title = "Dashboard"; loc.docHeight = 1200
    history.pushState({}, "", "/dashboard")           // BACK to an identical, already-reviewed page
    await vi.advanceTimersByTimeAsync(50)
    expect(seen.length).toBe(2)                       // /reports only — content-hash dedup held
    ctrl.stop()
  })

  it("(6,7) a navigation mid-review aborts the old one, and its late answer cannot render", async () => {
    vi.useFakeTimers()
    const loc = { pathname: "/dashboard", title: "Dashboard", docHeight: 1200 }
    spaHarness(loc)
    const renderFeedback = (window as any).KlavitySims.renderFeedback as ReturnType<typeof vi.fn>
    const seen: string[] = []
    let releaseFirst: ((v: any) => void) | null = null
    let aborted = false
    vi.stubGlobal("fetch", vi.fn((_u: string, init?: RequestInit) => {
      const url = JSON.parse(String(init!.body)).url
      seen.push(url)
      if (seen.length === 1) {
        init?.signal?.addEventListener("abort", () => { aborted = true })
        // The first page's review hangs, then answers LATE with its own findings.
        return new Promise((resolve) => { releaseFirst = resolve })
      }
      return Promise.resolve({ ok: true, json: async () => ({ ok: true, reviews: [{ simId: "s1", simName: "S", observations: [{ observation: "reports finding" }] }] }) } as unknown as Response)
    }))
    const ctrl = startSimsWatch({
      backendUrl: "https://klavity.test", projectId: "p1", minIntervalMs: 0,
      captureViewport: async () => "data:image/png;base64,ZmFrZQ==",
    })
    history.pushState({}, "", "/dashboard")
    await vi.advanceTimersByTimeAsync(50)
    expect(seen.length).toBe(1)

    // Navigate while the dashboard review is still in flight.
    loc.pathname = "/reports"; loc.title = "Reports"; loc.docHeight = 3400
    history.pushState({}, "", "/reports")
    await vi.advanceTimersByTimeAsync(50)

    expect(aborted).toBe(true)                        // (6) the abandoned route's request was cancelled
    expect(seen.length).toBe(2)
    expect(seen[1]).toContain("/reports")

    // (7) the dashboard answers late — it must not paint over the reports findings.
    releaseFirst?.({ ok: true, json: async () => ({ ok: true, reviews: [{ simId: "s1", simName: "S", observations: [{ observation: "STALE dashboard finding" }] }] }) })
    await vi.advanceTimersByTimeAsync(100)
    const rendered = renderFeedback.mock.calls.flatMap((c: any[]) => c[2].map((o: any) => o.text))
    expect(rendered).toContain("reports finding")
    expect(rendered).not.toContain("STALE dashboard finding")
    ctrl.stop()
  })

  it("(8) rapid navigation across three routes analyses only the final destination", async () => {
    vi.useFakeTimers()
    const loc = { pathname: "/a", title: "A", docHeight: 1000 }
    spaHarness(loc)
    const seen: string[] = []
    const pending: Array<(v: any) => void> = []
    vi.stubGlobal("fetch", vi.fn((_u: string, init?: RequestInit) => {
      seen.push(JSON.parse(String(init!.body)).url)
      return new Promise((resolve) => pending.push(resolve))
    }))
    const ctrl = startSimsWatch({
      backendUrl: "https://klavity.test", projectId: "p1", minIntervalMs: 0,
      captureViewport: async () => "data:image/png;base64,ZmFrZQ==",
    })
    history.pushState({}, "", "/a")
    await vi.advanceTimersByTimeAsync(20)
    loc.pathname = "/b"; loc.title = "B"; loc.docHeight = 2000
    history.pushState({}, "", "/b")
    await vi.advanceTimersByTimeAsync(20)
    loc.pathname = "/c"; loc.title = "C"; loc.docHeight = 3000
    history.pushState({}, "", "/c")
    await vi.advanceTimersByTimeAsync(20)

    // Each hop preempts the last; only the final route's review may complete.
    pending.forEach((r) => r({ ok: true, json: async () => ({ ok: true, reviews: [] }) }))
    await vi.advanceTimersByTimeAsync(100)
    const renderFeedback = (window as any).KlavitySims.renderFeedback as ReturnType<typeof vi.fn>
    expect(renderFeedback).not.toHaveBeenCalled()      // /a and /b were superseded before rendering
    expect(seen[seen.length - 1]).toContain("/c")
    ctrl.stop()
  })

  it("(12) stop() removes listeners and aborts the in-flight request", async () => {
    vi.useFakeTimers()
    const loc = { pathname: "/dashboard", title: "D", docHeight: 1200 }
    spaHarness(loc)
    let aborted = false
    vi.stubGlobal("fetch", vi.fn((_u: string, init?: RequestInit) => new Promise(() => {
      init?.signal?.addEventListener("abort", () => { aborted = true })
    })))
    const ctrl = startSimsWatch({
      backendUrl: "https://klavity.test", projectId: "p1", minIntervalMs: 0,
      captureViewport: async () => "data:image/png;base64,ZmFrZQ==",
    })
    history.pushState({}, "", "/dashboard")
    await vi.advanceTimersByTimeAsync(50)
    ctrl.stop()
    await vi.advanceTimersByTimeAsync(50)
    expect(aborted).toBe(true)
    expect((window as any).removeEventListener).toHaveBeenCalled()
    // History methods are restored, so the page's own router is left exactly as found.
    expect(typeof history.pushState).toBe("function")
  })
})

// ── C. page identity for findings (supports scenarios 9-11) ───────────────────────────────

describe("page identity", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it("keys on pathname + search + hash, so hash-routed views are separate pages", () => {
    expect(pageKeyOf("https://app.test/dashboard?project=p1#tickets")).toBe("/dashboard?project=p1#tickets")
    expect(pageKeyOf("https://app.test/dashboard#a")).not.toBe(pageKeyOf("https://app.test/dashboard#b"))
    expect(pageKeyOf("https://app.test/reports")).not.toBe(pageKeyOf("https://app.test/settings"))
    expect(pageKeyOf("https://app.test/dashboard#")).toBe("/dashboard")   // a bare # is not a view
  })

  it("the Klavity dashboard's own hash tabs are distinct pages, not one", () => {
    // The left nav pushes pathname+search+'#'+view, so these must never share a group.
    const tabs = ["", "#tickets", "#sim-reports", "#sims", "#autosims", "#settings"]
      .map((h) => pageKeyOf("https://dev.klavity.in/dashboard?project=p1" + h))
    expect(new Set(tabs).size).toBe(tabs.length)
  })

  it("produces a readable label for the group header", () => {
    expect(pageLabelOf("https://app.test/dashboard")).toBe("Dashboard")
    expect(pageLabelOf("https://app.test/admin/task-management")).toBe("Task Management")
    expect(pageLabelOf("https://app.test/")).toBe("Home")
    expect(pageLabelOf("https://app.test/reports?tab=1")).toBe("Reports")
    // A hash route names the view rather than repeating the path.
    expect(pageLabelOf("https://dev.klavity.in/dashboard?project=p1#sim-reports")).toBe("Sim Reports")
    expect(pageLabelOf("https://dev.klavity.in/dashboard?project=p1#tickets")).toBe("Tickets")
  })
})
