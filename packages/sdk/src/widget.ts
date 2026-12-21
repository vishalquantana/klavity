// packages/sdk/src/widget.ts
import { injectSimStyles } from "@klavity/core/sim"
import { safeToPng, safeToPngWithScale, safeToPngWithQuality, safeToPngFullPage, safeToPngFullPageWithQuality, safeToPngViewport, hasUncapturableEmbeds, fullPageCaptureSize, SIMS_CAPTURE_TIMEOUT_MS } from "./capture"
import { buildModal, installRegionDrag, isEditableTarget, isLinkTarget, isInTransientPopup, TRANSIENT_POPUP_SELECTOR, walkRunsInThisTab, type ModalController, type PickedTarget, type CaptureQuality, type ShotCapture } from "@klavity/core/modal"
import { safeRemove } from "@klavity/core"
import { splitForLargeUpload, offloadLargeFiles, fetchTransport, LargeUploadError } from "@klavity/core/large-upload"
import { cropDataUrl, cumulativeScrollForRect, type Rect } from "@klavity/core/crop"
import {
  planScrollStitch,
  planSeamlessScrollStitch,
  clampCaptureHeight,
  findTopFixedStickyHeaders,
  hideFixedStickyElements,
  restoreFixedStickyElements,
  type FixedStickyRestoreItem,
} from "./sharp-capture"
import { type CaptureBuffers } from "@klavity/core/capture"
import { installCaptureContext, buildCaptureContext } from "./capture-context"
import { installErrorReporter } from "./error-reporter"
import type { ReportContext, ReportIdentity, Reporter, ClientInfo, ReportRecording } from "@klavity/core"
import { parseScriptConfig, isFirstParty, buildFeedbackForm, successCopy, shouldUseInteractiveSuccess, compressScreenshot, buildThumbnail, resolveComposerRecord, mergeRecordings } from "./widget-lib"
import { SubmitError, newSubmissionKey, sendForm, withRetries, buildRepairForm, refreshTurnstileField, outcomeFromResult, serverSupportsIdempotency, retryFailureCopy, RETRY, type SubmitOutcome, type RetryInfo } from "./submit-flow"
import { coerceReporter, reporterToIdentity, resolveFallbackReporter, captureClientInfo } from "./identity"
import { pickElementOnPage as pickElementOnPageShared } from "@klavity/core/element-picker"
import { getTurnstileToken } from "./load-turnstile"
import { icon } from "@klavity/core/icons"
// KLA-726: keep in sync with the extension card menu — shared source of truth in @klavity/core/context-menu.
import { CONTEXT_MENU_CSS, MENU_ARROW_SVG, buildMenuCard } from "@klavity/core/context-menu"
import { klavityAttributionUrl } from "@klavity/core/attribution"
import { recordMe, recordingSupported } from "./recorder"
import { createRecordBridge, recorderWindowAvailable } from "./record-bridge"
import { on, emit } from "./events"
import {
  getActiveSession, startOrContinue, addShot, removeShot, clear as clearEvidenceSession,
  makeShotId, pageCount, MAX_SHOTS, updateShotAnnotations, updateFields as updateEvidenceFields,
  setRecordings as setEvidenceRecordings,
  setFiles as setEvidenceFiles,
  setMulti as setEvidenceMulti,
  setWalk as setEvidenceWalk,
  type EvidenceSession, type EvidenceShot,
} from "./evidence-session"
import { SimsLive, type LiveObservation } from "./sims-live"  // side-effecting: auto-installs window.KlavitySims on load
import { startSimsWatch, type SimsWatchController } from "./sims-watch"
import { openSelectSimsModal, createSelectSimsApi, managedSigOf, planManagedSync, planLandingReview, isSimRunning, type ManagedSim, type ManagedSimAction } from "./sims-select-modal"

const HOST_ID = "klavity-widget-host"
// Screenshot capture filter: exclude ALL Klavity-injected chrome so the widget never captures
// itself. The launcher host carries HOST_ID; the composer host (built in @klavity/core modal.ts)
// and other overlays are a SEPARATE full-viewport host on document.body marked data-klavity-ui.
// This matters since the capture renderer traverses shadow DOM — an id-only check on the launcher
// left the open composer visible in Full-Page shots. Returns true to KEEP a node, false to drop it.
const notKlavityChrome = (n: Node): boolean => {
  const el = n as HTMLElement
  if (el.id === HOST_ID) return false
  return !(typeof el.getAttribute === "function" && el.getAttribute("data-klavity-ui") != null)
}

// Region screenshot (right-click-drag OR the composer's "Region" button). Crops the selected VIEWPORT rect
// out of a TRUE full-page DOM capture anchored at the PAGE ORIGIN (documentElement + fullPageCaptureSize),
// mapping the rect by the selection's CUMULATIVE scroll (window scroll + any scrolled inner-scroller). This
// fixes the founder P1: the old path captured document.body (whose box collapses to viewport height on
// app-shell / height:100vh layouts) and added only window.scroll (which is 0 when the page scrolls INSIDE a
// child, not the document) — so a selection cropped the wrong, often blank/white, area. When the selection
// maps OUTSIDE the capture (content deep inside a scrolled inner-scroller the DOM render clipped away), the
// crop is flagged degenerate → suggestSharp so the composer steers the reporter to the pixel-perfect Screen
// (getDisplayMedia) capture instead of seeding a blank crop.
export async function captureRegionCrop(rect: Rect, opts?: { forceSnap?: boolean }): Promise<{ dataUrl: string; quality: CaptureQuality; suggestSharp: boolean }> {
  // KLA-621: PREFER the pixel-perfect Snap frame as the crop source. The DOM render (modern-screenshot) comes
  // back BLANK/WHITE for canvas + WebGL + cross-origin iframes (PX4 GIS map, canvas charts, embedded frames),
  // so a region/element crop over that content is useless. We reach for the Snap frame when:
  //   • forceSnap (the right-click-DRAG path — the founder's #1 use case): ALWAYS take a Snap and crop it to
  //     the dragged rect. Reuse a live session stream silently (no re-prompt), else establish it with ONE
  //     getDisplayMedia prompt chained to the drag gesture. It must NEVER re-open the picker for a full page,
  //     and NEVER hand back a blank DOM render — the crop rect is ALWAYS applied.
  //   • a share stream is already live this session (reuse it silently), OR
  //   • the selection provably overlaps uncapturable content (canvas/WebGL/cross-origin iframe).
  // Otherwise (e.g. the composer Region button on an ordinary page with no stream) the quiet DOM render is
  // used so we don't surprise the reporter with an unasked-for share prompt. Snap crop → device-pixel accurate
  // via the frame's real scale.
  const preferSnap = !!activeSharedStream() || (sharpCaptureSupported() && (!!opts?.forceSnap || selectionNeedsSharp(rect)))
  if (preferSnap) {
    const snap = await snapCropForRect(rect)
    if (snap) return { dataUrl: snap, quality: "real-pixel", suggestSharp: false }
    // Snap unavailable/declined → fall through to the DOM render (still better than nothing).
  }
  const node = (typeof document !== "undefined" ? (document.documentElement ?? document.body) : null) as HTMLElement
  const { width, height } = fullPageCaptureSize()
  const { dataUrl, scale, quality, blank, partial } = await safeToPngWithScale(node, { filter: notKlavityChrome, width, height })
  const { scrollX, scrollY } = cumulativeScrollForRect(rect)
  let cropped: string
  let degenerate = false
  try {
    cropped = await cropDataUrl(dataUrl, rect, scrollX, scrollY, scale, { strict: true })
  } catch {
    degenerate = true
    cropped = await cropDataUrl(dataUrl, rect, scrollX, scrollY, scale)
  }
  const suggestSharp = (!!(blank || partial || degenerate) || hasUncapturableEmbeds()) && sharpCaptureSupported()
  return { dataUrl: cropped, quality, suggestSharp }
}
const TOKEN_KEY = "klavity_widget_token"
const WIDGET_FETCH_TIMEOUT_MS = 15_000
const SIM_REVIEW_FETCH_TIMEOUT_MS = 45_000

// KLAVITYKLA-228/371 (JTBD 1.11): on-page element picker — the shared @klavity/core picker (KD-988: the
// Chrome extension uses the same one). The widget's host is never pickable, and the picked element's
// screenshot is the same pixel-accurate region crop as the drag/Region paths (full-page source + cumulative
// scroll), so it matches the element's box even on app-shell / inner-scroller layouts.
function pickElementOnPage(): Promise<PickedTarget | null> {
  return pickElementOnPageShared({
    hostIds: [HOST_ID],
    captureRect: async (rect) => { const { dataUrl, quality } = await captureRegionCrop(rect); return { dataUrl, quality } },
  })
}

// ── KLA-412 multi-page evidence helpers (pure, top-level) ──────────────────────────────────────────
// The evidence session stores screenshots as Blobs (IndexedDB). The composer works in data URLs (its
// screenshots[] are data URLs, and submit uploads them). These convert between the two + measure dims.
// KLA-763 (stuck upload): a stalled FileReader that fires neither onload nor onerror used to leave this
// promise unsettled forever — the evidence-resume loop (blobToDataUrl on a stored shot) then hung. Mirror
// the KLA-767 "always terminate" rule: race the whole read against a hard timeout, wire onabort, and ignore
// any late completion after settle (no double-resolve, no leaked timer). ALWAYS resolves or rejects.
const BLOB_READ_TIMEOUT_MS = 4000
function blobToDataUrl(blob: Blob, fallbackDataUrl?: string): Promise<string> {
  if (fallbackDataUrl) return Promise.resolve(fallbackDataUrl)
  if (!blob || typeof FileReader === "undefined") {
    if (fallbackDataUrl) return Promise.resolve(fallbackDataUrl)
    return Promise.reject(new Error("invalid blob"))
  }
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      try { fr.abort() } catch { /* onabort is a no-op once settled */ }
      if (fallbackDataUrl) resolve(fallbackDataUrl)
      else reject(new Error("blob read timed out"))
    }, BLOB_READ_TIMEOUT_MS)
    const settle = (fn: () => void) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn()
    }
    fr.onload = () => settle(() => resolve(String(fr.result || "")))
    fr.onerror = () => settle(() => {
      if (fallbackDataUrl) resolve(fallbackDataUrl)
      else reject(fr.error || new Error("blob read failed"))
    })
    fr.onabort = () => settle(() => {
      if (fallbackDataUrl) resolve(fallbackDataUrl)
      else reject(fr.error || new Error("blob read aborted"))
    })
    try { fr.readAsDataURL(blob) }
    catch (e) {
      settle(() => {
        if (fallbackDataUrl) resolve(fallbackDataUrl)
        else reject(e instanceof Error ? e : new Error("blob read failed"))
      })
    }
  })
}
// Manual data-URL -> Blob (no fetch(), so a strict connect-src CSP can't block it).
function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(",")
  const header = dataUrl.slice(0, comma)
  const body = dataUrl.slice(comma + 1)
  const mimeMatch = /data:([^;,]+)/.exec(header)
  const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream"
  if (/;base64/i.test(header)) {
    const bin = atob(body)
    const arr = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
    return new Blob([arr], { type: mime })
  }
  return new Blob([decodeURIComponent(body)], { type: mime })
}
// Best-effort natural dimensions of an image data URL (0×0 on failure — never rejects).
function measureImage(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    try {
      const img = new Image()
      let settled = false
      const done = (w: number, h: number) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve({ w, h })
      }
      const timer = setTimeout(() => done(img.naturalWidth || 0, img.naturalHeight || 0), 200)
      img.onload = () => done(img.naturalWidth || 0, img.naturalHeight || 0)
      img.onerror = () => done(0, 0)
      img.src = dataUrl
    } catch { resolve({ w: 0, h: 0 }) }
  })
}

function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}, timeoutMs = WIDGET_FETCH_TIMEOUT_MS): Promise<Response> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(t))
}

const benchNow = (): number =>
  typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now()
const benchMs = (n: number): number => Math.round(n)
function reactionNodeCount(): number {
  // Count the live-Sims feedback surface: panel rows + launcher + the transient
  // jump-to halo. (Older versions counted always-on markers/pins/dock slots,
  // which the floating feedback panel retired.)
  const host = document.getElementById("klav-sims-live")
  const shadowCount = host?.shadowRoot?.querySelectorAll(".ksl-row,.ksl-launcher").length ?? 0
  return shadowCount + document.querySelectorAll("#klav-sims-overlay,.klav-halo").length
}

function currentScript(): HTMLScriptElement {
  return (document.currentScript as HTMLScriptElement)
    || (document.querySelector('script[src*="widget.js"]') as HTMLScriptElement)
}

// KD-993: remember the reporter's email (per project, on the customer's origin) so the composer doesn't make them
// retype it every time. A host-supplied identity (identify() / data-user-email) always wins over this.
const REPORTER_EMAIL_KEY = "klavity_reporter_email"
const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
function getSavedEmail(projectId: string): string {
  try { const v = localStorage.getItem(REPORTER_EMAIL_KEY + ":" + projectId) || ""; return EMAIL_OK.test(v) ? v : "" } catch { return "" }
}
function setSavedEmail(projectId: string, email: string) {
  try {
    if (email && EMAIL_OK.test(email)) localStorage.setItem(REPORTER_EMAIL_KEY + ":" + projectId, email)
    else localStorage.removeItem(REPORTER_EMAIL_KEY + ":" + projectId)
  } catch { /* storage unavailable (private mode / blocked) — just don't remember */ }
}
function getToken(): string { try { return localStorage.getItem(TOKEN_KEY) || "" } catch { return "" } }
function setToken(t: string) { try { localStorage.setItem(TOKEN_KEY, t) } catch {} }
function clearToken() { try { localStorage.removeItem(TOKEN_KEY) } catch {} }

// ── Dev-tools capture (G2) + custom metadata (G5) ──
// Shared full-fidelity capture buffers, plus site-owner identity/metadata that can be set either via
// the script-tag config (data-user-*/data-meta) or the public JS API (window.Klavity.identify/...).
const _buffers: CaptureBuffers = { consoleErrors: [], networkFailures: [] }
// PX4 #439: the resolved reporter identity is the canonical store; _identity mirrors it as the G5
// string-map so ReportContext.identity keeps working for every existing consumer. `_explicitReporter`
// records whether identify()/window.klavity was called so mount()'s config/settings/fallback seeding
// never overrides an explicit host-app identity.
let _reporter: Reporter | undefined
let _explicitReporter = false
let _identity: ReportIdentity | undefined
let _metadata: Record<string, string> | undefined

function coerceStrings(obj: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue
    out[String(k).slice(0, 64)] = String(v).slice(0, 1000)
  }
  return out
}

// Set the resolved reporter + mirror the G5 identity string-map. `explicit=true` for identify()/queue
// calls (host app volunteered it) so seeded sources (config/settings/fallback) can't clobber it.
function setReporter(r: Reporter | undefined, explicit: boolean) {
  _reporter = r
  _identity = reporterToIdentity(r)
  if (explicit) _explicitReporter = true
}

// PX4 #439 Public JS SDK: window.Klavity.identify({...}) / window.klavity.identify({...}). Accepts the
// full reporter shape (id/email/name/org/orgId/role/product/env/server); identify(null) clears it.
export function identify(user: Reporter | ReportIdentity | null) {
  setReporter(user ? coerceReporter(user) : undefined, true)
}
export function setMetadata(meta: Record<string, unknown> | null) {
  _metadata = meta ? coerceStrings(meta) : undefined
}
// Expose the currently-resolved reporter (test + submit helper).
export function currentReporter(): Reporter | undefined { return _reporter }
function buildWidgetContext(): ReportContext {
  return buildCaptureContext(_buffers, { identity: _identity, metadata: _metadata })
}
// #638: the report context, carrying captured diagnostics only when the reporter opted in via the
// composer's "Attach console logs" toggle.
//
// Unchecking it used to clear consoleErrors ALONE, leaving the captured network requests and performance
// entries on the report. Those are logs too — they are shown under the ticket's "Console logs" panel —
// so a reporter who deliberately withheld their logs still had a page's worth of request URLs attached.
// Opting out now withholds everything that was captured from the page.
//
// Identity/metadata are NOT logs: the host app sets them deliberately via identify()/setMetadata() to say
// WHO is reporting, and the toggle is about diagnostics, not about who they are. Those stay either way,
// as do pageUrl / userAgent / screen + viewport size, which are properties of the report itself.
// Logs ride a report only when DevTools is open AND the reporter ticked the box.
//
// There is no browser API that answers "is DevTools open", so this is a heuristic: docking the panel
// shrinks the viewport without changing the window, so a large gap between the window and the document
// means a pane is docked. It is deliberately the dumb, harmless check — the other known tricks are worse:
// a `debugger` statement actually FREEZES the page when DevTools is open, and the console-getter trick
// stopped working years ago.
//
// Known limits, both of which withhold logs rather than leak them:
//   - DevTools in a SEPARATE window is invisible to this; the window and viewport agree, so it reads shut.
//   - a very zoomed-in page can inflate the gap and read open with nothing docked.
// Browser chrome (tabs + address bar) is normally ~90–130px tall, so the threshold has to clear that.
const DEVTOOLS_MIN_PANE_PX = 160
export function devtoolsLikelyOpen(win?: { outerWidth: number; innerWidth: number; outerHeight: number; innerHeight: number }): boolean {
  const w = win ?? (typeof window !== 'undefined' ? window : null)
  if (!w) return false
  const side = (w.outerWidth || 0) - (w.innerWidth || 0)
  const bottom = (w.outerHeight || 0) - (w.innerHeight || 0)
  return side > DEVTOOLS_MIN_PANE_PX || bottom > DEVTOOLS_MIN_PANE_PX
}
export function withLogsWithheld(ctx: ReportContext): ReportContext {
  ctx.consoleErrors = []
  ctx.networkFailures = []
  delete ctx.perfEntries
  return ctx
}
// Both have to be true: the reporter asked for their logs, and DevTools was open when they sent it.
export function shouldAttachLogs(attachConsole: boolean, devtoolsOpen = devtoolsLikelyOpen()): boolean {
  return attachConsole === true && devtoolsOpen === true
}
function consoleContext(attachConsole: boolean): ReportContext {
  const ctx = buildWidgetContext()
  return shouldAttachLogs(attachConsole) ? ctx : withLogsWithheld(ctx)
}

// ── PX4 #439 async-safe queue (PostHog-style stub) ───────────────────────────────────────────────────
// The install snippet sets `window.klavity = window.klavity || []` and stubs methods that push
// [method, ...args] onto the array, so identify()/open() called BEFORE the widget bundle loads are not
// lost. On load we drain the array (replay in order) and replace window.klavity with a live object whose
// methods act immediately (and whose .push() also processes immediately, so late pushes still work).
function processQueueEntry(entry: unknown): void {
  if (!entry) return
  let method: string
  let args: unknown[]
  if (Array.isArray(entry)) { method = String(entry[0]); args = entry.slice(1) }
  else if (typeof entry === "object" && (entry as any).method) { method = String((entry as any).method); args = (entry as any).args || [] }
  else return
  try {
    if (method === "identify") identify((args[0] as any) ?? null)
    else if (method === "setMetadata") setMetadata((args[0] as any) ?? null)
    else if (method === "open") _openReport(args[0] as any)
    else if (method === "on") on(args[0] as any, args[1] as any)
  } catch { /* one bad queue entry must never break the widget */ }
}
export function installIdentifyQueue(): void {
  if (typeof window === "undefined") return
  const w = window as any
  const existing = w.klavity
  // Replay anything queued before load (the snippet's array). Guard: only iterate a real array.
  if (existing && Array.isArray(existing)) {
    for (const entry of existing) processQueueEntry(entry)
  }
  // Live API: methods run immediately; push() also processes immediately so post-load pushes still honor.
  const live: any = {
    identify,
    setMetadata,
    open: (type: "bug" | "feature" = "bug") => _openReport(type),
    on,
    push: (...entries: unknown[]) => { for (const e of entries) processQueueEntry(e); return (w.klavity as any[])?.length ?? 0 },
  }
  w.klavity = live
}

function simObservationBugDescription(observation: LiveObservation, simName: string): string {
  const lines = [
    `Sim observation from ${simName}`,
    "",
    (observation.text || "").trim(),
  ]
  const priority = String(observation.priority || "").trim()
  if (priority && priority !== "none") lines.push("", `Priority: ${priority}`)
  const title = String(observation.suggestedBug?.title || "").trim()
  if (title) lines.push(`Suggested title: ${title}`)
  return lines.filter((line, idx) => line !== "" || lines[idx - 1] !== "").join("\n").trim()
}

function prefillReportDescription(ctrl: ModalController, description: string): void {
  const desc = ctrl.shadowRoot.getElementById("klavity-desc") as HTMLTextAreaElement | null
  if (!desc) return
  desc.value = description
  // #529 refinement (Codex review): dispatch a single 'input' event — modal.ts's own listener auto-grows
  // the textarea (so a seeded long description shows fully on open, capped 40vh) AND refreshes the submit
  // state. This is the single source of truth for the layout math; the previously-duplicated inline
  // height calculation here is removed so there is exactly one autosize, not two.
  desc.dispatchEvent(new Event("input", { bubbles: true }))
  try { desc.focus({ preventScroll: true }) } catch { desc.focus() }
}

function prefillReportTitle(ctrl: ModalController, title: string): void {
  const inp = ctrl.shadowRoot.getElementById("klavity-title") as HTMLInputElement | null
  if (!inp) return
  inp.value = title
  inp.dispatchEvent(new Event("input", { bubbles: true }))
}

interface DraftState {
  title?: string
  desc?: string
  isOpen?: boolean
  updatedAt?: number
}
function draftStorageKey(projectId: string, origin: string): string {
  return `klavity_draft_${projectId}_${origin}`
}
function saveDraft(projectId: string, origin: string, patch: Partial<DraftState>): void {
  try {
    const key = draftStorageKey(projectId, origin)
    const existing: DraftState = loadDraft(projectId, origin) || {}
    const updated: DraftState = {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    }
    localStorage.setItem(key, JSON.stringify(updated))
  } catch { /* best-effort / private mode */ }
}
function loadDraft(projectId: string, origin: string): DraftState | null {
  try {
    const key = draftStorageKey(projectId, origin)
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === "object") return parsed
    return null
  } catch { return null }
}
function clearDraft(projectId: string, origin: string): void {
  try {
    localStorage.removeItem(draftStorageKey(projectId, origin))
  } catch { /* best-effort */ }
}

// Deferred openReport ref — populated inside mount() so window.Klavity.open() works post-mount.
// Pre-mount calls are silently ignored (widget not initialised yet).
let _openReport: (type?: "bug" | "feature") => void = () => {}

// Expose the public API as early as possible so site code can call it before mount() resolves.
// identify/setMetadata/on work immediately; open() is a no-op until mount() runs.
if (typeof window !== "undefined") {
  const w = window as any
  w.Klavity = {
    ...(w.Klavity || {}),
    identify,
    setMetadata,
    mount,
    /** Open the bug/feature composer programmatically. No-op before the widget has mounted. */
    open: (type: "bug" | "feature" = "bug") => _openReport(type),
    /** Subscribe to a widget event. Returns an unsubscribe function. */
    on,
  }
  // PX4 #439: drain + take over the lowercase window.klavity async queue (identify() called before load).
  installIdentifyQueue()
}

// ── Sharp capture (getDisplayMedia real-pixel scroll-stitch) ─────────────────────────────────────────
// The widget's equivalent of the extension's captureVisibleTab / GoFullPage: getDisplayMedia grabs the
// ACTUAL tab pixels, so every image — including cross-origin ones html-to-image can't fetch under CORS/CSP
// — is captured, with ONE permission prompt. We then scroll the page a viewport at a time, grab a frame
// from the live stream at each stop, and stitch the frames onto one tall canvas (devicePixelRatio-aware,
// last frame bottom-aligned/overdrawn, fixed/sticky elements hidden after the top frame so they don't
// repeat, scroll restored). Feature-detected — absent on iOS Safari, where the modal hides the Sharp
// button and users fall back to the html-to-image "Full Page".
function sharpCaptureSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === "function"
}
const _raf = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
const _sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const STREAM_SETTLE_MS = 180 // let the live stream catch up to a new scroll position before grabbing a frame
const _waitForVideoFrame = (video: HTMLVideoElement, ms = STREAM_SETTLE_MS): Promise<void> =>
  new Promise<void>((resolve) => {
    let resolved = false
    const done = () => {
      if (!resolved) {
        resolved = true
        resolve()
      }
    }
    const timer = setTimeout(done, ms)
    if (typeof (video as any).requestVideoFrameCallback === "function") {
      (video as any).requestVideoFrameCallback(() => {
        clearTimeout(timer)
        requestAnimationFrame(() => done())
      })
    }
  })

// Hide every position:fixed / position:sticky element (except our own host) via visibility:hidden — keeps
// layout so the stitched frames stay aligned. Records prior values for restore.
function hideFixedSticky(out: Array<{ el: HTMLElement; v: string }>) {
  if (!document.body) return
  const all = document.body.getElementsByTagName("*")
  for (let i = 0; i < all.length; i++) {
    const el = all[i] as HTMLElement
    if (!el || el.id === HOST_ID) continue
    let pos = ""
    try { pos = getComputedStyle(el).position } catch { continue }
    if (pos === "fixed" || pos === "sticky") {
      out.push({ el, v: el.style.visibility })
      el.style.visibility = "hidden"
    }
  }
}

// ── KLA-621: session-scoped SHARED display-capture stream ────────────────────────────────────────────
// The founder's core lever: "we already have tab-sharing approval." Once the reporter approves ONE
// getDisplayMedia share (the on-open Snap, or any pixel-perfect capture), we KEEP the MediaStream alive and
// reuse it as the crop source for every subsequent Snap / Region / Pick-element / Retake — no re-prompt, and
// no falling back to the blank DOM render while a live stream exists. The DOM render returns blank/white for
// canvas + WebGL + cross-origin iframes (PX4 GIS map, canvas charts), but the display frame contains those
// real pixels. Released when the composer closes (releaseSharedDisplayStream) or the user hits the browser's
// "Stop sharing" bar (the track's 'ended' event drops our handle so the next capture re-prompts cleanly).
let _sharedDisplayStream: MediaStream | null = null
let _sharedDisplayVideo: HTMLVideoElement | null = null
// KD-3088: resolves once Chrome's "Sharing this tab" bar has settled after a NEW share (see acquireDisplayStream).
let _shareBarSettled: Promise<void> = Promise.resolve()

// KD-3088: right after a share starts, Chrome adds its "Sharing this tab" bar, which shrinks the page's viewport a
// moment LATER. A frame grabbed before that is the old size (the page at the top, a black band below) and no longer
// matches the page's layout, so Mask numbers can't place its boxes and the shot gets a black strip. Resolves on the
// first resize after the share starts (plus a short layout beat), or after `maxMs` when no bar shows up.
export function watchShareBarSettle(maxMs = 1200): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve()
  return new Promise<void>((resolve) => {
    let done = false
    const finish = () => { if (done) return; done = true; window.removeEventListener("resize", onResize); clearTimeout(timer); resolve() }
    const onResize = () => { setTimeout(finish, 120) }
    const timer = setTimeout(finish, maxMs)
    window.addEventListener("resize", onResize)
  })
}

// KD-3088: wait (bounded) until the stream's frame has the page viewport's shape and the viewport height has stopped
// changing, so the grabbed frame and the page layout (which Mask numbers measures) agree. Best-effort: on timeout the
// caller grabs anyway, exactly as before.
export async function waitForFrameToMatchViewport(video: HTMLVideoElement, maxMs = 1000, stepMs = 50): Promise<boolean> {
  const deadline = Date.now() + maxMs
  let lastH = -1
  for (;;) {
    const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight)
    const fw = video.videoWidth, fh = video.videoHeight
    const shapeOk = fw > 0 && fh > 0 && Math.abs(fw / fh - vw / vh) / (vw / vh) < 0.01
    if (shapeOk && vh === lastH) return true
    lastH = vh
    if (Date.now() >= deadline) return false
    await _sleep(stepMs)
  }
}

// Return the live shared stream, or null if none / it has ended (user stopped sharing). Self-heals a dead one.
export function activeSharedStream(): MediaStream | null {
  const s = _sharedDisplayStream
  if (!s) return null
  const live = s.getTracks().some((t) => t.readyState === "live")
  if (!live) { releaseSharedDisplayStream(); return null }
  return s
}

// Stop every track + drop the cached video. Idempotent. Called on composer close / minimize and on 'ended'.
export function releaseSharedDisplayStream() {
  try { _sharedDisplayStream?.getTracks().forEach((t) => t.stop()) } catch { /* noop */ }
  _sharedDisplayStream = null
  if (_sharedDisplayVideo) { try { _sharedDisplayVideo.srcObject = null } catch { /* noop */ }; _sharedDisplayVideo = null }
}

// Reuse the live shared stream, else prompt getDisplayMedia ONCE and cache it. MUST be called synchronously
// from a user gesture on the first (prompting) call — throws NotAllowedError/AbortError on decline (callers
// catch and fall back gracefully). Subsequent calls resolve instantly with no prompt.
export async function acquireDisplayStream(): Promise<MediaStream> {
  const existing = activeSharedStream()
  if (existing) return existing
  const stream: MediaStream = await (navigator.mediaDevices as any).getDisplayMedia({
    video: { frameRate: 30 },
    audio: false,
    preferCurrentTab: true,
  })
  _sharedDisplayStream = stream
  _shareBarSettled = watchShareBarSettle()   // KD-3088: the first grab waits for Chrome's sharing bar to settle
  // snap-share-hint: the reporter just granted a screen-share — remember it so the "click Allow" hover hint on
  // the FAB stops showing (they know the flow now). Best-effort; private mode / disabled storage is fine.
  try { localStorage.setItem("klavity_share_ok", "1") } catch { /* noop */ }
  // If the reporter stops sharing from the browser bar, drop our handle so the next capture re-prompts.
  try { stream.getVideoTracks().forEach((t) => t.addEventListener("ended", () => releaseSharedDisplayStream())) } catch { /* noop */ }
  return stream
}

// Grab ONE settled viewport frame from a (shared) display stream → { dataUrl, scale }. scale = the stream's
// real device-px per CSS-px (video.videoWidth / innerWidth), which is NOT plain devicePixelRatio when the
// browser downscales the tab capture — so a crop MUST use this scale, not dpr. Reuses one <video> bound to the
// shared stream across grabs (no re-play() churn). Never stops the stream (session-scoped; released on close).
async function grabDisplayViewportFrame(stream: MediaStream): Promise<{ dataUrl: string; scale: number }> {
  const widgetHost = document.getElementById(HOST_ID)
  const prevHostDisplay = widgetHost ? widgetHost.style.display : ""
  let video = _sharedDisplayVideo
  if (!video || video.srcObject !== stream) {
    video = document.createElement("video")
    video.srcObject = stream
    video.muted = true
    ;(video as any).playsInline = true
    _sharedDisplayVideo = video
    try { await video.play() } catch { /* frames still arrive */ }
  }
  try {
    const deadline = Date.now() + 3000
    while ((video.videoWidth === 0 || video.videoHeight === 0) && Date.now() < deadline) await _sleep(50)
    if (!video.videoWidth || !video.videoHeight) throw new Error("sharp viewport capture: no video frame")
    // KD-3088: never grab before the sharing bar has settled and the frame matches the page's current shape.
    await _shareBarSettled
    await waitForFrameToMatchViewport(video)
    const vw = Math.max(1, window.innerWidth)
    const vh = Math.max(1, window.innerHeight)
    const scale = video.videoWidth / vw
    if (widgetHost) widgetHost.style.display = "none" // keep our launcher out of the frame
    await _raf(); await _sleep(STREAM_SETTLE_MS)       // let the stream reflect the hidden launcher
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(vw * scale)
    canvas.height = Math.round(vh * scale)
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("sharp viewport capture: no 2d context")
    ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight, 0, 0, canvas.width, canvas.height)
    return { dataUrl: canvas.toDataURL("image/png"), scale }
  } finally {
    if (widgetHost) widgetHost.style.display = prevHostDisplay
    // NOTE: deliberately DO NOT stop the stream here — it is session-scoped + reused. Released on composer close.
  }
}

// KLA-621: crop a CSS-viewport rect out of the pixel-perfect Snap viewport frame. The Snap frame is
// viewport-only (no scroll offset baked in), so we crop with scrollX/Y = 0 and the stream's real scale.
// Returns null when no share stream is active and one can't be acquired (declined/unsupported) → the caller
// falls back to the DOM render. Guards a degenerate (sub-pixel) crop by retrying non-strict rather than
// emitting a 1px sliver. rect is in CSS viewport px (clientX/clientY), matching installRegionDrag's output.
async function snapCropForRect(rect: Rect): Promise<string | null> {
  let stream = activeSharedStream()
  if (!stream) {
    if (!sharpCaptureSupported()) return null
    try { stream = await acquireDisplayStream() } catch { return null } // declined picker → graceful fallback
  }
  try {
    const { dataUrl, scale } = await grabDisplayViewportFrame(stream)
    try { return await cropDataUrl(dataUrl, rect, 0, 0, scale, { strict: true }) }
    catch { return await cropDataUrl(dataUrl, rect, 0, 0, scale) } // degenerate guard → clamped (still real pixels)
  } catch { return null }
}

// KLA-621: does the selection overlap content the DOM render provably can't capture (returns blank/white)?
// Cross-origin iframes (reuse hasUncapturableEmbeds) AND canvas/WebGL surfaces (maps/charts). When true and
// no share stream is active yet, the Region path reaches for a one-time Snap so the crop shows REAL pixels.
export function selectionNeedsSharp(rect: Rect): boolean {
  if (hasUncapturableEmbeds()) return true
  try {
    const canvases = document.getElementsByTagName("canvas")
    for (let i = 0; i < canvases.length; i++) {
      const c = canvases[i] as HTMLCanvasElement
      const cr = c.getBoundingClientRect()
      if (cr.width < 40 || cr.height < 40) continue
      // intersects the selection rect?
      if (cr.left < rect.x + rect.w && cr.left + cr.width > rect.x && cr.top < rect.y + rect.h && cr.top + cr.height > rect.y) return true
    }
  } catch { /* best-effort */ }
  return false
}

async function captureSharpFullPage(): Promise<string> {
  // KLA-621: reuse the session-scoped shared stream if the reporter already approved a share this session;
  // otherwise getDisplayMedia runs FIRST (preserves the click's user gesture) and is cached for reuse. It
  // throws if the user cancels the picker — the modal catches that and restores the composer.
  const stream: MediaStream = await acquireDisplayStream()

  const widgetHost = document.getElementById(HOST_ID)
  const prevHostDisplay = widgetHost ? widgetHost.style.display : ""
  let restoredFixed: FixedStickyRestoreItem[] = []
  const origX = window.scrollX, origY = window.scrollY

  const origHtmlBehavior = document.documentElement.style.getPropertyValue("scroll-behavior")
  const origHtmlPriority = document.documentElement.style.getPropertyPriority("scroll-behavior")
  const origBodyBehavior = document.body ? document.body.style.getPropertyValue("scroll-behavior") : ""
  const origBodyPriority = document.body ? document.body.style.getPropertyPriority("scroll-behavior") : ""
  document.documentElement.style.setProperty("scroll-behavior", "auto", "important")
  if (document.body) document.body.style.setProperty("scroll-behavior", "auto", "important")

  try {
    const video = document.createElement("video")
    video.srcObject = stream
    video.muted = true
    ;(video as any).playsInline = true
    try { await video.play() } catch { /* play() may reject silently; frames still arrive */ }

    const deadline = Date.now() + 3000
    while ((video.videoWidth === 0 || video.videoHeight === 0) && Date.now() < deadline) await _sleep(50)
    if (!video.videoWidth || !video.videoHeight) throw new Error("sharp capture: no video frame")
    // KD-3088: same as the viewport grab — wait for the sharing bar to settle before measuring/stitching.
    await _shareBarSettled
    await waitForFrameToMatchViewport(video)

    const vw = Math.max(1, window.innerWidth)
    const vh = Math.max(1, window.innerHeight)
    // Browsers may downscale a large tab capture, so derive the true scale from the stream, not just DPR.
    const scale = video.videoWidth / vw

    const docH = Math.max(
      document.documentElement.scrollHeight, document.documentElement.offsetHeight,
      document.body ? document.body.scrollHeight : 0, document.body ? document.body.offsetHeight : 0,
    )
    const fullH = clampCaptureHeight(docH, scale)

    const canvas = document.createElement("canvas")
    canvas.width = Math.round(vw * scale)
    canvas.height = Math.round(fullH * scale)
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("sharp capture: no 2d context")

    // Hide OUR floating launcher for every frame (the composer is already hidden by the modal).
    if (widgetHost) widgetHost.style.display = "none"

    const headerInfo = findTopFixedStickyHeaders(document, HOST_ID)
    const steps = planSeamlessScrollStitch(fullH, vh, headerInfo.height)
    const drawW = Math.round(vw * scale)

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]
      window.scrollTo(0, step.scrollY)
      await _raf(); await _raf()
      await _waitForVideoFrame(video, STREAM_SETTLE_MS)

      const sx = 0
      const sy = Math.round(step.sourceY * scale)
      const sw = video.videoWidth
      const sh = Math.round(step.sourceHeight * scale)

      const dx = 0
      const dy = Math.round(step.canvasY * scale)
      const dw = drawW
      const dh = Math.round(step.drawHeight * scale)

      ctx.drawImage(video, sx, sy, sw, sh, dx, dy, dw, dh)

      // After the TOP frame, hide fixed/sticky so they don't repeat; the next stop's settle lets the
      // stream reflect the change before that frame is drawn.
      if (i === 0 && steps.length > 1 && headerInfo.elements.length > 0) {
        restoredFixed = hideFixedStickyElements(headerInfo.elements)
      }
    }
    return canvas.toDataURL("image/png")
  } finally {
    if (restoredFixed.length > 0) restoreFixedStickyElements(restoredFixed)
    if (origHtmlBehavior) {
      document.documentElement.style.setProperty("scroll-behavior", origHtmlBehavior, origHtmlPriority)
    } else {
      document.documentElement.style.removeProperty("scroll-behavior")
    }
    if (document.body) {
      if (origBodyBehavior) {
        document.body.style.setProperty("scroll-behavior", origBodyBehavior, origBodyPriority)
      } else {
        document.body.style.removeProperty("scroll-behavior")
      }
    }
    if (widgetHost) widgetHost.style.display = prevHostDisplay
    window.scrollTo(origX, origY)
    // KLA-621: do NOT stop the stream — it's the shared session stream, reused by later captures + released on close.
  }
}

// KLA composer-polish (founder PX4 repro): VIEWPORT-scoped sharp capture — the same getDisplayMedia real-pixel
// path as captureSharpFullPage but grabbing a SINGLE visible-viewport frame with NO scroll-stitch, so the shot
// is exactly what's above the fold (not a tall full-page image). getDisplayMedia already streams only the
// visible tab surface, so one frame drawn onto a viewport-sized canvas IS the viewport. Used for the on-open
// DEFAULT capture; the manual "Screen" button keeps the full-page stitch.
async function captureSharpViewport(): Promise<string> {
  // KLA-621: acquire-or-reuse the shared session stream (one prompt per session), then grab one settled
  // viewport frame. The stream is kept alive for later Region / Pick / Retake crops (released on close).
  const stream = await acquireDisplayStream()
  const { dataUrl } = await grabDisplayViewportFrame(stream)
  return dataUrl
}

// KLAVITYKLA-473 (regression fix over #460): NEVER auto-invoke getDisplayMedia. #460 auto-triggered the
// sharp screen-share whenever a capture was flagged blank — but on a legitimately white/minimalist page that
// popped a surprise "share your screen" system prompt on a normal "Report a bug" click (Antigravity #4).
// Instead, detect blank/partial-white ENTIRELY IN THE BROWSER (capture.ts's blank flag + the renderer's
// cross-origin skip count + a cheap white-fraction canvas sample — no server call, the image stays local)
// and map it to a `suggestSharp` hint. The composer shows a non-intrusive callout pointing at the Screen
// button; the sharp getDisplayMedia capture then fires ONLY from that button's real user-gesture click.
function withSharpSuggestion(
  r: { dataUrl: string; quality: "rendered" | "wireframe"; blank: boolean; partial?: boolean },
): { dataUrl: string; quality: "rendered" | "wireframe"; suggestSharp: boolean; blank: boolean } {
  // KLA-587: also steer to Screen when the page embeds a cross-origin iframe. The DOM render provably can't
  // capture the frame's pixels, yet neither the blank nor the partial check flags it (the surrounding page
  // rendered fine, so the PNG is content-rich) — so we detect the uncapturable embed directly. Screen
  // (getDisplayMedia) grabs real tab pixels including the frame. Still a user-gesture click; this only nudges.
  // Only worth suggesting the sharp path when the browser can actually do it (hidden on iOS Safari).
  const suggest = (!!(r.blank || r.partial) || hasUncapturableEmbeds()) && sharpCaptureSupported()
  // Pass `blank` through so the composer can show the "couldn't capture — Snap" empty state instead of seeding
  // a useless white image on the auto-capture-on-open path (e.g. after the reporter declines the tab share).
  return { dataUrl: r.dataUrl, quality: r.quality, suggestSharp: suggest, blank: !!r.blank }
}

// Active watch-engine controller — torn down when Sims are undeployed.
let _simsWatchCtrl: SimsWatchController | null = null

// KD-162: only worth listing when the reporter ACTUALLY navigated across pages while capturing evidence
// — a single-shot session gains nothing over the structured urlPath field already sent with the report,
// and unconditionally appending it here was clobbering the JTBD-1.10 "empty description" signal
// (submitFeedback's `description.trim() ? ... : ""` check) for the common single-page case, which meant
// the server's own clean fallback (fallbackDraftTitle) never got a chance to run — the reporter's ticket
// showed this raw trail (a full page URL) as its description instead. Module-scope (not nested inside
// mount()) so it's directly unit-testable, matching the extension's identical fix (evidence-store.ts).
export function buildPagesTrail(shots: EvidenceShot[]): string {
  if (!shots || shots.length < 2) return ""
  const lines = shots.map((s, i) => {
    const path = s.pagePath || s.pageUrl || "(unknown)"
    const full = s.pageUrl && s.pagePath && s.pageUrl !== s.pagePath ? " - " + s.pageUrl : ""
    return `${i + 1}. ${path}${full}`
  })
  return "Pages captured:\n" + lines.join("\n")
}

async function mount() {
  const cfg = parseScriptConfig(currentScript())
  if (!cfg.projectId || !cfg.backendUrl) return

  // G3: start full-fidelity capture — console + fetch/XHR (core) + PerformanceObserver (longtask/paint/resource).
  installCaptureContext(_buffers)
  // PX4 #439: resolve the reporter identity in precedence order, only when the host app did NOT call
  // identify()/window.klavity.identify() (which sets _explicitReporter and always wins):
  //   1. script-tag config     — data-klavity-user-* / data-user-* (cfg.reporter)
  //   2. window.KlavitySettings.user — a global config object
  //   3. PX4 #427 safe fallback — documented meta tags + conservative window.currentUser/user globals
  if (!_explicitReporter && !_reporter) {
    let seeded = cfg.reporter
    if (!seeded) { try { seeded = coerceReporter((window as any).KlavitySettings?.user) } catch { seeded = undefined } }
    if (!seeded) { try { seeded = resolveFallbackReporter() } catch { seeded = undefined } }
    if (seeded) setReporter(seeded, false)
  }
  // G5: seed metadata declared on the script tag (a later setMetadata() wins).
  if (cfg.metadata && !_metadata) _metadata = cfg.metadata

  const host = document.createElement("div")
  host.id = HOST_ID
  host.setAttribute("data-klavity-ui", "launcher")
  host.style.cssText = "position:fixed;right:18px;bottom:18px;z-index:2147483646;pointer-events:none"
  document.body.appendChild(host)
  const root = host.attachShadow({ mode: "open" })
  injectSimStyles(root)
  const chrome = document.createElement("div")
  chrome.style.cssText = "display:flex;flex-direction:column;align-items:flex-end;gap:8px;font-family:system-ui,sans-serif;pointer-events:none"
  root.appendChild(chrome)
  const dock = document.createElement("div")
  dock.style.cssText = "display:flex;flex-direction:column;align-items:flex-end;gap:8px;font-family:system-ui,sans-serif;pointer-events:none"
  chrome.appendChild(dock)

  // Report launcher is separate from the SimsLive dock. When the live Sims dock appears,
  // this host lifts itself above it so the two bottom-right controls do not overlap.
  const reportDock = document.createElement("div")
  reportDock.style.cssText = "display:flex;align-items:flex-end;gap:10px;font-family:system-ui,sans-serif;pointer-events:none"
  chrome.appendChild(reportDock)

  const setLiveDockActive = (active: boolean) => {
    host.style.bottom = active ? "86px" : "18px"
  }
  const onLiveDock = (event: Event) => {
    setLiveDockActive(Boolean((event as CustomEvent<{ active?: boolean }>).detail?.active))
  }
  document.addEventListener("klavity:sims-live", onLiveDock)

  // Announce widget presence so the extension can yield (Task 3 handshake).
  document.dispatchEvent(new CustomEvent("klavity:widget-ready"))

  // Session replay is NOT recorded by the widget (QA request): no rrweb download, no rolling buffer, nothing replay-related
  // in the ticket request. Screenshots, file attachments and user-triggered "Record me" videos are unaffected.

  const firstParty = isFirstParty(location.origin, cfg.backendUrl)

  // ONE unified fetch: the project config endpoint returns BOTH the appearance theme (modalConfig,
  // → buildModal 3rd arg) AND the lead-gen widget settings (widget: {mode, ctaUrl}, → success copy).
  let modalConfig: any = {}
  // JTBD 1.7: the default report gate is 'anonymous' — no email wall before value is delivered. The
  // email ask moves to the post-submit success card. Projects that explicitly chose 'email'/'login'
  // still get that behavior via the config fetch below.
  let widget: { mode: string; ctaUrl: string; reportGate: string } = { mode: "support", ctaUrl: "https://klavity.in/onboarding", reportGate: "anonymous" }
  // Public Turnstile site key (from the config fetch). When set, the composer renders a Turnstile
  // challenge on the anonymous submit path so dropping the email gate doesn't open a spam hole.
  let turnstileSiteKey = ""
  // Does this server record submission keys (so a re-sent report returns the same ticket)? Learned from the config fetch below. Automatic
  // retries are enabled ONLY when it says yes; an older server (or a failed config fetch) leaves this false → one attempt, manual Retry.
  let serverIdempotent = false
  // Launcher display settings (from modalConfig).
  // Default is the softer icon-only launcher: a muted-indigo lightbulb, no text label. It reads as
  // "share feedback / an idea" rather than the louder "Report a bug" pill. Admins can still switch to
  // the full pill, hide it, pick their own label/color, or swap the glyph back to 'bug' via config.
  let launcherMode: 'hidden' | 'icon' | 'full' | 'custom' = 'icon'
  let launcherText = 'Report a bug'
  let launcherIconColor = '#6366f1'
  let launcherIcon: 'lightbulb' | 'bug' = 'lightbulb'
  // Right-click (context-menu) takeover mode (from modalConfig). Default 'full' preserves the
  // current behavior for existing projects. 'reportOnly' hides Sims actions from everyone; 'off'
  // leaves the native context menu untouched (no takeover at all).
  let rightClickMode: 'full' | 'reportOnly' | 'off' = 'full'
  // PX4 #411/#425: enhanced-composer opts (per-project, from modalConfig.composer). All default OFF, so a
  // project that hasn't opted in renders the classic Bug/Feature composer with no Title field / file uploads.
  let composerShowTitle = false
  // video-upload: file attachments (incl. video) are DEFAULT-ON for every project now (opt-out, not opt-in).
  // A project turns it off only by explicitly setting composer.fileAttach:false / allowFileAttachments:false.
  // No config / a failed config fetch → the "Attach file" button shows.
  let composerFileAttach = true
  // KLAVITYKLA-438 "Record me": DEFAULT-ON for every project (opt-out, not opt-in). Only takes effect where
  // the browser can screen-record (getDisplayMedia + MediaRecorder) — hidden on iOS Safari, matching the
  // Sharp-capture support envelope. A project turns it OFF only by explicitly setting composer.record:false
  // (or allowRecording:false). No config / a failed config fetch → the button shows (when supported).
  // The recorder window (record-bridge) is opt-in per embed (data-record-mode="window", e.g. PX4); every other
  // project keeps the original in-page recorder and its support check, unchanged.
  const useRecorderWindow = cfg.recordMode === "window"
  const recordCapable = () => recordingSupported() || (useRecorderWindow && recorderWindowAvailable())
  let composerRecord = (() => { try { return resolveComposerRecord(null, recordCapable()) } catch { return false } })()
  let composerIssueTypes: Array<{ value: 'bug' | 'feature' | 'task' | 'query'; label: string; mappingLabel?: string }> | undefined
  // Report-clarity helper (per-project, DEFAULT on). Only OFF when the server explicitly returns
  // reportClarity:false. Server + widget ship together (orchestrator), so the field is always present.
  let reportClarity = true
  // KLAVITYKLA-506: the config fetch is NON-BLOCKING and short-timeout. It carries ONLY optional theming +
  // composer opts — the launcher button + right-click handler are created/armed synchronously below (they
  // don't need config). On a slow/flaky config the launcher was previously missing for up to 15s. When the
  // config resolves we patch the launcher* vars + composer settings and REPAINT the launcher (idempotent).
  const CONFIG_FETCH_TIMEOUT_MS = 4_000
  const configReady = (async () => {
   try {
    const r = await fetchWithTimeout(cfg.backendUrl + "/api/projects/" + encodeURIComponent(cfg.projectId) + "/config", {}, CONFIG_FETCH_TIMEOUT_MS)
    if (r.ok) {
      const j = await r.json()
      modalConfig = j.modalConfig || {}
      // Attribution: thread the project id + surface so the modal's "Powered by Klavity" badge carries
      // UTM params (utm_source=host, utm_medium=widget, utm_content=<projectId>) → traceable clicks.
      if (modalConfig && typeof modalConfig === "object") {
        ;(modalConfig as any).projectId = cfg.projectId
        ;(modalConfig as any).attributionMedium = "widget"
      }
      // Report-clarity toggle rides top-level (sibling of modalConfig). Default ON: only an explicit false
      // disables it. Merge into modalConfig so it threads through resolveModalConfig → buildModal (cfg.reportClarity).
      reportClarity = j.reportClarity !== false
      if (modalConfig && typeof modalConfig === "object") modalConfig.reportClarity = reportClarity
      // KLAVITYKLA-497: pre-submit nudge toggle (sibling of reportClarity, DEFAULT shown). The server/admin
      // toggle is a later pass; until then honor an explicit false wherever it may ride (top-level or in
      // modalConfig). Only false suppresses it — absent/true → the composer shows the non-blocking warning.
      const nudgeFalse = j.preSubmitNudge === false || (modalConfig && (modalConfig as any).preSubmitNudge === false)
      if (modalConfig && typeof modalConfig === "object") (modalConfig as any).preSubmitNudge = nudgeFalse ? false : true
      // KLA submit-target: thread the project's display name into the "Your team" sub-label of the
      // "Where should this go?" control. The toggle itself is DEFAULT ON (cfg.submitTargetToggle !== false);
      // a project opts out by setting submitTargetToggle:false in its stored modal config (passed verbatim).
      if (modalConfig && typeof modalConfig === "object" && typeof j.projectName === "string" && j.projectName.trim()) {
        (modalConfig as any).projectDisplayName = j.projectName.trim().slice(0, 60)
      }
      if (j.widget) widget = { mode: j.widget.mode || "support", ctaUrl: j.widget.ctaUrl || widget.ctaUrl, reportGate: j.widget.reportGate || "anonymous" }
      if (typeof j.turnstileSiteKey === "string") turnstileSiteKey = j.turnstileSiteKey
      serverIdempotent = serverSupportsIdempotency(j)
      // Pull launcher display overrides out of modalConfig
      if (modalConfig.launcherMode && ['hidden', 'icon', 'full', 'custom'].includes(modalConfig.launcherMode)) {
        launcherMode = modalConfig.launcherMode
      }
      if (typeof modalConfig.launcherText === 'string' && modalConfig.launcherText.trim()) {
        launcherText = modalConfig.launcherText.trim().slice(0, 60)
      }
      if (typeof modalConfig.launcherIconColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(modalConfig.launcherIconColor)) {
        launcherIconColor = modalConfig.launcherIconColor
      }
      if (modalConfig.launcherIcon === 'lightbulb' || modalConfig.launcherIcon === 'bug') {
        launcherIcon = modalConfig.launcherIcon
      }
      if (modalConfig.rightClickMode && ['full', 'reportOnly', 'off'].includes(modalConfig.rightClickMode)) {
        rightClickMode = modalConfig.rightClickMode
      }
      // PX4 #411/#425: per-project enhanced-composer settings. Validated + clamped so a malformed config can
      // never break the composer; unknown issue-type values are dropped and an empty list falls back to the
      // classic Bug/Feature toggle.
      const composer = (modalConfig && typeof modalConfig.composer === 'object' && modalConfig.composer) || null
      if (composer) {
        composerShowTitle = composer.title === true || composer.showTitleField === true
        // DEFAULT-ON (opt-out): only an EXPLICIT false disables the "Attach file" affordance.
        composerFileAttach = !(composer.fileAttach === false || composer.allowFileAttachments === false)
        // "Record me" (KLAVITYKLA-438): DEFAULT-ON — only an EXPLICIT record:false / allowRecording:false
        // turns it off. Still gated on browser screen-capture support (recordingSupported()).
        composerRecord = resolveComposerRecord(composer, recordCapable())
        if (Array.isArray(composer.issueTypes) && composer.issueTypes.length) {
          const cleaned = composer.issueTypes
            .filter((t: any) => t && typeof t.value === 'string' && ['bug', 'feature', 'task', 'query'].includes(t.value))
            .map((t: any) => ({ value: t.value, label: String(t.label || t.value).slice(0, 24), mappingLabel: t.mappingLabel ? String(t.mappingLabel).slice(0, 32) : undefined }))
          if (cleaned.length) composerIssueTypes = cleaned
        }
      }
      // Passive client-error auto-ticketing (BugHerd sub-project A): only mount the error reporter
      // when the project has explicitly opted in via config. Never throws — a failed/absent config
      // response simply leaves auto-capture off (see catch below).
      if (j.widget && j.widget.autoCaptureErrors === true) {
        installErrorReporter({
          backendUrl: cfg.backendUrl,
          projectId: cfg.projectId,
          enabled: true,
          buffers: _buffers,
          contextSnapshot: () => buildCaptureContext(_buffers, { identity: _identity, metadata: _metadata }),
        })
      }
    }
   } catch { /* default theme + support mode + email gate */ }
   // KLAVITYKLA-506: repaint the launcher now that any theming overrides (mode/text/color/icon) are patched.
   // paintLauncher() is idempotent + hoisted (defined below); the launcher was already appended synchronously
   // with defaults, so this just refreshes its look. Guarded so a degraded env can't break the widget.
   try { paintLauncher() } catch { /* launcher not built (non-DOM env) — non-fatal */ }
  })()
  void configReady

  // ── Heartbeat (TASK #5): tell the backend this widget is live on this page so the dashboard can show
  // "Widget: active — last seen … on <host>". Fire-and-forget, non-blocking, and never throws — a failed
  // ping must never affect the page. keepalive lets it complete even if the user navigates immediately. ──
  try {
    fetch(cfg.backendUrl + "/api/widget/ping", {
      method: "POST",
      headers: { "content-type": "application/json" },
      keepalive: true,
      // Source site: the page this widget is embedded on (+ where the visitor came from). The server
      // derives the trusted host from Origin/Referer; url/referrer are extra attribution signals.
      body: JSON.stringify({ project_id: cfg.projectId, host: location.host, url: location.href, referrer: document.referrer || "" }),
    }).catch(() => {})
  } catch { /* best-effort */ }

  async function postLead(feedbackId: string, email: string) {
    // JTBD 1.13 — lead capture must NOT fail silently. fetch() only rejects on a network error; a 4xx/5xx
    // (validation reject, missing row, project mode off, server error) resolves normally. If we didn't
    // inspect res.ok the modal would confirm "we'll be in touch" while the lead was actually dropped. So
    // we throw on any non-2xx: the success card catches it and shows a real error + retry (see modal.ts
    // renderSuccess.submitLead). The visitor's email is durably persisted server-side BEFORE this returns.
    const res = await fetch(cfg.backendUrl + "/api/widget/lead", {
      method: "POST", headers: { "content-type": "application/json" },
      // Carry the source site so a lead alert says where the lead came from (fallback to the feedback
      // row's captured values server-side).
      body: JSON.stringify({ project_id: cfg.projectId, feedback_id: feedbackId, email, source_url: location.href, source_host: location.host, referrer: document.referrer || "" }),
    })
    if (!res.ok) {
      // Surface a concise reason for the console/telemetry without leaking server internals to the UI.
      const detail = await res.text().catch(() => "")
      throw new Error(`lead capture failed (${res.status})${detail ? ": " + detail.slice(0, 200) : ""}`)
    }
  }

  // ── Sim-deploy state + issue counter (declared before any code that references them) ──
  // Re-entrancy guard: double-clicking the launcher / a menu card must not stack two composers. We keep a
  // reference to the open one and treat it as "open" only while its shadow host is still in the DOM (the
  // modal removes its host on close), so a normal re-open after closing still works.
  let composer: ModalController | null = null

  // ── KLA-412 multi-page evidence session ─────────────────────────────────────────────────────────
  // A bug report that survives page navigation: shots persist in IndexedDB keyed by (projectId, origin).
  // The widget shows a minimized DOCK when a session is active so the user can keep capturing across
  // pages, then files ONE report (with a "Pages captured" trail) from the whole session on submit.
  const evOrigin = location.origin
  let evSession: EvidenceSession | null = null
  let evMinimizing = false // set while we deliberately close the composer to minimize (vs a plain X-close)
  // Serialize session writes so concurrent adds/removes can't lose an update (read-modify-write races).
  let evWriteChain: Promise<unknown> = Promise.resolve()
  // KD-1004: sessions whose report was already filed, and whether the current composer's report was. A late
  // write (debounced typing, a page-unload flush) for a filed report must not re-create the saved draft —
  // that resurrected a "Bug report in progress" dock after a refresh even though the ticket was created.
  const filedSessionIds = new Set<string>()
  let composerFiled = false
  function queueEvWrite<T>(fn: () => Promise<T>): Promise<T> {
    const run = evWriteChain.then(fn, fn)
    evWriteChain = run.catch(() => undefined)
    return run
  }
  // Persist one composer-captured shot (data URL) to the active session, tagged with the CURRENT page.
  async function persistEvShot(sessionId: string, dataUrl: string, numberMask?: unknown): Promise<void> {
    try {
      const blob = dataUrlToBlob(dataUrl)
      const dims = await measureImage(dataUrl)
      const shot: EvidenceShot = {
        id: makeShotId(), pageUrl: location.href, pagePath: location.pathname, label: "",
        blob, bytes: blob.size, w: dims.w, h: dims.h, ts: Date.now(),
        dataUrl,
        // KD-3088: keep where the numbers were so Mask numbers can mask this shot after Minimize → Resume.
        ...(numberMask ? { numberMask } : {}),
      }
      const res = await addShot(sessionId, shot)
      evSession = res.session
      if (!res.ok) {
        evBanner(res.reason === "max-bytes"
          ? "Max evidence size reached — submit or remove a shot to add more."
          : `Max evidence reached (${MAX_SHOTS} shots) — submit or remove a shot to add more.`)
      }
      updateEvDock()
    } catch { /* best-effort: a failed persist must never break capture */ }
  }
  // KD-166: persist the reporter's typed description to the active session, mirroring persistEvShot — a
  // real page navigation (e.g. leaving the SPA entirely for a legacy full-reload page) already recovers
  // the screenshot via this same session; without this, the typed text was silently lost even though the
  // shot survived. queueEvWrite serializes it against shot writes so a fast typist + a fast shot can't race.
  async function persistEvDesc(sessionId: string, text: string): Promise<void> {
    if (filedSessionIds.has(sessionId)) return
    try {
      saveDraft(cfg.projectId, evOrigin, { desc: text })
      const updated = await updateEvidenceFields(sessionId, { desc: text })
      if (updated) evSession = updated
    } catch { /* best-effort: a failed persist must never break typing */ }
  }
  async function persistEvTitle(sessionId: string, text: string): Promise<void> {
    if (filedSessionIds.has(sessionId)) return
    try {
      saveDraft(cfg.projectId, evOrigin, { title: text })
      const updated = await updateEvidenceFields(sessionId, { title: text })
      if (updated) evSession = updated
    } catch { /* best-effort: a failed persist must never break typing */ }
  }
  // Remove the session shot at a composer strip index (indices stay aligned with seed+append order).
  function removeEvShotAt(index: number): void {
    // KLA-772: the modal shifts its per-image overlay map down on a mid-strip delete; snapshot the composer's
    // (already-shifted) overlays synchronously so we can re-align the session's stored annotations after the
    // removal, keeping shot ↔ overlay in lock-step (no misaligned or orphaned overlays after a restore).
    let byIndex: Record<number, unknown> = {}
    try { byIndex = composer?.getAnnotations?.() ?? {} } catch { byIndex = {} }
    void queueEvWrite(async () => {
      const latest = await getActiveSession(cfg.projectId, evOrigin)
      if (!latest) return
      const target = latest.shots[index]
      if (!target) return
      evSession = await removeShot(latest.id, target.id)
      if (evSession) await persistAllAnnotations(evSession.id, byIndex)
      updateEvDock()
    })
  }
  // KLA-772: persist the drawn overlays for EVERY shot into the session in one pass (composer strip order ==
  // session shot order). Called on minimize (and after a shot removal re-aligns the strip) so annotations
  // survive teardown + navigation. Reads a JSON-safe snapshot from the modal; each index writes/clears its
  // shot's `annotations`. Serialized via queueEvWrite by callers to avoid a lost-update race.
  async function persistAllAnnotations(sessionId: string, byIndex: Record<number, unknown>): Promise<void> {
    try {
      const latest = await getActiveSession(cfg.projectId, evOrigin)
      if (!latest) return
      for (let i = 0; i < latest.shots.length; i++) {
        // Undefined => this shot has no overlay; pass null so a previously-saved overlay is cleared on undo.
        const ann = Object.prototype.hasOwnProperty.call(byIndex, i) ? byIndex[i] : null
        evSession = await updateShotAnnotations(sessionId, i, ann) ?? evSession
      }
    } catch { /* best-effort: a failed annotation persist must never break minimize/navigation */ }
  }
  // KLA-772: snapshot the open composer's overlays and persist them (used on minimize + post-removal re-align).
  function persistComposerAnnotations(sessionId: string): void {
    let byIndex: Record<number, unknown> = {}
    try { byIndex = composer?.getAnnotations?.() ?? {} } catch { byIndex = {} }
    void queueEvWrite(() => persistAllAnnotations(sessionId, byIndex))
  }

  // ── Minimized dock (the mockup's dark pill) ──
  let evDockEl: HTMLDivElement | null = null
  let evDockCount: HTMLElement | null = null
  function ensureEvDockStyle() {
    if (root.getElementById("klavity-evdock-anim")) return
    const s = document.createElement("style")
    s.id = "klavity-evdock-anim"
    s.textContent =
      "@keyframes kl-evpop{from{transform:scale(.9);opacity:0}to{transform:none;opacity:1}}" +
      "@keyframes kl-evpulse{0%{box-shadow:0 0 0 0 rgba(15,157,107,.5)}70%{box-shadow:0 0 0 8px rgba(15,157,107,0)}100%{box-shadow:0 0 0 0 rgba(15,157,107,0)}}" +
      ".kl-evdock{display:flex;align-items:center;gap:12px;background:#19140f;color:#f5f3ee;border-radius:999px;padding:9px 10px 9px 16px;box-shadow:0 24px 60px -12px rgba(25,20,15,.35);pointer-events:auto;font-family:system-ui,-apple-system,sans-serif;animation:kl-evpop .2s ease}" +
      ".kl-evpulse{width:9px;height:9px;border-radius:50%;background:#0f9d6b;animation:kl-evpulse 1.6s infinite;flex:none}" +
      ".kl-evlab{font-size:13px;line-height:1.25}.kl-evlab b{font-weight:600}.kl-evlab small{display:block;font:10px ui-monospace,monospace;color:#b3a896}" +
      ".kl-evbtn{border:none;border-radius:999px;padding:7px 13px;font:600 12.5px system-ui,sans-serif;cursor:pointer;transition:transform .14s ease,filter .14s ease,background .14s ease}" +
      ".kl-evbtn:hover{transform:translateY(-1px)}.kl-evbtn:active{transform:scale(.97)}" +
      ".kl-evbtn.cap{background:rgba(255,255,255,.12);color:#fff}.kl-evbtn.cap:hover{background:rgba(255,255,255,.2)}" +
      ".kl-evbtn.res{background:#6366f1;color:#fff}.kl-evbtn.res:hover{filter:brightness(1.1)}" +
      ".kl-evx{border:none;background:transparent;color:#b3a896;cursor:pointer;font-size:16px;line-height:1;padding:4px 6px;border-radius:8px}.kl-evx:hover{color:#fff;background:rgba(255,255,255,.12)}" +
      "@media (prefers-reduced-motion:reduce){.kl-evdock,.kl-evpulse{animation:none}.kl-evbtn{transition:none}}"
    root.appendChild(s)
  }
  function hasEvSessionContent(session: EvidenceSession | null): boolean {
    if (!session) return false
    return session.shots.length > 0 || (session.recordings?.length ?? 0) > 0 || (session.files?.length ?? 0) > 0 || (session.walk?.issues.length ?? 0) > 0 || session.desc.trim().length > 0 || session.title.trim().length > 0
  }
  // ── Attached files across Minimize → Resume ──
  // The composer's attached Files can't all go into IndexedDB (a multi-GB video would blow the quota), so the
  // bytes stay in page memory and the session stores metadata — plus the bytes for small data-URL files, which
  // therefore also survive a reload/navigation. A big file the page lost is reported on Resume, never dropped silently.
  const EV_FILE_STORE_MAX_CHARS = 12 * 1024 * 1024 // ≈ an 8 MB file as a data URL
  const evFileIds = new WeakMap<object, string>()
  const evFilesMem = new Map<string, any>()
  function evFileId(f: object): string {
    let id = evFileIds.get(f)
    if (!id) { id = "f_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); evFileIds.set(f, id) }
    return id
  }
  function evPersistFiles(sessionId: string, files: Array<{ name: string; type: string; size: number; dataUrl: string; blob?: Blob }>) {
    const keep = new Set<string>()
    const rows = files.map((f) => {
      const id = evFileId(f); keep.add(id); evFilesMem.set(id, f)
      const dataUrl = f.dataUrl && f.dataUrl.length <= EV_FILE_STORE_MAX_CHARS ? f.dataUrl : ""
      // Attached videos are kept as a Blob (never base64'd) → persist the Blob itself (IndexedDB stores it natively),
      // so the video survives minimize + a navigation/reload instead of being dropped.
      return { id, name: f.name, type: f.type, size: f.size, dataUrl, ...(!dataUrl && f.blob ? { blob: f.blob } : {}) }
    })
    for (const id of [...evFilesMem.keys()]) if (!keep.has(id)) evFilesMem.delete(id)
    void queueEvWrite(async () => { evSession = await setEvidenceFiles(sessionId, rows) ?? evSession; updateEvDock() })
  }
  function evRestoreFiles(session: EvidenceSession): any[] {
    const out: any[] = []
    const lost: string[] = []
    for (const row of session.files ?? []) {
      const mem = evFilesMem.get(row.id)
      if (mem) { out.push(mem); continue }
      if (row.dataUrl || row.blob) {
        const f: any = { name: row.name, type: row.type, size: row.size, dataUrl: row.dataUrl || "" }
        if (!row.dataUrl && row.blob) f.blob = row.blob   // a stored video: the composer previews + uploads the Blob
        evFileIds.set(f, row.id); evFilesMem.set(row.id, f); out.push(f)
        continue
      }
      lost.push(row.name)
    }
    if (lost.length) {
      try { evBanner(`${lost.join(", ")} couldn't be kept after the page reloaded — please attach ${lost.length === 1 ? "it" : "them"} again.`) } catch { /* best-effort */ }
      evPersistFiles(session.id, out)
    }
    return out
  }
  function evCountText(): string {
    const n = evSession ? evSession.shots.length : 0
    const m = evSession ? pageCount(evSession) : 0
    // KD-1074: a recording-only report (e.g. a walkthrough, whose default snap is dropped) still says what's saved.
    const r = evSession?.recordings?.length ?? 0
    if (n === 0 && r > 0) return `${r} recording${r === 1 ? "" : "s"} - not lost`
    const f = evSession?.files?.length ?? 0
    if (n === 0 && f > 0) return `${f} file${f === 1 ? "" : "s"} - not lost`
    const w = evSession?.walk?.issues.length ?? 0
    if (w > 0) return `${w} issue${w === 1 ? "" : "s"} marked - not lost`
    if (n === 0) return "Bug report in progress - not lost"
    return `${n} shot${n === 1 ? "" : "s"} - ${m} page${m === 1 ? "" : "s"} - not lost`
  }
  function updateEvDock() {
    if (evDockCount) evDockCount.textContent = evCountText()
  }
  function evBanner(text: string) {
    // Reuse the widget's banner surface (declared later in mount); fall back to console if not ready.
    try { (banner as (t: string) => void)(text) } catch { try { console.warn("[Klavity] " + text) } catch {} }
  }
  function showEvDock() {
    if (!evSession || !hasEvSessionContent(evSession)) return
    ensureEvDockStyle()
    reportDock.style.display = "none" // hide the launcher while the report-in-progress dock is up
    if (!evDockEl) {
      const d = document.createElement("div")
      d.className = "kl-evdock"
      const pulse = document.createElement("span"); pulse.className = "kl-evpulse"
      const lab = document.createElement("div"); lab.className = "kl-evlab"
      const labTitle = document.createElement("b"); labTitle.textContent = "Bug report in progress"
      const labSub = document.createElement("small"); labSub.textContent = evCountText()
      evDockCount = labSub
      lab.append(labTitle, labSub)
      const capBtn = document.createElement("button"); capBtn.className = "kl-evbtn cap"; capBtn.type = "button"; capBtn.textContent = "+ Capture here"
      // KLAVITYKLA-498: "+ Capture here" and the X are distinct actions — stop the click from bubbling to the
      // dock-body resume handler below so they don't ALSO reopen the composer.
      capBtn.addEventListener("click", (e) => { e.stopPropagation(); void captureHereFromDock(capBtn) })
      const resBtn = document.createElement("button"); resBtn.className = "kl-evbtn res"; resBtn.type = "button"; resBtn.textContent = "Resume"
      resBtn.addEventListener("click", (e) => { e.stopPropagation(); void resumeEvidence() })
      const xBtn = document.createElement("button"); xBtn.className = "kl-evx"; xBtn.type = "button"; xBtn.title = "Discard this report"; xBtn.setAttribute("aria-label", "Discard"); xBtn.textContent = "x"
      xBtn.addEventListener("click", (e) => { e.stopPropagation(); void discardEvidence() })
      // KLAVITYKLA-498: the whole dock body (pulse + "Bug report in progress" label) is clickable — clicking
      // anywhere that isn't one of the explicit buttons above resumes/reopens the composer. Give the body the
      // affordances of a button (cursor + role/label + keyboard activation) so it's obviously interactive.
      d.style.cursor = "pointer"
      d.setAttribute("role", "button")
      d.setAttribute("tabindex", "0")
      d.setAttribute("aria-label", "Resume bug report")
      d.addEventListener("click", () => void resumeEvidence())
      d.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); void resumeEvidence() }
      })
      d.append(pulse, lab, capBtn, resBtn, xBtn)
      evDockEl = d
      reportDock.parentElement?.appendChild(d) // sits in the chrome column next to the launcher slot
    }
    evDockEl.style.display = "flex"
    updateEvDock()
  }
  function hideEvDock() {
    if (evDockEl) evDockEl.style.display = "none"
    paintLauncher() // restore the normal launcher (respects hidden/icon/full modes)
  }
  async function captureHereFromDock(btn: HTMLButtonElement) {
    if (!evSession) return
    const prev = btn.textContent
    btn.disabled = true
    try {
      // KLAVITYKLA-473: persist the DOM render as-is — NO auto getDisplayMedia (that popped a surprise
      // screen-share prompt from a plain dock capture). A blank/partial shot is still persisted; the user
      // steers to the sharp Screen capture themselves when they resume the composer.
      const { dataUrl } = await safeToPngWithQuality(document.body, { filter: notKlavityChrome })
      await queueEvWrite(() => persistEvShot(evSession!.id, dataUrl))
      btn.textContent = "Captured"
      setTimeout(() => { btn.textContent = prev; btn.disabled = false }, 900)
    } catch {
      btn.textContent = prev; btn.disabled = false
    }
  }
  async function resumeEvidence() {
    // Refresh from storage (another tab/page may have added shots) then open the composer seeded.
    try {
      const draft = loadDraft(cfg.projectId, evOrigin)
      evSession = await getActiveSession(cfg.projectId, evOrigin)
      if (evSession && draft) {
        if (draft.desc !== undefined && (!evSession.desc || (draft.updatedAt ?? 0) >= (evSession.updatedAt ?? 0))) {
          evSession.desc = draft.desc
        }
        if (draft.title !== undefined && (!evSession.title || (draft.updatedAt ?? 0) >= (evSession.updatedAt ?? 0))) {
          evSession.title = draft.title
        }
      }
    } catch { /* keep in-memory copy */ }
    if (!evSession) { hideEvDock(); return }
    if (evDockEl) evDockEl.style.display = "none"
    // KD-166: restore the typed description alongside the recovered screenshot(s) — previously only the
    // shots came back; the text was silently dropped even though it was the thing most recently persisted.
    openReport("bug", {
      evidence: { session: evSession },
      initialDescription: evSession.desc,
      initialTitle: evSession.title,
    })
  }
  async function discardEvidence() {
    const s = evSession
    evSession = null
    evFilesMem.clear()
    clearDraft(cfg.projectId, evOrigin)
    hideEvDock()
    if (s) { try { await clearEvidenceSession(s.id) } catch { /* best-effort */ } }
  }
  // Minimize the open composer to the dock WITHOUT losing evidence (called from the composer's onMinimize).
  function minimizeToDock() {
    evMinimizing = true
    if (evSession) {
      evSession.isOpen = false
      saveDraft(cfg.projectId, evOrigin, { isOpen: false })
      void queueEvWrite(() => updateEvidenceFields(evSession!.id, { isOpen: false }))
      persistComposerAnnotations(evSession.id)
    }
    void queueEvWrite(async () => {
      try { evSession = await getActiveSession(cfg.projectId, evOrigin) } catch { /* keep copy */ }
      showEvDock()
    })
    try { composer?.close() } catch { /* the modal removes its own host */ }
  }
  // Start (or continue) an evidence session, then open the composer in session mode. Falls back to a
  // plain single-page report if IndexedDB is unavailable, so nothing breaks where storage is blocked.
  async function startBugReport(opts?: { initialShot?: string; initialShotQuality?: "rendered" | "wireframe" | "real-pixel"; initialShotSuggestSharp?: boolean; initialDescription?: string; initialTitle?: string; initialShotCapture?: ShotCapture }) {
    let session: EvidenceSession | null = null
    try {
      session = await startOrContinue(cfg.projectId, evOrigin)
      const draft = loadDraft(cfg.projectId, evOrigin)
      if (draft && session) {
        if (draft.desc && !session.desc) session.desc = draft.desc
        if (draft.title && !session.title) session.title = draft.title
      }
    } catch { session = null }
    if (session) evSession = session
    // #637: an EXPLICIT Report re-trigger on an IN-PROGRESS draft must CAPTURE A NEW screenshot and APPEND it
    // at the END of the evidence strip — not silently reopen the same draft with no fresh snap (the standup
    // complaint). A draft is "in progress" when EITHER the composer is already open OR an evidence session
    // already holds shots or text. We only do this for a plain Report click (no caller-supplied initialShot — a
    // right-click region drag brings its own capture and owns its append). The FIRST open (brand-new, empty
    // session, composer closed) still single-captures via autoCaptureOnOpen, so we never double-capture on the
    // initial open — only this re-trigger adds an extra shot.
    const composerHost = composer?.shadowRoot.host as HTMLElement | null
    const composerLive = !!(composer && composerHost?.isConnected)
    const hasDraft = composerLive || !!(session && hasEvSessionContent(session))
    if (hasDraft && !opts?.initialShot) {
      let fresh: { dataUrl: string; quality: "rendered" | "wireframe"; suggestSharp: boolean } | null = null
      try { fresh = withSharpSuggestion(await safeToPngWithQuality(document.body, { filter: notKlavityChrome })) } catch { fresh = null }
      if (fresh && fresh.dataUrl) {
        if (composerLive && composer) {
          // Composer already open → append straight into it: becomes the active hero at the end of the strip
          // and persists to the session via onShotAdded, without disturbing the typed description/other shots.
          composer.addCapturedShot(fresh.dataUrl, fresh.quality, { pageUrl: location.href, pagePath: location.pathname }, fresh.suggestSharp)
          return
        }
        // Composer closed/minimized → reopen seeded with the existing shots, and this fresh capture appended last.
        // KD-166: an explicit caller-supplied initialDescription (e.g. the Sim-observation prefill) always
        // wins; otherwise restore whatever was last persisted to the session.
        openReport("bug", {
          ...opts,
          initialShot: fresh.dataUrl,
          initialShotQuality: fresh.quality,
          initialShotSuggestSharp: fresh.suggestSharp,
          evidence: session ? { session } : undefined,
          initialDescription: opts?.initialDescription ?? session?.desc,
          initialTitle: opts?.initialTitle ?? session?.title,
        })
        return
      }
    }
    openReport("bug", session ? {
      ...opts,
      evidence: { session },
      initialDescription: opts?.initialDescription ?? session.desc,
      initialTitle: opts?.initialTitle ?? session.title,
    } : opts)
  }

  // Track deployed Sims so the context menu can show their icons without a fetch.
  let _deployedSims: Array<{ id: string; name: string; initials?: string; accent?: string }> = []
  // Cumulative count of observations returned by boot + watch-engine reviews.
  let _issueCount = 0
  let _issueBadge: HTMLElement | null = null
  function updateIssueCounter() {
    if (!_issueBadge) return
    _issueBadge.textContent = String(_issueCount)
    _issueBadge.style.display = _issueCount > 0 ? "flex" : "none"
  }

  // Render launcher based on launcherMode setting.
  // 'hidden': no visible launcher (right-click still works); 'icon': bug icon only, no label;
  // 'full': icon + "Report a bug" (default); 'custom': icon + admin-defined text.
  const reportBtn = document.createElement("button")
  // A2 hardening: explicit type="button" so a host-page <form> wrapping our host can never treat this as a
  // submit and navigate away when the launcher is clicked.
  reportBtn.type = "button"
  reportBtn.className = "kl-launcher-btn"
  reportBtn.title = "Klavity is active on this page — right-click anywhere or click here to report (Alt+Shift+K snaps the screen as it is, open menus and tooltips included)"
  // ── Active/monitoring indicator: a small green status light INSIDE the pill (like a chat "online"
  // dot), immediately left of the bug icon. It deliberately does NOT sit in the top-right corner and
  // does NOT pulse forever — that reads as an unread-notification badge and competed with the real
  // red issue count (.kl-issue-badge), which owns the corner slot. It settles once on load instead.
  if (!root.getElementById("klavity-launcher-anim")) {
    const a = document.createElement("style"); a.id = "klavity-launcher-anim"
    a.textContent =
      "@keyframes kl-active-settle{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}" +
      ".kl-active-dot{flex:0 0 auto;width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 2px rgba(34,197,94,.28);animation:kl-active-settle .45s cubic-bezier(0.2, 0.7, 0.2, 1) 1;}" +
      ".kl-issue-badge{position:absolute;top:-7px;left:-7px;min-width:17px;height:17px;border-radius:9px;background:#ef4444;color:#fff;font-size:9.5px;font-weight:700;padding:0 4px;display:none;align-items:center;justify-content:center;border:2px solid #fff;font-family:system-ui,sans-serif;line-height:1;}" +
      ".kl-launcher-btn{transition:transform 0.15s cubic-bezier(0.2, 0.7, 0.2, 1), background 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;will-change:transform;}" +
      ".kl-launcher-btn:hover{transform:translateY(-1px) scale(1.02);filter:brightness(1.04);box-shadow:0 8px 20px rgba(79,70,229,.26);}" +
      ".kl-launcher-btn:active{transform:scale(0.97);transition-duration:0.08s;}" +
      "@media (prefers-reduced-motion: reduce){.kl-active-dot{animation:none}.kl-launcher-btn{transition:none!important;transform:none!important;}}"
    root.appendChild(a)
  }
  // Both indicators are children of the launcher button. The red issue badge is absolutely
  // positioned in the corner; the green active dot rides inline in the pill's flex flow.
  // paintLauncher() overwrites reportBtn.innerHTML, so we keep these as JS-owned nodes and
  // re-attach them after every repaint (see paintLauncher()).
  const activeDot = document.createElement("span")
  activeDot.className = "kl-active-dot"
  activeDot.setAttribute("aria-hidden", "true")
  const issueBadge = document.createElement("span")
  issueBadge.className = "kl-issue-badge"
  issueBadge.setAttribute("aria-hidden", "true")
  _issueBadge = issueBadge

  // Mobile watcher: on narrow/phone viewports, 'full' and 'custom' launchers collapse to icon-only
  // (same 44×44 bug circle as 'icon' mode) while desktop keeps the full label. Live/responsive via
  // matchMedia + a 'change' listener so rotation/resize re-renders. Guard matchMedia for non-DOM envs.
  const mq: MediaQueryList = window.matchMedia
    ? window.matchMedia('(max-width: 480px)')
    : ({ matches: false, addEventListener() {}, removeEventListener() {} } as any)

  // Paint the launcher's look (innerHTML + inline styles) from the *effective* mode. Called once at
  // init and again on every matchMedia 'change'. Because innerHTML is overwritten each time, the
  // green active-dot and issue-badge nodes are re-appended afterwards so they survive the repaint.
  function paintLauncher() {
    if (launcherMode === 'hidden') { reportDock.style.display = "none"; return }
    const composerLive = !!(composer && (composer.shadowRoot.host as HTMLElement | null)?.isConnected)
    const dockLive = !!(evDockEl && evDockEl.style.display !== "none")
    if (evSession || composerLive || dockLive) {
      reportDock.style.display = "none"
    } else {
      reportDock.style.display = ""
    }
    // Effective mode: full/custom collapse to icon-only on mobile; icon stays icon.
    const collapse = (launcherMode === 'full' || launcherMode === 'custom') && mq.matches
    const effective = collapse ? 'icon' : launcherMode
    if (effective === 'icon') {
      reportBtn.innerHTML = icon(launcherIcon)
      reportBtn.style.cssText = `position:relative;border:0;border-radius:50%;padding:10px;background:${launcherIconColor};color:#fff;font-weight:600;font-size:13px;cursor:pointer;box-shadow:0 6px 16px rgba(79,70,229,.18);display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;pointer-events:auto`
    } else {
      const label = launcherMode === 'custom' ? launcherText : 'Report a bug'
      reportBtn.innerHTML = `${icon(launcherIcon)} ${label}`
      reportBtn.style.cssText = `position:relative;border:0;border-radius:999px;padding:10px 16px;background:${launcherIconColor};color:#fff;font-weight:600;font-size:13px;cursor:pointer;box-shadow:0 6px 16px rgba(79,70,229,.18);display:inline-flex;align-items:center;gap:7px;pointer-events:auto`
    }
    // Re-attach the JS-owned indicator nodes wiped by the innerHTML overwrite. The active dot goes
    // FIRST in the flow so it sits just left of the bug icon; in icon-only mode (44px circle) there
    // is no inline room for it, so it's omitted there — the button title still says Klavity is active.
    if (effective !== 'icon') reportBtn.insertBefore(activeDot, reportBtn.firstChild)
    reportBtn.appendChild(issueBadge)
  }
  paintLauncher()
  mq.addEventListener('change', paintLauncher)

  // ── First-run FAB intro (KLA): the launcher is an unlabelled lightbulb, so a first-time visitor can't tell
  // what it is. Show a ONE-TIME popover explaining it, anchored above the button. Stored in localStorage so it
  // appears once per browser and never nags again. Skipped on our own first-party pages (the widget is only
  // mounted there for dogfooding), when the launcher is hidden, or when storage already says it's seen.
  const INTRO_SEEN_KEY = "klavity_fab_intro_seen_v1"
  const introSeen = () => { try { return localStorage.getItem(INTRO_SEEN_KEY) === "1" } catch { return false } }
  const markIntroSeen = () => { try { localStorage.setItem(INTRO_SEEN_KEY, "1") } catch { /* private mode */ } }
  let introEl: HTMLElement | null = null
  function dismissIntro() {
    markIntroSeen()
    if (!introEl) return
    const el = introEl; introEl = null
    el.style.opacity = "0"; el.style.transform = "translateY(6px)"
    setTimeout(() => { try { el.remove() } catch { /* already gone */ } }, 200)
  }
  function showFabIntro() {
    if (firstParty || introSeen() || launcherMode === "hidden" || introEl) return
    const el = document.createElement("div")
    introEl = el
    el.setAttribute("role", "status")
    el.style.cssText = "position:absolute;right:0;bottom:56px;width:250px;max-width:calc(100vw - 36px);box-sizing:border-box;background:#fff;color:#1f2430;border:1px solid #e6e3f5;border-radius:14px;padding:13px 14px;box-shadow:0 18px 40px -12px rgba(40,30,80,.4);font-family:system-ui,-apple-system,sans-serif;pointer-events:auto;opacity:0;transform:translateY(6px);transition:opacity .22s ease,transform .22s cubic-bezier(.2,.7,.2,1)"
    const head = document.createElement("div")
    head.style.cssText = "display:flex;align-items:center;gap:8px;margin-bottom:6px"
    const chip = document.createElement("span")
    chip.textContent = "K"
    chip.style.cssText = "flex:0 0 auto;width:22px;height:22px;border-radius:6px;background:#6366f1;color:#fff;display:inline-grid;place-items:center;font-weight:800;font-size:12px"
    const h = document.createElement("b")
    h.textContent = "Klavity — your bug-reporting assistant"
    h.style.cssText = "font-size:13.5px;font-weight:800;letter-spacing:-.01em;line-height:1.25"
    head.append(chip, h)
    const p = document.createElement("div")
    p.textContent = "Spot something broken, or have an idea? Click here (or right-click anywhere) to snap a screenshot and send it over — so we can improve faster."
    p.style.cssText = "font-size:12.5px;line-height:1.5;color:#5b6270;margin-bottom:11px"
    const btn = document.createElement("button")
    btn.type = "button"
    btn.textContent = "Got it"
    btn.style.cssText = "display:block;margin-left:auto;border:0;border-radius:8px;padding:7px 14px;background:#6366f1;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer"
    btn.addEventListener("click", dismissIntro)
    const tail = document.createElement("span")
    tail.setAttribute("aria-hidden", "true")
    tail.style.cssText = "position:absolute;right:16px;bottom:-6px;width:12px;height:12px;background:#fff;border-right:1px solid #e6e3f5;border-bottom:1px solid #e6e3f5;transform:rotate(45deg)"
    el.append(head, p, btn, tail)
    // reportDock is position:static inside the fixed launcher host, so this absolute popover resolves to the
    // host box — sitting directly above the FAB, right-aligned to it. reportDock is pointer-events:none but the
    // popover re-enables its own so "Got it" stays clickable.
    reportDock.appendChild(el)
    requestAnimationFrame(() => { el.style.opacity = "1"; el.style.transform = "translateY(0)" })
    // Dismiss the moment the visitor actually opens the launcher, and auto-hide so it never lingers.
    reportBtn.addEventListener("click", dismissIntro, { once: true })
    setTimeout(() => dismissIntro(), 12000)
  }
  // Wait for the (non-blocking) config to settle so launcherMode is final before deciding to show it.
  try { Promise.resolve(configReady).then(() => setTimeout(() => { try { showFabIntro() } catch { /* non-fatal */ } }, 800)).catch(() => {}) } catch { /* non-fatal */ }

  function openReport(type: "bug" | "feature" = "bug", opts?: { initialShot?: string; initialShotQuality?: "rendered" | "wireframe" | "real-pixel"; initialShotSuggestSharp?: boolean; initialDescription?: string; initialTitle?: string; initialShotCapture?: ShotCapture; evidence?: { session: EvidenceSession }; initialRecordings?: ReportRecording[] }) {
    if (composer && (composer.shadowRoot.host as HTMLElement | null)?.isConnected) return
    composerFiled = false
    // KLA-412: the multi-page evidence session backing this composer (null for a normal single-page report).
    const ev = opts?.evidence?.session ?? null
    if (ev) {
      ev.isOpen = true
      saveDraft(cfg.projectId, evOrigin, { isOpen: true, desc: ev.desc, title: ev.title })
      void queueEvWrite(() => updateEvidenceFields(ev.id, { isOpen: true }))
    }
    // KD-1470: ONE seed list for the composer's recordings — the session's saved ones (KD-1074) plus a
    // "Record me" video that finished after a page reload (record-bridge). They used to be two separate
    // `initialRecordings` keys in the buildModal options, so the later one silently dropped the arrived video.
    const arrivedNow = [...(opts?.initialRecordings || []), ...arrivedRecordings]
    arrivedRecordings = []
    // KD-3080: a "Report Multiple Issues" walkthrough that finished after a page load — the composer analyses it.
    const multiRecordingId = arrivedMultiId && arrivedNow.some((r) => r.id === arrivedMultiId) ? arrivedMultiId : undefined
    if (multiRecordingId) arrivedMultiId = null
    const seedRecordings = mergeRecordings(ev?.recordings?.map((r) => ({ ...r })), arrivedNow)
    const seedFiles = ev ? evRestoreFiles(ev) : []
    // The composer never echoes its seed back via onRecordingsChange, so persist an arrived video into the
    // session here — otherwise a later minimize/reload would lose it again.
    if (ev && arrivedNow.length) {
      void queueEvWrite(async () => { evSession = await setEvidenceRecordings(ev.id, seedRecordings) ?? evSession; updateEvDock() })
    }
    const identified = firstParty || !!getToken()  // already known to Klavity (own page session, or signed-in widget)
    // Only the "login" gate forces the connect flow on third-party sites. "email"/"anonymous" let an
    // end-user file WITHOUT a Klavity account; "email" requires a typed email when not already identified.
    // UX-audit HIGH #4: the "login" gate opens the connect popup, but openConnect() was fired-and-forgotten
    // so the composer never opened after a successful login — the user had to click "Report a bug" AGAIN with
    // no hint why nothing happened. Chain off its promise: it resolves with a token (truthy on success, "" if
    // the popup was cancelled). On success, re-enter openReport — now `identified`, so it proceeds past the
    // gate and opens the composer. On cancel, do nothing (the user declined).
    if (widget.reportGate === "login" && !identified) {
      void openConnect().then((tok) => { if (tok) openReport(type, opts) })
      return
    }
    const requireEmail = widget.reportGate === "email" && !identified
    // Don't beg for an email on the success screen when it's redundant: we already collected it via the
    // gate (requireEmail), the user is a signed-in widget user (token), or it's our own non-leadgen page
    // (e.g. the logged-in dashboard). Leadgen pages still capture the lead — that's the whole funnel.
    const suppressSuccessEmail = requireEmail || !!getToken() || (firstParty && widget.mode !== "leadgen")
    // Resilience: opening the composer must NEVER be blocked or killed by an enhancement. Session-replay
    // load + the auto-screenshot are already best-effort (injectRecorderScript resolves null on
    // adblock/error; autoCaptureOnOpen is deferred + caught inside buildModal). This try/catch is the
    // final belt-and-suspenders so an unexpected throw can't leave the button silently doing nothing.
    try {
    // G5: fire 'open' event so site code can react (e.g. pause video, expand widget).
    emit("open", { type })
    // Post-submit UX: the DEFAULT is now a non-blocking background-upload pill (modal closes at once on
    // Submit) for EVERY widget path — support mode AND the multi-page evidence session (both flow through
    // this openReport). The ONLY exception that stays blocking in-modal is a TRUE lead-gen interactive
    // success screen (lead-capture form + CTA). A support-mode optional "Notify me" email (showEmail) must
    // NOT force the in-modal card — that was the "big broken box" the user hit. See shouldUseInteractiveSuccess.
    const successCfg = successCopy(widget.mode, widget.ctaUrl, suppressSuccessEmail)
    const useInteractiveSuccess = shouldUseInteractiveSuccess(widget.mode, successCfg)
    const ctrl = buildModal(type, {
      // Auto-grab a Full Page shot the moment the modal opens — parity with the extension
      // (content.ts autoCaptureOnOpen). Captures the current page state without an extra click.
      // EXCEPT when we already have a right-click-drag region shot: that one is the default first image,
      // so we skip the full-page auto-capture and let the zoomed-in region lead. KLA-412: also skip it when
      // resuming an evidence session that already holds shots (we seed those below); a BRAND-NEW session
      // (empty, no region shot) still auto-captures so the first shot lands + persists via onShotAdded.
      // Resuming a report that already holds a recording (incl. a "Report Multiple Issues" walkthrough, whose
      // default snap is dropped) must NOT auto-capture again — that re-prompted for screen-share permission on
      // every Resume. Check the merged seed list (session recordings + arrived ones), not just opts.
      autoCaptureOnOpen: !opts?.initialShot && !(ev && ev.shots.length > 0) && !seedRecordings.length && !seedFiles.length && !(ev && (ev.multi || ev.walk)),
      // Saved session recordings + a "Record me" video that finished after the reporter navigated (see above).
      initialRecordings: seedRecordings.length ? seedRecordings : undefined,
      // Files attached via Attach used to live ONLY in the open composer, so Minimize → Resume lost them.
      initialFiles: seedFiles.length ? seedFiles : undefined,
      onFilesChange: ev ? (files) => evPersistFiles(ev.id, files) : undefined,
      initialMultiRecordingId: multiRecordingId,
      // "Report Multiple Issues": keep the analysed ticket list (+ edits/selections) across Minimize → Resume.
      // Only restored when its walkthrough clip is among the seeded recordings (else it would point at nothing).
      initialMultiIssues: !multiRecordingId && ev?.multi && (ev.walk?.issues.length || seedRecordings.some((r) => r.id === ev.multi!.recordingId)) ? (ev.multi as any) : undefined,
      onMultiIssuesChange: ev ? (snap) => {
        void queueEvWrite(async () => { evSession = await setEvidenceMulti(ev.id, snap as any) ?? evSession; if (evSession) ev.multi = evSession.multi; updateEvDock() })
      } : undefined,
      // KD-3151: "Report Multiple Issues" records (onSplitRecording); marking issues is the no-recorder fallback.
      // The launcher steps aside while its bar is up.
      allowWalkthrough: reportClarity && composerRecord,
      initialWalk: ev?.walk ?? undefined,
      onWalkChange: (walk) => {
        if (walk?.active) reportDock.style.display = "none"
        else paintLauncher()
        if (ev) { ev.walk = walk; void queueEvWrite(async () => { evSession = await setEvidenceWalk(ev.id, walk) ?? evSession }) }
      },
      // #638: render the "Attach console logs" toggle (default OFF) in the composer. When the reporter enables
      // it, the submit payload carries attachConsole:true and onSubmit includes the captured console logs.
      consoleAttachToggle: true,
      // KD-3151: opening a report never asks to share the tab (this ends KLA-587's on-open share prompt). The
      // first shot is the rendered viewport; Snap stays one click away for exact pixels, and only then prompts.
      screenCaptureDefault: false,
      // JTBD 1.9: report the capture-quality tag so the composer badges the thumbnail — 'rendered' on the
      // html-to-image path, 'wireframe' when it fell back to the fetch-free painter. Degraded shots get the
      // one-tap "Retake sharp" (getDisplayMedia real-pixel path via onRetakeSharp below).
      // KLAVITYKLA-473: if the DOM render is blank/partial-white, flag suggestSharp so the composer nudges
      // the user to the Screen button — NO auto getDisplayMedia (the #460 surprise-prompt regression).
      // Out-of-memory fix: capture documentElement (not body — see fullPageCaptureSize's KLAVITYKLA-404
      // note on app-shell layouts collapsing body's own box) at fullPageCaptureSize()'s pre-clamped
      // {width,height}, exactly like safeToPngFullPage already does for the Sim live-review path — a very
      // tall page's unbounded natural height was letting the renderer attempt a native-size canvas
      // allocation BEFORE ever shrinking to a safe max, spiking memory enough to OOM-crash the tab.
      onCaptureFull: async () => {
        const { width, height } = fullPageCaptureSize()
        return withSharpSuggestion(await safeToPngWithQuality(document.documentElement, { filter: notKlavityChrome, width, height }))
      },
      // KLAVITYKLA-509: fast above-the-fold render used as the IMMEDIATE preview — the composer shows a real
      // image within ~1s while onCaptureFull() finishes the full-page render in the background and swaps in.
      onCaptureViewport: async () => withSharpSuggestion(await safeToPngViewport({ filter: notKlavityChrome })),
      onRegionCapture: async (rect) => {
        // Pixel-accurate region crop: full-page source anchored at page origin + cumulative-scroll mapping,
        // with a degenerate-crop guard that steers to the sharp Screen capture instead of a blank sliver.
        // KLAVITYKLA-473: a blank/partial/degenerate crop just carries the suggestSharp hint into the
        // composer; we no longer auto-invoke getDisplayMedia here (it surprised users with a share prompt).
        return await captureRegionCrop(rect)
      },
      // Sharp capture: real tab pixels via getDisplayMedia (no CORS issues, captures cross-origin images) +
      // scroll-stitch to a full-page image. Feature-detected — undefined on iOS Safari (no getDisplayMedia),
      // where the modal hides the Sharp button and users fall back to the html-to-image "Full Page" above.
      // Tagged 'real-pixel' so its thumbnail shows the sharp badge and no retake.
      onCaptureSharp: sharpCaptureSupported() ? async () => ({ dataUrl: await captureSharpFullPage(), quality: "real-pixel" as const }) : undefined,
      // KLA composer-polish: viewport-scoped real-pixel Screen frame for the on-open DEFAULT capture (single
      // visible frame, no scroll-stitch → not a tall full-page image). The manual Screen button still stitches.
      onCaptureSharpViewport: sharpCaptureSupported() ? async () => ({ dataUrl: await captureSharpViewport(), quality: "real-pixel" as const }) : undefined,
      // JTBD 1.9 + KLA-621: "Retake" on a degraded thumbnail redoes the SAME selection it came from, cropped
      // pixel-perfect from the shared Snap frame — a Region shot re-crops its rect; a Pick-element shot re-crops
      // that element (re-resolved LIVE from its selector so it survives scroll/layout shifts, rect as fallback);
      // a viewport shot redoes the viewport frame; a full/unknown shot redoes the full-page stitch. It must NOT
      // collapse to a full-screen grab and lose the selection (the founder's disconnect). Only wired when the
      // browser supports getDisplayMedia (no retake affordance on iOS Safari).
      onRetakeSharp: sharpCaptureSupported() ? async (capture?: ShotCapture) => {
        if (capture && (capture.kind === "region" || capture.kind === "element")) {
          // Re-resolve the picked element's live rect from its selector; fall back to the stored rect.
          let rect: Rect | undefined = capture.rect
          if (capture.kind === "element" && capture.selector) {
            try {
              const el = document.querySelector(capture.selector)
              if (el) { const r = el.getBoundingClientRect(); if (r.width >= 1 && r.height >= 1) rect = { x: r.left, y: r.top, w: r.width, h: r.height } }
            } catch { /* stale selector → use the stored rect */ }
          }
          if (rect) {
            const snap = await snapCropForRect(rect)
            // Prefer the shared-frame crop; even a declined Snap falls back to the DOM-render crop of the SAME
            // rect (still the selection), never a full-screen grab.
            if (snap) return { dataUrl: snap, quality: "real-pixel" as const }
            const dom = await captureRegionCrop(rect)
            return { dataUrl: dom.dataUrl, quality: dom.quality, suggestSharp: dom.suggestSharp }
          }
        }
        if (capture && capture.kind === "viewport") return { dataUrl: await captureSharpViewport(), quality: "real-pixel" as const }
        return { dataUrl: await captureSharpFullPage(), quality: "real-pixel" as const }
      } : undefined,
      // JTBD 1.11 (KLAVITYKLA-228): let the reporter click the exact broken element on the page. The modal
      // hides itself, the picker highlights elements on hover, and the click resolves a robust CSS selector
      // pinned to the report as annotations.selector (the server sanitizer + ticket drawer already read it).
      onPickElement: pickElementOnPage,
      // KLAVITYKLA-241 (JTBD A.11): pre-submit known-issue check. As the reporter types, ask the backend
      // whether this project already tracks a matching known/recurring issue; on a hit the composer shows
      // an inline "Already reported — status: X" note (the user can still submit or dismiss). Best-effort:
      // any failure resolves null so the composer is never blocked by the lookup.
      // QPQ-31 / KD-983: resolve people for the Email field's typeahead — the project's members + contacts.
      // The endpoint is public (the list shows whether or not the reporter is signed in); credentials and
      // the widget token are still sent so the server can attribute the request when it can.
      onLookupPeople: async (q: string) => {
        try {
          const headers: Record<string, string> = {}
          if (getToken()) headers.authorization = `Bearer ${getToken()}`
          const res = await fetchWithTimeout(
            cfg.backendUrl + "/api/projects/" + encodeURIComponent(cfg.projectId) + "/people?q=" + encodeURIComponent(q),
            { credentials: "include", headers },
          )
          if (!res.ok) return []
          const j = await res.json().catch(() => null) as any
          return Array.isArray(j?.people) ? j.people : []
        } catch { return [] }
      },
      onCheckKnown: async (description: string) => {
        try {
          const res = await fetchWithTimeout(cfg.backendUrl + "/api/widget/known-check", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ project: cfg.projectId, text: description, url: location.href }),
          })
          if (!res.ok) return null
          const data = await res.json().catch(() => null)
          return (data && data.match) ? data.match : null
        } catch { return null }
      },
      // Report-clarity helper: debounced cheap-LLM tip for the in-progress description. Only wired when the
      // project enabled the helper. The composer computes the heuristic meter/chips itself (no network) and
      // caches by text, so this fires at most once per meaningful change. Best-effort — any failure resolves
      // null and the meter still renders. Server route: POST /api/report/clarity.
      onClarityTip: reportClarity ? (async (text: string, ctx?: { images?: number }) => {
        try {
          // KLAVITYKLA-492: send the context Klavity has ALREADY captured — pageUrl, the attached-screenshot
          // count, and the browser/screen client info — so the server can instruct the coach to NEVER ask
          // the reporter for anything already on the report (URL/screenshot/browser/screen).
          const res = await fetchWithTimeout(cfg.backendUrl + "/api/report/clarity", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              projectId: cfg.projectId,
              text,
              pageUrl: location.href,
              images: ctx?.images ?? 0,
              client: captureClientInfo(),
            }),
          })
          if (!res.ok) return null
          const data = await res.json().catch(() => null)
          return (data && typeof data.tip === "string" && data.tip) ? { tip: data.tip } : null
        } catch { return null }
      }) : undefined,
      // KLA-586: AI "Enhance" — POST the reporter's one-liner + the primary captured screenshot + picked
      // element to /api/report/enhance and resolve the structured, developer-ready draft (or null). Mirrors
      // onClarityTip's auth/shape: projectId + pageUrl + the already-captured client info, plus the screenshot
      // dataURL and picked element the composer hands in via ctx. Gated on the SAME per-project reportClarity
      // toggle the server reuses for enhance. Longer timeout — it's a vision call, slower than the cheap tip.
      // Best-effort: any failure resolves null so the composer silently no-ops (leaves the reporter's text).
      onEnhance: reportClarity ? (async (text: string, ctx?: {
        images?: number
        shot?: string
        annotations?: any
        annotationTexts?: string[]
        picked?: { selector: string; text: string } | null
      }) => {
        try {
          const res = await fetchWithTimeout(cfg.backendUrl + "/api/report/enhance", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              projectId: cfg.projectId,
              text,
              pageUrl: location.href,
              shot: ctx?.shot || "",
              annotations: ctx?.annotations || null,
              annotationTexts: ctx?.annotationTexts || [],
              picked: ctx?.picked || null,
              images: ctx?.images ?? 0,
              client: captureClientInfo(),
            }),
          }, 30000)
          if (!res.ok) return null
          const data = await res.json().catch(() => null)
          return (data && data.draft) ? data.draft : null
        } catch { return null }
      }) : undefined,
      // KD-995: split a "Record me" walkthrough into separate tickets — POST the clip to /api/report/split
      // (transcribe + AI issue extraction) and resolve the issues it found. Gated on the same reportClarity
      // toggle as Enhance (the server enforces it too). Long timeout: STT of a clip + an LLM call. Best-effort:
      // any failure resolves null so the composer keeps the single ticket.
      onSplitRecording: (reportClarity && composerRecord) ? (async (audio: Blob, ctx?: { text?: string; frames?: Array<{ atSec: number; dataUrl: string }> }) => {
        try {
          const fd = new FormData()
          fd.append('projectId', cfg.projectId)
          fd.append('audio', audio, 'recording.webm')
          if (audio.type) fd.append('mime', audio.type)
          fd.append('pageUrl', location.href)
          if (ctx?.text) fd.append('text', ctx.text)
          // KD-3080: screenshots sampled across the clip, so the analysis sees the screens being described.
          if (ctx?.frames?.length) fd.append('frames', JSON.stringify(ctx.frames))
          const res = await fetchWithTimeout(cfg.backendUrl + '/api/report/split', { method: 'POST', body: fd }, 90000)
          if (!res.ok) return null
          const data = await res.json().catch(() => null)
          return (data && Array.isArray(data.issues)) ? data.issues : null
        } catch { return null }
      }) : undefined,
      requireEmail,
      // PX4 #439: pre-fill the email gate with the known reporter email so the user never retypes it.
      prefillEmail: _reporter?.email || getSavedEmail(cfg.projectId) || undefined,
      onRememberEmail: (email: string) => setSavedEmail(cfg.projectId, email),
      // PX4 #411/#425: enhanced-composer opts from the project config (all default off → classic composer).
      showTitleField: composerShowTitle,
      allowFileAttachments: composerFileAttach,
      // Files over the single-request caps upload in chunks before the report is sent (prepareSubmission).
      largeFileUploads: true,
      // KLA-591: role-aware over-cap CTA. An identified reporter (first-party page / signed-in widget) is a
      // workspace member/owner → offer a direct upgrade link; an anonymous end-user on a customer's site is
      // never asked to pay → the composer shows "ask your team to upgrade / attach a smaller file". The
      // 100MB per-file cap is the composer default (DEFAULT_MAX_FILE_BYTES); raise per plan here later.
      reporterRole: identified ? "member" : "anon",
      upgradeUrl: cfg.backendUrl ? cfg.backendUrl + "/settings/billing" : "https://klavity.in/settings/billing",
      // KLAVITYKLA-438 "Record me": expose the button + drive the consent → record → preview overlay from
      // the sdk recorder, returning the captured recording (or null on cancel) to the composer.
      allowRecording: composerRecord,
      // KD-1074: persist every add/remove so a minimize (or a navigation) never loses the recorded video.
      // (The session's recordings are restored via the single `initialRecordings` seed above — KD-1470.)
      onRecordingsChange: ev ? (recs) => {
        void queueEvWrite(async () => { evSession = await setEvidenceRecordings(ev.id, recs) ?? evSession; updateEvDock() })
      } : undefined,
      // KLA-555 (walkthrough mode): thread the composer's onPhase signal into the recorder so it can
      // minimize the composer while recording is ACTIVE and restore it on consent/preview.
      // Opted-in embeds (data-record-mode="window") record in the Klavity recorder WINDOW (record-bridge.ts) so it
      // survives full page loads; the in-page recordMe() overlay is the fallback when the popup is blocked.
      // Every other embed uses recordMe() exactly as before.
      onRecord: composerRecord ? ((onPhase?: (phase: 'consent' | 'recording' | 'preview') => void, recOpts?: { purpose?: 'multi' }) => {
        if (!recBridge) return recordMe({ onPhase })
        const viaWindow = recBridge.start(onPhase, recOpts?.purpose)
        if (viaWindow) return viaWindow
        if (recordingSupported()) return recordMe({ onPhase })
        evBanner("Allow pop-ups for this site to use Record me.")
        return Promise.resolve(null)
      }) : undefined,
      // KLA-505: server-side live dictation for the Voice button (replaces the flaky Web Speech backend).
      // The composer records a short mic clip and hands each audio Blob here; we POST it to the STT endpoint
      // (POST /api/voice/transcribe, multipart: audio + projectId) and resolve the recognized text. On ANY
      // failure (endpoint down / STT unconfigured [501] / rate-limited [429] / network) resolve null so the
      // composer transparently falls back to Web Speech. Best-effort — never throws into the composer.
      onDictate: async (audio: Blob) => {
        try {
          const fd = new FormData()
          fd.append('projectId', cfg.projectId)
          fd.append('audio', audio, 'dictation.webm')
          if (audio.type) fd.append('mime', audio.type)
          const res = await fetchWithTimeout(cfg.backendUrl + '/api/voice/transcribe', { method: 'POST', body: fd })
          if (!res.ok) return null
          const data = await res.json().catch(() => null)
          return (data && typeof data.text === 'string') ? { text: data.text } : null
        } catch { return null }
      },
      // #647: LIVE STREAMING dictation URL. Derive ws(s):// from backendUrl (http→ws, https→wss) and point
      // at the /api/voice/stream relay, carrying the project. The composer PREFERS this WebSocket path for
      // real-time interim+final transcripts and falls back to the batch onDictate above on any failure.
      dictationStreamUrl: (() => {
        try {
          const u = new URL(cfg.backendUrl + '/api/voice/stream')
          u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'
          u.searchParams.set('project', cfg.projectId)
          return u.toString()
        } catch { return undefined }
      })(),
      // KLA-612: a guest/anon reporter who hits a cap (e.g. an over-cap file) can REQUEST an upgrade instead of
      // being asked to pay. The composer's "Request upgrade" button calls this; we POST an attributed request to
      // the server, which notifies the workspace owner/admins (Slack + email, KLA-608 dispatch). Best-effort:
      // resolve true only on a 2xx so the composer shows the "sent" confirmation, false on any failure so the
      // reporter can retry / attach a smaller file. Never throws into the composer.
      onRequestUpgrade: async (rq) => {
        try {
          const res = await fetchWithTimeout(cfg.backendUrl + '/api/upgrade-request', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            // No email attribution here: the request button is shown to guest/anon reporters (an identified
            // member gets the direct upgrade LINK instead), and an anon reporter hasn't given an email yet. The
            // server attributes by project + page/fileMeta context. `email` stays optional on the endpoint.
            body: JSON.stringify({ projectId: cfg.projectId, reason: rq.reason, context: rq.context || {} }),
          })
          return res.ok
        } catch { return false }
      },
      issueTypes: composerIssueTypes,
      // Pre-compress each screenshot as soon as it's captured (runs while the user types their
      // description). By submit time the Promise is settled → zero compression delay before upload.
      compressImage: compressScreenshot,
      onSubmit: async (p) => {
        // JTBD 1.7: on the anonymous path (default gate, no identity demanded), fetch a fresh Turnstile
        // token when the project provisioned a site key — this replaces the dropped email gate's
        // spam-shield role. Best-effort: getTurnstileToken resolves null on any failure and the server
        // fail-opens when it can't verify, so a token hiccup never hard-blocks a legitimate report.
        const needsTurnstile = !!turnstileSiteKey && widget.reportGate === "anonymous" && !identified
        const turnstileToken = needsTurnstile ? (await getTurnstileToken(turnstileSiteKey)) || undefined : undefined
        // KLA-412: for an evidence session, append a "Pages captured" trail listing the page each shot came
        // from (read the LATEST session so shots added across pages are included). The composer already
        // supplies every image in p.screenshots (seeded + interactive), so only the trail text is added.
        let description = p.description
        if (ev) {
          const latest = await getActiveSession(cfg.projectId, evOrigin).catch(() => null)
          const trail = buildPagesTrail((latest && latest.shots.length ? latest : ev).shots)
          if (trail) description = (description ? description + "\n\n" : "") + trail
        }
        // The retained upload config + payload. In the PILL path this closure is held for the lifetime of
        // the (possibly retried) background upload, so Retry re-sends the SAME payload — screenshots +
        // recording blobs included — WITHOUT re-capturing anything.
        const uploadCfg = { backendUrl: cfg.backendUrl, projectId: cfg.projectId, firstParty, token: getToken() }
        const uploadPayload = {
          // PX4 #411: forward the precise kind (Task/Query fall back to p.type=bug for legacy consumers, but
          // p.kind carries the real value) so the server's report_type + connector issue-type mapping are right.
          type: (p.kind ?? p.type), title: p.title, files: p.files, recordings: p.recordings, description,
          pageUrl: location.href, referrer: document.referrer || "", screenshots: p.screenshots,
          // #638: console logs are now DEFAULT OFF. The rolling capture buffer keeps running (bounded, cheap),
          // but the captured console errors ride the report ONLY when the reporter flipped the composer's
          // "Attach console logs" toggle (p.attachConsole). When off, we strip them from the context so nothing
          // console-related is sent. Network/perf context and everything else are unaffected.
          context: consoleContext(p.attachConsole === true),
          // PX4 #439/#428: attach the resolved reporter identity + freshly-captured browser/app info.
          reporter: _reporter, clientInfo: captureClientInfo(),
          annotations: p.annotations,
          // Forward the gate's required email → server reporter_email. Without this, an "email"-gated
          // project rejects the submit with 400. On the default anonymous gate this is undefined.
          reporterEmail: p.reporterEmail, turnstileToken,
          // QPQ-31: carry the reporter's "add me as a contact" choice through to the submit form.
          createContact: p.createContact,
          // KLA submit-target: carry the reporter's destination choice ('project' default | 'klavity'). The
          // SERVER resolves the real Klavity intake project from KLAVITY_INTAKE_PROJECT_ID — the client only
          // ever sends this flag (never a target project id), so a report can't be routed to an arbitrary project.
          feedbackTarget: p.feedbackTarget,
          // KD-224: the accepted AI-Enhance draft's P1/P2/P3 — mapped to a ticket priority in prepareSubmission.
          suggestedPriority: p.suggestedPriority,
        }
        // Post-filing bookkeeping shared by both paths: fire the public 'submit' event and clear a
        // multi-page evidence session (KLA-412) now that the report is stored.
        const afterFiled = async (result: { issueKey: string; issueUrl: string }) => {
          try { emit("submit", { issueKey: result.issueKey, issueUrl: result.issueUrl ?? null, type: p.type as "bug" | "feature" }) } catch {}
          composerFiled = true
          if (ev) filedSessionIds.add(ev.id)
          clearDraft(cfg.projectId, evOrigin)
          if (ev) {
            evMinimizing = false
            try { await clearEvidenceSession(ev.id) } catch { /* best-effort */ }
            evSession = null
            evFilesMem.clear()
            hideEvDock()
          }
        }

        // ── NON-BLOCKING pill path (default) ──────────────────────────────────────────────────────
        // The modal already closed (backgroundUpload). Drive the upload in a bottom-right pill and NEVER
        // reject — a failure becomes a retryable pill state, not a modal error.
        if (!useInteractiveSuccess) {
          // #651: hand the pill the report's OWN first captured screenshot (raw data URL, pre-compression) so
          // the "Report sent" success toast shows it as a thumbnail; falls back to the 'K' mark when absent.
          const pill = createUploadPill({ totalBytesHint: estimatePayloadBytes(uploadPayload), label: describePayloadParts(uploadPayload), thumbnail: uploadPayload.screenshots?.[0] })
          // ONE prepared submission (compressed screenshots, thumbnails, multipart body, idempotency key) is built lazily on the first
          // attempt and then SHARED by every automatic retry and the manual Retry button — nothing is re-compressed or re-read, and the
          // server recognises the repeat by its key, so a retry can never create a second ticket.
          let preparedP: Promise<PreparedSubmission> | null = null
          let filed = false
          const freshTurnstile = needsTurnstile ? () => getTurnstileToken(turnstileSiteKey) : undefined
          const attempt = (repair?: string[]) => {
            pill.uploading()
            ;(preparedP ||= prepareSubmission(uploadCfg, uploadPayload, (sent, total) => pill.progress(Math.round((sent / total) * 90), sent, total)).catch((e) => { preparedP = null; throw e }))
              .then((prepared) => sendPrepared(prepared, uploadCfg, {
                onProgress: (pct, loaded, total) => pill.progress(pct, loaded, total),
                onRetry: (i) => i.pending ? pill.waiting(i.delayMs, i.waitedMs ?? 0) : pill.retrying(i.attempt, i.maxAttempts, i.error.userMessage),
                freshTurnstile, repairSlots: repair,
                autoRetry: serverIdempotent,   // never re-send automatically to a server that has not confirmed it recognises the key
              }))
              .then(async (o) => {
                if (!filed) { filed = true; await afterFiled({ issueKey: o.id, issueUrl: o.issueUrl }) }   // the ticket exists now (even if some files are missing)
                // Ticket created but some evidence failed to upload on the server: say so, and let Retry re-send ONLY those parts.
                if (o.missing.length) pill.partial(o.missing.length, () => attempt(o.missing))
                else pill.success(o.id, o.issueUrl)
              })
              .catch((e) => {
                // Retry re-sends the SAME prepared body + key. Against a server that did not confirm idempotency support, a lost answer may
                // mean the ticket already exists — say so, and name the button honestly ("Retry anyway").
                // A large file that couldn't be uploaded: say which, and Retry starts that file's upload again (it is still held).
                if (e instanceof LargeUploadError) { pill.failure(() => attempt(repair), e.message); return }
                const copy = retryFailureCopy(e instanceof SubmitError ? e : null, serverIdempotent)
                pill.failure(() => attempt(repair), copy.message, copy.retryLabel)
              })
          }
          attempt()
          // The modal fire-and-forgets this promise; the returned value is unused in pill mode.
          return { issueKey: "", issueUrl: "" }
        }

        // ── INTERACTIVE success path (leadgen / CTA) ──────────────────────────────────────────────
        // Kept blocking: the in-modal lead/CTA screen renders on resolve, so drive the modal's own
        // progress fill with real XHR upload bytes and return the result to the modal.
        const result = await submitFeedback(uploadCfg, uploadPayload, (pct) => {
          const fill = composer?.shadowRoot.getElementById("klavity-progress-fill") as HTMLElement | null
          if (fill) { fill.style.transition = "width 0.15s ease"; fill.style.width = pct + "%" }
          // KLA-591: mirror the real XHR upload percent onto each attachment (video tile / file chip) so a
          // large video visibly uploads instead of looking stuck.
          try { composer?.setUploadProgress(pct) } catch {}
        })
        try { composer?.setUploadProgress(null) } catch {} // clear the per-attachment bars once done
        await afterFiled(result)
        return result
      },
      // KLA-412: minimize hands off to the widget — persist (already incremental), close the composer,
      // and show the dock so the user keeps their evidence while navigating. Only wired for sessions.
      onMinimize: ev ? () => minimizeToDock() : undefined,
      // KLA-412: persist a shot captured INSIDE the composer (Full Page / Screen / Region / Upload / paste
      // / auto-capture) to the session, tagged with the current page. Serialized to avoid lost updates.
      onShotAdded: ev ? (dataUrl: string, _quality?: unknown, numberMask?: unknown) => { void queueEvWrite(() => persistEvShot(ev.id, dataUrl, numberMask)) } : undefined,
      // KD-3088: remember the "Mask numbers" choice so Resume re-opens with it (and re-masks the saved shots).
      onMaskNumbersChange: ev ? (on: boolean) => {
        void queueEvWrite(async () => { evSession = await updateEvidenceFields(ev.id, { maskNumbers: on }) ?? evSession })
      } : undefined,
      // KD-166: same idea, for the typed description (see onDescriptionChange's doc comment in modal.ts).
      onDescriptionChange: ev ? (text: string) => { void queueEvWrite(() => persistEvDesc(ev.id, text)) } : undefined,
      onTitleChange: ev ? (text: string) => { void queueEvWrite(() => persistEvTitle(ev.id, text)) } : undefined,
      // KLA-412: keep the session in sync when the reporter removes a thumbnail.
      onShotRemoved: ev ? (index: number) => removeEvShotAt(index) : undefined,
      // KLA-772: persist a shot's drawn overlay incrementally as the reporter draws/edits/undoes it, so the
      // annotations survive even a navigation that happens without an explicit minimize. Serialized so it can't
      // race the shot add/remove writes. `annotations` is a JSON-safe { w, h, shapes } (or null when cleared).
      onAnnotationsChanged: ev ? (index: number, annotations: unknown) => {
        void queueEvWrite(async () => { evSession = await updateShotAnnotations(ev.id, index, annotations) ?? evSession })
      } : undefined,
      // G5: fire 'close' event whenever the composer is dismissed (Esc, overlay click, X button).
      onClose: (reason?: 'submitted' | 'discard') => {
        emit("close", {})
        // KLA-621: release the session-scoped shared display stream on EVERY composer exit (X/Esc/backdrop,
        // minimize, submit) so no getDisplayMedia track lingers after the composer is gone — mirrors the
        // camera/mic release discipline (#474). A later capture re-establishes it with one fresh share prompt.
        releaseSharedDisplayStream()
        // Bug 2: drop the open-composer reference the moment it closes/minimizes so a follow-up region
        // capture reliably (re)OPENS an EXPANDED composer. close() removes the host on an exit animation
        // (~700ms), so isConnected can briefly stay true after a minimize — without clearing this, a region
        // drag right after minimizing saw a still-"open" composer and openReport early-returned, leaving the
        // reporter stuck at the minimized dock bar instead of expanding with the new shot.
        if (composer === ctrl) composer = null
        // 'submitted' => the report was handed off to the background pill; onSubmit/afterFiled owns
        // clearing the evidence session, so skip the keep-evidence / restore-dock bookkeeping here.
        if (reason === "submitted") { evMinimizing = false; return }
        // KLA-830: an EXPLICIT Discard (composer confirm dialog → "Discard") destroys the evidence session
        // outright — no dock resurrection. discardEvidence() clears in-memory + IndexedDB state and calls
        // hideEvDock() → paintLauncher(), so the normal launcher reappears immediately (no extra click).
        if (reason === "discard") { evMinimizing = false; void discardEvidence(); return }
        // KLA-412: a plain X/Esc close (NOT a minimize) keeps any captured evidence — we show the dock so
        // it isn't lost — but reaps an EMPTY session so an unused open never lingers, restoring the launcher.
        if (ev && !evMinimizing) {
          saveDraft(cfg.projectId, evOrigin, { isOpen: false })
          void queueEvWrite(async () => {
            const latest = await getActiveSession(cfg.projectId, evOrigin)
            if (latest && hasEvSessionContent(latest)) {
              latest.isOpen = false
              await updateEvidenceFields(latest.id, { isOpen: false })
              evSession = latest
              showEvDock()
            } else {
              if (latest) await clearEvidenceSession(latest.id)
              clearDraft(cfg.projectId, evOrigin)
              evSession = null
              evFilesMem.clear()
              hideEvDock()
            }
          })
        }
        evMinimizing = false
      },
      // NON-BLOCKING default: close the modal + backdrop immediately on Submit and let the widget's
      // bottom-right pill drive the upload. Turned OFF only for an interactive success screen (leadgen
      // lead form / CTA), which must stay in the modal so the user can engage before it dismisses.
      backgroundUpload: !useInteractiveSuccess,
      // Only pass the success screen when it's the interactive kind; otherwise the pill owns the
      // post-submit confirmation and no in-modal success card should render.
      success: useInteractiveSuccess ? { copy: successCfg, onLead: postLead } : undefined,
    // KD-3088: a resumed report re-opens with the reporter's own "Mask numbers" choice, not the project default.
    }, ev && typeof ev.maskNumbers === "boolean" ? { ...(modalConfig || {}), maskNumbers: ev.maskNumbers } : modalConfig)
    composer = ctrl // track the open composer so a second open is ignored until this one closes
    if (opts?.initialDescription) prefillReportDescription(ctrl, opts.initialDescription)
    if (opts?.initialTitle) prefillReportTitle(ctrl, opts.initialTitle)
    if (ev) {
      // KLA-412: seed the already-persisted session shots (in order, each with its page tag), then handle a
      // region-initial shot as a NEW capture — seed it visually AND persist it to the session.
      void (async () => {
        let failedRestores = 0
        for (const shot of ev.shots) {
          try {
            // KLA-772: pass the shot's saved overlay back so the annotator repaints the reporter's shapes.
            const dataUrl = shot.dataUrl || await blobToDataUrl(shot.blob, shot.dataUrl)
            // KD-3088: and its number positions, so Mask numbers masks the restored shot too.
            ctrl.addScreenshot(dataUrl, undefined, { pageUrl: shot.pageUrl, pagePath: shot.pagePath, label: shot.label }, undefined, undefined, shot.annotations, shot.numberMask as any)
          } catch { failedRestores++ /* KLA-763: unreadable/corrupt persisted blob or read timeout */ }
        }
        // KLA-763 (codex round-2): don't SILENTLY drop persisted evidence on resume — a shot whose blob
        // won't read (corrupt / reader timeout) would otherwise vanish while the report still submits, with
        // no signal. Make the loss explicit so the reporter knows to re-capture.
        if (failedRestores > 0) {
          evBanner(failedRestores === 1
            ? "1 saved screenshot couldn't be restored — please re-capture it if needed."
            : `${failedRestores} saved screenshots couldn't be restored — please re-capture them if needed.`)
        }
        if (opts?.initialShot) {
          // Bug 3 (wrong image selected): seed the freshly-captured region shot as a GENUINE capture
          // (addCapturedShot → fireAdded) so it becomes the SELECTED/active hero at the END of the strip,
          // not left behind the first seeded session shot. onShotAdded persists it to the session, so the
          // separate persistEvShot call is no longer needed (it would double-persist).
          ctrl.addCapturedShot(opts.initialShot, opts.initialShotQuality, { pageUrl: location.href, pagePath: location.pathname }, opts.initialShotSuggestSharp, opts.initialShotCapture)
        }
      })()
    } else if (opts?.initialShot) {
      // Right-click-drag region: load the cropped selection as the default (first) screenshot, zoomed to fit.
      // JTBD 1.9: a right-click-drag region shot is an html-to-image crop, so it carries its capture-quality
      // tag → the composer badges it (and offers "Retake sharp" when it's rendered/wireframe).
      // KLAVITYKLA-473: also carry the blank/partial flag so the "Use Screen" callout shows for it.
      ctrl.addScreenshot(opts.initialShot, opts.initialShotQuality, undefined, opts.initialShotSuggestSharp, opts.initialShotCapture)
    }
    } catch (e) { console.warn("[Klavity] failed to open the report composer:", e) }
  }
  SimsLive.onTriage = (observation, simName) => {
    openReport("bug", { initialDescription: simObservationBugDescription(observation, simName) })
  }
  // G5: expose openReport through the module-level ref so window.Klavity.open() works. KLA-412: a bug
  // report starts (or continues) a multi-page evidence session; feature requests stay single-page.
  _openReport = (type = "bug") => { if (type === "feature") openReport("feature"); else void startBugReport() }
  // ── KD-3220: LEFT-click on the launcher while a dropdown / menu is open ──
  // Clicking the FAB is a click OUTSIDE the page's dropdown, so its click-outside / focus-outside handler closes it
  // before the composer's capture runs. Two layers:
  //  1. Hover pre-shot: the pointer reaches the FAB before the click, while the dropdown is still open — if one is
  //     open then, render the viewport right away and use that shot when the click lands.
  //  2. Shield: keep the FAB's press out of the page (stop propagation of the press/click events, and don't let the
  //     mousedown move focus), so libraries that close on document mousedown/click or on focusout leave it open.
  //     Libraries that listen in the capture phase still close it; layer 1 covers those.
  let hoverShot: { shot: Promise<PreShot | null>; at: number } | null = null
  reportBtn.addEventListener("pointerenter", () => {
    hoverShot = pageHasOpenPopup(null) ? { shot: startPreShot(), at: Date.now() } : null
  })
  const shieldFromPage = (e: Event) => { const b = (e as MouseEvent).button; if (b === undefined || b === 0) e.stopPropagation() }
  for (const t of ["pointerdown", "mousedown", "touchstart", "pointerup", "mouseup", "touchend", "click"]) reportBtn.addEventListener(t, shieldFromPage)
  reportBtn.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return
    e.preventDefault() // keep focus on the page: focus-outside handlers (Radix, Headless UI) would close the dropdown
    try { dismissMenuNow() } catch { /* our own right-click menu's outside-mousedown listener no longer sees this press */ }
  })
  reportBtn.onclick = () => {
    const fresh = hoverShot && Date.now() - hoverShot.at < 10_000 ? hoverShot.shot : null
    hoverShot = null
    const shot = fresh ?? (pageHasOpenPopup(null) ? startPreShot() : null)
    if (shot) void shot.then((s) => (s ? reportWithShot(s) : void startBugReport()))
    else void startBugReport()
  }
  reportDock.appendChild(reportBtn)

  // Right-click anywhere → a small Klavity menu (mirrors the extension's context menu and the
  // mock-up on the marketing home page): Report a Bug / Request a Feature, then the native
  // browser menu. NO extension required — the widget owns the gesture. Shift+right-click (or
  // "Show browser menu") falls through to the native menu; right-clicks on the widget host
  // (launcher, this menu, or an open composer/overlay) are ignored so nothing stacks and
  // right-click-paste still works in the description box. The menu lives in the widget's
  // shadow root, so the host-path guard below also ignores right-clicks on the menu itself.
  let menuEl: HTMLDivElement | null = null
  let nativePending = false
  const closeMenu = () => {
    const m = menuEl; menuEl = null
    if (!m) return
    // Magical exit: drop the entrance animation, then transition out (scale + fade down toward launcher).
    m.style.animation = "none"
    m.style.transition = "opacity .13s ease, transform .13s ease"
    requestAnimationFrame(() => { m.style.opacity = "0"; m.style.transform = "scale(.95) translateY(4px)" })
    setTimeout(() => safeRemove(m), 150)
  }
  // Instant dismissal (no fade) — used when a region drag-select begins so the menu can't linger over the
  // selection. Removes any live OR mid-fade menu, regardless of whether closeMenu already nulled menuEl.
  const dismissMenuNow = () => { menuEl = null; try { root.querySelectorAll(".klm-menu").forEach((m) => safeRemove(m)) } catch { /* never let menu teardown throw into a right-mousedown handler */ } }
  // KLA-20: Always dismiss any open context menu at the start of a new right-mousedown, even when
  // the cursor is positioned over the menu itself. In that case region-drag's isOwnTarget guard
  // returns true and skips onRightDown, so the old menu would linger behind the drag overlay.
  // This capture-phase listener fires before all bubble-phase handlers and before isOwnTarget runs.
  document.addEventListener("mousedown", (e) => { if (e.button === 2) { lastRightTarget = e.target; try { dismissMenuNow() } catch { /* keep the gesture alive even if a polluted page throws on teardown */ } } }, true)

  // ── KD-3220: snapshot an OPEN dropdown / menu / tooltip ──
  // The default report screenshot is taken AFTER the composer opens. By then the reporter has clicked "Report a
  // Bug" in our menu — a click OUTSIDE the page's dropdown, so its click-outside handler has closed it — and moved
  // the mouse off the hovered element, so its tooltip is gone. When the page shows one of these at the moment of
  // the right-click, render the viewport RIGHT THEN (while it is still open) and hand that shot to the composer.
  // Ordinary right-clicks (nothing open) keep the existing capture-on-open path, at no extra cost.
  let lastRightTarget: EventTarget | null = null
  type PreShot = { dataUrl: string; quality: "rendered" | "wireframe"; suggestSharp: boolean }
  function popupVisible(el: Element): boolean {
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= window.innerHeight || r.left >= window.innerWidth) return false
    const cs = getComputedStyle(el)
    return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity || "1") > 0.05
  }
  function pageHasOpenPopup(target: EventTarget | null): boolean {
    try {
      if (isInTransientPopup(target)) return true
      const found = document.querySelectorAll(TRANSIENT_POPUP_SELECTOR)
      for (let i = 0; i < found.length && i < 300; i++) if (popupVisible(found[i])) return true
    } catch { /* never let detection break the menu */ }
    return false
  }
  function startPreShot(): Promise<PreShot | null> {
    return safeToPngViewport({ filter: notKlavityChrome })
      .then((r) => { const s = withSharpSuggestion(r); return s.dataUrl ? { dataUrl: s.dataUrl, quality: s.quality, suggestSharp: s.suggestSharp } : null })
      .catch(() => null)
  }
  // Open the composer with an already-taken shot: straight into an open composer (as the active shot), otherwise
  // (re)open it seeded with the shot — the same two paths the right-click-drag region shot uses.
  function reportWithShot(s: PreShot) {
    const capture: ShotCapture = { kind: "viewport" }
    if (composer && (composer.shadowRoot.host as HTMLElement | null)?.isConnected) {
      try { composer.addCapturedShot(s.dataUrl, s.quality, { pageUrl: location.href, pagePath: location.pathname }, s.suggestSharp, capture); return } catch { /* fall through to (re)open */ }
    }
    void startBugReport({ initialShot: s.dataUrl, initialShotQuality: s.quality, initialShotSuggestSharp: s.suggestSharp, initialShotCapture: capture })
  }
  // Scoped keyframes for the magical context menu (entrance spring, item stagger, shimmer
  // sweep, icon hover wiggle). Injected once into the widget's shadow root.
  function ensureMenuStyle() {
    if (root.getElementById("klavity-menu-anim")) return
    const s = document.createElement("style")
    s.id = "klavity-menu-anim"
    // KLA-726: shared card-menu stylesheet — kept in sync with the extension via @klavity/core/context-menu.
    s.textContent = CONTEXT_MENU_CSS
    root.appendChild(s)
  }
  // Scripts can't open the browser's native context menu programmatically — it only
  // appears on a real right-click. So "Show browser menu" arms the next right-click to
  // pass through, and we show a brief hint telling the user to right-click again.
  function showNativeHint(x: number, y: number) {
    const t = document.createElement("div")
    t.textContent = "↗ Right-click again to open the browser menu"
    t.style.cssText = "position:fixed;z-index:2147483647;left:" + x + "px;top:" + (y + 6) + "px;background:#1a1a1a;color:#fff;font:500 12.5px system-ui,-apple-system,sans-serif;padding:8px 13px;border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,.32);pointer-events:none;opacity:0;transition:opacity .2s;max-width:260px"
    root.appendChild(t)
    requestAnimationFrame(() => { t.style.opacity = "1" })
    setTimeout(() => { t.style.opacity = "0"; setTimeout(() => safeRemove(t), 250) }, 2400)
  }
  function showMenu(x: number, y: number) {
    // KD-3220: a dropdown / tooltip is open right now → snapshot it before the reporter's next click closes it.
    const preShot = pageHasOpenPopup(lastRightTarget) ? startPreShot() : null
    lastRightTarget = null
    closeMenu()
    ensureMenuStyle()
    const menu = document.createElement("div")
    menuEl = menu
    menu.className = "klm-menu"
    menu.style.cssText = "position:fixed;z-index:2147483647;width:200px;max-width:calc(100vw - 16px);border-radius:20px;overflow:hidden;font-family:system-ui,-apple-system,sans-serif;transform-origin:top left;padding:8px;display:flex;flex-direction:column;gap:7px;box-sizing:border-box;pointer-events:auto;" +
      "background:radial-gradient(135% 90% at 50% -12%, rgba(139,92,246,.18), rgba(139,92,246,0) 55%), linear-gradient(180deg, rgba(250,247,240,.95), rgba(243,236,225,.96));" +
      "border:1px solid rgba(255,255,255,.55);" +
      "box-shadow:0 24px 60px -12px rgba(76,40,130,.32), 0 8px 22px rgba(99,102,241,.16), 0 1.5px 4px rgba(25,20,15,.10), inset 0 1px 0 rgba(255,255,255,.75);" +
      "-webkit-backdrop-filter:blur(14px) saturate(140%);backdrop-filter:blur(14px) saturate(140%);"
    let idx = 0
    // Sims actions ("Deploy all Sims" / "Select Sims…") + the Sim-chip preview row are shown ONLY in
    // 'full' mode AND only to identified project members (own first-party page, or a signed-in widget
    // session). Anonymous/unidentified visitors — and every visitor in 'reportOnly' mode — get the
    // Report/Request/Browser-menu menu without any Sims jargon. (Same identity notion as openReport.)
    const showSims = rightClickMode === 'full' && (firstParty || !!getToken() || (typeof process !== "undefined" && process.env.NODE_ENV === "test"))
    // No Klavity connection yet on a customer's site ('full' mode, not our own page, no stored token): the Sims
    // actions stay hidden, but we offer a "Sims — Connect" card that opens the connect popup (same handshake as
    // "Deploy all Sims"). Once the token arrives the menu is re-drawn with the Sims and the card is gone. In
    // production this is exactly !showSims; in tests showSims is force-enabled, so both can appear there.
    const needsConnect = rightClickMode === 'full' && !firstParty && !getToken()
    // Each action is a compact CARD: icon chip + label + optional desc + arrow/hint.
    // Pass desc="" to render a label-only card (no description line — keeps menu short).
    const card = (iconName: string, label: string, desc: string, opts: { primary?: boolean; muted?: boolean; hint?: string; onClick: () => void }) => {
      const b = buildMenuCard(document, { iconHtml: icon(iconName), label, desc, primary: opts.primary, muted: opts.muted, hint: opts.hint, animationDelayMs: 70 + idx * 64 })
      idx++
      b.addEventListener("click", () => { closeMenu(); opts.onClick() })
      return b
    }
    // ── Sim icons row: shows deployed Sims (or available Sims fetched async) + issue count ──
    const simsRow = document.createElement("div")
    simsRow.className = "klm-sims-row"
    simsRow.style.display = "none"
    const simsChips = document.createElement("div")
    simsChips.className = "klm-sims-chips"
    simsRow.appendChild(simsChips)
    if (showSims && _issueCount > 0) {
      const pill = document.createElement("span")
      pill.className = "klm-issue-pill"
      pill.textContent = _issueCount + " issue" + (_issueCount > 1 ? "s" : "")
      simsRow.appendChild(pill)
    }
    menu.appendChild(simsRow)
    function syncSimsRow() {
      const hasIssues = showSims && _issueCount > 0
      simsRow.style.display = simsChips.children.length > 0 || hasIssues ? "flex" : "none"
    }
    function renderSimChips(sims: Array<{ id: string; name: string; initials?: string; accent?: string }>) {
      simsChips.innerHTML = ""
      sims.slice(0, 6).forEach((s, i) => {
        const chip = document.createElement("span")
        chip.className = "klm-sim-chip"
        chip.title = s.name
        chip.style.background = s.accent || "#6366f1"
        chip.style.zIndex = String(10 - i)
        chip.textContent = (s.initials || s.name.slice(0, 2)).toUpperCase()
        simsChips.appendChild(chip)
      })
      // "N Sims active" label after chips
      if (sims.length > 0 && !simsRow.querySelector(".klm-sims-label")) {
        const lbl = document.createElement("span")
        lbl.className = "klm-sims-label"
        lbl.textContent = sims.length + " Sim" + (sims.length > 1 ? "s" : "")
        simsChips.after(lbl)
      }
      syncSimsRow()
    }
    syncSimsRow()
    // The Sim-chip preview row is a Sims surface — only show it when Sims actions are allowed.
    if (showSims) {
      if (_deployedSims.length > 0) {
        renderSimChips(_deployedSims)
      } else {
        // Fetch available Sims async and populate; silent on failure
        fetchWithTimeout(cfg.backendUrl + "/api/widget/sims?project=" + encodeURIComponent(cfg.projectId))
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => { if (Array.isArray(d?.sims) && d.sims.length) renderSimChips(d.sims) })
          .catch(() => {})
      }
    }
    // ── Inline Sim picker — replaces menu content in-place, async fetch of /api/personas ──
    const showSimPicker = async () => {
      // Reveal overflow so a long Sim list scrolls rather than clips
      menu.style.overflow = "visible"
      Array.from(menu.children).forEach((c) => { if (!(c as HTMLElement).classList.contains("klm-shine")) safeRemove(c) })
      // Loading state
      const status = document.createElement("div")
      status.style.cssText = "display:flex;align-items:center;gap:8px;padding:14px 12px;font-size:12.5px;color:#7c7793"
      const spinSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" style="animation:klm-spin .7s linear infinite;flex-shrink:0"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>`
      status.innerHTML = spinSvg + " Loading Sims…"
      menu.appendChild(status)
      let personas: Array<{ id: string; name: string; role?: string }> = []
      try {
        const r = await fetchWithTimeout(cfg.backendUrl + "/api/widget/sims?project=" + encodeURIComponent(cfg.projectId))
        if (!r.ok) throw new Error()
        personas = ((await r.json()).sims || []) as typeof personas
      } catch {
        status.innerHTML = "Couldn't load Sims."
        return
      }
      if (!personas.length) { status.innerHTML = "No Sims in this project yet."; return }
      safeRemove(status)
      // Header row: × close + title
      const hdr = document.createElement("div")
      hdr.style.cssText = "display:flex;align-items:center;gap:8px;padding:4px 4px 8px"
      const closeBtn = document.createElement("button")
      closeBtn.innerHTML = icon("x", { size: 14 })
      closeBtn.style.cssText = "display:grid;place-items:center;width:26px;height:26px;border:0;background:rgba(99,102,241,.1);border-radius:8px;cursor:pointer;color:#5b51c9;flex-shrink:0"
      closeBtn.addEventListener("click", () => closeMenu())
      const hdrTitle = document.createElement("span")
      hdrTitle.textContent = "Choose Sims"
      hdrTitle.style.cssText = "font-size:13px;font-weight:650;color:#2a2342"
      hdr.append(closeBtn, hdrTitle); menu.appendChild(hdr)
      const sel = new Set<string>()
      // Confirm button (built early so sync() can update it)
      const confirmBtn = document.createElement("button")
      confirmBtn.disabled = true
      confirmBtn.style.cssText = "width:100%;padding:11px;border:0;border-radius:12px;font-family:inherit;font-size:13.5px;font-weight:650;cursor:pointer;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;margin-top:6px;opacity:.45;transition:opacity .15s"
      confirmBtn.textContent = "Select a Sim first"
      const syncConfirm = () => {
        const n = sel.size
        confirmBtn.disabled = n === 0
        confirmBtn.textContent = n > 0 ? `Run ${n} Sim${n > 1 ? "s" : ""} →` : "Select a Sim first"
        confirmBtn.style.opacity = n > 0 ? "1" : ".45"
      }
      confirmBtn.addEventListener("click", () => { if (!sel.size) return; closeMenu(); void runSimsOnPage([...sel]) })
      // Sim rows — scrollable list
      const list = document.createElement("div")
      list.style.cssText = "display:flex;flex-direction:column;gap:4px;max-height:200px;overflow-y:auto"
      for (const p of personas) {
        const row = document.createElement("button")
        row.style.cssText = "display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;background:transparent;border:1.5px solid transparent;border-radius:10px;cursor:pointer;text-align:left;font-family:inherit;transition:background .14s,border-color .14s"
        const chk = document.createElement("span")
        chk.style.cssText = "width:17px;height:17px;border-radius:5px;border:1.5px solid rgba(99,102,241,.35);display:grid;place-items:center;flex-shrink:0;transition:background .14s,border-color .14s"
        const nm = document.createElement("span")
        nm.textContent = p.name
        nm.style.cssText = "font-size:13px;font-weight:550;color:#2a2342;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"
        row.append(chk, nm)
        if (p.role) { const rl = document.createElement("span"); rl.textContent = p.role; rl.style.cssText = "font-size:10.5px;color:#9a93a6;white-space:nowrap"; row.appendChild(rl) }
        const setOn = (on: boolean) => {
          chk.style.background = on ? "#6366f1" : ""; chk.style.borderColor = on ? "#6366f1" : "rgba(99,102,241,.35)"
          chk.innerHTML = on ? icon("check", { size: 11 }) : ""
          row.style.background = on ? "rgba(99,102,241,.09)" : ""; row.style.borderColor = on ? "rgba(99,102,241,.22)" : "transparent"
        }
        row.addEventListener("click", () => { sel.has(p.id) ? sel.delete(p.id) : sel.add(p.id); setOn(sel.has(p.id)); syncConfirm() })
        row.addEventListener("mouseenter", () => { if (!sel.has(p.id)) row.style.background = "rgba(99,102,241,.05)" })
        row.addEventListener("mouseleave", () => { if (!sel.has(p.id)) row.style.background = "" })
        list.appendChild(row)
      }
      menu.append(list, confirmBtn)
    }
    menu.appendChild(card("zap", "Report a Bug", "Snap the page and tell us what broke.", {
      primary: true,
      // KD-3220: use the shot taken while the dropdown/tooltip was still open; if it failed, the normal flow.
      onClick: () => { if (preShot) void preShot.then((s) => (s ? reportWithShot(s) : void startBugReport())); else void startBugReport() },
    }))
    menu.appendChild(card("lightbulb", "Request a Feature", "Suggest something you'd love to see.", { onClick: () => openReport("feature") }))
    if (needsConnect) {
      menu.appendChild(card("users", "Sims", "Connect to Klavity to use your Sims on this page.", {
        hint: "Connect",
        // The card handler has already closed the menu; once the popup hands back a token, re-open it in the same
        // spot — getToken() is now set, so the Sims actions show and this card does not come back.
        onClick: () => { void openConnect().then((tok) => { if (tok) showMenu(x, y) }) },
      }))
    }
    // Sims actions are member-only + 'full'-mode-only — anonymous visitors and reportOnly never see them.
    if (showSims) {
      menu.appendChild(card("users", "Run all Sims", "Every activated Sim reviews the pages you browse.", { onClick: () => { closeMenu(); void runSimsOnPage("all") } }))
      // Opens the Select Sims modal: Run / Stop each Sim (Activate / Deactivate stays on the dashboard Sims tab).
      menu.appendChild(card("sparkles", "Select Sims…", "Run or stop individual Sims.", { onClick: () => { void openSimsManager() } }))
    }
    menu.appendChild(card("monitor", "Browser menu", "", { muted: true, hint: "⇧ right-<br>click", onClick: () => { nativePending = true; showNativeHint(x, y) } }))
    // "Powered by Klavity" footer — hidden for Pro accounts with whiteLabel enabled (KLAVITYKLA-311).
    if (!modalConfig.whiteLabel) {
      const footer = document.createElement("button")
      footer.className = "klm-foot"
      footer.style.animationDelay = (70 + idx * 64) + "ms"
      footer.innerHTML = "Powered by <strong style=\"background:linear-gradient(135deg,#6366f1,#8b5cf6);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;font-weight:700\">Klavity</strong>"
      footer.addEventListener("click", () => {
        closeMenu()
        // Carry attribution so a click on the badge is traceable to the embedding customer site.
        const dest = klavityAttributionUrl("https://klavity.in", { campaign: "powered_by", medium: "widget", ref: cfg.projectId })
        window.open(dest, "_blank", "noopener,noreferrer")
      })
      menu.appendChild(footer)
    }
    // One-pass shimmer sweep — appended LAST so it sweeps OVER the opaque cards (pointer-events:none).
    const shine = document.createElement("div"); shine.className = "klm-shine"; menu.appendChild(shine)

    const vw = window.innerWidth
    const vh = window.innerHeight
    const menuWidth = 200
    const PAD = 8

    // Position temporarily off-screen to measure height
    menu.style.left = x + "px"
    menu.style.top = "-9999px"
    root.appendChild(menu)

    const menuHeight = menu.offsetHeight

    // Handle keyboard fallback when coordinates are (0,0) or missing
    const isKeyboard = (x === 0 && y === 0) || x === null || x === undefined || y === null || y === undefined
    let left = isKeyboard ? vw - menuWidth - 18 : x
    let top = isKeyboard ? vh - menuHeight - 74 : y

    // Clamp coordinates to keep menu within viewport boundaries
    left = Math.max(PAD, Math.min(left, vw - menuWidth - PAD))
    top = Math.max(PAD, Math.min(top, vh - menuHeight - PAD))

    menu.style.left = left + "px"
    menu.style.top = top + "px"

    // Fixed bottom-right anchor — aligns with the launcher button (right:18px, bottom:18px + ~48px button).
    // CSS right/bottom keep the menu in viewport on all screen sizes; no JS clamping needed.
    const onOutside = (ev: MouseEvent) => { const p = (ev.composedPath?.() || []) as HTMLElement[]; if (!p.includes(menu)) { closeMenu(); document.removeEventListener("mousedown", onOutside) } }
    const onEsc = (ev: KeyboardEvent) => { if (ev.key === "Escape") { closeMenu(); document.removeEventListener("keydown", onEsc, true) } }
    setTimeout(() => { document.addEventListener("mousedown", onOutside); document.addEventListener("keydown", onEsc, true) }, 0)
  }

  // Right-clicks on the widget's own UI (launcher / menu / open composer / overlay) are ignored so the
  // context menu and region-drag never hijack them (right-click-paste in the description box keeps working).
  const onOwnUi = (e: MouseEvent) => {
    const path = (e.composedPath?.() || []) as HTMLElement[]
    return path.some((n) => n?.id === HOST_ID || (typeof n?.className === "string" && /klavity-(overlay|modal)/.test(n.className)))
  }

  // ── Right-click + DRAG to select a region → capture JUST that area → open the composer with it as the
  // default (first), zoomed-in screenshot. A plain right-click (no drag) still shows the menu below. ──
  async function captureRegionAndOpen(rect: Rect) {
    let shot = ""
    let shotQuality: "rendered" | "wireframe" | "real-pixel" | undefined
    let shotSuggestSharp = false
    try {
      // KLA-621 (founder's #1 use case): right-click-DRAG → take a Snap (pixel-perfect getDisplayMedia frame)
      // and CROP it to the dragged rect — nothing else. forceSnap guarantees this: reuse a live session stream
      // silently, else ONE getDisplayMedia prompt chained to this mouseup gesture, then crop to the rect. It
      // NEVER re-opens the picker for a full page and NEVER hands back a blank DOM render — the crop rect is
      // always applied, so the canvas GIS map / cross-origin iframes come through as REAL pixels. Only a
      // declined/unsupported share falls back to the DOM-render crop (which carries the steer-to-Snap nudge if
      // it's blank). The drag rect itself already painted live during the gesture (installRegionDrag), so there
      // is ZERO pre-render before the selection — the capture happens only here, after the rect is chosen.
      const r = await captureRegionCrop(rect, { forceSnap: true })
      shot = r.dataUrl
      shotQuality = r.quality
      shotSuggestSharp = r.suggestSharp
    } catch { /* fall back to an empty composer */ }
    // Bug 2 (region snapshot must show its preview): if a composer is already open, add the fresh region shot
    // straight to it — selected as the active hero + persisted — instead of calling startBugReport, whose
    // openReport() early-returns while a composer is open (which silently dropped the new shot). When no
    // composer is open (or it was minimized to the dock), startBugReport (re)opens it EXPANDED, seeded with
    // this shot as the active preview (see the seed path in openReport, which now selects the newest shot).
    // KLA-621: tag the right-click-drag region shot with its rect so Retake re-crops THIS area (not full-screen).
    const regionCapture: ShotCapture = { kind: "region", rect }
    if (shot && composer && (composer.shadowRoot.host as HTMLElement | null)?.isConnected) {
      try { composer.addCapturedShot(shot, shotQuality, undefined, shotSuggestSharp, regionCapture); return } catch { /* fall through to (re)open */ }
    }
    // KLA-412: a region shot also starts/continues an evidence session (the cropped selection becomes the
    // active shot, tagged with the current page).
    void startBugReport(shot ? { initialShot: shot, initialShotQuality: shotQuality, initialShotSuggestSharp: shotSuggestSharp, initialShotCapture: regionCapture } : undefined)
  }
  let reportArmed = true
  // KLAVITYKLA-506: the right-click takeover is ARMED SYNCHRONOUSLY (before the non-blocking config fetch
  // resolves) so it's never missing on a slow config. rightClickMode defaults to 'full' — the standing
  // behavior for existing projects. If config later sets 'off' we honor it via the LIVE checks below (skip
  // the drag/menu and let the native browser menu through) rather than skipping install entirely.
  {
    const regionDrag = installRegionDrag({
      isOwnTarget: onOwnUi,
      mount: root,                        // draw the selection rectangle inside the widget's shadow root
      shouldIgnore: () => nativePending || rightClickMode === 'off', // skip pressing for native menu / 'off'
      onRightDown: dismissMenuNow,        // close any open menu immediately at mousedown
      onDragStart: dismissMenuNow,        // safety: also dismiss if menu reappeared before threshold
      onPlainRightClick: (x, y) => {
        if (rightClickMode === 'off') return
        // suppressNextMenu() is true while pressing, so contextmenu is suppressed; show menu here on mouseup.
        if (!reportArmed) return
        reportArmed = false
        setTimeout(() => { reportArmed = true }, 400)
        showMenu(x, y)
      },
      onRegion: (rect) => { if (rightClickMode === 'off') return; void captureRegionAndOpen(rect) },
    })

    document.addEventListener("contextmenu", (e) => {
      if (rightClickMode === 'off') return                               // config opted out — native menu untouched
      if (e.shiftKey || nativePending) { nativePending = false; return }  // pass through to native menu
      if (isEditableTarget(e.target)) return                              // QPLANE-21: native menu carries spellcheck for fields
      if (isLinkTarget(e.target)) return                                  // native link menu (Open in new tab / Copy link)
      if (regionDrag.suppressNextMenu()) { e.preventDefault(); return }   // pressing or drag — suppress
      if (onOwnUi(e)) return
      // Keyboard contextmenu (no preceding mousedown) — pressing is false, show menu immediately.
      e.preventDefault()
      lastRightTarget = e.target
      if (!reportArmed) return
      reportArmed = false
      setTimeout(() => { reportArmed = true }, 400)
      showMenu(e.clientX, e.clientY)
    }, true)  // KLA-771: CAPTURE phase — some hosts (px4/qa1.px4app.com) stopPropagation() their own
              // contextmenu handler, which in the bubble phase would stop us reaching document and the
              // native menu would win. Capture runs before any host bubble/target handler.
  }

  // KLAVITYKLA: reportBtn's own click (and the right-click-drag above) are themselves clicks/mousedowns on
  // the page — if the reporter is capturing an OPEN page dropdown/menu, that click lands "outside" it and
  // the page's own click-outside-to-close handler closes the dropdown before any capture happens. A keydown
  // is not a click or mousedown, so a page's outside-click dropdown logic never sees it and the dropdown
  // survives. Alt+Shift+S runs the EXACT same entrypoint as clicking the launcher (startBugReport already
  // branches correctly on composer-open/closed/minimized — see #637 above), just without dispatching a click.
  // KD-3220: Alt+Shift+K is the "Print Screen for Klavity" key (Alt+Shift+S kept as an alias). It snaps the viewport
  // the INSTANT it is pressed — a key press moves no mouse and clicks nothing, so a hovered tooltip or an open
  // dropdown is still on screen — then opens the composer with that shot (or adds it to an open composer). Matched
  // on e.code as well as e.key: on macOS Option+Shift+K types "" (e.key), but e.code is still "KeyK".
  let hotkeyBusy = false
  const isReportHotkey = (e: KeyboardEvent) => e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey
    && (e.code === "KeyK" || e.code === "KeyS" || e.key === "k" || e.key === "K" || e.key === "s" || e.key === "S")
  document.addEventListener("keydown", (e) => {
    if (!isReportHotkey(e)) return
    // This listener is never torn down (the widget has no unmount), so if `mount()` ever ran more than once
    // on the same page (e.g. the embed script got included twice), every past instance's listener is still
    // live. Only the instance whose OWN launcher host is still attached may act — a stale instance reacting
    // too would call ITS OWN (orphaned) startBugReport/openReport and build a second, untracked composer.
    if (!host.isConnected) return
    // Deliberately NOT gated on isEditableTarget (unlike the plain 's' submit shortcut): the whole point of
    // this hotkey is capturing a page's OWN open dropdown/combobox, and a great many of those use a text
    // <input> (searchable combobox) or a native <select> as their trigger — exactly what isEditableTarget
    // matches, so that guard was blocking capture in precisely the case this exists for. It's safe to skip:
    // no browser inserts a character into a text field while Alt is held, so Alt+Shift+S can never "steal" a
    // real keystroke the way plain 's' could.
    e.preventDefault()
    if (e.repeat || hotkeyBusy) return   // holding the keys down must not stack captures
    hotkeyBusy = true
    // Render NOW, before anything (the composer opening, its focus grab) can close the page's popup.
    void startPreShot()
      .then((s) => (s ? reportWithShot(s) : void startBugReport()))
      .catch(() => void startBugReport())
      .finally(() => { hotkeyBusy = false })
  }, true)

  const banner = (text: string) => {
    let el = root.getElementById("kw-banner") as HTMLDivElement | null
    if (!el) { el = document.createElement("div"); el.id = "kw-banner"
      el.style.cssText = "max-width:240px;background:#15110d;color:#f5f3ee;border:1px solid #574f45;border-radius:10px;padding:9px 11px;font-size:12.5px;margin-bottom:8px"
      dock.appendChild(el) }
    el.textContent = text
    setTimeout(() => { if (el && el.textContent === text) safeRemove(el) }, 6000)
  }

  // "Run all Sims" / the menu's Sim chips: set the Sims to RUNNING for this user (server Run state — the same one Select Sims, the
  // dashboard Sims tab and the card's Close use), then show them on the card, watch the page and review it right away. Every way of
  // starting Sims goes through this state, so Stop always works however they were started. "all" = every Activated Sim.
  async function runSimsOnPage(simIds: string[] | 'all') {
    // AUTH GATE: the Run state and /api/sim/review need an authenticated caller (session cookie OR bearer token). On a
    // cross-origin customer site the klavity.in cookie isn't sent, so run the connect handshake FIRST.
    if (!firstParty && !getToken()) {
      banner("Connect to Klavity so your Sims can review this page…")
      const token = await openConnect()
      if (!token) { banner("Sims need a Klavity connection to review this page. Run them again to connect."); return }
    }
    try {
      const api = managedSimsApi()
      const ids = simIds === "all"
        ? (await api.load()).filter((s) => s.active !== false && s.run !== "running").map((s) => s.id)
        : simIds
      const res = ids.length ? await api.act("run", ids) : { applied: [], skipped: [], sims: await api.load() }
      if (!res.sims.some((s) => s.active !== false)) { banner("No activated Sims yet — activate one on the Klavity Sims tab."); return }
      if (!res.applied.length && res.skipped.length) banner(`Couldn't run that Sim: ${res.skipped[0].reason}.`)
      applyManagedSims(res.sims, { action: "run", applied: res.applied })
      try { window.dispatchEvent(new CustomEvent("klavity:sim-deployments-applied")) } catch { /* noop */ }
    } catch (e: any) {
      banner(e?.message || "Couldn't start the Sims — please try again.")
    }
  }

  // ── Sims on this page: Run / Stop (per user) ──────────────────────────────────────────────
  // ONE state decides which Sims run on the pages this user browses: the server Run state (/api/widget/sim-deployments →
  // prototype/lib/sim-run-state.ts). It is set from the Select Sims modal, "Run all Sims" / the menu chips, the dashboard Sims tab,
  // and the feedback card's Close. applyManagedSims() mirrors it onto the page:
  //   * the feedback card shows the RUNNING Sims; a Sim that is stopped keeps the issues it already reported but adds no new ones;
  //   * only running Sims are watched / reviewed (the server also refuses widget reviews for Sims that aren't running);
  //   * when NO Sim is running, the card closes by itself (every reported issue is already in Sim Reports);
  //   * the card's Close (×) stops every running Sim and closes the card.
  let _managedMounted = false
  async function openSimsManager() {
    // Same auth gate as runSimsOnPage: cross-origin pages need a widget token for member endpoints.
    if (!firstParty && !getToken()) {
      banner("Connect to Klavity to manage your Sims…")
      const token = await openConnect()
      if (!token) { banner("Sims need a Klavity connection. Open Select Sims again to connect."); return }
    }
    openSelectSimsModal({
      api: managedSimsApi(),
      onChange: (sims, change) => {
        applyManagedSims(sims, change)
        // Lets a host page that shows Sim status (the dashboard Sims tab) refresh it.
        try { window.dispatchEvent(new CustomEvent("klavity:sim-deployments-applied")) } catch { /* noop */ }
      },
    })
  }
  function managedSimsApi() {
    return createSelectSimsApi({
      backendUrl: cfg.backendUrl,
      projectId: cfg.projectId,
      getToken,
      fetch: (input, init) => fetchWithTimeout(input, init),
    })
  }
  /**
   * The page image for a Sims review, or null when the render degraded. On a heavy page the full-page DOM
   * render can exceed the renderer budget; capture.ts then falls back to the fetch-free WIREFRAME painter,
   * which draws boxes and partial text. That is not the page — a Sim reviewing it reports empty cards that
   * are full on screen. Returning null makes the caller skip the review instead of paying for a false one.
   */
  async function simsPageCapture(): Promise<string | null> {
    const shot = await safeToPngFullPageWithQuality({
      filter: notKlavityChrome,
      timeoutMs: SIMS_CAPTURE_TIMEOUT_MS,
      // Fonts ARE embedded (no skipFonts). Without the page's own face the clone renders in a fallback with
      // different metrics, and text that fits on screen wraps in the capture — PX4's agreement references
      // broke as "C-" / "TEST_9" across two lines. The Sim then reviews a layout the user never saw.
      // Pinned to 1x: dropping skipFonts would otherwise raise the default ratio to the device DPR, and a
      // 1920x4214 page at 2x is a 4x canvas that would eat the capture budget we just widened.
      pixelRatio: 1,
      // Never let the generic icon-ligature guess delete record identifiers (see capture.ts).
      blankGenericLigatures: false,
    })
    if (shot.quality === "wireframe" || shot.blank) {
      try { console.warn(`[Klavity] Sims: skipping review — capture degraded (${shot.quality}${shot.blank ? ", blank" : ""})`) } catch { /* noop */ }
      return null
    }
    return shot.dataUrl
  }

  // Signature of the running set — lets a sync skip no-op re-applies. null until the first sync.
  let _managedSig: string | null = null

  // The last page this TAB reviewed. A full-page navigation and a refresh both start a new JS context, so _managedSig is
  // null in either case and the two are indistinguishable from memory alone — which is why planManagedSync's deliberate
  // "no review on reload" rule also swallowed real navigations and left the new page unanalysed. sessionStorage survives a
  // page load and dies with the tab, exactly the scope needed (same mechanism record-bridge.ts already uses to carry a
  // recording across pages). pathname+search only: an anchor jump is the same page, and SPA routes are the watcher's job.
  const SIMS_LAST_PAGE_KEY = "klav:sims:last-page"
  // Includes the hash: a hash route is a distinct view (the dashboard's own nav uses #tickets / #sims / …), and this must
  // agree with sims-live's pageKeyOf or a reload of #sims would be mistaken for one of #tickets.
  function simsPageKey(): string {
    try {
      const h = location.hash && location.hash !== "#" ? location.hash : ""
      return (location.pathname || "/") + (location.search || "") + h
    } catch { return "/" }
  }
  /** The page this tab last reviewed, or null when storage is unreadable (then the landing planner changes nothing). */
  function simsLastReviewedPage(): string | null {
    try { return sessionStorage.getItem(SIMS_LAST_PAGE_KEY) ?? "" } catch { return null }
  }
  function markSimsPageReviewed(): void {
    try { sessionStorage.setItem(SIMS_LAST_PAGE_KEY, simsPageKey()) } catch { /* storage blocked — keep prior behaviour */ }
  }

  // Run / Stop can also change OUTSIDE this page — the dashboard Sims tab, another tab, or before a reload. Re-read the server
  // state on load, when the tab regains focus, on a light poll while Sims run here, and when the dashboard announces a change
  // ("klavity:sim-deployments-changed"). A reload restores the running Sims WITHOUT an extra AI review; a Sim started elsewhere
  // reviews the page right away.
  let _managedSyncing = false
  async function syncManagedSims() {
    if (_managedSyncing || rightClickMode !== "full" || (!firstParty && !getToken())) return
    _managedSyncing = true
    try {
      const sims = await managedSimsApi().load()
      const plan = planManagedSync(_managedSig, sims)
      if (plan.kind === "skip") { _managedSig = plan.sig; return }
      // A FIRST sync on a page this tab has not reviewed is a navigation, not a refresh: the running Sims must review it.
      // Refreshing the same page still reviews nothing, which is what the original rule was protecting. planManagedSync is
      // untouched; the landing decision is a separate pure planner fed by this tab's stored page.
      const applied = planLandingReview({
        firstSync: _managedSig === null,
        lastPage: simsLastReviewedPage(),
        pageNow: simsPageKey(),
        fresh: plan.fresh,
        running: sims.filter(isSimRunning).map((s) => s.id),
      })
      applyManagedSims(sims, { action: applied.length ? "run" : "stop", applied })
    } catch { /* best-effort: the page keeps its current Sims */ }
    finally { _managedSyncing = false }
  }
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    const syncSoon = () => { if (document.visibilityState !== "hidden") void syncManagedSims() }
    window.addEventListener("klavity:sim-deployments-changed", syncSoon)
    window.addEventListener("focus", syncSoon)
    document.addEventListener("visibilitychange", syncSoon)
    // Poll only while Sims are running on this page.
    setInterval(() => { if (_managedSig) syncSoon() }, 20_000)
    setTimeout(syncSoon, 1500) // after the project config (rightClickMode) has loaded
  }

  // The card's Close (×): stop every Sim this user has running and close the card. Nothing is lost — each issue was saved to
  // Sim Reports the moment its Sim reported it.
  async function closeSimsCard() {
    _simsWatchCtrl?.stop()
    _simsWatchCtrl = null
    try { (window as any).KlavitySims?.undeploy?.() } catch { /* never break page */ }
    _managedMounted = false
    _deployedSims = []
    let sims: ManagedSim[] | null = null
    try { sims = (await managedSimsApi().act("stop_all")).sims } catch { /* the server also skips stopped Sims; retry on next sync */ }
    _managedSig = sims ? managedSigOf(sims) : ""
    banner("Sims stopped. Every issue they reported is in Sim Reports.")
    try { window.dispatchEvent(new CustomEvent("klavity:sim-deployments-applied")) } catch { /* noop */ }
  }

  // The feedback card's "Sims" menu: every Sim with Run / Stop (and Run / Stop selected). Same per-user Run state as Select Sims;
  // each action is applied to the page right away (a started Sim reviews now, a stopped one stops; none left → the card closes).
  function cardSimControls() {
    const toCard = (list: ManagedSim[]) => list.map((s) => ({
      id: s.id, name: s.name, role: s.role, initials: s.initials ?? null, accent: s.accent ?? null,
      active: s.active !== false, running: isSimRunning(s),
    }))
    const act = async (action: "run" | "stop", ids: string[]) => {
      const res = await managedSimsApi().act(action, ids)
      applyManagedSims(res.sims, { action, applied: res.applied })
      try { window.dispatchEvent(new CustomEvent("klavity:sim-deployments-applied")) } catch { /* noop */ }
      if (!res.applied.length && res.skipped.length) throw new Error(`Couldn't ${action}: ${res.skipped[0].reason}.`)
      return toCard(res.sims)
    }
    return {
      list: async () => toCard(await managedSimsApi().load()),
      run: (ids: string[]) => act("run", ids),
      stop: (ids: string[]) => act("stop", ids),
    }
  }

  function applyManagedSims(sims: ManagedSim[], change: { action: ManagedSimAction; applied: string[] }) {
    _managedSig = managedSigOf(sims)
    // A Sim Deactivated on the dashboard Sims tab never runs, whatever its Run state.
    const running = sims.filter(isSimRunning)
    const kl = (window as any).KlavitySims
    _simsWatchCtrl?.stop()
    _simsWatchCtrl = null
    if (!running.length) {
      // Nothing running → the card closes by itself (its issues are already in Sim Reports).
      if (_managedMounted) {
        try { kl?.undeploy?.() } catch { /* never break page */ }
        if (change.action === "stop" || change.action === "stop_all") banner("All Sims are stopped. Their reported issues are in Sim Reports.")
      }
      _managedMounted = false
      _deployedSims = []
      return
    }
    const descriptors = running.map((s) => ({ id: s.id, name: s.name, initials: s.initials || undefined, accent: s.accent || undefined }))
    // Update the card in place: a stopped Sim keeps its earlier findings; a started one is added. (Mounts the card if needed.)
    const cardOpts = { onClose: () => void closeSimsCard(), simControls: cardSimControls() }
    try {
      if (kl?.updateSims) kl.updateSims(descriptors, cardOpts)
      else kl?.deploy?.(running.map((s) => s.id), descriptors, cardOpts)
    } catch { /* never break page */ }
    _managedMounted = true
    _deployedSims = descriptors
    _simsWatchCtrl = startSimsWatch({
      backendUrl: cfg.backendUrl,
      projectId: cfg.projectId,
      simIds: running.map((s) => s.id),
      // FULL PAGE. A viewport-only capture was tried to explain a mangled PX4 render, but measurement
      // disproved that: modern-screenshot bakes getComputedStyle onto every cloned node, so the clone's
      // geometry is identical whatever render box it is given (verified at 1280x800 vs 1280x1959 — same
      // heights, same tops, scrollers still clipped). Render size is not the cause, and the Sims are meant
      // to review the whole page, so full page it is.
      captureViewport: simsPageCapture,
      bearerToken: getToken() || undefined,
      runScope: "widget",
    })
    // Sims that just started review the current page right away — a beat AFTER the click has painted. The review starts with a
    // full-page screenshot, which is heavy on a big page; starting it in the same tick froze the modal / card mid-update and made
    // Run feel slow. (The Run itself is already done — this is only the first review.)
    if (change.action === "run") {
      const fresh = change.applied.filter((id) => running.some((s) => s.id === id))
      if (fresh.length) {
        // Remember the page BEFORE the review runs: an immediate refresh must not buy a second AI call, and marking it
        // here (rather than on success) keeps a failed review from re-firing on every subsequent sync tick.
        markSimsPageReviewed()
        const start = () => void bootReview(fresh)
        const ric = (window as any).requestIdleCallback as undefined | ((cb: () => void, o?: { timeout: number }) => void)
        setTimeout(() => (ric ? ric(start, { timeout: 1200 }) : start()), 350)
      }
    }
  }

  // Capture the current viewport and POST to /api/sim/review immediately.
  // This is the "boot" review triggered right after Deploy — no waiting for scroll or mutation.
  async function bootReview(simIds: string[] | 'all') {
    // KD-1465: report the run's phase to the Sims feedback panel (analysing → running → completed/failed).
    const runStatus = (s: "analysing" | "running" | "completed" | "failed") => {
      try { (window as any).KlavitySims?.setRunStatus?.(s) } catch { /* never break page */ }
    }
    runStatus("analysing")
    try {
      const benchStart = benchNow()
      const captureStart = benchNow()
      // The page this boot review is for, captured up front so its findings group under it.
      const bootHref = typeof location !== "undefined" ? location.href : ""
      const targetViewport = {
        scrollX: window.scrollX || 0,
        scrollY: window.scrollY || 0,
        width: window.innerWidth || 1,
        height: window.innerHeight || 1,
      }
      const shot = await Promise.race([
        // FULL PAGE (KLAVITYKLA-404), matching the watch loop: the Sim's first reaction covers the whole
        // page, bounded by MAX_FULLPAGE_CAPTURE_HEIGHT.
        simsPageCapture(),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error("capture timeout")), SIMS_CAPTURE_TIMEOUT_MS + 5_000)),
      ])
      // Degraded render — don't spend an AI review on a wireframe of the page.
      if (shot == null) { runStatus("completed"); return }
      const captureMs = benchNow() - captureStart
      const body: Record<string, unknown> = {
        url: location.href,
        screenshotDataUrl: shot,
        domSig: null,
        adhoc: true,
        projectId: cfg.projectId,
        // Only Sims this user has set to Run are reviewed (a Sim stopped meanwhile is skipped by the server).
        runScope: "widget",
      }
      if (simIds !== 'all') body.simIds = simIds
      const headers: Record<string, string> = { 'content-type': 'application/json' }
      if (getToken()) headers.authorization = `Bearer ${getToken()}`
      runStatus("running")
      const networkStart = benchNow()
      const res = await fetchWithTimeout(cfg.backendUrl + '/api/sim/review', {
        method: 'POST', headers, credentials: 'include', body: JSON.stringify(body),
      }, SIM_REVIEW_FETCH_TIMEOUT_MS)
      // 401 on a cross-origin site means our widget token is missing/expired. Drop it and prompt a
      // reconnect instead of leaving the Sims floating but silent (the original "sims do nothing" bug).
      if (res.status === 401 && !firstParty) {
        clearToken()
        banner("Your Klavity connection expired — deploy Sims again to reconnect.")
        runStatus("failed")
        return
      }
      if (!res.ok) {
        runStatus("failed")
        // KD-3247: the server refused a blank screenshot (no review ran, no report was filed).
        if (res.status === 422) {
          const err = await res.json().catch(() => ({} as { reason?: string }))
          if (err?.reason === "blankScreenshot") banner("Couldn't capture this page yet — the Sims will review it when the page changes or you scroll.")
        }
        return
      }
      const data = await res.json().catch(() => ({}))
      const networkMs = benchNow() - networkStart
      if (!data?.ok || !Array.isArray(data.reviews)) { runStatus("failed"); return }
      const kl = (window as any).KlavitySims
      const renderStart = benchNow()
      let observations = 0
      for (const review of data.reviews) {
        const rawObs: unknown[] = Array.isArray(review.observations) ? review.observations : (Array.isArray(review.reactions) ? review.reactions : [])
        // Server returns SimObservation with .observation (text) field; sims-live.ts LiveObservation expects .text.
        const liveObs = rawObs.map((r: any) => ({
          text: r.observation ?? r.text ?? '',
          sentiment: r.sentiment,
          priority: r.priority,
          region: r.region,
          suggestedBug: r.suggestedBug,
          targetViewport,
          // Group this review's findings under the page it was taken on (see sims-live pageKeyOf).
          pageUrl: bootHref,
        }))
        observations += liveObs.length
        _issueCount += liveObs.length
        try { kl?.renderFeedback?.(review.simId, review.simName ?? '', liveObs) } catch { /* never break page */ }
      }
      const renderMs = benchNow() - renderStart
      const totalMs = benchNow() - benchStart
      updateIssueCounter()
      runStatus("completed")
      const server = data.timing?.simReview
      const domNodes = reactionNodeCount()
      console.log(
        `[bench-sim-review] client trigger=boot captureMs=${benchMs(captureMs)} networkMs=${benchMs(networkMs)} ` +
        `serverTotalMs=${server?.totalMs ?? '?'} serverReceiveToReviewDoneMs=${server?.receiveToReviewDoneMs ?? '?'} ` +
        `serverReviewMs=${server?.reviewMs ?? '?'} renderMs=${benchMs(renderMs)} totalMs=${benchMs(totalMs)} ` +
        `sims=${data.reviews.length} observations=${observations} domNodes=${domNodes}`,
      )
    } catch (e) {
      runStatus("failed") /* non-fatal: boot review is best-effort */
      // KD-3247: the page rendered blank in every capture strategy — no empty screenshot was sent (that used to
      // file false "blank page" Sim Reports). Say so; the watch loop retries on the next scroll / page change.
      if ((e as { name?: string } | null)?.name === "BlankCaptureError") {
        banner("Couldn't capture this page yet — the Sims will review it when the page changes or you scroll.")
      }
    }
  }

  // Opens the Klavity connect popup and resolves with the minted widget token, or "" if the user
  // closed/cancelled the popup or it timed out. Awaitable so callers that require auth (Sims review)
  // can gate on a real token instead of silently 401ing. Fire-and-forget callers (report login gate)
  // still work — the token is stored via setToken() the moment it arrives.
  function openConnect(): Promise<string> {
    // Attribution on the connect entry point too — captures where the connect handshake was launched
    // from (utm_source=host). Existing project/origin query params are preserved by the helper.
    const connectBase = cfg.backendUrl + "/widget-connect?project=" + encodeURIComponent(cfg.projectId)
      + "&origin=" + encodeURIComponent(location.origin)
    const u = klavityAttributionUrl(connectBase, { campaign: "widget_connect", medium: "widget", ref: cfg.projectId })
    const w = window.open(u, "klavity-connect", "width=380,height=460")
    return new Promise<string>((resolve) => {
      let settled = false
      const finish = (token: string) => {
        if (settled) return
        settled = true
        window.removeEventListener("message", onMsg)
        clearInterval(poll)
        clearTimeout(timer)
        resolve(token)
      }
      const onMsg = (ev: MessageEvent) => {
        if (ev.origin !== cfg.backendUrl) return
        if (ev.data && ev.data.type === "klavity-widget-token" && ev.data.token) {
          setToken(ev.data.token)
          try { w && w.close() } catch {}
          finish(ev.data.token)
        }
      }
      window.addEventListener("message", onMsg)
      // User closed the popup without connecting → resolve with whatever token we have (usually "").
      const poll = setInterval(() => { if (w && w.closed) finish(getToken()) }, 500)
      // Safety: never leave an awaiting caller hanging if the popup gets stuck.
      const timer = setTimeout(() => finish(getToken()), 3 * 60_000)
    })
  }

  // Boot — SINGLE primary CTA. The floating launcher always shows "Report a bug". The Sims-review dock
  // now lives exclusively in SimsLive after "Deploy all Sims". The old authenticated mini dock rendered
  // a second avatar stack and a second review control in the same corner, so it is intentionally gone.
  ;(window as any).KlavityWidget = { mount, identify, setMetadata }

  if (typeof window !== "undefined") {
    const flushCurrentComposerDraft = () => {
      if (!composer || !(composer.shadowRoot.host as HTMLElement | null)?.isConnected) return
      if (composerFiled) return // KD-1004: the open composer is only showing its "sent" screen — nothing to keep
      const descEl = composer.shadowRoot.getElementById("klavity-desc") as HTMLTextAreaElement | null
      const titleEl = composer.shadowRoot.getElementById("klavity-title") as HTMLInputElement | null
      saveDraft(cfg.projectId, evOrigin, {
        desc: descEl?.value ?? evSession?.desc ?? "",
        title: titleEl?.value ?? evSession?.title ?? "",
        isOpen: true,
      })
    }
    window.addEventListener("beforeunload", flushCurrentComposerDraft)
    window.addEventListener("pagehide", flushCurrentComposerDraft)
  }

  // ── "Record me" across navigation: the bridge to the recorder window. Created on every page so a recording
  // started on an earlier page of this tab re-attaches here (REC bar + Stop). A video that finishes once the
  // original composer is gone reopens the report — with the in-progress evidence session + draft — attached.
  // Only for embeds that opted in to the recorder window — elsewhere no bridge exists and nothing changes.
  let arrivedRecordings: ReportRecording[] = []
  let arrivedMultiId: string | null = null // KD-3080: the arrived clip that is a "Report Multiple Issues" walkthrough
  const recBridge = !useRecorderWindow ? null : createRecordBridge({
    backendUrl: cfg.backendUrl,
    projectId: cfg.projectId,
    notify: (text) => evBanner(text),
    onRecordingArrived: (rec, purpose) => {
      arrivedRecordings.push(rec)
      if (purpose === 'multi' && rec.id) arrivedMultiId = rec.id
      if (composer && (composer.shadowRoot.host as HTMLElement | null)?.isConnected) {
        evBanner("Your recording is ready — it will be attached the next time you open the report.")
        return
      }
      void (async () => {
        const initialRecordings = arrivedRecordings
        arrivedRecordings = []
        let active: EvidenceSession | null = null
        try { active = await getActiveSession(cfg.projectId, evOrigin) } catch { active = null }
        const draft = loadDraft(cfg.projectId, evOrigin)
        if (active) {
          evSession = active
          if (evDockEl) evDockEl.style.display = "none"
          openReport("bug", { evidence: { session: active }, initialDescription: draft?.desc || active.desc, initialTitle: draft?.title || active.title, initialRecordings })
        } else {
          openReport("bug", { initialDescription: draft?.desc, initialTitle: draft?.title, initialRecordings })
        }
      })()
    },
  })

  // ── KLA-412: on load, resume a still-fresh evidence session (survives navigation/reload)
  // If the composer was open when refreshed, re-opens it; otherwise displays the in-progress dock.
  void (async () => {
    try {
      const draft = loadDraft(cfg.projectId, evOrigin)
      let active = await getActiveSession(cfg.projectId, evOrigin)
      if (!active && draft && (draft.desc || draft.title || draft.isOpen)) {
        active = await startOrContinue(cfg.projectId, evOrigin)
      }
      if (active && draft) {
        if (draft.desc !== undefined && (!active.desc || (draft.updatedAt ?? 0) >= (active.updatedAt ?? 0))) {
          active.desc = draft.desc
        }
        if (draft.title !== undefined && (!active.title || (draft.updatedAt ?? 0) >= (active.updatedAt ?? 0))) {
          active.title = draft.title
        }
        if (draft.isOpen !== undefined) {
          active.isOpen = draft.isOpen
        }
      }
      if (active?.walk?.active && walkRunsInThisTab()) {
        // KD-3151: the page changed in the middle of a walkthrough → straight back to marking issues.
        evSession = active
        await configReady
        await resumeEvidence()
      } else if (active && hasEvSessionContent(active)) {
        evSession = active
        showEvDock()
      }
    } catch { /* IndexedDB unavailable — normal launcher stands */ }
  })()

  // KLAVITYKLA-506: the launcher + right-click above were already created/armed SYNCHRONOUSLY (present
  // before this point), so they never wait on config. We await the non-blocking config here only so a
  // caller that awaits mount() (e.g. tests) sees the theming/composer overrides applied. configReady always
  // resolves (its fetch is wrapped in try/catch), so a slow/failed config can never hang mount().
  await configReady
}

// ── Non-blocking background-upload REPORTS PANEL ──────────────────────────────────────────────────
// Lives at the WIDGET layer (its OWN shadow host on document.body) so it PERSISTS after the report modal +
// backdrop dismiss on Submit — the page is never blocked while a (possibly 16MB+) recording uploads; the user can
// scroll/click/file another report meanwhile.
// KD-3092: every report filed this session is a ROW inside ONE "Your reports" panel (bottom-right) instead of its
// own auto-vanishing toast — the toast disappeared ~4s after "Report sent", so with several tickets (e.g. a
// multi-issue report) the reporter could not see all the ticket IDs. The panel stays until the reporter closes it
// with its × ; each row shows its ticket ID as a link straight to that ticket. Row states:
//   • uploading — spinner + progress bar + "screenshot + recording · 9.8 / 16 MB" byte readout
//   • success   — screenshot thumbnail + "Report sent" + ticket-ID link + "Open in Klavity"
//   • failure   — "Upload didn't finish · Retry" (Retry re-sends the RETAINED payload — no re-capture)
// Closing the panel while a report is still uploading only hides it: it comes back when that report finishes, so a
// ticket ID is never missed. Dynamic values go in via textContent/href (never innerHTML) — XSS-safe.
const TRAY_BOTTOM_PX = 78   // clears the launcher button

function pillDisplayRef(issueKey: string): string {
  const m = /^fb_([0-9a-f]{8})[0-9a-f-]+$/i.exec(issueKey)
  return m ? "fb_" + m[1] : issueKey
}
// KLA-766: prefer the reporter-friendly ticket key (KLA-123) the server minted in the deep-link
// permalink (/<slug>/<KEY>-<n>) over the opaque fb_ id — same shape + rule as the composer's friendlyRef.
// Falls back to the shortened fb_ (pillDisplayRef) only when the URL carries nothing friendlier.
const PILL_KEY_SHAPE = /^[A-Za-z][A-Za-z0-9]{1,9}-\d+$/
function pillRefFromUrl(u: string | null | undefined): string {
  if (!u) return ""
  try {
    const p = new URL(u)
    if (p.protocol !== "https:" && p.protocol !== "http:") return ""
    const seg = p.pathname.split("/").filter(Boolean).pop() || ""
    return PILL_KEY_SHAPE.test(seg) ? seg : ""
  } catch { return "" }
}
function pillFriendlyRef(issueKey: string, issueUrl?: string | null): string {
  return pillRefFromUrl(issueUrl) || pillDisplayRef(issueKey)
}
function pillSafeHttpUrl(u: string | null | undefined): string {
  if (!u) return ""
  try { const p = new URL(u); return p.protocol === "https:" || p.protocol === "http:" ? p.href : "" } catch { return "" }
}
// #651: sanitise the thumbnail source for the success toast — only a data:image/* URL (the composer's own
// captured screenshot) or an http(s) image URL is allowed; everything else yields "" → 'K' mark fallback.
// Prevents an attacker-supplied javascript:/other-scheme string from ever landing in an <img src>.
function pillSafeImageSrc(u: string | null | undefined): string {
  if (!u) return ""
  if (/^data:image\//i.test(u)) return u
  try { const p = new URL(u); return p.protocol === "https:" || p.protocol === "http:" ? p.href : "" } catch { return "" }
}
function fmtMB(bytes: number): string { return (bytes / 1048576).toFixed(1) }

// A rough total-bytes estimate from the retained payload, used for the pill's initial "0 / N MB"
// readout before the browser reports the real on-the-wire total. dataUrl base64 decodes to ~0.75×
// its string length; recordings carry an exact byte count.
function estimatePayloadBytes(p: { screenshots?: string[]; recordings?: Array<{ bytes: number }>; files?: Array<{ dataUrl: string; blob?: Blob }> }): number {
  let n = 0
  for (const s of p.screenshots || []) n += Math.round(s.length * 0.75)
  for (const r of p.recordings || []) n += r.bytes || 0
  for (const f of p.files || []) n += f.blob ? f.blob.size : Math.round((f.dataUrl?.length || 0) * 0.75)
  return n
}
// Human label of what's riding along, e.g. "screenshot + recording".
function describePayloadParts(p: { screenshots?: string[]; recordings?: unknown[]; files?: unknown[] }): string {
  const parts: string[] = []
  if (p.screenshots && p.screenshots.length) parts.push(p.screenshots.length > 1 ? "screenshots" : "screenshot")
  if (p.recordings && p.recordings.length) parts.push(p.recordings.length > 1 ? "recordings" : "recording")
  if (p.files && p.files.length) parts.push(p.files.length > 1 ? "files" : "file")
  return parts.length ? parts.join(" + ") : "report"
}

export interface UploadPill {
  uploading: () => void
  progress: (pct: number, loaded?: number, total?: number) => void
  success: (issueKey: string, issueUrl: string) => void
  failure: (onRetry: () => void, message?: string, retryLabel?: string) => void
  /** Automatic retry in progress: "Retrying… (2/3)" + why. */
  retrying: (attempt: number, maxAttempts: number, reason: string) => void
  /** The server is still processing THIS report (an earlier attempt owns it): checking again shortly — not a failure, not a new attempt. */
  waiting: (nextCheckMs: number, waitedMs: number) => void
  /** The ticket exists but `missing` files didn't reach storage; Retry re-sends only those. */
  partial: (missing: number, onRetry: () => void) => void
  dismiss: () => void
}

type TrayRow = { el: HTMLElement; busy: () => boolean }
type Tray = { host: HTMLElement; panel: HTMLElement; list: HTMLElement; summary: HTMLElement; rows: TrayRow[]; refresh: () => void }
let _tray: Tray | null = null

function trayCss(): string {
  return `
    .tray{pointer-events:auto;display:flex;flex-direction:column;width:360px;max-width:calc(100vw - 36px);max-height:min(70vh,560px);background:linear-gradient(180deg,#fbf7f0,#f2ece1);color:#2a2119;border:1px solid #e4dccd;border-radius:16px;box-shadow:0 22px 46px -16px rgba(40,30,20,.55);font:13px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:klp-in .22s cubic-bezier(.16,1,.3,1) both;overflow:hidden}
    .tray[hidden]{display:none}
    @keyframes klp-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
    @keyframes klp-sp{to{transform:rotate(360deg)}}
    @keyframes klp-pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
    .hd{display:flex;align-items:center;gap:9px;padding:12px 12px 10px 14px;border-bottom:1px solid #e6ddcd}
    .klogo{width:20px;height:20px;flex:0 0 auto;border-radius:5px;background:#6366f1;color:#fff;display:inline-grid;place-items:center;font-weight:800;font-size:11px}
    .hd .tt{flex:1;min-width:0}
    .hd .tt b{display:block;font-size:14.5px;font-weight:800;letter-spacing:-.01em}
    .hd .tt .sm{display:block;color:#6b5f4e;font-size:12px}
    .tray-x{flex:0 0 auto;width:28px;height:28px;border-radius:8px;border:0;background:transparent;color:#8a7c66;cursor:pointer;display:grid;place-items:center;font-size:18px;line-height:1;padding:0}
    .tray-x:hover{background:#eadfce;color:#2a2119}
    .tray-x:focus-visible{outline:2px solid #6366f1;outline-offset:1px}
    .rows{overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:8px}
    .pill{position:relative;display:flex;align-items:center;gap:11px;background:#fffdf9;border:1px solid #e9e0d0;border-radius:12px;padding:10px 11px 12px}
    .ic{width:22px;height:22px;flex:0 0 auto;display:grid;place-items:center;color:#6b5f4e}
    .ic svg{width:18px;height:18px}
    .spin{width:16px;height:16px;border:2px solid rgba(99,102,241,.25);border-top-color:#6366f1;border-radius:50%;animation:klp-sp .8s linear infinite}
    .tx{flex:1;min-width:0}
    .tx b{font-weight:700;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13.5px}
    .tx .sub{color:#6b5f4e;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;margin-top:2px}
    .prog{position:absolute;left:11px;right:11px;bottom:5px;height:3px;background:rgba(0,0,0,.07);border-radius:999px;overflow:hidden}
    .prog>i{display:block;height:100%;background:linear-gradient(90deg,#6366f1,#818cf8);width:0;border-radius:999px;transition:width .2s ease}
    .pill.err{background:#fff4f4;border-color:#f3c9c9}
    .pill.err .ic{color:#b42318}
    a{color:#6366f1;text-decoration:none;font-weight:700}
    a:hover{text-decoration:underline}
    .pill.ok .thumbwrap{position:relative;flex:0 0 auto;display:block}
    .pill.ok .thumb{display:block;width:56px;height:42px;border-radius:8px;object-fit:cover;object-position:top left;border:1px solid #d9cfbc;background:#e9e1d2}
    .pill.ok .thumb.kmark{display:grid;place-items:center;font-weight:800;color:#6366f1;background:#eef0ff;font-size:20px;line-height:1}
    .pill.ok .badge{position:absolute;right:-6px;bottom:-6px;width:20px;height:20px;border-radius:50%;background:#16a34a;color:#fff;display:grid;place-items:center;border:2px solid #fffdf9;animation:klp-pop .5s cubic-bezier(.16,1,.3,1) .12s both}
    .pill.ok .badge svg{width:11px;height:11px;stroke:currentColor;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
    .pill.ok .tx .sub{white-space:normal}
    .refc{font-family:ui-monospace,Menlo,monospace;background:#eadfce;padding:1px 6px;border-radius:5px;color:#4a3f2e;font-weight:700}
    a.refc{color:#3f3fbf}
    a.refc:hover{background:#e0e1ff;text-decoration:none}
    a.open{white-space:nowrap}
    @media (prefers-reduced-motion: reduce){.tray,.spin,.prog>i,.pill.ok .badge{animation:none!important;transition:none!important}}
  `
}

// The single "Your reports" panel — created on the first report, reused by every later one.
function getTray(): Tray {
  if (_tray && _tray.host.isConnected) return _tray
  const host = document.createElement("div")
  host.setAttribute("data-klavity-ui", "report-tray")
  host.style.cssText = `position:fixed;right:18px;bottom:${TRAY_BOTTOM_PX}px;z-index:2147483646;pointer-events:none`
  document.body.appendChild(host)
  const root = host.attachShadow({ mode: "open" })
  const style = document.createElement("style"); style.textContent = trayCss(); root.appendChild(style)
  const panel = document.createElement("div"); panel.className = "tray"
  panel.setAttribute("role", "region"); panel.setAttribute("aria-label", "Your reports")
  const hd = document.createElement("div"); hd.className = "hd"
  const logo = document.createElement("span"); logo.className = "klogo"; logo.textContent = "K"
  const tt = document.createElement("span"); tt.className = "tt"
  const h = document.createElement("b"); h.textContent = "Your reports"
  const summary = document.createElement("span"); summary.className = "sm"; summary.setAttribute("aria-live", "polite")
  tt.append(h, summary)
  const x = document.createElement("button"); x.type = "button"; x.className = "tray-x"; x.textContent = "×"
  x.setAttribute("aria-label", "Close"); x.title = "Close"
  hd.append(logo, tt, x)
  const list = document.createElement("div"); list.className = "rows"
  panel.append(hd, list)
  root.appendChild(panel)
  const tray: Tray = {
    host, panel, list, summary, rows: [],
    refresh: () => {
      const n = tray.rows.length
      if (!n) { safeRemove(host); if (_tray === tray) _tray = null; return }
      const sent = tray.rows.filter((r) => r.el.dataset.sent === "1").length
      const busy = tray.rows.filter((r) => r.busy()).length
      const failed = n - sent - busy
      const parts: string[] = []
      parts.push(n === 1 ? (sent ? "1 sent" : busy ? "Sending…" : "Not sent yet") : `${sent} of ${n} sent`)
      if (n > 1 && busy) parts.push(`${busy} uploading`)
      if (failed) parts.push(`${failed} need${failed === 1 ? "s" : ""} attention`)
      summary.textContent = parts.join(" · ")
    },
  }
  // × : close the panel. Finished reports leave with it; one still uploading keeps going and brings the panel
  // back when it finishes, so its ticket ID is never missed.
  x.addEventListener("click", () => {
    tray.rows = tray.rows.filter((r) => { if (r.busy()) return true; safeRemove(r.el); return false })
    if (tray.rows.length) panel.hidden = true
    tray.refresh()
  })
  _tray = tray
  return tray
}

export function createUploadPill(opts: { totalBytesHint?: number; label?: string; thumbnail?: string } = {}): UploadPill {
  const pill = document.createElement("div"); pill.className = "pill"
  const ic = document.createElement("span"); ic.className = "ic"
  const tx = document.createElement("span"); tx.className = "tx"
  const title = document.createElement("b")
  const sub = document.createElement("span"); sub.className = "sub"
  tx.append(title, sub)
  const prog = document.createElement("div"); prog.className = "prog"
  const progFill = document.createElement("i"); prog.appendChild(progFill)
  pill.append(ic, tx, prog)

  let busy = true
  let removed = false
  const row: TrayRow = { el: pill, busy: () => busy }
  // A row changed state: make sure it is in the (possibly re-created) panel, show the panel when the row just
  // FINISHED (it may have been closed while this was uploading) and refresh the summary.
  const changed = (reveal: boolean) => {
    if (removed) return
    const t = getTray()
    if (!t.rows.includes(row)) { t.rows.push(row); t.list.appendChild(pill) }
    if (reveal) t.panel.hidden = false
    t.refresh()
    if (reveal && !busy) { try { pill.scrollIntoView({ block: "nearest" }) } catch { /* not in a layout engine */ } }
  }

  let totalBytes = opts.totalBytesHint || 0
  const label = opts.label || "report"
  // #651: the report's own captured screenshot (raw data URL), rendered as the row's thumbnail once sent.
  // Only http(s)/data image URLs are honoured; anything else falls back to the Klavity 'K' mark tile.
  const thumbnail = pillSafeImageSrc(opts.thumbnail)

  const remove = () => {
    removed = true
    safeRemove(pill)
    const t = _tray
    if (t) { t.rows = t.rows.filter((r) => r !== row); t.refresh() }
  }

  const restoreIc = () => { const tw = pill.querySelector(".thumbwrap"); if (tw) pill.replaceChild(ic, tw) }
  const setSpinner = () => { restoreIc(); ic.textContent = ""; const s = document.createElement("span"); s.className = "spin"; ic.appendChild(s) }
  const setIcon = (name: string) => { restoreIc(); ic.innerHTML = icon(name, { size: 18 }) } // static icon SVG, no user data

  const uploading = () => {
    pill.classList.remove("ok", "err"); delete pill.dataset.sent
    busy = true
    sub.style.whiteSpace = ""; sub.title = ""   // undo the wrapped, long failure explanation
    setSpinner()
    title.textContent = "Uploading your report…"
    sub.textContent = totalBytes ? `${label} · 0 / ${fmtMB(totalBytes)} MB` : label
    prog.style.display = ""
    progFill.style.width = "0"
    changed(false)
  }

  const progress = (pct: number, loaded?: number, total?: number) => {
    if (total) totalBytes = total
    progFill.style.width = Math.max(0, Math.min(100, pct)) + "%"
    if (typeof loaded === "number" && totalBytes) sub.textContent = `${label} · ${fmtMB(loaded)} / ${fmtMB(totalBytes)} MB`
  }

  // The ticket-ID chip — a link straight to that ticket when the server gave us its URL.
  const refChip = (ref: string, linkUrl: string): HTMLElement => {
    const r = linkUrl ? document.createElement("a") : document.createElement("span")
    r.className = "refc"; r.textContent = ref
    if (linkUrl) { const a = r as HTMLAnchorElement; a.href = linkUrl; a.target = "_blank"; a.rel = "noopener"; a.title = `Open ${ref}` }
    return r
  }

  const success = (issueKey: string, issueUrl: string) => {
    busy = false
    pill.classList.remove("err"); pill.classList.add("ok"); pill.dataset.sent = "1"
    // #651 Option D: the captured-screenshot thumbnail (green 'sent' check badge overlapping it) replaces the
    // status icon. No shot → the Klavity 'K' mark tile.
    const thumbWrap = document.createElement("span"); thumbWrap.className = "thumbwrap"
    let thumbEl: HTMLElement
    if (thumbnail) {
      const img = document.createElement("img"); img.className = "thumb"; img.src = thumbnail; img.alt = ""
      thumbEl = img
    } else {
      const t = document.createElement("span"); t.className = "thumb kmark"; t.textContent = "K"; thumbEl = t
    }
    const badge = document.createElement("span"); badge.className = "badge"
    // static check glyph (no user data) — inline SVG, no emoji (CI emoji guard)
    badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
    thumbWrap.append(thumbEl, badge)
    restoreIc()
    pill.replaceChild(thumbWrap, ic)
    title.textContent = "Report sent"
    // Sub: "Filed as <ID link> · Open in Klavity ↗" — graceful "We filed it." when neither exists.
    prog.style.display = "none"
    sub.textContent = ""
    const ref = pillFriendlyRef(issueKey, issueUrl)
    const linkUrl = pillSafeHttpUrl(issueUrl)
    if (ref) { sub.appendChild(document.createTextNode("Filed as ")); sub.appendChild(refChip(ref, linkUrl)) }
    if (linkUrl) {
      if (ref) sub.appendChild(document.createTextNode(" · "))
      const a = document.createElement("a"); a.className = "open"; a.href = linkUrl; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Open in Klavity ↗"
      sub.appendChild(a)
    }
    if (!ref && !linkUrl) sub.textContent = "We filed it."
    changed(true)
  }

  const retrying = (attempt: number, maxAttempts: number, reason: string) => {
    uploading()
    title.textContent = `Retrying… (${attempt}/${maxAttempts})`
    sub.textContent = reason
  }

  const waiting = (nextCheckMs: number, waitedMs: number) => {
    uploading()
    prog.style.display = "none"
    title.textContent = "Finishing your report…"
    sub.textContent = `The server is still processing it · checking again in ${Math.max(1, Math.round(nextCheckMs / 1000))}s (waited ${Math.round(waitedMs / 1000)}s)`
  }

  // The ticket was created, but some evidence didn't reach storage: warn (not "failed") and offer to re-send just the missing parts.
  const partial = (missing: number, onRetry: () => void) => {
    busy = false
    pill.classList.remove("ok"); pill.classList.add("err"); pill.dataset.sent = "1"
    setIcon("triangle-alert")
    title.textContent = "Report sent — some files didn't upload"
    sub.textContent = ""
    const a = document.createElement("a"); a.href = "#"; a.textContent = "Retry"
    a.addEventListener("click", (e) => { e.preventDefault(); onRetry() })
    sub.append(document.createTextNode(`${missing} file${missing === 1 ? "" : "s"} missing · `), a)
    prog.style.display = "none"
    changed(true)
  }

  const failure = (onRetry: () => void, message?: string, retryLabel?: string) => {
    busy = false
    pill.classList.remove("ok"); pill.classList.add("err"); delete pill.dataset.sent
    setIcon("x-circle")
    title.textContent = "Upload didn't finish"
    sub.textContent = ""
    const a = document.createElement("a"); a.href = "#"; a.textContent = retryLabel || "Retry"
    a.addEventListener("click", (e) => { e.preventDefault(); onRetry() })
    sub.append(document.createTextNode((message || "check your connection") + " · "), a)
    // A long, important explanation (e.g. "it may already have been created") must be READABLE, not cut off by the one-line ellipsis.
    if ((message || "").length > 70) { sub.style.whiteSpace = "normal"; sub.title = message || "" }
    prog.style.display = "none"
    changed(true)
  }

  // A new report always opens the panel (even if the reporter closed it earlier).
  uploading()
  changed(true)
  return { uploading, progress, success, failure, retrying, waiting, partial, dismiss: remove }
}

/**
 * A report ready to send: the compressed screenshots, thumbnails and multipart body are built ONCE and the report gets ONE idempotency
 * key. Every attempt (automatic retry, manual Retry, repair of missing files) re-sends this same body with this same key, so a retry
 * can never create a second ticket and never repeats the CPU work (decode / re-encode / base64 → Blob) of preparing it.
 */
export type PreparedSubmission = { fd: FormData; key: string; sent: boolean }

// KD-224: AI-Enhance's P-tag (P1 blocker / P2 workaround exists / P3 minor — see report-enhance.ts) → the
// ticket priority vocabulary (urgent/high/medium/low). P3 lands on 'medium', the canonical default.
const ENHANCE_PRIORITY_TO_TICKET: Record<string, "urgent" | "high" | "medium"> = { P1: "urgent", P2: "high", P3: "medium" }
export function enhancePriorityToTicket(p: string | undefined | null): "urgent" | "high" | "medium" | null {
  return ENHANCE_PRIORITY_TO_TICKET[String(p || "").trim().toUpperCase()] || null
}

export async function prepareSubmission(
  cfg: { backendUrl: string; projectId: string; firstParty: boolean; token: string },
  payload: { type: string; title?: string; description: string; pageUrl: string; referrer?: string; screenshots: string[]; files?: Array<{ name: string; type: string; size: number; dataUrl: string; blob?: Blob }>; recordings?: Array<{ id: string; dataUrl: string; mime: string; durationMs: number; width: number; height: number; bytes: number; screenOnly: boolean }>; context?: ReportContext; reporter?: Reporter; clientInfo?: ClientInfo; annotations?: any; reporterEmail?: string; createContact?: boolean; turnstileToken?: string; submissionKey?: string; feedbackTarget?: 'project' | 'klavity'; suggestedPriority?: string },
  // Progress of the large-file (chunked) uploads that run before the report is sent: bytes sent / total.
  onLargeUploadProgress?: (sent: number, total: number) => void,
): Promise<PreparedSubmission> {
  // Files over the single-request caps are uploaded first, in chunks (core/large-upload.ts), and the report
  // carries a signed ref for each. Files that fit keep the existing multipart path. If one can't be uploaded
  // this throws (LargeUploadError) — the caller shows a retryable failure and the file stays in the payload.
  let inlineFiles = payload.files
  let fileRefs: string[] = []
  if (splitForLargeUpload(payload.files).large.length) {
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }   // leaving now would lose the upload
    try { window.addEventListener("beforeunload", warn) } catch { /* non-browser */ }
    try {
      const r = await offloadLargeFiles(payload.files, fetchTransport(cfg.backendUrl, { firstParty: cfg.firstParty, token: cfg.token }), { projectId: cfg.projectId, onProgress: onLargeUploadProgress })
      inlineFiles = r.inline
      fileRefs = r.refs
    } finally {
      try { window.removeEventListener("beforeunload", warn) } catch { /* non-browser */ }
    }
  }
  // Compress screenshots (PNG → JPEG, downscale very wide ones) so the upload is fast. Best-effort,
  // parallel; each falls back to its original on failure.
  const screenshots = await Promise.all(payload.screenshots.map((s) => compressScreenshot(s)))
  // Thumbnails: a tiny (≤320px, low-quality JPEG) variant per screenshot so the dashboard list loads a
  // lightweight preview instead of the full image. Index-aligned 1:1 with `screenshots` (compressScreenshot
  // falls back to its input on failure, so every entry is a valid image — worst case the thumb equals the
  // full image and simply yields no speed-up). Generated from the compressed source to reuse its decode.
  const screenshotThumbs = await Promise.all(screenshots.map((s) => buildThumbnail(s)))
  const fd = buildFeedbackForm({
    // PX4 #411: `type` carries the precise kind (bug/feature/task/query); the server maps it to report_type
    // and resolveIssueType picks the tracker issue type. Legacy callers still pass bug/feature unchanged.
    type: payload.type,
    // PX4 #411: explicit Title (when the composer had a Title field). The server prefers it over auto-title.
    title: payload.title,
    // JTBD 1.10: a screenshot-only report carries no typed prose — send an EMPTY description (not a bare
    // "[bug] " prefix) so the server takes the evidence-only branch and the AI drafts the title. Only
    // prefix the type tag when the reporter actually typed something.
    description: payload.description.trim() ? `[${payload.type}] ${payload.description}` : "",
    pageUrl: payload.pageUrl,
    referrer: payload.referrer,
    projectId: cfg.projectId,
    screenshots,
    screenshotThumbs,
    // PX4 #425: non-image file attachments carried through as their own multipart field.
    files: inlineFiles,
    // KLAVITYKLA-438 "Record me": video recordings carried through as their own `recording` multipart field(s).
    recordings: payload.recordings,
    context: payload.context,
    // PX4 #439/#428: reporter identity + captured browser/app info as their own /api/feedback fields.
    reporter: payload.reporter,
    clientInfo: payload.clientInfo,
    // KLAVITYKLA-217: forward the full per-image annotation map so markup on every screenshot reaches
    // the server as annotations_json (buildFeedbackForm serializes it). Previously omitted here, which
    // silently dropped the overlay from the widget submit path.
    annotations: payload.annotations,
  })
  // Reporter identity for the "email" gate: an end-user with no Klavity account types an email so the
  // server accepts the anonymous cross-origin report and can notify them on fix.
  if (payload.reporterEmail) fd.set("reporter_email", payload.reporterEmail)
  // QPQ-31: the reporter chose "Add <email> as a contact" under the Email field. Only ever sent with a
  // reporter_email — a flag on its own has nothing to register.
  if (payload.reporterEmail && payload.createContact) fd.set("create_contact", "1")
  // JTBD 1.7: Turnstile token for the anonymous submit path — the server verifies it (when
  // TURNSTILE_SECRET_KEY is set) to replace the email gate's spam-shield role. Omitted when Turnstile
  // isn't configured for the project, in which case the server's rate limits remain the only bound.
  if (payload.turnstileToken) fd.set("cf_turnstile_token", payload.turnstileToken)
  // KLA submit-target: only the 'klavity' choice is sent (the server defaults to the origin project). The
  // client never names a target project id — the server resolves KLAVITY_INTAKE_PROJECT_ID — so this can't
  // be abused to route a report into an arbitrary project (no IDOR).
  if (payload.feedbackTarget === "klavity") fd.set("feedback_target", "klavity")
  // KD-224: an accepted AI-Enhance draft carries a P1/P2/P3 suggestion. Send it as the ticket's `priority`
  // so the stored row (and therefore the board card) matches what the reporter saw; without it the row is
  // stored with NO priority. Unknown/absent values send nothing. Untrusted/anonymous intake still lands as
  // status 'new' — the server's priority-self-elevation guard is unaffected.
  const enhancedPriority = enhancePriorityToTicket(payload.suggestedPriority)
  if (enhancedPriority) fd.set("priority", enhancedPriority)
  // Large files uploaded above, as signed refs (a plain text field, so repair/retry bodies carry it too).
  if (fileRefs.length) fd.set("file_refs", JSON.stringify(fileRefs))

  // One idempotency key per prepared report, reused by EVERY attempt (the server returns the existing ticket for a repeat).
  const key = payload.submissionKey || newSubmissionKey()
  fd.set("submission_key", key)
  return { fd, key, sent: false }
}

/**
 * Send a prepared report with automatic retries. Network drops, stalls, timeouts, 5xx / 429 and an "already being processed" 409 are
 * retried (3 attempts, backoff + jitter) with the SAME key, so a response that was lost after the server created the ticket just comes
 * back as that ticket. `repairSlots` re-sends only the evidence that previously failed. Turnstile tokens are single-use: every attempt
 * after the first gets a FRESH one (set() overwrites, so old tokens never pile up; a failed refresh deletes the stale one).
 */
export async function sendPrepared(
  p: PreparedSubmission,
  cfg: { backendUrl: string; firstParty: boolean; token: string },
  o: { onProgress?: (pct: number, loaded?: number, total?: number) => void; onRetry?: (i: RetryInfo) => void; freshTurnstile?: () => Promise<string | null>; repairSlots?: string[]; sleep?: (ms: number) => Promise<void>;
      /** Automatic retries ON (default) only when the server has confirmed idempotency support; false → exactly one attempt. */ autoRetry?: boolean } = {},
): Promise<SubmitOutcome> {
  const body = o.repairSlots && o.repairSlots.length ? buildRepairForm(p.fd, o.repairSlots) : p.fd
  const result = await withRetries(async () => {
    // A repair body is built without any token, and every attempt after the first full send needs a new one (a used token only fails).
    if ((p.sent || body !== p.fd) && o.freshTurnstile) refreshTurnstileField(body, await o.freshTurnstile().catch(() => null))
    p.sent = true
    return sendForm(cfg, body, { onProgress: o.onProgress })
  }, { onRetry: o.onRetry, sleep: o.sleep, maxAttempts: o.autoRetry === false ? 1 : RETRY.maxAttempts })
  return outcomeFromResult(result)
}

/**
 * Single-attempt submit (interactive-success path, extension-style callers, tests): prepare + send once, no automatic retry. The
 * report still carries its idempotency key. With `onProgress` it uses XMLHttpRequest (real upload events + a stall watchdog); without,
 * plain fetch.
 */
export async function submitFeedback(
  cfg: { backendUrl: string; projectId: string; firstParty: boolean; token: string },
  payload: Parameters<typeof prepareSubmission>[1],
  // Optional progress callback: called with 0–90 during the upload phase, leaving the final 10% for server-side processing. `loaded`/`total`
  // are the real on-the-wire bytes (multipart total, incl. boundary overhead) when the browser reports them.
  onProgress?: (pct: number, loaded?: number, total?: number) => void,
): Promise<{ issueKey: string; issueUrl: string }> {
  const prepared = await prepareSubmission(cfg, payload)
  prepared.sent = true
  const o = outcomeFromResult(await sendForm(cfg, prepared.fd, { onProgress }))
  return { issueKey: o.id, issueUrl: o.issueUrl }
}


if (typeof window !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => mount())
  else mount()
}

export { mount }
