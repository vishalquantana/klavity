// sim-preview — headless URL → screenshot, so the onboarding "instant aha" can react a Sim to a
// user's real page from one pasted URL (no widget install, no monitored-URL allowlist). The route
// (/api/sim/preview in server.ts) SSRF-guards the URL first, then feeds this screenshot to reactToPage.
//
// KLA-264 (JTBD 3.12): behind-auth previews. When a project has a registered AutoSim auth method
// (ADR-0001, encrypted at rest), authedScreenshotUrl establishes the logged-in session in the same
// headless browser BEFORE screenshotting, so headless previews + scheduled runs can review the
// logged-in app — the highest-value client surface. Credentials are decrypted at execution time
// only (inside establishAutosimSession) and are NEVER returned to the caller, client, or logs.
//
// The browser factory is injectable so the plumbing is unit-testable without launching Chromium.
import { acquireBrowser, BrowserLaunchError, type BrowserPage } from "./trails-browser-page"
import { SteelPolicyError } from "./steel-provider"
import { isSafeUrl } from "./url-guard"
import { TRAIL_VIEWPORT_PRESETS } from "./trails-viewport"
import {
  loadAutosimAuthConfig, establishAutosimSession,
  type DecryptedAutosimAuthConfig,
} from "./autosim-auth-exec"

export interface ScreenshotDeps {
  // defaults to the real AutoSims browser factory (honors AUTOSIM_CDP_URL / Steel)
  acquire?: typeof acquireBrowser
  /**
   * SSRF navigation guard (QA#1): re-validate every navigation/redirect hop before the browser
   * fetches it. Defaults to the central url-guard (isSafeUrl), which blocks private/loopback/
   * link-local/metadata hosts and non-https schemes. Injectable for hermetic tests.
   */
  isUrlAllowed?: (url: string) => boolean | Promise<boolean>
}

/**
 * Belt-and-suspenders SSRF check (QA#1). After navigation, verify the page's FINAL landed URL still
 * passes the guard before we screenshot/return anything. The per-hop guardNavigations route is the
 * primary defense (it aborts a disallowed redirect target before it is ever fetched); this is a second
 * line in case a driver follows a hop the route did not surface. `page.url()` may be "about:blank" when
 * the guard aborted the initial/redirect nav — an empty/blank/non-parseable URL is treated as safe (the
 * subsequent empty-screenshot check will reject it), but any concretely disallowed host throws here.
 */
async function assertFinalUrlSafe(
  page: { url(): string },
  isUrlAllowed: (url: string) => boolean | Promise<boolean>,
): Promise<void> {
  let finalUrl = ""
  try { finalUrl = page.url() } catch { finalUrl = "" }
  if (!finalUrl || finalUrl === "about:blank") return
  let ok = false
  try { ok = await isUrlAllowed(finalUrl) } catch { ok = false }
  if (!ok) throw new Error("blocked navigation: final URL failed SSRF guard")
}

/** Read-only element map for the page that was just screenshotted. Best-effort: any failure just means identification stays screenshot-only. */
async function captureElementMap(page: { pageElements?: (o?: { fullPage?: boolean }) => Promise<unknown> }, fullPage: boolean): Promise<unknown> {
  try { return (await page.pageElements?.({ fullPage })) ?? undefined } catch { return undefined }
}

// ── Page readiness before a screenshot (KLAVITYKLA: premature Sim review on a still-loading page) ──
//
// Root cause: the shot used to fire after a single flat `settleMs` wait (800ms) regardless of what the
// page was actually doing. A page with a multi-second load-time transition (an animated splash screen
// like icici.bank.in's, content streamed in after an async fetch) was still mid-transition at 800ms, so
// Sims reacted to — and reported "severe rendering failure" findings against — an intermediate frame
// instead of the real page. A LONGER flat wait isn't the fix either: it would tax every fast, ordinary
// page for no reason (and still guess wrong for a slow enough transition).
//
// Fix: two bounded, best-effort readiness signals replace the single guess —
//   1. settleNetwork    — waits for in-flight requests to quiet down (data-driven transitions: a splash
//                          that swaps to real content once an API call resolves).
//   2. waitForDomStable — waits for the DOM to stop mutating (CSS/JS-timer-driven transitions with no
//                          network signature — the ICICI case: a splash that just times out).
// Neither can block past its own budget, so a page with continuous background activity (polling, a
// live ticker) still gets shot — just with `stabilized:false` logged, instead of silently guessing
// "done". Both are optional on BrowserPage; a driver that doesn't implement them (hermetic test
// fakes) falls back to the legacy flat `settleMs` wait alone, unchanged from before.
export interface PageReadinessOpts {
  /** Bounded budget to wait for in-flight network requests to quiet down. */
  networkIdleMs?: number
  /** How long the DOM must go without a mutation to be considered settled. */
  domStableMs?: number
  /** Hard cap on the DOM-stability wait. */
  domStableMaxMs?: number
  /** Final flat wait applied after the above — the ONLY readiness signal when the driver doesn't
   * support waitForDomStable, and a small paint-settle buffer otherwise. */
  settleMs?: number
}

async function waitForPageReady(page: BrowserPage, url: string, opts: PageReadinessOpts): Promise<void> {
  const networkIdleMs = opts.networkIdleMs ?? 4000
  const domStableMs = opts.domStableMs ?? 600
  const domStableMaxMs = opts.domStableMaxMs ?? 6000
  const settleMs = opts.settleMs ?? 300
  await (page as any).settleNetwork?.(networkIdleMs).catch(() => { })
  let stability: { stabilized: boolean; waitedMs: number; mutations: number } | null = null
  try { stability = (await (page as any).waitForDomStable?.({ stableMs: domStableMs, maxMs: domStableMaxMs })) ?? null } catch { stability = null }
  if (settleMs > 0) await page.waitMs(settleMs)
  console.log(
    "[sim-preview] page-ready url=" + url + " " +
    (stability
      ? `domStabilized=${stability.stabilized} waitedMs=${stability.waitedMs} mutations=${stability.mutations}`
      : "domStability=unsupported (flat settleMs wait only)"),
  )
}

export interface ScreenshotResult {
  imageB64: string // base64 JPEG, no data: prefix
  mediaType: "image/jpeg"
  /** true when a logged-in session was established before the shot (KLA-264). */
  authed?: boolean
  /** READ-ONLY element map taken from the same page load right after the shot (Rule 2: accurate UI identification). Untrusted; sanitise before use. */
  pageMeta?: unknown
}

/**
 * Navigate a headless browser to `url` and return a base64 JPEG screenshot.
 * Always closes the browser handle. Throws on navigation/screenshot failure.
 * `url` MUST already be SSRF-validated by the caller (this drives a real browser at it).
 */
export async function screenshotUrl(
  url: string,
  opts: { navTimeoutMs?: number; shotTimeoutMs?: number; quality?: number; settleMs?: number; fullPage?: boolean } & PageReadinessOpts = {},
  deps: ScreenshotDeps = {},
): Promise<ScreenshotResult> {
  const acquire = deps.acquire ?? acquireBrowser
  const isUrlAllowed = deps.isUrlAllowed ?? ((u: string) => isSafeUrl(u))
  const navTimeoutMs = opts.navTimeoutMs ?? 15000
  const shotTimeoutMs = opts.shotTimeoutMs ?? 10000
  const quality = opts.quality ?? 70

  const browser = await acquire({ headless: true })
  try {
    // KD-3259-style bug (screenshot looks nothing like what a human sees on the real page): every other
    // AutoSim/Trail driver (trails-author.ts, trails-runner.ts) opens its page with an explicit viewport;
    // this preview path used to open one with NONE at all. With defaultViewport:null on the underlying
    // Puppeteer connect, that left the shot at whatever arbitrary window size the browser/remote Steel
    // session happened to boot with — never guaranteed to match a real desktop, so a responsive page's
    // cards/sticky panels reflow or stretch differently than they do for an actual visitor. Pin it to the
    // same "desktop" viewport every authored Trail run already uses, so a preview/re-run shot matches.
    const page = await browser.newPage(TRAIL_VIEWPORT_PRESETS.desktop)
    // SSRF: guard EVERY navigation hop (initial + redirects) BEFORE navigating, so a public URL that
    // 302s to an internal/metadata host is aborted rather than fetched and rendered into the shot.
    await (page as any).guardNavigations?.(isUrlAllowed)
    await page.goto(url, navTimeoutMs)
    // Belt-and-suspenders (QA#1): even with the per-hop nav guard, re-check the FINAL landed URL's host
    // before capturing. If a redirect somehow slipped a disallowed host through (driver differences), the
    // page has navigated there — refuse to screenshot/return internal content.
    await assertFinalUrlSafe(page, isUrlAllowed)
    // Wait for the page to actually finish loading/transitioning (not just a flat delay) before shooting it.
    await waitForPageReady(page, url, opts)
    const imageB64 = await page.screenshotJpeg(quality, shotTimeoutMs, { fullPage: !!opts.fullPage })
    if (!imageB64 || imageB64.length < 100) throw new Error("empty screenshot")
    return { imageB64, mediaType: "image/jpeg", pageMeta: await captureElementMap(page, !!opts.fullPage) }
  } finally {
    await browser.close().catch(() => {})
  }
}

// ── KLA-264 (JTBD 3.12): behind-auth screenshots via AutoSim Test Accounts ────────────────────────
//
// Reuse AutoSim's encrypted auth config (ADR-0001): establish the logged-in session in the SAME
// headless browser tab, THEN navigate to the target URL and screenshot the authed state. The only
// method that can be driven headlessly without an LLM filling a login form is `mint_link` (a signed
// session-mint link that sets the cookie in one navigation). fixed_otp needs the drive model to fill
// a form, so it is out of scope for a plain headless screenshot and callers fall back to the public
// path with the "configure a Test Account" hint.

export interface AuthedScreenshotDeps extends ScreenshotDeps {
  /** Load + decrypt the project's registered AutoSim auth method. Defaults to loadAutosimAuthConfig. */
  loadAuthConfig?: (projectId: string) => Promise<DecryptedAutosimAuthConfig | null>
  /** Establish a logged-in session on the page. Defaults to establishAutosimSession. */
  establishSession?: typeof establishAutosimSession
}

/** True when the project has a headlessly-establishable auth method (mint_link) configured. */
export async function projectHasHeadlessAuth(
  projectId: string,
  deps: Pick<AuthedScreenshotDeps, "loadAuthConfig"> = {},
): Promise<boolean> {
  const loadAuthConfig = deps.loadAuthConfig ?? loadAutosimAuthConfig
  const cfg = await loadAuthConfig(projectId).catch(() => null)
  return !!cfg && cfg.method === "mint_link"
}

export interface AuthedScreenshotResult extends ScreenshotResult {
  /** true when the auth session was established before the shot (the shot shows the authed state). */
  authed: boolean
}

/**
 * Screenshot `url` as a logged-in user, reusing the project's encrypted AutoSim auth method.
 *
 * Behaviour:
 *   • No auth config, or a non-headless method (fixed_otp) → falls back to a plain public screenshot
 *     (authed:false). The caller decides whether that is acceptable or should surface the
 *     "configure a Test Account" hint.
 *   • mint_link config → establishes the session first, then navigates to `url` and screenshots
 *     (authed:true when the session verified). The token-bearing mint URL is navigated transiently
 *     and never returned/logged (ADR-0001).
 *
 * `url` MUST already be SSRF-validated by the caller. Always closes the browser handle.
 */
export async function authedScreenshotUrl(
  url: string,
  projectId: string,
  opts: { navTimeoutMs?: number; shotTimeoutMs?: number; quality?: number; settleMs?: number } & PageReadinessOpts = {},
  deps: AuthedScreenshotDeps = {},
): Promise<AuthedScreenshotResult> {
  const acquire = deps.acquire ?? acquireBrowser
  const isUrlAllowed = deps.isUrlAllowed ?? ((u: string) => isSafeUrl(u))
  const loadAuthConfig = deps.loadAuthConfig ?? loadAutosimAuthConfig
  const establishSession = deps.establishSession ?? establishAutosimSession
  const navTimeoutMs = opts.navTimeoutMs ?? 15000
  const shotTimeoutMs = opts.shotTimeoutMs ?? 10000
  const quality = opts.quality ?? 70

  // Decrypt-at-execution only; never persisted/returned/logged (ADR-0001).
  const cfg = await loadAuthConfig(projectId).catch(() => null)

  const browser = await acquire({ headless: true })
  try {
    // Same fix as the plain screenshotUrl() above: pin an explicit desktop viewport instead of leaving
    // it to whatever the browser/remote session defaults to, so the authed shot matches what a real
    // logged-in visitor sees instead of an arbitrarily-sized, mis-reflowed capture.
    const page = await browser.newPage(TRAIL_VIEWPORT_PRESETS.desktop)
    // SSRF: guard every navigation hop (initial + redirects, and the session-establish nav) BEFORE
    // navigating, so a redirect into an internal/metadata host is aborted, never fetched or rendered.
    await (page as any).guardNavigations?.(isUrlAllowed)
    let authed = false
    // mint_link is the only method establishable in a plain headless tab (no LLM form-fill).
    if (cfg && cfg.method === "mint_link") {
      // establishAutosimSession navigates the signed mint link (sets the cookie), then `url`.
      const res = await establishSession(page as any, cfg, url)
      authed = res.established
    }
    // Navigate to the target. When a session was established, this loads the authed page; when not,
    // it loads the public page (or the login gate) exactly as the plain path would.
    await page.goto(url, navTimeoutMs)
    // Belt-and-suspenders (QA#1): re-check the final landed host before capturing the authed shot too.
    await assertFinalUrlSafe(page, isUrlAllowed)
    // Wait for the page to actually finish loading/transitioning (not just a flat delay) before shooting it.
    await waitForPageReady(page, url, opts)
    const imageB64 = await page.screenshotJpeg(quality, shotTimeoutMs)
    if (!imageB64 || imageB64.length < 100) throw new Error("empty screenshot")
    return { imageB64, mediaType: "image/jpeg", authed, pageMeta: await captureElementMap(page, false) }
  } finally {
    await browser.close().catch(() => {})
  }
}

export type PreviewSimSelection<T> =
  | { ok: true; sims: T[]; /** the picked ids when a strict subset of the project's Sims was chosen; null = all Sims */ simIds: string[] | null }
  | { ok: false; error: string }

/**
 * Which of the project's Sims a "Preview a URL" run should use. `simIds` omitted (undefined/null) = every Sim — the behaviour before the
 * Sim picker existed, so existing callers are unchanged. When given it must be a non-empty list of ids that all belong to this project;
 * this runs BEFORE any SSRF/screenshot work so a bad selection never burns a browser slot or an AI call. Duplicate ids are ignored and the
 * result keeps the project's own Sim order.
 */
export function selectPreviewSims<T extends { id: string }>(projectSims: T[], simIds: unknown, inactiveIds?: ReadonlySet<string>): PreviewSimSelection<T> {
  if (simIds === undefined || simIds === null) return { ok: true, sims: projectSims, simIds: null }
  if (!Array.isArray(simIds)) return { ok: false, error: "simIds must be a list of Sim ids." }
  const wanted = new Set(simIds.map((x) => String(x ?? "").trim()).filter(Boolean))
  if (wanted.size === 0) return { ok: false, error: "Select at least one Sim to run." }
  const known = new Set(projectSims.map((s) => s.id))
  // WP-S2: name the real reason when the Sim exists but is switched off (projectSims holds active Sims only).
  for (const id of wanted) if (!known.has(id) && inactiveIds?.has(id)) return { ok: false, error: "One or more selected Sims are inactive. Activate them to run a preview." }
  for (const id of wanted) if (!known.has(id)) return { ok: false, error: "One or more selected Sims aren't in this project." }
  const sims = projectSims.filter((s) => wanted.has(s.id))
  return { ok: true, sims, simIds: sims.length === projectSims.length ? null : sims.map((s) => s.id) }
}

/** Max time a preview screenshot (browser launch + navigation + shot) may take before we give up. */
export const PREVIEW_SHOT_TIMEOUT_MS = 60_000

/** Reject if `p` has not settled within `ms` — a browser that never launches would otherwise hang the request. */
export function withPreviewTimeout<T>(p: Promise<T>, ms = PREVIEW_SHOT_TIMEOUT_MS): Promise<T> {
  let t: ReturnType<typeof setTimeout>
  const timeout = new Promise<never>((_, rej) => { t = setTimeout(() => rej(new Error("preview timed out after " + ms + "ms")), ms) })
  return Promise.race([p, timeout]).finally(() => clearTimeout(t))
}

export type PreviewFailureKind = "browser_unavailable" | "needs_test_account" | "page_unreachable"

/**
 * Turn a failed preview screenshot into the message the user sees. The old code blamed a missing Test Account for EVERY failure
 * on a project without one — including the server being unable to start a browser at all, which sent people off to configure
 * a login that was never the problem. Now: a browser that can't start / a shot that timed out says so; the Test Account hint is
 * only for a project with no headless login configured when the browser itself worked.
 */
export function classifyPreviewFailure(err: unknown, hasHeadlessAuth: boolean): { kind: PreviewFailureKind; error: string; needsTestAccount?: true } {
  const msg = String((err as any)?.message ?? err ?? "")
  // SteelPolicyError (lib/steel-provider.ts): the preview browser provider itself isn't configured
  // (e.g. local dev with no AUTOSIM_CDP_URL / AUTOSIM_ALLOW_LOCAL_CHROMIUM) — no browser was even
  // attempted. This used to fall through to the "needs_test_account" branch below, which told people
  // to configure a login for pages that don't have one. It's a provider/config problem, same bucket
  // as "couldn't start the browser".
  if (err instanceof SteelPolicyError || err instanceof BrowserLaunchError || /could not start a local browser|steel is required|steel session|preview timed out|browser has been closed|connect(ion)? (refused|closed)/i.test(msg)) {
    return { kind: "browser_unavailable", error: "Couldn't start the browser used to preview pages. This is a problem on our side, not with your page — please try again in a minute." }
  }
  if (!hasHeadlessAuth) {
    return { kind: "needs_test_account", needsTestAccount: true, error: "Couldn't preview that page. If it's behind a login, configure an AutoSim Test Account for this project so Sims can sign in before reviewing it — then try again." }
  }
  return { kind: "page_unreachable", error: "Couldn't open that page to preview it. Try a public page." }
}

// A neutral ephemeral persona used when the caller has not generated one yet — "a first-time visitor
// evaluating this product in a couple of minutes". Nothing is persisted; reactToPage treats it as
// ephemeral (simId=null) so there is no cross-tenant lookup.
export function defaultPreviewPersona() {
  return {
    name: "Sam Rivera",
    role: "First-time visitor",
    type: "client" as const,
    initials: "SR",
    accent: "#6366f1",
    summary:
      "A first-time visitor evaluating this product in a couple of minutes. Skims for what it does, whether it fits, and what to do next — quick to notice friction, dead-ends, or confusing copy.",
    insights: [
      { kind: "want" as const, text: "Understand what this does and if it fits, fast", quote: "Okay — what is this and is it for me?" },
      { kind: "pain" as const, text: "Bounces on unclear value or a confusing next step", quote: "I am not sure what I am supposed to click here." },
      { kind: "love" as const, text: "A clear, obvious path to try it", quote: "Nice — one button and I am in." },
    ],
  }
}
