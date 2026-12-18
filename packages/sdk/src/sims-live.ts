/**
 * Klavity Sims Live — floating, chat-style feedback panel.
 *
 * "Customers in the room while you build."
 *
 * SURFACE: a single bottom-right launcher pill (stacked persona avatars +
 * "N findings from your Sims" + a "M high" badge) expands into a floating,
 * chat-style card that OVERLAYS the page (never reflows/pushes it). Every Sim
 * finding lives in this panel as a clickable row.
 *
 * Each row: persona avatar+name (accent colour), full finding text (clamp with a
 * "Show more" expand — text is never cut off; the panel scrolls internally),
 * priority pill (HIGH/MED/LOW), sentiment, and per-row actions:
 *   • Track as Bug  → SimsLive.onTriage(obs, simName), mark handled, remove row
 *   • Jump to on page → scroll to the resolved element + a TRANSIENT pulsing halo
 *   • Dismiss       → mark handled, remove row
 *
 * Header: count ("N findings from M Sims · K high"), filter chips (by persona /
 * by priority), and a collapse control. Empty / reviewing state: a friendly
 * "Your Sims are reviewing this page…" shimmer.
 *
 * Retired (was: scattered always-on markers/pins + a looping "walk me through"
 * tour). The on-page halo now only appears TRANSIENTLY when the user clicks
 * "Jump to on page" on a row.
 *
 * Public API on window.KlavitySims (unchanged contract):
 *   deploy(simIds, sims?, opts?)  — mount the launcher/panel
 *   setReviewing(bool)            — reviewing shimmer in launcher + panel
 *   setRunStatus(status)          — KD-1465: run status line (analysing → running → completed / failed)
 *   renderFeedback(id, name, obs) — add each new (non-duplicate) finding as a row
 *   undeploy()                    — full teardown
 *   onTriage                      — settable hook: (obs, simName) => void
 *
 * Dev split:
 *   THIS FILE  — presence UI (launcher + panel), transient jump-to halo, API
 *   sims-watch — DOM/scroll watch engine: calls setReviewing() + renderFeedback()
 *   Dev 3      — /api/sim/review backend; each review item includes observations[]
 */

import { createSim, injectSimStyles, type SimProps } from '../../core/src/sim'
import { icon } from '../../core/src/icons'
import { safeRemove } from '../../core/src/safe-remove'

// ── Public types ──────────────────────────────────────────────────────────────

/** Normalized (0–1) bounding box on the analysed viewport. */
export interface ObservationRegion {
  x: number   // left edge as fraction of viewport width
  y: number   // top  edge as fraction of viewport height
  w: number   // box width  as fraction of viewport width
  h: number   // box height as fraction of viewport height
}

/** Viewport state at the moment the screenshot was captured. */
export interface ObservationViewport {
  scrollX: number
  scrollY: number
  width: number
  height: number
}

export interface LiveSimDescriptor {
  id: string
  name: string
  initials?: string
  accent?: string
  photoUrl?: string
}

export interface LiveObservation {
  text: string
  sentiment?: string | null
  priority?: string | null
  suggestedBug?: { title?: string } | null
  /** Present when the server identified a specific page element for this observation. */
  region?: ObservationRegion | null
  /** Captured client viewport so delayed reviews can re-anchor after scrolling. */
  targetViewport?: ObservationViewport | null
  /**
   * The page this observation was found on (href at review time), set by sims-watch. Findings are grouped and de-duplicated
   * per page, so the same wording on two routes is two findings. Optional: an older host that does not send it falls back to
   * the page the finding arrives on, which is the same value in every case except a stale cross-navigation response.
   */
  pageUrl?: string | null
}

export interface DeployOpts {
  /**
   * On-page annotations were historically critical-only. The panel now shows
   * every concern-level finding as a row; positives/neutral still persist to
   * Triage but do not surface in the panel. Retained for API compatibility.
   */
  mode?: 'critical' | 'all'
  /**
   * The card's Close (×). When set, Close means "stop all my Sims and close the card" — the host stops the Sims (server Run state)
   * and tears the card down. Without it, × just minimizes the card to its launcher pill (the old behaviour).
   */
  onClose?: () => void
  /**
   * The header's "Sims" menu: lists every Sim of the project with Run / Stop (and multi-select Run / Stop selected). Deactivated
   * Sims are shown greyed out and point to the dashboard Sims tab. The host owns the data + the actions (server Run state).
   */
  simControls?: CardSimControls
}

/** One Sim in the card's "Sims" menu. */
export interface CardSim {
  id: string
  name: string
  role?: string
  initials?: string | null
  accent?: string | null
  /** false = Deactivated on the dashboard Sims tab (can't be run from here). */
  active: boolean
  running: boolean
}

export interface CardSimControls {
  list(): Promise<CardSim[]>
  /** Start / stop these Sims; resolves with the fresh list. */
  run(ids: string[]): Promise<CardSim[]>
  stop(ids: string[]): Promise<CardSim[]>
}

/** KD-1465: phase of a Sim run — screenshot capture, AI review, done, or errored. */
export type SimRunStatus = 'analysing' | 'running' | 'completed' | 'failed'

export interface KlavitySimsAPI {
  deploy(simIds: string[] | 'all', sims?: LiveSimDescriptor[], opts?: DeployOpts): void
  /**
   * Change which Sims are running WITHOUT clearing the card: a Sim that stops keeps the findings it already reported (and stops
   * adding new ones); a Sim that starts is added. Mounts the card when it isn't up yet. Empty list → callers undeploy() instead.
   */
  updateSims?(sims: LiveSimDescriptor[], opts?: DeployOpts): void
  setReviewing(reviewing: boolean): void
  /** KD-1465: show where the current Sim run is (null clears the status line). */
  setRunStatus(status: SimRunStatus | null): void
  renderFeedback(simId: string, simName: string, observations: LiveObservation[]): void
  undeploy(): void
  /** Set this to receive "Track as Bug" clicks from finding rows. */
  onTriage: ((observation: LiveObservation, simName: string) => void) | null
}

// ── Internal state ────────────────────────────────────────────────────────────

const HOST_ID         = 'klav-sims-live'
const OVERLAY_HOST_ID = 'klav-sims-overlay'
const EXT_STYLE_ID    = 'klav-sims-ext-css'

let hostEl: HTMLElement | null = null
let shadowRoot: ShadowRoot | null = null
let overlayEl: HTMLElement | null = null     // full-page overlay for the transient jump-to halo
let deployAbort: AbortController | null = null

/** A Sim registered in this deploy — powers the launcher avatars + row accents. */
interface SimEntry {
  simId: string
  accent: string
  initials: string
  name: string
  photoUrl?: string
}
const simEntries = new Map<string, SimEntry>()

/** A finding shown as a panel row. */
interface Finding {
  id: string
  entry: SimEntry
  obs: LiveObservation
  rowEl: HTMLElement | null
  /** Page this finding belongs to (pathname+search). Rows stay grouped under it for the life of the deploy. */
  page: string
  /** Readable name for that page, shown on the group header. */
  pageLabel: string
}
const findings = new Map<string, Finding>()
let findingSeq = 0

/** Panel expanded state + active filters. */
let panelOpen = false
let personaFilter: string | null = null       // simId or null
let sevFilter: 'HIGH' | 'MED' | 'LOW' | null = null
let reviewing = false
/** KD-1465: current run phase, and findingSeq when the run started (to count its new findings). */
let runStatus: SimRunStatus | null = null
let runStartSeq = 0
let activeRuns = 0
/** Sims currently RUNNING on the card. simEntries also keeps stopped Sims so their earlier findings still render. */
let runningIds = new Set<string>()
/** The host's Close handler (stop all Sims + tear the card down) — see DeployOpts.onClose. */
let onCloseHandler: (() => void) | null = null
/** The header's "Sims" menu (DeployOpts.simControls). */
let simControls: CardSimControls | null = null
let simMenuEl: HTMLElement | null = null
let simMenuSims: CardSim[] = []
const simMenuSel = new Set<string>()
let simMenuBusy = false
let simMenuNote = ''

// Cached panel DOM refs (inside the shadow root).
let launcherEl: HTMLButtonElement | null = null
let launcherAvatarsEl: HTMLElement | null = null
let launcherTxtEl: HTMLElement | null = null
let launcherBadgeEl: HTMLElement | null = null
let panelEl: HTMLElement | null = null
let panelCountEl: HTMLElement | null = null
let panelStatusEl: HTMLElement | null = null
let panelFiltersEl: HTMLElement | null = null
let panelListEl: HTMLElement | null = null
let announcerEl: HTMLElement | null = null

/** The one active transient jump-to halo (cleaned up on next jump / undeploy). */
let jumpHaloCleanup: (() => void) | null = null

/**
 * Observation-text dedup guard (fixes the live-Sims loop pile-up).
 *
 * A constantly-mutating page (streaming chat, a live sidebar) makes the watch
 * engine re-review the same viewport, and the server returns the SAME findings
 * each time. Without a guard, renderFeedback() keeps ADDING rows for identical
 * observations. We key each already-shown finding by
 * `simId::<normalized-text>` (trimmed / lowercased / whitespace-collapsed) and
 * skip repeats. Cleared in undeploy() so a fresh deploy starts clean.
 */
const seenObservationKeys = new Set<string>()

/** Normalize observation text for dedup: trim, lowercase, collapse whitespace. */
function normalizeObservationText(text: string): string {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

/**
 * Identity of a page for grouping and dedup: pathname + search + hash.
 *
 * The hash IS part of the identity, because hash routing is how many apps — the Klavity dashboard included — switch views:
 * its left nav pushes `/dashboard?project=p1#tickets`, `…#sims`, and so on, with the pathname unchanged. Excluding the hash
 * collapsed every one of those tabs into a single group and let one tab's findings de-duplicate another's. sims-watch
 * already treats a hashchange as a navigation and puts the hash in its content hash, so this matches the engine.
 *
 * The cost is that a pure in-page anchor (`#section-4`) also reads as its own page. That is the safer error: an extra
 * group is visible and harmless, whereas merging two real routes hides findings.
 */
export function pageKeyOf(href?: string | null): string {
  const raw = String(href ?? '') || (typeof location !== 'undefined' ? location.href : '')
  try {
    const u = new URL(raw, typeof location !== 'undefined' ? location.href : 'http://localhost/')
    const hash = u.hash && u.hash !== '#' ? u.hash : ''
    return (u.pathname || '/') + (u.search || '') + hash
  } catch { return raw || '/' }
}

/**
 * Readable name for a page group. A hash route names the view ("…/dashboard#sim-reports" → "Sim Reports"); otherwise the
 * last meaningful path segment, de-slugged and title-cased ("/admin/task-management" → "Task Management"); "Home" at the root.
 */
export function pageLabelOf(href?: string | null): string {
  const key = pageKeyOf(href)
  const hashAt = key.indexOf('#')
  const seg = hashAt >= 0 && hashAt < key.length - 1
    ? key.slice(hashAt + 1)
    : (key.split('#')[0]!.split('?')[0] || '/').split('/').filter(Boolean).pop()
  if (!seg) return 'Home'
  const words = decodeURIComponent(seg).replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[-_+]+/g, ' ').trim()
  if (!words) return 'Home'
  return words.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 48)
}

/** Stable dedup key for an observation within a Sim, SCOPED TO THE PAGE it was seen on. */
function observationKey(simId: string, obs: LiveObservation): string {
  return `${pageKeyOf(obs.pageUrl)}::${simId}::${normalizeObservationText(obs.text)}`
}

// KD-1459: the widget's reviews are adhoc, so the server skips its near-dup filter, and the watch engine
// re-reviews the same page — the AI rewords the same finding slightly each time and exact-text dedup let
// both copies through. Same character-trigram cosine as obsIsNearDup (prototype/lib/sim-review-pure.ts).
// Within a Sim, 0.55 (the server's tuned threshold) catches rephrases; across Sims, only near-identical
// text (0.8) counts, so two Sims' distinct takes on one element both stay.
const NEAR_DUP_SAME_SIM = 0.55
const NEAR_DUP_OTHER_SIM = 0.8
/** Every observation already shown or handled this deploy, for near-dup checks. Carries its page so one route's findings never suppress another's. */
const seenObservationTexts: Array<{ simId: string; page: string; grams: Set<string> }> = []

function trigramSet(text: string): Set<string> {
  const norm = String(text || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
  const out = new Set<string>()
  if (!norm) return out
  const padded = `  ${norm} `
  for (let i = 0; i < padded.length - 2; i++) out.add(padded.slice(i, i + 3))
  return out
}

function trigramSim(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let inter = 0
  for (const t of a) if (b.has(t)) inter++
  return inter / Math.sqrt(a.size * b.size)
}

/** True when this observation rewords one already shown or handled (see thresholds above). */
function isNearDuplicate(simId: string, obs: LiveObservation): boolean {
  const grams = trigramSet(obs.text)
  const page = pageKeyOf(obs.pageUrl)
  // Same page only: "the primary button's label is unclear" on /dashboard must not silence the same remark on /reports —
  // they are two real findings about two pages. Before this scoping, the first page to report a generic issue hid every
  // later page's version of it, which read as "the new page was never analysed".
  return seenObservationTexts.some(s => s.page === page &&
    trigramSim(grams, s.grams) >= (s.simId === simId ? NEAR_DUP_SAME_SIM : NEAR_DUP_OTHER_SIM))
}

function rememberObservation(simId: string, obs: LiveObservation): void {
  seenObservationKeys.add(observationKey(simId, obs))
  seenObservationTexts.push({ simId, page: pageKeyOf(obs.pageUrl), grams: trigramSet(obs.text) })
}

function emitLiveDock(active: boolean): void {
  try {
    document.dispatchEvent(new CustomEvent('klavity:sims-live', { detail: { active } }))
  } catch { /* non-fatal: layout hints are best-effort */ }
}

// ── Panel CSS (shadow DOM) ─────────────────────────────────────────────────────

const PANEL_CSS = `
  :host { all: initial; font-family: system-ui, -apple-system, sans-serif; }

  .ksl-sr {
    position: absolute; width: 1px; height: 1px;
    overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; pointer-events: none;
  }

  /* ── design tokens (mirror packages/core/demo/sims-feedback-panel.html) ── */
  .ksl-root {
    --surface:   #16110c;
    --surface-2: #1c1610;
    --surface-3: #221b13;
    --line:      #3a332b;
    --line-soft: #2a231b;
    --fg:   #f5f3ee;
    --fg-2: #cec6bd;
    --fg-3: #8a8276;
    --fg-4: #5e5852;
    --accent:   #8b5cf6;
    --accent-2: #a78bfa;
    --accent-3: #c4b5fd;
    --accent-glow: rgba(139,92,246,.28);
    --sev-h-bg: rgba(233,79,55,.22);  --sev-h-fg:#e8849a;
    --sev-m-bg: rgba(244,169,60,.20); --sev-m-fg:#e8a24a;
    --sev-l-bg: rgba(127,209,196,.15);--sev-l-fg:#7fd1c4;
    --mono: ui-monospace,'JetBrains Mono',monospace;
    --ease: cubic-bezier(.34,1.36,.64,1);
    pointer-events: none;   /* only interactive children capture events */
  }
  .ksl-root button { font-family: inherit; }

  /* ═══════════════ launcher pill ═══════════════ */
  /* KD-2870: the group IS the pill (one control). Inside it, two sibling buttons: the label (opens the panel) and, on the
     right, a red "Stop" (stops every Sim). Siblings — never a button nested in a button. */
  .ksl-launch-group {
    position: fixed; right: 20px; bottom: 20px;
    display: flex; align-items: center; gap: 0;
    background: linear-gradient(168deg, var(--surface-2), var(--surface));
    border: 1px solid var(--accent-glow); border-radius: 999px;
    box-shadow: 0 18px 46px -14px rgba(0,0,0,.7), 0 0 0 4px rgba(139,92,246,.1);
    transition: transform .15s var(--ease), border-color .15s;
    pointer-events: auto;
  }
  .ksl-launch-group[hidden] { display: none; }
  .ksl-launch-group:hover { transform: translateY(-2px); border-color: var(--accent-2); }
  .ksl-launcher {
    position: relative;
    display: inline-flex; align-items: center; gap: 0;
    border: 0; cursor: pointer; background: transparent; padding: 0;
    pointer-events: auto;
  }
  .ksl-launcher[hidden] { display: none; }
  .ksl-pill {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 14px 8px 10px; border-radius: 999px;
  }
  .ksl-launcher:active .ksl-pill { transform: scale(.97); }
  .ksl-launcher:focus-visible { outline: none; }
  .ksl-launcher:focus-visible .ksl-pill { box-shadow: 0 0 0 2px var(--accent-2); }
  .ksl-pill-txt { font-size: 13px; font-weight: 600; color: var(--fg); white-space: nowrap; }
  .ksl-pill-txt b { color: var(--accent-3); }
  .ksl-pill-avatars { display: flex; }
  .ksl-pill-avatars .ksim { margin-left: -10px; }
  .ksl-pill-avatars .ksim:first-child { margin-left: 0; }
  .ksl-pill-badge {
    position: absolute; top: -4px; right: -4px;
    background: var(--sev-h-fg); color: #2a0e12;
    font: 700 10px/1 var(--mono); border-radius: 20px; padding: 3px 6px;
    box-shadow: 0 4px 10px rgba(0,0,0,.5);
  }
  .ksl-pill-badge[hidden] { display: none; }
  .ksl-stop-all {
    position: relative; display: inline-flex; align-items: center; gap: 6px;
    margin: 4px 6px 4px 12px; padding: 5px 12px; border: 0; border-radius: 999px;
    background: rgba(233,79,55,.18); color: #ff9aa8;
    font-size: 12px; font-weight: 600; cursor: pointer;
    transition: background .15s, color .15s, transform .15s var(--ease);
  }
  .ksl-stop-all::before { content: ''; position: absolute; left: -7px; top: 50%; width: 1px; height: 18px; margin-top: -9px; background: var(--accent-glow); }
  .ksl-stop-all:hover { background: #d93a4f; color: #fff; }
  .ksl-stop-all:active { transform: scale(.96); }
  .ksl-stop-all:focus-visible { outline: 2px solid #ff9aa8; outline-offset: 2px; }

  /* reviewing shimmer inside the launcher */
  .ksl-launch-group:has(.ksl-launcher.is-reviewing) { border-color: var(--accent-2); }
  .ksl-launcher.is-reviewing .ksl-pill-txt::after {
    content: ''; display: inline-block; width: 7px; height: 7px; margin-left: 7px;
    border-radius: 50%; background: var(--accent-2); vertical-align: middle;
    box-shadow: 0 0 0 0 rgba(167,139,250,.55);
    animation: ksl-pulse 1.4s ease-out infinite;
  }
  @keyframes ksl-pulse {
    0%   { box-shadow: 0 0 0 0 rgba(167,139,250,.55); opacity: 1; }
    70%  { box-shadow: 0 0 0 7px rgba(167,139,250,0); opacity: .85; }
    100% { box-shadow: 0 0 0 0 rgba(167,139,250,0); opacity: 1; }
  }

  /* ═══════════════ floating chat panel ═══════════════ */
  .ksl-panel {
    position: fixed; right: 20px; bottom: 20px; z-index: 1;
    width: 378px; max-width: calc(100vw - 32px);
    height: min(620px, calc(100vh - 96px));
    display: none; flex-direction: column; overflow: hidden;
    background: linear-gradient(168deg, var(--surface-2), var(--surface));
    border: 1px solid var(--line); border-radius: 18px;
    box-shadow: 0 30px 70px -20px rgba(0,0,0,.8), 0 0 0 4px rgba(139,92,246,.08);
    transform-origin: bottom right;
    color: var(--fg); pointer-events: auto;
  }
  .ksl-panel.is-open { display: flex; animation: ksl-panel-in .34s var(--ease) both; }
  @keyframes ksl-panel-in { 0% { transform: translateY(24px) scale(.9); opacity: 0; } 100% { transform: none; opacity: 1; } }

  .ksl-head { padding: 16px 16px 12px; border-bottom: 1px solid var(--line-soft); flex-shrink: 0; }
  .ksl-title-row { display: flex; align-items: center; gap: 10px; margin-bottom: 3px; }
  .ksl-title { font-size: 14.5px; font-weight: 700; }
  .ksl-count { font-size: 12.5px; color: var(--fg-3); }
  .ksl-count b { color: var(--accent-3); }
  .ksl-count .ksl-hi { color: var(--sev-h-fg); }
  /* KD-1465: Sim run status line */
  .ksl-status { display: flex; align-items: center; gap: 7px; margin-top: 6px; font-size: 12px; color: var(--fg-2); }
  .ksl-status[hidden] { display: none; }
  .ksl-status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; background: var(--accent-2); }
  .ksl-status.is-analysing .ksl-status-dot,
  .ksl-status.is-running .ksl-status-dot { animation: ksl-pulse 1.4s ease-out infinite; }
  .ksl-status.is-completed .ksl-status-dot { background: var(--sev-l-fg); }
  .ksl-status.is-failed .ksl-status-dot { background: var(--sev-h-fg); }
  .ksl-icon-btn {
    margin-left: auto; width: 30px; height: 30px; border-radius: 8px;
    border: 1px solid var(--line); background: transparent; color: var(--fg-3);
    cursor: pointer; display: grid; place-items: center;
    transition: transform .15s var(--ease), background .15s, color .15s;
  }
  .ksl-icon-btn:hover { transform: translateY(-1px); background: rgba(255,255,255,.06); color: var(--fg); }
  .ksl-head-btns { margin-left: auto; display: inline-flex; gap: 6px; }
  .ksl-head-btns .ksl-icon-btn { margin-left: 0; }
  .ksl-close-btn:hover { color: #f87171; }

  /* ── header "Sims" button + menu (Run / Stop each Sim, multi-select) ── */
  .ksl-sims-btn {
    height: 30px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line); background: transparent;
    color: var(--fg-2); font-size: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    transition: background .15s, color .15s, border-color .15s;
  }
  .ksl-sims-btn:hover, .ksl-sims-btn[aria-expanded="true"] { background: rgba(139,92,246,.14); border-color: rgba(139,92,246,.4); color: var(--accent-3); }
  .ksl-sims-btn:focus-visible, .ksl-sm-row:focus-visible, .ksl-sm-act:focus-visible, .ksl-sm-bulk:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  /* The Sims menu is a full view INSIDE the card (slides over the findings) — not a floating popover. */
  .ksl-simmenu {
    position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column;
    background: linear-gradient(168deg, var(--surface-2), var(--surface)); border-radius: inherit;
    animation: ksl-sm-in .22s var(--ease) both;
  }
  @keyframes ksl-sm-in { from { opacity: 0; transform: translateX(18px); } to { opacity: 1; transform: none; } }
  .ksl-sm-head { display: flex; align-items: center; gap: 10px; padding: 16px 16px 14px; border-bottom: 1px solid var(--line-soft); flex-shrink: 0; }
  .ksl-sm-back { width: 30px; height: 30px; flex: none; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--fg-2); cursor: pointer; transition: background .15s, color .15s; }
  .ksl-sm-back:hover { background: rgba(255,255,255,.06); color: var(--fg); }
  .ksl-sm-back:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-sm-titles { min-width: 0; }
  .ksl-sm-title { font-size: 15px; font-weight: 700; color: var(--fg); letter-spacing: -.01em; }
  .ksl-sm-sub { font-size: 12px; color: var(--fg-3); margin-top: 2px; }
  .ksl-sm-list { flex: 1; overflow-y: auto; padding: 8px 12px 12px; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
  /* Thin dark scrollbar (matches the findings list) instead of the browser's default white one. */
  .ksl-sm-list::-webkit-scrollbar { width: 9px; }
  .ksl-sm-list::-webkit-scrollbar-track { background: transparent; }
  .ksl-sm-list::-webkit-scrollbar-thumb { background: var(--line); border-radius: 6px; border: 2px solid var(--surface); }
  .ksl-sm-list::-webkit-scrollbar-button { display: none; height: 0; }
  .ksl-sm-head .ksl-head-btns { margin-left: auto; }
  .ksl-sm-empty { padding: 28px 16px; text-align: center; font-size: 12.5px; color: var(--fg-3); }
  .ksl-sm-all { display: flex; align-items: center; gap: 10px; margin: 4px 0 2px; padding: 9px 10px; border-radius: 10px; cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--fg-2); }
  .ksl-sm-all:hover { background: rgba(255,255,255,.04); }
  .ksl-sm-all:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-sm-group { margin: 14px 4px 6px; font-family: var(--mono); font-size: 10px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--fg-4); display: flex; align-items: center; gap: 8px; }
  .ksl-sm-group::after { content: ""; flex: 1; height: 1px; background: var(--line-soft); }
  .ksl-sm-group-note { margin: -2px 4px 8px; font-size: 11.5px; color: var(--fg-3); line-height: 1.4; }
  .ksl-sm-row { display: flex; align-items: center; gap: 10px; padding: 10px; margin-bottom: 6px; border-radius: 12px; border: 1px solid var(--line-soft); background: rgba(255,255,255,.02); cursor: pointer; transition: background .15s, border-color .15s; }
  .ksl-sm-row:hover { background: rgba(255,255,255,.045); }
  .ksl-sm-row.is-running { border-color: rgba(52,211,153,.24); background: rgba(52,211,153,.05); }
  .ksl-sm-row.is-sel { border-color: rgba(139,92,246,.5); background: rgba(139,92,246,.09); }
  .ksl-sm-row.is-off { border-color: transparent; background: transparent; opacity: .6; cursor: help; padding: 7px 10px; margin-bottom: 2px; }
  .ksl-sm-chk { width: 17px; height: 17px; flex: none; display: grid; place-items: center; border-radius: 5px; border: 1.5px solid var(--fg-4); color: #fff; transition: background .14s, border-color .14s; }
  .ksl-sm-chk.on, .ksl-sm-chk.mixed { background: var(--accent); border-color: var(--accent); }
  .ksl-sm-av { width: 32px; height: 32px; flex: none; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 700; color: #fff; }
  .ksl-sm-row.is-off .ksl-sm-av { width: 26px; height: 26px; font-size: 9.5px; filter: grayscale(1); }
  .ksl-sm-meta { flex: 1; min-width: 0; }
  .ksl-sm-name { font-size: 13px; font-weight: 600; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ksl-sm-st { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--fg-3); margin-top: 2px; }
  .ksl-sm-st::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: .85; }
  .ksl-sm-row.is-running .ksl-sm-st { color: #6ee7b7; }
  .ksl-sm-row.is-off .ksl-sm-st { color: #f87171; }
  .ksl-sm-row.is-off .ksl-sm-name { font-size: 12.5px; color: var(--fg-2); }
  .ksl-sm-act, .ksl-sm-bulk {
    flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 8px;
    border: 1px solid rgba(52,211,153,.45); background: rgba(52,211,153,.08); color: #6ee7b7; font-size: 12px; font-weight: 700; cursor: pointer;
    transition: background .15s, transform .15s;
  }
  .ksl-sm-act.is-stop, .ksl-sm-bulk.is-stop { border-color: rgba(248,113,113,.42); background: rgba(248,113,113,.07); color: #fca5a5; }
  .ksl-sm-act:hover:not(:disabled), .ksl-sm-bulk:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.12); }
  .ksl-sm-act:disabled, .ksl-sm-bulk:disabled { opacity: .35; cursor: default; }
  .ksl-sm-note { margin: 0 12px 10px; padding: 9px 11px; border-radius: 10px; background: rgba(139,92,246,.13); border: 1px solid rgba(139,92,246,.25); color: var(--accent-3); font-size: 12px; line-height: 1.45; flex-shrink: 0; }
  .ksl-sm-foot { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-top: 1px solid var(--line-soft); background: rgba(0,0,0,.18); flex-shrink: 0; }
  .ksl-sm-cnt { margin-right: auto; font-size: 11.5px; color: var(--fg-3); }
  .ksl-icon-btn:active { transform: scale(.94); }
  .ksl-icon-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-icon-btn svg { width: 15px; height: 15px; }

  .ksl-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 11px; }
  .ksl-chips[hidden] { display: none; }
  .ksl-chip {
    font: 600 11px/1 system-ui,sans-serif; border-radius: 20px; padding: 6px 10px; cursor: pointer;
    border: 1px solid var(--line); background: var(--surface-2); color: var(--fg-3);
    display: inline-flex; align-items: center; gap: 5px;
    transition: transform .15s var(--ease), background .15s, border-color .15s, color .15s;
  }
  .ksl-chip:hover { transform: translateY(-1px); color: var(--fg); }
  .ksl-chip:active { transform: scale(.96); }
  .ksl-chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-chip .ksl-dot { width: 8px; height: 8px; border-radius: 50%; }
  .ksl-chip.is-on { background: rgba(139,92,246,.16); border-color: rgba(139,92,246,.5); color: var(--accent-3); }
  .ksl-chip.sev-on-h { background: var(--sev-h-bg); border-color: var(--sev-h-fg); color: var(--sev-h-fg); }
  .ksl-chip.sev-on-m { background: var(--sev-m-bg); border-color: var(--sev-m-fg); color: var(--sev-m-fg); }
  .ksl-chip.sev-on-l { background: var(--sev-l-bg); border-color: var(--sev-l-fg); color: var(--sev-l-fg); }
  .ksl-chips-label {
    font: 700 9.5px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase;
    color: var(--fg-4); align-self: center; margin-right: 2px;
  }

  .ksl-list { flex: 1; overflow-y: auto; padding: 12px 14px 22px; display: flex; flex-direction: column; gap: 10px; }
  .ksl-list::-webkit-scrollbar { width: 9px; }
  .ksl-list::-webkit-scrollbar-thumb { background: var(--line); border-radius: 6px; border: 2px solid var(--surface); }

  /* ── empty / reviewing state ── */
  .ksl-empty { color: var(--fg-4); font-size: 13px; text-align: center; padding: 40px 18px; line-height: 1.5; }
  .ksl-empty .ksl-empty-title { color: var(--fg-2); font-size: 14px; font-weight: 600; margin-bottom: 6px; }
  /* Page group header: findings stay grouped under the page they were found on. Styled as a section divider, not a card,
     so it never competes with the finding rows. Opaque (--surface) because it is sticky — rows must not show through. */
  .ksl-pagegroup {
    position: sticky; top: -12px; z-index: 2; display: flex; align-items: center; gap: 8px;
    margin: 4px -14px 0; padding: 7px 14px 6px;
    background: var(--surface); border-bottom: 1px solid var(--line-soft);
    font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
  }
  .ksl-pagegroup:first-child { margin-top: -4px; }
  .ksl-pagegroup-name { color: var(--fg-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ksl-pagegroup-count {
    flex: none; min-width: 16px; padding: 1px 6px; border-radius: 999px;
    background: var(--surface-3); color: var(--fg-2); text-align: center; letter-spacing: 0;
  }
  .ksl-pagegroup-here {
    flex: none; margin-left: auto; color: var(--accent-3); font-weight: 600;
    text-transform: none; letter-spacing: 0; opacity: .85;
  }
  .ksl-pagegroup.is-current .ksl-pagegroup-name { color: var(--accent-3); }
  .ksl-shimmer {
    display: inline-block; margin-top: 12px; height: 8px; width: 70%; border-radius: 6px;
    background: linear-gradient(90deg, var(--surface-2) 0%, var(--surface-3) 40%, var(--accent-glow) 50%, var(--surface-3) 60%, var(--surface-2) 100%);
    background-size: 200% 100%; animation: ksl-shimmer 1.4s linear infinite;
  }
  @keyframes ksl-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

  /* ── severity pill ── */
  .ksl-sev {
    display: inline-block; font: 700 9px/1 var(--mono); letter-spacing: .05em; text-transform: uppercase;
    padding: 3px 6px; border-radius: 5px; flex-shrink: 0;
  }
  .ksl-sev.h { background: var(--sev-h-bg); color: var(--sev-h-fg); }
  .ksl-sev.m { background: var(--sev-m-bg); color: var(--sev-m-fg); }
  .ksl-sev.l { background: var(--sev-l-bg); color: var(--sev-l-fg); }

  /* ── finding row ── */
  .ksl-row {
    position: relative; border: 1px solid var(--line-soft); border-left-width: 3px;
    border-radius: 12px; background: var(--surface-2); padding: 12px 13px 11px;
    text-align: left; width: 100%; display: block;
    transition: transform .15s var(--ease), background .15s, box-shadow .15s;
  }
  .ksl-row:hover { transform: translateY(-2px) scale(1.012); background: var(--surface-3); box-shadow: 0 12px 30px -12px rgba(0,0,0,.7); }
  .ksl-row .ksl-r-head { display: flex; align-items: center; gap: 9px; margin-bottom: 8px; }
  .ksl-r-name { font: 700 9.5px/1 var(--mono); letter-spacing: .09em; text-transform: uppercase;
    color: var(--fg-2); flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ksl-r-sent { font: 600 10px/1 system-ui,sans-serif; color: var(--fg-4); text-transform: capitalize; white-space: nowrap; }
  .ksl-r-obs { font-size: 13px; line-height: 1.5; color: var(--fg-2);
    display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
  .ksl-row.is-expanded .ksl-r-obs { -webkit-line-clamp: unset; line-clamp: unset; overflow: visible; }
  .ksl-r-expand { font: 600 11px/1 system-ui,sans-serif; color: var(--accent-3); margin-top: 6px;
    background: none; border: 0; padding: 2px 0; cursor: pointer; display: none; }
  .ksl-row.is-clamped .ksl-r-expand { display: inline-block; }
  .ksl-r-expand:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-r-actions { display: flex; gap: 7px; margin-top: 11px; flex-wrap: wrap; }
  .ksl-r-act {
    font: 600 11px/1 system-ui,sans-serif; border-radius: 7px; padding: 6px 9px; cursor: pointer;
    display: inline-flex; align-items: center; gap: 5px;
    transition: transform .15s var(--ease), background .15s, border-color .15s, color .15s;
  }
  .ksl-r-act:hover { transform: translateY(-1px); }
  .ksl-r-act:active { transform: scale(.96); }
  .ksl-r-act:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-r-act svg { width: 12px; height: 12px; }
  .ksl-r-act.track { background: rgba(139,92,246,.18); border: 1px solid rgba(139,92,246,.38); color: var(--accent-3); }
  .ksl-r-act.track:hover { background: rgba(139,92,246,.32); border-color: rgba(139,92,246,.6); }
  .ksl-r-act.jump { background: transparent; border: 1px solid var(--line); color: var(--fg-2); }
  .ksl-r-act.jump:hover { background: rgba(255,255,255,.06); border-color: #5a5248; color: var(--fg); }
  .ksl-r-act.dismiss { background: transparent; border: 1px solid var(--line); color: var(--fg-4); margin-left: auto; }
  .ksl-r-act.dismiss:hover { background: rgba(255,255,255,.06); color: var(--fg-2); }
  .ksl-row.is-removing { opacity: 0; transform: translateX(18px) scale(.96); pointer-events: none;
    transition: opacity .28s ease, transform .28s var(--ease); }

  @media (max-width:480px) {
    .ksl-panel { right: 12px; bottom: 12px; width: calc(100vw - 24px); }
    .ksl-launch-group { right: 12px; bottom: 12px; }
  }
  @media (prefers-reduced-motion:reduce) {
    .ksl-panel.is-open,.ksl-row,.ksl-shimmer,.ksl-launcher.is-reviewing .ksl-pill-txt::after,.ksl-status-dot { animation: none !important; }
    .ksl-panel, .ksl-row, .ksl-pill, .ksl-chip, .ksl-r-act, .ksl-icon-btn { transition: none !important; }
  }
`

// ── Overlay CSS (injected into <head> — the transient jump-to halo only) ───────

const EXT_CSS = `
  /* ── Halo box — TRANSIENT highlight drawn around a flagged element on "Jump to" ── */
  .klav-halo {
    position: fixed;
    pointer-events: none;
    border-radius: 8px;
    z-index: 2147483640;
    border-width: 2px;
    border-style: solid;
    animation: klav-halo-in .38s cubic-bezier(.34,1.36,.64,1) both,
               klav-halo-pulse 2.4s ease-in-out .4s infinite;
    transition: opacity .18s ease, transform .18s ease;
  }
  @keyframes klav-halo-in {
    from { transform: scale(.84); opacity: 0; }
    to   { transform: scale(1);   opacity: 1; }
  }
  @keyframes klav-halo-pulse {
    0%,100% { opacity: .75; }
    50%     { opacity: 1; }
  }
  @media (prefers-reduced-motion:reduce) {
    .klav-halo { animation: none !important; opacity: 1; transform: none; }
  }
`

// ── Helpers ───────────────────────────────────────────────────────────────────

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const parse = (s: string) => parseInt(s, 16)
  const [r, g, b] = h.length === 3
    ? [parse(h[0] + h[0]), parse(h[1] + h[1]), parse(h[2] + h[2])]
    : [parse(h.slice(0, 2)), parse(h.slice(2, 4)), parse(h.slice(4, 6))]
  return `rgba(${r},${g},${b},${alpha})`
}

/** Concern = bug/priority OR non-positive sentiment; positives/neutral stay off the panel. */
function isConcernObservation(obs: LiveObservation): boolean {
  if (obs.suggestedBug) return true
  const priority = String(obs.priority ?? '').trim().toLowerCase()
  if (priority && priority !== 'none') return true
  const sentiment = String(obs.sentiment ?? '').trim().toLowerCase()
  if (!sentiment) return false
  const NON_ACTIONABLE = new Set(['positive', 'satisfied', 'delighted', 'neutral', 'none'])
  return !NON_ACTIONABLE.has(sentiment)
}

function prefersReducedMotion(): boolean {
  try { return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false }
  catch { return false }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Normalize a server priority string to a HIGH/MED/LOW bucket (or null). */
function severityBucket(obs: LiveObservation): 'HIGH' | 'MED' | 'LOW' | null {
  const p = String(obs.priority ?? '').trim().toLowerCase()
  if (p === 'high' || p === 'critical' || p === 'urgent') return 'HIGH'
  if (p === 'medium' || p === 'med') return 'MED'
  if (p === 'low') return 'LOW'
  if (obs.suggestedBug) return 'HIGH'
  return null
}

const SEV_CLASS: Record<'HIGH' | 'MED' | 'LOW', string> = { HIGH: 'h', MED: 'm', LOW: 'l' }
const SEV_ORDER: Record<'HIGH' | 'MED' | 'LOW', number> = { HIGH: 0, MED: 1, LOW: 2 }

function isOwnOverlayElement(el: Element | null): boolean {
  if (!el) return false
  if (el === overlayEl || el === hostEl) return true
  if (el.id === OVERLAY_HOST_ID || el.id === HOST_ID || el.id === 'klavity-widget-host') return true
  const classList = (el as HTMLElement).classList
  return !!classList && classList.contains('klav-halo')
}

function withOverlaysHidden<T>(fn: () => T): T {
  const hiddens: { el: HTMLElement; vis: string }[] = []
  for (const el of [overlayEl, hostEl]) {
    if (!el) continue
    hiddens.push({ el, vis: el.style.visibility })
    el.style.visibility = 'hidden'
  }
  try {
    return fn()
  } finally {
    for (const { el, vis } of hiddens) el.style.visibility = vis
  }
}

function viewportFor(obs: LiveObservation): ObservationViewport {
  const v = obs.targetViewport
  return {
    scrollX: Number.isFinite(v?.scrollX) ? Number(v!.scrollX) : window.scrollX,
    scrollY: Number.isFinite(v?.scrollY) ? Number(v!.scrollY) : window.scrollY,
    width: Math.max(1, Number.isFinite(v?.width) ? Number(v!.width) : window.innerWidth),
    height: Math.max(1, Number.isFinite(v?.height) ? Number(v!.height) : window.innerHeight),
  }
}

function targetRectFromRegion(region: ObservationRegion, viewport: ObservationViewport): DOMRect {
  return new DOMRect(
    viewport.scrollX + region.x * viewport.width,
    viewport.scrollY + region.y * viewport.height,
    Math.max(1, region.w * viewport.width),
    Math.max(1, region.h * viewport.height),
  )
}

function rectArea(rect: DOMRect): number {
  return Math.max(0, rect.width) * Math.max(0, rect.height)
}

function overlapArea(a: DOMRect, b: DOMRect): number {
  const left = Math.max(a.left, b.left)
  const right = Math.min(a.right, b.right)
  const top = Math.max(a.top, b.top)
  const bottom = Math.min(a.bottom, b.bottom)
  return Math.max(0, right - left) * Math.max(0, bottom - top)
}

function viewportToDocumentRect(rect: DOMRect): DOMRect {
  return new DOMRect(rect.left + window.scrollX, rect.top + window.scrollY, rect.width, rect.height)
}

function isUsableTarget(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false
  if (el === document.body || el === document.documentElement || isOwnOverlayElement(el)) return false
  const rect = el.getBoundingClientRect()
  if (rect.width < 8 || rect.height < 8) return false
  try {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false
  } catch { /* ignore style lookup failures */ }
  return true
}

function elementCandidatesFromPoint(clientX: number, clientY: number): HTMLElement[] {
  return withOverlaysHidden(() => {
    const seen = new Set<Element>()
    const out: HTMLElement[] = []
    const add = (el: Element | null) => {
      let cur: Element | null = el
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (!seen.has(cur) && isUsableTarget(cur)) {
          seen.add(cur)
          out.push(cur)
        }
        cur = cur.parentElement
      }
    }

    const stack = typeof document.elementsFromPoint === 'function'
      ? document.elementsFromPoint(clientX, clientY)
      : [document.elementFromPoint(clientX, clientY)].filter(Boolean) as Element[]
    for (const el of stack) add(el)
    return out
  })
}

function bestElementForRegion(region: ObservationRegion, obs: LiveObservation): HTMLElement | null {
  const viewport = viewportFor(obs)
  const targetDocRect = targetRectFromRegion(region, viewport)
  const clientX = Math.max(2, Math.min(window.innerWidth - 2, targetDocRect.left + targetDocRect.width / 2 - window.scrollX))
  const clientY = Math.max(2, Math.min(window.innerHeight - 2, targetDocRect.top + targetDocRect.height / 2 - window.scrollY))
  const candidates = elementCandidatesFromPoint(clientX, clientY)
  if (!candidates.length) return null

  const targetArea = Math.max(1, rectArea(targetDocRect))
  let best: HTMLElement | null = null
  let bestScore = -Infinity
  for (const el of candidates) {
    const rect = viewportToDocumentRect(el.getBoundingClientRect())
    const overlap = overlapArea(rect, targetDocRect)
    if (overlap <= 0) continue
    const area = Math.max(1, rectArea(rect))
    const coverage = overlap / targetArea
    const waste = Math.max(0, (area - overlap) / area)
    const tag = el.tagName.toLowerCase()
    const semanticBonus = /^(button|a|input|textarea|select|label|section|article|nav|header|footer|main|form)$/.test(tag) ? 0.18 : 0
    const sizePenalty = area > window.innerWidth * window.innerHeight * 0.92 ? 0.8 : 0
    const score = coverage - waste * 0.35 + semanticBonus - sizePenalty
    if (score > bestScore) {
      best = el
      bestScore = score
    }
  }
  return best ?? candidates[0] ?? null
}

async function scrollDocumentPointIntoView(pageX: number, pageY: number): Promise<void> {
  const margin = 80
  const inView =
    pageX >= window.scrollX + margin &&
    pageX <= window.scrollX + window.innerWidth - margin &&
    pageY >= window.scrollY + margin &&
    pageY <= window.scrollY + window.innerHeight - margin
  if (inView) return

  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const maxX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
  const top = Math.max(0, Math.min(maxY, pageY - window.innerHeight * 0.38))
  const left = Math.max(0, Math.min(maxX, pageX - window.innerWidth * 0.45))
  try {
    window.scrollTo({ top, left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  } catch {
    window.scrollTo(left, top)
  }
  await sleep(prefersReducedMotion() ? 80 : 520)
}

const STOP_WORDS = new Set([
  'about','after','again','also','because','being','button','clear','could','easy','element','feels','from','have','into','just','like','more','page','section','that','the','their','there','this','with','would','where','while','your',
])

function tokensFrom(text: string): string[] {
  const seen = new Set<string>()
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((word) => {
      if (word.length < 4 || STOP_WORDS.has(word) || seen.has(word)) return false
      seen.add(word)
      return true
    })
}

function inferTargetFromText(obs: LiveObservation): HTMLElement | null {
  const tokens = tokensFrom(obs.text)
  if (!tokens.length) return null
  const selector = [
    'button','a','input','textarea','select','label','h1','h2','h3','h4','p','li',
    'nav','header','footer','main','section','article','form','[role]','[aria-label]','[data-testid]','div',
  ].join(',')

  let best: HTMLElement | null = null
  let bestScore = 0
  const elements = Array.from(document.querySelectorAll(selector)).slice(0, 700)
  for (const el of elements) {
    if (!isUsableTarget(el)) continue
    const rect = el.getBoundingClientRect()
    const text = [
      el.textContent || '',
      el.getAttribute('aria-label') || '',
      el.getAttribute('title') || '',
      el.getAttribute('placeholder') || '',
      el.getAttribute('data-testid') || '',
      el.id || '',
      typeof el.className === 'string' ? el.className : '',
    ].join(' ').toLowerCase()
    if (!text.trim()) continue
    const hits = tokens.reduce((sum, token) => sum + (text.includes(token) ? 1 : 0), 0)
    if (!hits) continue
    const tag = el.tagName.toLowerCase()
    const semanticBonus = /^(button|a|input|textarea|select|label|h1|h2|h3|section|article|nav|header|footer|main|form)$/.test(tag) ? 0.6 : 0
    const area = Math.max(1, rect.width * rect.height)
    const hugePenalty = area > window.innerWidth * window.innerHeight * 0.85 ? 1.1 : 0
    const score = hits / tokens.length + semanticBonus - hugePenalty
    if (score > bestScore) {
      best = el
      bestScore = score
    }
  }
  return best
}

async function resolveObservationTarget(obs: LiveObservation, opts: { scroll?: boolean } = {}): Promise<HTMLElement | null> {
  if (obs.region) {
    const viewport = viewportFor(obs)
    const targetDocRect = targetRectFromRegion(obs.region, viewport)
    if (opts.scroll !== false) {
      await scrollDocumentPointIntoView(targetDocRect.left + targetDocRect.width / 2, targetDocRect.top + targetDocRect.height / 2)
    }
    const byRegion = bestElementForRegion(obs.region, obs)
    if (byRegion) return byRegion
  }
  return inferTargetFromText(obs)
}

// ── Shadow host + overlay ─────────────────────────────────────────────────────

function ensureHost(): ShadowRoot {
  if (hostEl && shadowRoot) return shadowRoot
  hostEl = document.createElement('div')
  hostEl.id = HOST_ID
  // Two separate capture paths both key off [data-klavity-ui] to leave this host out of what they
  // capture, and neither recognized it without this attribute (only `klavity-widget-host` was special-
  // cased by id): widget.ts's `notKlavityChrome` filter (used by safeToPngFullPage/safeToPngViewport for
  // both the Sim-review screenshot and the bug-report capture) — without it, the "Sim is analysing this
  // page…" launcher pill (bottom-right, fixed) got rendered straight into the captured image, overlapping
  // the host page's UI. And sharp-capture.ts's findTopFixedStickyHeaders (full-page scroll-stitch capture)
  // — without it, the "Sims are running…" card / "Sims feedback" panel was treated as a real page modal
  // backdrop and repeated down every stitched frame of a Full Page capture whenever it was open (KLAVITYKLA).
  hostEl.setAttribute('data-klavity-ui', 'sims-live')
  hostEl.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;'
  shadowRoot = hostEl.attachShadow({ mode: 'open' })
  injectSimStyles(shadowRoot)
  const style = document.createElement('style'); style.textContent = PANEL_CSS
  shadowRoot.appendChild(style)
  document.body.appendChild(hostEl)
  return shadowRoot
}

function ensureOverlay(): HTMLElement {
  if (overlayEl) return overlayEl

  if (!document.getElementById(EXT_STYLE_ID)) {
    const s = document.createElement('style')
    s.id = EXT_STYLE_ID; s.textContent = EXT_CSS
    document.head.appendChild(s)
  }

  overlayEl = document.createElement('div')
  overlayEl.id = OVERLAY_HOST_ID
  overlayEl.setAttribute('data-klavity-ui', 'sims-live-overlay') // same reasoning as hostEl above — keep it out of page captures
  overlayEl.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483640;pointer-events:none;overflow:visible;'
  document.body.appendChild(overlayEl)
  return overlayEl
}

// ── Sim avatar (uses shared createSim) ─────────────────────────────────────────

function avatarFor(entry: SimEntry, size: number): HTMLElement {
  return createSim({
    name: entry.name, initials: entry.initials, photoUrl: entry.photoUrl,
    color: entry.accent, animate: false, legs: true, size,
  } as SimProps)
}

// ── launcher avatars + updateSims() ──────────────────────────────────────────

function renderLauncherAvatars(): void {
  if (!launcherAvatarsEl) return
  launcherAvatarsEl.textContent = ''
  ;[...runningIds].slice(0, 3).forEach((id) => {
    const entry = simEntries.get(id)
    if (entry) launcherAvatarsEl!.appendChild(avatarFor(entry, 26))
  })
}

/**
 * Change the running Sims without clearing the card. A stopped Sim stays in simEntries (so its findings keep rendering) but is no
 * longer "running" — renderFeedback() ignores anything it sends after this. Mounts the card when it isn't up.
 */
function updateSims(sims: LiveSimDescriptor[], opts: DeployOpts = {}): void {
  if (typeof document === 'undefined') return
  if (!hostEl || !hostEl.isConnected) { deploy(sims.map(s => s.id), sims, opts); return }
  if (opts.onClose) onCloseHandler = opts.onClose
  if (opts.simControls) simControls = opts.simControls
  for (const sim of sims.slice(0, 8)) {
    if (!simEntries.has(sim.id)) {
      simEntries.set(sim.id, { simId: sim.id, accent: sim.accent || '#6366f1', initials: sim.initials || sim.name.slice(0, 2).toUpperCase(), name: sim.name, photoUrl: sim.photoUrl })
    }
  }
  runningIds = new Set(sims.slice(0, 8).map(s => s.id))
  renderLauncherAvatars()
  syncSurfaces()
  if (panelOpen) renderList()
}

// ── "Sims" menu (header): Run / Stop each Sim, multi-select Run / Stop selected ─────────────

function closeSimMenu(): void {
  safeRemove(simMenuEl); simMenuEl = null
  simMenuSel.clear(); simMenuNote = ''
  panelEl?.querySelector('.ksl-sims-btn')?.setAttribute('aria-expanded', 'false')
}

function toggleSimMenu(btn: HTMLElement): void {
  if (simMenuEl) { closeSimMenu(); return }
  if (!panelEl || !simControls) return
  simMenuEl = document.createElement('div')
  simMenuEl.className = 'ksl-simmenu'
  simMenuEl.setAttribute('role', 'dialog')
  simMenuEl.setAttribute('aria-label', 'Run or stop Sims')
  panelEl.appendChild(simMenuEl)
  btn.setAttribute('aria-expanded', 'true')
  simMenuSims = []
  renderSimMenu(true)
  void simControls.list().then((sims) => { simMenuSims = sims; renderSimMenu() }).catch((e: any) => {
    simMenuNote = e?.message || "Couldn't load your Sims."; renderSimMenu()
  })
}

function simMenuRow(s: CardSim): HTMLElement {
  const row = document.createElement('div')
  const on = simMenuSel.has(s.id)
  row.className = 'ksl-sm-row' + (!s.active ? ' is-off' : s.running ? ' is-running' : '') + (on ? ' is-sel' : '')
  row.dataset.simId = s.id
  const av = document.createElement('span'); av.className = 'ksl-sm-av'
  av.style.background = safeColor(s.accent) || '#6366f1'
  av.textContent = (s.initials || s.name.slice(0, 2)).slice(0, 2).toUpperCase()
  const meta = document.createElement('div'); meta.className = 'ksl-sm-meta'
  const nm = document.createElement('div'); nm.className = 'ksl-sm-name'; nm.textContent = s.name
  const st = document.createElement('div'); st.className = 'ksl-sm-st'
  st.textContent = !s.active ? 'Deactivated' : s.running ? 'Running' : 'Not running'   // KD-2869: not "Stopped" — it may never have been started
  st.dataset.kind = 'run'
  meta.append(nm, st)
  if (!s.active) {
    // Deactivated: can't be ticked or run here — say where to turn it on.
    row.setAttribute('aria-disabled', 'true'); row.tabIndex = 0
    const hint = () => { simMenuNote = `${s.name} is deactivated. Activate this Sim on the Sims tab to run it.`; renderSimMenu() }
    row.addEventListener('click', hint)
    row.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hint() } })
    row.append(av, meta)
    return row
  }
  const chk = document.createElement('span')
  chk.className = 'ksl-sm-chk' + (on ? ' on' : '')
  chk.innerHTML = on ? icon('check', { size: 11 }) : ''
  row.setAttribute('role', 'checkbox'); row.setAttribute('aria-checked', String(on)); row.tabIndex = 0
  const toggle = () => { if (simMenuBusy) return; on ? simMenuSel.delete(s.id) : simMenuSel.add(s.id); simMenuNote = ''; renderSimMenu() }
  row.addEventListener('click', toggle)
  row.addEventListener('keydown', (e) => { if (e.target === row && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); toggle() } })
  const b = document.createElement('button'); b.type = 'button'
  b.className = 'ksl-sm-act' + (s.running ? ' is-stop' : '')
  b.dataset.action = s.running ? 'stop' : 'run'
  b.disabled = simMenuBusy
  b.setAttribute('aria-label', `${s.running ? 'Stop' : 'Run'} ${s.name}`)
  b.innerHTML = icon(s.running ? 'square' : 'play', { size: 11 }) + `<span>${s.running ? 'Stop' : 'Run'}</span>`
  b.addEventListener('click', (e) => { e.stopPropagation(); void simMenuAct(s.running ? 'stop' : 'run', [s.id]) })
  b.addEventListener('keydown', (e) => e.stopPropagation())
  row.append(chk, av, meta, b)
  return row
}

function renderSimMenu(loading = false): void {
  const m = simMenuEl
  if (!m) return
  const scroll = m.querySelector('.ksl-sm-list')?.scrollTop ?? 0
  m.textContent = ''
  const activeSims = simMenuSims.filter((s) => s.active)
  const running = activeSims.filter((s) => s.running)
  const stopped = activeSims.filter((s) => !s.running)
  const off = simMenuSims.filter((s) => !s.active)

  // Header: ← back to the findings · title · how many are running.
  const head = document.createElement('div'); head.className = 'ksl-sm-head'
  const back = document.createElement('button'); back.type = 'button'; back.className = 'ksl-sm-back'
  back.setAttribute('aria-label', 'Back to findings'); back.title = 'Back to findings'
  back.innerHTML = icon('chevron-left', { size: 16 }); back.addEventListener('click', () => closeSimMenu())
  const titles = document.createElement('div'); titles.className = 'ksl-sm-titles'
  const t = document.createElement('div'); t.className = 'ksl-sm-title'; t.textContent = 'Sims on this page'
  const sub = document.createElement('div'); sub.className = 'ksl-sm-sub'
  sub.textContent = loading ? 'Loading…' : activeSims.length ? `${running.length} of ${activeSims.length} running` : 'No activated Sims yet'
  titles.append(t, sub)
  // Same Minimize (–) / Close (×) as the card's own header, which this view covers.
  const btns = document.createElement('span'); btns.className = 'ksl-head-btns'
  const minB = document.createElement('button'); minB.type = 'button'; minB.className = 'ksl-icon-btn ksl-sm-min'
  minB.title = 'Minimize'; minB.setAttribute('aria-label', 'Minimize Sims feedback panel')
  minB.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>'
  minB.addEventListener('click', () => { closeSimMenu(); closePanel() })
  btns.appendChild(minB)
  if (onCloseHandler) {
    const closeB = document.createElement('button'); closeB.type = 'button'; closeB.className = 'ksl-icon-btn ksl-close-btn ksl-sm-close'
    closeB.title = 'Close and stop all Sims'; closeB.setAttribute('aria-label', 'Close Sims feedback and stop all Sims')
    closeB.innerHTML = icon('x', { size: 15 })
    closeB.addEventListener('click', () => { try { onCloseHandler?.() } catch { /* the host owns teardown */ } })
    btns.appendChild(closeB)
  }
  head.append(back, titles, btns)
  m.appendChild(head)

  const list = document.createElement('div'); list.className = 'ksl-sm-list'
  if (loading) list.innerHTML = '<div class="ksl-sm-empty">Loading Sims…</div>'
  else if (!simMenuSims.length) list.innerHTML = '<div class="ksl-sm-empty">No Sims in this project yet.</div>'
  else {
    // Select all — every Activated Sim (Deactivated ones can't be ticked).
    if (activeSims.length > 1) {
      const nOn = activeSims.filter((s) => simMenuSel.has(s.id)).length
      const allOn = nOn === activeSims.length
      const all = document.createElement('div'); all.className = 'ksl-sm-all'
      all.setAttribute('role', 'checkbox'); all.setAttribute('aria-checked', allOn ? 'true' : nOn ? 'mixed' : 'false'); all.tabIndex = 0
      const chk = document.createElement('span'); chk.className = 'ksl-sm-chk' + (allOn ? ' on' : nOn ? ' mixed' : '')
      chk.innerHTML = allOn ? icon('check', { size: 11 }) : nOn ? '<span style="width:8px;height:2px;background:#fff;border-radius:2px"></span>' : ''
      const lbl = document.createElement('span'); lbl.textContent = 'Select all'
      all.append(chk, lbl)
      const toggleAll = () => { if (simMenuBusy) return; activeSims.forEach((s) => allOn ? simMenuSel.delete(s.id) : simMenuSel.add(s.id)); simMenuNote = ''; renderSimMenu() }
      all.addEventListener('click', toggleAll)
      all.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleAll() } })
      list.appendChild(all)
    }
    const group = (label: string, sims: CardSim[], note?: string) => {
      if (!sims.length) return
      const g = document.createElement('div'); g.className = 'ksl-sm-group'; g.textContent = `${label} · ${sims.length}`
      list.appendChild(g)
      if (note) { const n = document.createElement('div'); n.className = 'ksl-sm-group-note'; n.textContent = note; list.appendChild(n) }
      for (const s of sims) list.appendChild(simMenuRow(s))
    }
    group('Running', running)
    group('Not running', stopped)
    group('Deactivated', off, 'Activate these on the Sims tab to run them here.')
  }
  m.appendChild(list)
  list.scrollTop = scroll

  if (simMenuNote) {
    const n = document.createElement('div'); n.className = 'ksl-sm-note'; n.setAttribute('role', 'status'); n.textContent = simMenuNote
    m.appendChild(n)
  }

  // Footer (pinned): act on the ticked Sims — each action only on the ones it applies to.
  const sel = activeSims.filter((s) => simMenuSel.has(s.id))
  const toRun = sel.filter((s) => !s.running).map((s) => s.id)
  const toStop = sel.filter((s) => s.running).map((s) => s.id)
  const foot = document.createElement('div'); foot.className = 'ksl-sm-foot'
  const cnt = document.createElement('span'); cnt.className = 'ksl-sm-cnt'
  cnt.textContent = sel.length ? `${sel.length} selected` : 'Tick Sims to run or stop several'
  const runB = document.createElement('button'); runB.type = 'button'; runB.className = 'ksl-sm-bulk'
  runB.dataset.action = 'run-selected'
  runB.disabled = simMenuBusy || !toRun.length
  runB.innerHTML = icon('play', { size: 11 }) + `<span>Run${toRun.length ? ' ' + toRun.length : ''}</span>`
  runB.addEventListener('click', () => void simMenuAct('run', toRun))
  const stopB = document.createElement('button'); stopB.type = 'button'; stopB.className = 'ksl-sm-bulk is-stop'
  stopB.dataset.action = 'stop-selected'
  stopB.disabled = simMenuBusy || !toStop.length
  stopB.innerHTML = icon('square', { size: 11 }) + `<span>Stop${toStop.length ? ' ' + toStop.length : ''}</span>`
  stopB.addEventListener('click', () => void simMenuAct('stop', toStop))
  foot.append(cnt, runB, stopB)
  m.appendChild(foot)
}

// INSTANT Run / Stop: the menu shows the result straight away and the host call runs in the background, queued so quick clicks
// never race. The server's answer replaces the prediction once the last queued call is done; a failure reloads the real list.
let simMenuQueue: Promise<void> = Promise.resolve()
let simMenuPending = 0
async function simMenuAct(action: 'run' | 'stop', ids: string[]): Promise<void> {
  if (!simControls || !ids.length) return
  const ctl = simControls
  const set = new Set(ids)
  simMenuSims = simMenuSims.map((s) => s.active && set.has(s.id) ? { ...s, running: action === 'run' } : s)
  for (const id of ids) simMenuSel.delete(id)
  const n = ids.length
  simMenuNote = action === 'run'
    ? `${n === 1 ? 'Sim is' : `${n} Sims are`} running.`
    : `${n === 1 ? 'Sim' : `${n} Sims`} stopped. Reported issues stay here and in Sim Reports.`
  renderSimMenu()
  simMenuPending++
  simMenuQueue = simMenuQueue.then(async () => {
    try {
      const sims = await (action === 'run' ? ctl.run(ids) : ctl.stop(ids))
      simMenuPending--
      if (!simMenuPending) simMenuSims = sims
    } catch (e: any) {
      simMenuPending--
      simMenuNote = e?.message || "Couldn't update the Sims — please try again."
      try { simMenuSims = await ctl.list() } catch { /* keep what we have */ }
    }
    // The host may have closed the card (no Sim left running) — the menu went with it.
    if (simMenuEl && simMenuEl.isConnected) renderSimMenu()
  })
  await simMenuQueue
}

/** Only a strict #rgb / #rrggbb colour reaches a style attribute (accent is model/user data). */
function safeColor(v: string | null | undefined): string | null {
  return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(String(v || '')) ? String(v) : null
}

// ── deploy() ─────────────────────────────────────────────────────────────────

function deploy(
  simIds: string[] | 'all',
  sims: LiveSimDescriptor[] = [],
  opts: DeployOpts = {},
): void {
  if (typeof document === 'undefined') return
  undeploy()   // clean slate
  onCloseHandler = opts.onClose ?? null
  simControls = opts.simControls ?? null

  const shadow = ensureHost()
  ensureOverlay()
  deployAbort = new AbortController()

  const visible = simIds === 'all' ? sims : sims.filter(s => (simIds as string[]).includes(s.id))
  if (!visible.length) {
    console.warn('[KlavitySims] deploy(): no matching Sims — panel not mounted.')
    undeploy(); return
  }

  visible.slice(0, 8).forEach((sim) => {
    const accent = sim.accent || '#6366f1'
    const initials = sim.initials || sim.name.slice(0, 2).toUpperCase()
    simEntries.set(sim.id, { simId: sim.id, accent, initials, name: sim.name, photoUrl: sim.photoUrl })
  })

  // Root wrapper carries the design tokens.
  const root = document.createElement('div')
  root.className = 'ksl-root'
  shadow.appendChild(root)

  // Screen reader live region
  announcerEl = document.createElement('div')
  announcerEl.className = 'ksl-sr'; announcerEl.id = 'ksl-announcer'
  announcerEl.setAttribute('aria-live', 'polite'); announcerEl.setAttribute('aria-atomic', 'true')
  root.appendChild(announcerEl)

  // ── launcher pill ──
  launcherEl = document.createElement('button')
  launcherEl.type = 'button'
  launcherEl.className = 'ksl-launcher'
  launcherEl.setAttribute('aria-label', 'Open Sims feedback panel')
  launcherEl.addEventListener('click', () => openPanel())

  const pill = document.createElement('span'); pill.className = 'ksl-pill'
  launcherAvatarsEl = document.createElement('span'); launcherAvatarsEl.className = 'ksl-pill-avatars'
  launcherTxtEl = document.createElement('span'); launcherTxtEl.className = 'ksl-pill-txt'
  pill.append(launcherAvatarsEl, launcherTxtEl)
  launcherBadgeEl = document.createElement('span'); launcherBadgeEl.className = 'ksl-pill-badge'; launcherBadgeEl.hidden = true
  launcherEl.append(pill, launcherBadgeEl)
  const dock = document.createElement('div'); dock.className = 'ksl-launch-group'
  dock.appendChild(launcherEl)
  if (onCloseHandler) {
    // KD-2870: an on-screen way to stop every Sim without opening the panel or the right-click menu. Same action as
    // the panel's × ("Close and stop all Sims"): the host owns teardown, so nothing is duplicated here.
    const stopAll = document.createElement('button')
    stopAll.type = 'button'; stopAll.className = 'ksl-stop-all'
    stopAll.title = 'Stop all Sims'
    stopAll.setAttribute('aria-label', 'Stop all Sims')
    stopAll.textContent = 'Stop'   // label only — the red chip already says it
    stopAll.addEventListener('click', (e) => { e.stopPropagation(); try { onCloseHandler?.() } catch { /* the host owns teardown */ } })
    dock.appendChild(stopAll)
  }
  root.appendChild(dock)

  // launcher avatar stack (up to 3) — the RUNNING Sims
  runningIds = new Set(visible.slice(0, 8).map(s => s.id))
  renderLauncherAvatars()

  // ── panel ──
  panelEl = document.createElement('section')
  panelEl.className = 'ksl-panel'
  panelEl.setAttribute('aria-label', 'Sims feedback')
  panelEl.setAttribute('role', 'dialog')

  const head = document.createElement('div'); head.className = 'ksl-head'
  const titleRow = document.createElement('div'); titleRow.className = 'ksl-title-row'
  const title = document.createElement('div'); title.className = 'ksl-title'; title.textContent = 'Sims feedback'
  const collapseBtn = document.createElement('button')
  collapseBtn.type = 'button'; collapseBtn.className = 'ksl-icon-btn'
  collapseBtn.title = 'Minimize'; collapseBtn.setAttribute('aria-label', 'Minimize Sims feedback panel')
  if (onCloseHandler) {
    // Two controls: "–" shrinks the card to its pill (Sims keep running); "×" closes it and stops every Sim.
    collapseBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>'
    collapseBtn.addEventListener('click', () => closePanel())
    const closeBtn = document.createElement('button')
    closeBtn.type = 'button'; closeBtn.className = 'ksl-icon-btn ksl-close-btn'
    closeBtn.title = 'Close and stop all Sims'
    closeBtn.setAttribute('aria-label', 'Close Sims feedback and stop all Sims')
    closeBtn.innerHTML = icon('x', { size: 15 })
    closeBtn.addEventListener('click', () => { try { onCloseHandler?.() } catch { /* the host owns teardown */ } })
    const btns = document.createElement('span'); btns.className = 'ksl-head-btns'
    if (simControls) {
      // "Sims" menu: Run / Stop each Sim (or several at once) without leaving the page.
      const simsBtn = document.createElement('button')
      simsBtn.type = 'button'; simsBtn.className = 'ksl-sims-btn'
      simsBtn.setAttribute('aria-haspopup', 'dialog'); simsBtn.setAttribute('aria-expanded', 'false')
      simsBtn.title = 'Run or stop Sims'
      simsBtn.innerHTML = icon('users', { size: 14 }) + '<span>Sims</span>'
      simsBtn.addEventListener('click', () => toggleSimMenu(simsBtn))
      btns.append(simsBtn)
    }
    btns.append(collapseBtn, closeBtn)
    titleRow.append(title, btns)
  } else {
    collapseBtn.innerHTML = icon('x', { size: 15 })
    collapseBtn.addEventListener('click', () => closePanel())
    titleRow.append(title, collapseBtn)
  }

  panelCountEl = document.createElement('div'); panelCountEl.className = 'ksl-count'
  panelStatusEl = document.createElement('div'); panelStatusEl.className = 'ksl-status'; panelStatusEl.hidden = true
  panelStatusEl.setAttribute('role', 'status')
  panelFiltersEl = document.createElement('div'); panelFiltersEl.className = 'ksl-chips'
  head.append(titleRow, panelCountEl, panelStatusEl, panelFiltersEl)

  panelListEl = document.createElement('div'); panelListEl.className = 'ksl-list'
  panelListEl.setAttribute('role', 'list')

  panelEl.append(head, panelListEl)
  root.appendChild(panelEl)

  // Escape closes the panel (when open).
  document.addEventListener('keydown', (e) => {
    // Escape closes the Sims menu first, then the panel.
    if (e.key === 'Escape' && simMenuEl) { closeSimMenu(); return }
    if (e.key === 'Escape' && panelOpen) closePanel()
  }, { signal: deployAbort.signal })

  emitLiveDock(true)
  syncSurfaces()
}

// ── setReviewing() ────────────────────────────────────────────────────────────

function setReviewing(value: boolean): void {
  reviewing = value
  launcherEl?.classList.toggle('is-reviewing', value)
  syncSurfaces()
  if (panelOpen) renderList()
}

// ── setRunStatus() ────────────────────────────────────────────────────────────
// KD-1465: the panel showed nothing while a Sim run was in progress. Each run now reports its
// phase here, shown on a status line in the panel header (even when findings are already listed)
// and in the launcher pill while the run is in progress.

function runStatusText(): string {
  const sims = runningIds.size || simEntries.size
  const who = sims === 1 ? 'Sim is' : 'Sims are'
  switch (runStatus) {
    case 'analysing': return `${sims === 1 ? 'Sim is' : `${sims} Sims are`} analysing this page…`
    case 'running': return `${who} running on this page…`
    case 'completed': {
      const n = findingSeq - runStartSeq
      return `Sim run completed · ${n ? `${n} new finding${n === 1 ? '' : 's'}` : 'no new findings'}`
    }
    case 'failed': return "Sim run didn't finish — it will retry on the next change."
    default: return ''
  }
}

function setRunStatus(status: SimRunStatus | null): void {
  // The boot review and the watch engine can overlap: only report the end once every run has ended.
  if (status === 'analysing') {
    if (activeRuns === 0) runStartSeq = findingSeq
    activeRuns++
  } else if (status === 'completed' || status === 'failed') {
    activeRuns = Math.max(0, activeRuns - 1)
    if (activeRuns > 0) status = 'running'
  } else if (status === null) {
    activeRuns = 0
  }
  runStatus = status
  const inProgress = status === 'analysing' || status === 'running'
  // Drive the existing reviewing shimmer too, so the empty-state copy matches the run.
  setReviewing(inProgress)
  if (announcerEl && status) announcerEl.textContent = runStatusText()
}

function renderRunStatus(): void {
  if (!panelStatusEl) return
  panelStatusEl.hidden = !runStatus
  panelStatusEl.className = 'ksl-status' + (runStatus ? ` is-${runStatus}` : '')
  panelStatusEl.textContent = ''
  if (!runStatus) return
  const dot = document.createElement('span'); dot.className = 'ksl-status-dot'
  const txt = document.createElement('span'); txt.className = 'ksl-status-txt'; txt.textContent = runStatusText()
  panelStatusEl.append(dot, txt)
}

// ── Panel open/close ──────────────────────────────────────────────────────────

function openPanel(): void {
  if (!panelEl || !launcherEl) return
  panelOpen = true
  panelEl.classList.add('is-open')
  launcherEl.hidden = true
  if (launcherEl.parentElement) launcherEl.parentElement.hidden = true   // KD-2870: the whole pill (label + Stop)
  renderList()
}

function closePanel(): void {
  if (!panelEl || !launcherEl) return
  panelOpen = false
  panelEl.classList.remove('is-open')
  launcherEl.hidden = false
  if (launcherEl.parentElement) launcherEl.parentElement.hidden = false
  syncSurfaces()
}

// ── Counts + launcher/header chrome ────────────────────────────────────────────

interface Counts { total: number; sims: number; high: number }

function activeCounts(): Counts {
  const live = Array.from(findings.values())
  const sims = new Set(live.map(f => f.entry.simId))
  const high = live.filter(f => severityBucket(f.obs) === 'HIGH').length
  return { total: live.length, sims: sims.size, high }
}

/** Keep launcher label + badge + header count honest with current findings. */
function syncSurfaces(): void {
  const c = activeCounts()

  if (launcherTxtEl) {
    if (runStatus === 'analysing' || runStatus === 'running') {
      launcherTxtEl.textContent = runStatusText()
    } else if (reviewing && c.total === 0) {
      launcherTxtEl.innerHTML = 'Your Sims are reviewing…'
    } else if (c.total === 0) {
      const n = runningIds.size || simEntries.size
      launcherTxtEl.innerHTML = `${n} Sim${n === 1 ? ' is' : 's are'} running on this page`
    } else {
      launcherTxtEl.innerHTML = `<b>${c.total}</b> finding${c.total === 1 ? '' : 's'} from your Sims`
    }
  }
  if (launcherBadgeEl) {
    launcherBadgeEl.hidden = c.high === 0
    launcherBadgeEl.textContent = `${c.high} high`
  }

  renderRunStatus()
  if (panelOpen) renderHeader(c)
}

function renderHeader(c: Counts): void {
  if (panelCountEl) {
    if (c.total === 0) {
      panelCountEl.innerHTML = reviewing
        ? 'Your Sims are reviewing this page…'
        : 'No findings yet — your Sims are watching.'
    } else {
      panelCountEl.innerHTML =
        `<b>${c.total}</b> finding${c.total === 1 ? '' : 's'} from <b>${c.sims}</b> Sim${c.sims === 1 ? '' : 's'}` +
        (c.high > 0 ? ` · <span class="ksl-hi">${c.high} high</span>` : '')
    }
  }
  renderFilters()
}

function renderFilters(): void {
  if (!panelFiltersEl) return
  const live = Array.from(findings.values())
  panelFiltersEl.hidden = live.length === 0
  panelFiltersEl.textContent = ''
  if (!live.length) return

  // persona chips
  const simLabel = document.createElement('span'); simLabel.className = 'ksl-chips-label'; simLabel.textContent = 'Sim'
  panelFiltersEl.appendChild(simLabel)
  const bySim = new Map<string, { entry: SimEntry; n: number }>()
  live.forEach(f => {
    const cur = bySim.get(f.entry.simId) ?? { entry: f.entry, n: 0 }
    cur.n += 1; bySim.set(f.entry.simId, cur)
  })
  bySim.forEach(({ entry, n }) => {
    const chip = document.createElement('button')
    chip.type = 'button'
    chip.className = 'ksl-chip' + (personaFilter === entry.simId ? ' is-on' : '')
    chip.setAttribute('aria-pressed', String(personaFilter === entry.simId))
    const dot = document.createElement('span'); dot.className = 'ksl-dot'; dot.style.background = entry.accent
    chip.append(dot, document.createTextNode(`${entry.initials} · ${n}`))
    chip.addEventListener('click', () => {
      personaFilter = personaFilter === entry.simId ? null : entry.simId
      renderList()
    })
    panelFiltersEl!.appendChild(chip)
  })

  // priority chips
  const prioLabel = document.createElement('span')
  prioLabel.className = 'ksl-chips-label'; prioLabel.style.marginLeft = '6px'; prioLabel.textContent = 'Priority'
  panelFiltersEl.appendChild(prioLabel)
  ;(['HIGH', 'MED', 'LOW'] as const).forEach(sev => {
    const n = live.filter(f => severityBucket(f.obs) === sev).length
    if (!n) return
    const chip = document.createElement('button')
    chip.type = 'button'
    const on = sevFilter === sev
    chip.className = 'ksl-chip' + (on ? ` sev-on-${SEV_CLASS[sev]}` : '')
    chip.setAttribute('aria-pressed', String(on))
    chip.textContent = `${sev} · ${n}`
    chip.addEventListener('click', () => {
      sevFilter = sevFilter === sev ? null : sev
      renderList()
    })
    panelFiltersEl!.appendChild(chip)
  })
}

// ── Finding rows ───────────────────────────────────────────────────────────────

function visibleFindings(): Finding[] {
  return Array.from(findings.values())
    .filter(f => !personaFilter || f.entry.simId === personaFilter)
    .filter(f => !sevFilter || severityBucket(f.obs) === sevFilter)
    .sort((a, b) => {
      const sa = severityBucket(a.obs); const sb = severityBucket(b.obs)
      const oa = sa ? SEV_ORDER[sa] : 3; const ob = sb ? SEV_ORDER[sb] : 3
      return oa - ob
    })
}

function buildRow(f: Finding): HTMLElement {
  const { entry, obs } = f
  const sev = severityBucket(obs)

  const row = document.createElement('div')
  row.className = 'ksl-row'
  row.setAttribute('role', 'listitem')
  row.dataset.id = f.id
  row.style.borderLeftColor = entry.accent

  // header: avatar + name + sentiment + sev pill
  const rHead = document.createElement('div'); rHead.className = 'ksl-r-head'
  rHead.appendChild(avatarFor(entry, 26))
  const name = document.createElement('span'); name.className = 'ksl-r-name'
  name.style.color = entry.accent; name.textContent = entry.name
  rHead.appendChild(name)
  const sentiment = String(obs.sentiment ?? '').trim()
  if (sentiment) {
    const sent = document.createElement('span'); sent.className = 'ksl-r-sent'; sent.textContent = sentiment
    rHead.appendChild(sent)
  }
  if (sev) {
    const pill = document.createElement('span'); pill.className = `ksl-sev ${SEV_CLASS[sev]}`
    pill.setAttribute('aria-label', `Priority: ${sev}`); pill.textContent = sev
    rHead.appendChild(pill)
  }
  row.appendChild(rHead)

  // finding text — textContent only (LLM output, XSS guard). Clamp + expand.
  const obsEl = document.createElement('div'); obsEl.className = 'ksl-r-obs'
  obsEl.textContent = obs.text || ''
  row.appendChild(obsEl)

  const expandBtn = document.createElement('button')
  expandBtn.type = 'button'; expandBtn.className = 'ksl-r-expand'; expandBtn.textContent = 'Show more'
  expandBtn.addEventListener('click', () => {
    const on = row.classList.toggle('is-expanded')
    expandBtn.textContent = on ? 'Show less' : 'Show more'
  })
  row.appendChild(expandBtn)

  // actions
  const actions = document.createElement('div'); actions.className = 'ksl-r-actions'

  const trackBtn = document.createElement('button')
  trackBtn.type = 'button'; trackBtn.className = 'ksl-r-act track'
  trackBtn.innerHTML = icon('bug', { size: 12 }) + ' Track as Bug'
  trackBtn.setAttribute('aria-label', `Track feedback from ${entry.name} as a bug`)
  trackBtn.addEventListener('click', () => {
    SimsLive.onTriage?.(obs, entry.name)
    handleAndRemoveFinding(f.id)
  })

  const jumpBtn = document.createElement('button')
  jumpBtn.type = 'button'; jumpBtn.className = 'ksl-r-act jump'
  jumpBtn.innerHTML = icon('map-pin', { size: 12 }) + ' Jump to on page'
  jumpBtn.setAttribute('aria-label', `Jump to where ${entry.name} flagged this`)
  jumpBtn.addEventListener('click', () => { void jumpToFinding(f.id) })

  const dismissBtn = document.createElement('button')
  dismissBtn.type = 'button'; dismissBtn.className = 'ksl-r-act dismiss'
  dismissBtn.textContent = 'Dismiss'
  dismissBtn.setAttribute('aria-label', `Dismiss feedback from ${entry.name}`)
  dismissBtn.addEventListener('click', () => { handleAndRemoveFinding(f.id) })

  actions.append(trackBtn, jumpBtn, dismissBtn)
  row.appendChild(actions)

  return row
}

/** Show "Show more" only when the clamped text actually overflows. */
function markClamped(scope: HTMLElement): void {
  scope.querySelectorAll('.ksl-row').forEach(row => {
    const obs = row.querySelector('.ksl-r-obs') as HTMLElement | null
    if (obs && obs.scrollHeight - obs.clientHeight > 4) row.classList.add('is-clamped')
  })
}

function renderList(): void {
  if (!panelListEl || !panelOpen) { syncSurfaces(); return }
  const c = activeCounts()
  renderHeader(c)

  const items = visibleFindings()
  panelListEl.textContent = ''

  if (!items.length) {
    const empty = document.createElement('div')
    empty.className = 'ksl-empty'
    const hasAny = findings.size > 0
    if (reviewing && !hasAny) {
      const t = document.createElement('div'); t.className = 'ksl-empty-title'
      t.textContent = 'Your Sims are reviewing this page…'
      const s = document.createElement('div'); s.textContent = 'Findings will appear here as they spot things.'
      const shimmer = document.createElement('div'); shimmer.className = 'ksl-shimmer'
      empty.append(t, s, shimmer)
    } else if (!hasAny) {
      const t = document.createElement('div'); t.className = 'ksl-empty-title'
      t.textContent = 'No findings yet'
      const s = document.createElement('div'); s.textContent = 'Your Sims are watching this page as a first-time customer would.'
      empty.append(t, s)
    } else {
      empty.textContent = 'No findings match these filters.'
    }
    panelListEl.appendChild(empty)
    findings.forEach(f => { f.rowEl = null })
    return
  }

  // Group by page, newest page last-seen first is NOT used: groups keep the order their first finding arrived in, so the
  // list never reshuffles under the reader. The page currently open is marked so it is easy to spot after navigating.
  const groups: Array<{ page: string; label: string; items: Finding[] }> = []
  const byPage = new Map<string, { page: string; label: string; items: Finding[] }>()
  for (const f of items) {
    let g = byPage.get(f.page)
    if (!g) { g = { page: f.page, label: f.pageLabel, items: [] }; byPage.set(f.page, g); groups.push(g) }
    g.items.push(f)
  }
  const here = pageKeyOf(typeof location !== 'undefined' ? location.href : '')
  const multi = groups.length > 1
  for (const g of groups) {
    // One page and it is the page you are on: no header needed — that is the panel's existing look, unchanged.
    if (multi || g.page !== here) {
      const head = document.createElement('div')
      head.className = 'ksl-pagegroup' + (g.page === here ? ' is-current' : '')
      head.setAttribute('role', 'presentation')
      const name = document.createElement('span')
      name.className = 'ksl-pagegroup-name'
      name.textContent = g.label
      name.title = g.page
      const count = document.createElement('span')
      count.className = 'ksl-pagegroup-count'
      count.textContent = String(g.items.length)
      head.append(name, count)
      if (g.page === here) {
        const dot = document.createElement('span')
        dot.className = 'ksl-pagegroup-here'
        dot.textContent = 'this page'
        head.appendChild(dot)
      }
      panelListEl!.appendChild(head)
    }
    for (const f of g.items) {
      const row = buildRow(f)
      f.rowEl = row
      panelListEl!.appendChild(row)
    }
  }
  // rows not in the current filtered view have no live DOM node
  const shown = new Set(items.map(i => i.id))
  findings.forEach(f => { if (!shown.has(f.id)) f.rowEl = null })
  markClamped(panelListEl)
}

// ── Transient "jump to on page" halo ───────────────────────────────────────────

function clearJumpHalo(): void {
  jumpHaloCleanup?.()
  jumpHaloCleanup = null
}

async function jumpToFinding(findingId: string): Promise<void> {
  const f = findings.get(findingId)
  if (!f) return
  const targetEl = await resolveObservationTarget(f.obs, { scroll: true })
  if (!targetEl || !overlayEl) return
  drawTransientHalo(targetEl, f.entry.accent)
}

function drawTransientHalo(targetEl: HTMLElement, accent: string): void {
  clearJumpHalo()
  const ov = ensureOverlay()

  const halo = document.createElement('div')
  halo.className = 'klav-halo'
  halo.style.borderColor = accent
  halo.style.boxShadow = `0 0 0 4px ${hexToRgba(accent, .16)},0 0 24px ${hexToRgba(accent, .2)}`
  ov.appendChild(halo)

  const ctrl = new AbortController()
  const position = () => {
    const rect = targetEl.getBoundingClientRect()
    const visible = rect.width > 0 && rect.height > 0 &&
      rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth
    halo.style.display = visible ? '' : 'none'
    if (!visible) return
    halo.style.left = `${rect.left - 5}px`
    halo.style.top = `${rect.top - 5}px`
    halo.style.width = `${rect.width + 10}px`
    halo.style.height = `${rect.height + 10}px`
  }
  const schedule = () => requestAnimationFrame(position)
  position()
  window.addEventListener('scroll', schedule, { passive: true, signal: ctrl.signal })
  window.addEventListener('resize', schedule, { signal: ctrl.signal })

  // Auto-fade after a few seconds — transient by design.
  const fadeTimer = setTimeout(() => {
    halo.style.opacity = '0'
    halo.style.transition = 'opacity .3s ease'
    setTimeout(() => { if (jumpHaloCleanup === cleanup) clearJumpHalo() }, 320)
  }, 3200)

  const cleanup = () => {
    clearTimeout(fadeTimer)
    ctrl.abort()
    safeRemove(halo)
  }
  jumpHaloCleanup = cleanup
}

// ── Add / remove findings ──────────────────────────────────────────────────────

function addFinding(entry: SimEntry, obs: LiveObservation): void {
  const id = `f_${entry.simId}_${++findingSeq}`
  // The page is resolved ONCE, when the finding arrives, and never changes: navigating elsewhere must not re-label
  // or drop a finding already reported for an earlier route.
  findings.set(id, { id, entry, obs, rowEl: null, page: pageKeyOf(obs.pageUrl), pageLabel: pageLabelOf(obs.pageUrl) })

  if (panelOpen) {
    renderList()
  } else {
    syncSurfaces()
  }

  // Announce for screen readers.
  if (announcerEl) {
    announcerEl.textContent = ''
    requestAnimationFrame(() => {
      if (announcerEl) announcerEl.textContent = `${entry.name}: ${obs.text || ''}`
    })
  }
}

function removeFinding(findingId: string): void {
  const f = findings.get(findingId)
  if (!f) return

  const finish = () => {
    findings.delete(findingId)
    if (panelOpen) renderList()
    else syncSurfaces()
  }

  if (f.rowEl && panelOpen) {
    const row = f.rowEl
    row.classList.add('is-removing')
    setTimeout(finish, prefersReducedMotion() ? 0 : 300)
  } else {
    finish()
  }
}

/**
 * Mark an observation handled (so renderFeedback() won't re-surface it) and
 * remove its row. Shared by "Track as Bug" and "Dismiss".
 */
function handleAndRemoveFinding(findingId: string): void {
  const f = findings.get(findingId)
  if (!f) return
  seenObservationKeys.add(observationKey(f.entry.simId, f.obs))
  removeFinding(findingId)
}

// ── renderFeedback() ──────────────────────────────────────────────────────────

function renderFeedback(simId: string, simName: string, observations: LiveObservation[]): void {
  void simName
  if (!hostEl) return
  const entry = simEntries.get(simId)
  if (!entry) {
    console.warn(`[KlavitySims] renderFeedback: simId "${simId}" not registered`)
    return
  }
  if (!observations.length) return
  // A Sim the user Stopped gives no new issues — not even from a review that was already in flight when it was stopped.
  // (runningIds is empty only for older hosts that never set it; treat every registered Sim as running then.)
  if (runningIds.size && !runningIds.has(simId)) return

  // Results are arriving — drop the "reviewing…" state even if setReviewing(false)
  // hasn't fired yet, so the UI never lies about state.
  setReviewing(false)

  // Keep the panel action-oriented. Non-actionable (positive/neutral) observations
  // still persist through the review pipeline, but do not create rows.
  //
  // Dedup: a live-mutating page re-reviews the same viewport and the server returns
  // the SAME findings repeatedly. Skip any observation whose normalized text we've
  // already shown for this Sim so identical findings never pile up.
  for (const obs of observations) {
    if (!isConcernObservation(obs)) continue
    const key = observationKey(simId, obs)
    if (seenObservationKeys.has(key) || isNearDuplicate(simId, obs)) continue
    rememberObservation(simId, obs)
    addFinding(entry, obs)
  }
}

// ── undeploy() ────────────────────────────────────────────────────────────────

function undeploy(): void {
  // 1. Transient halo + state
  clearJumpHalo()
  findings.clear()
  findingSeq = 0
  simEntries.clear()
  seenObservationKeys.clear()
  seenObservationTexts.length = 0
  panelOpen = false
  personaFilter = null
  sevFilter = null
  reviewing = false
  runStatus = null
  runStartSeq = 0
  activeRuns = 0
  runningIds = new Set()
  onCloseHandler = null
  simControls = null
  simMenuEl = null
  simMenuSims = []
  simMenuSel.clear()
  simMenuBusy = false
  simMenuNote = ''

  // 2. Abort global listeners
  deployAbort?.abort(); deployAbort = null

  // 3. Drop cached refs
  launcherEl = null
  launcherAvatarsEl = null
  launcherTxtEl = null
  launcherBadgeEl = null
  panelEl = null
  panelCountEl = null
  panelStatusEl = null
  panelFiltersEl = null
  panelListEl = null
  announcerEl = null

  // 4. Remove overlay host (transient halo lives here)
  safeRemove(overlayEl); overlayEl = null

  // 5. Remove shadow host (cleans up launcher + panel + announcer)
  safeRemove(hostEl); hostEl = null; shadowRoot = null

  // 6. Leave EXT_CSS in place — removing it mid-session can cause a flash; it only
  //    adds .klav-halo rules which harmlessly sit unused between sessions.
  emitLiveDock(false)
}

// ── Public API ────────────────────────────────────────────────────────────────

export const SimsLive: KlavitySimsAPI = {
  deploy,
  updateSims,
  setReviewing,
  setRunStatus,
  renderFeedback,
  undeploy,
  onTriage: null,
}

export function installKlavitySims(): void {
  if (typeof window === 'undefined') return
  if ((window as any).KlavitySims) return
  ;(window as any).KlavitySims = SimsLive
}

if (typeof window !== 'undefined') installKlavitySims()
