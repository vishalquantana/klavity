import type { BackgroundMessage, ContentMessage, KlavitySettings, KlavConfig, ReportType, SubmitReportPayload } from '@klavity/core'
import { findProjectForUrl } from './project-url'
import { onSettingsChanged } from './config-flush'
import { revalidateConfig } from './config-revalidate'
import { DEFAULT_SETTINGS, DEFAULT_BACKEND_URL } from '@klavity/core'
import { dispatchSubmit } from '@klavity/core/submit'
// KLA-720: client-direct tracker submitters (jira/linear/github/plane) removed — persist-first only.
import { submitReport as backendSubmit } from '@klavity/core/integrations/backend'
import { EVIDENCE_KEY } from './evidence-store'
import { monitoredHost, registrablePatterns } from './roam-scope'

// Safety net: messaging a tab/port that has no listener (e.g. a tab with no
// content script) rejects with "Could not establish connection / Receiving end
// does not exist / message port closed". These are benign here — swallow them so
// they never surface as an uncaught error in the service-worker log.
self.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) => {
  const m = String((e.reason && e.reason.message) || e.reason || '')
  if (/Could not establish connection|Receiving end does not exist|message port closed/i.test(m)) {
    e.preventDefault()
  }
})

async function getSettings(): Promise<KlavitySettings> {
  const result = await chrome.storage.sync.get('klavSettings')
  return { ...DEFAULT_SETTINGS, ...(result.klavSettings ?? {}) }
}

// KLA-727 + KLA-729 (ext↔widget parity): the extension's full-payload /api/feedback serialization now lives
// entirely in the SHARED core path — dispatchSubmit maps SubmitReportPayload → IntegrationConfig and
// submitReport (backendSubmit) + buildFeedbackFormData emit title/kind/files/recordings/reporter/clientInfo/
// annotations_json/reporter_email/screenshot_thumbs. The former extension-local submitToBackendWithExtras
// duplicated all of that and has been removed; the SUBMIT_REPORT handler calls dispatchSubmit directly.
// ── KLA-735: auto-file-error outbox ───────────────────────────────────────────────────────────────────
// An automatically-filed error report that fails to POST (offline / DNS / 5xx) used to be silently dropped.
// We stash a bounded queue in chrome.storage.local and re-attempt on the next AUTO_FILE_ERROR (SW wake).
// Deliberately tiny + best-effort: capped size, capped age, and every storage op is guarded so a failing
// outbox can never itself throw or wedge the error handler.
const AUTOFILE_OUTBOX_KEY = 'klavAutoFileOutbox'
const AUTOFILE_OUTBOX_MAX = 20
const AUTOFILE_OUTBOX_MAX_AGE_MS = 24 * 60 * 60 * 1000 // drop reports older than a day rather than retry forever
interface AutoFileOutboxItem { message: string; stack?: string; pageUrl: string; timestamp: number }

async function readAutoFileOutbox(): Promise<AutoFileOutboxItem[]> {
  try {
    const r = await chrome.storage.local.get(AUTOFILE_OUTBOX_KEY)
    const list = r[AUTOFILE_OUTBOX_KEY]
    return Array.isArray(list) ? (list as AutoFileOutboxItem[]) : []
  } catch { return [] }
}
async function writeAutoFileOutbox(list: AutoFileOutboxItem[]): Promise<void> {
  try { await chrome.storage.local.set({ [AUTOFILE_OUTBOX_KEY]: list.slice(-AUTOFILE_OUTBOX_MAX) }) } catch { /* best-effort */ }
}
async function enqueueAutoFileOutbox(item: AutoFileOutboxItem): Promise<void> {
  const list = await readAutoFileOutbox()
  list.push(item)
  await writeAutoFileOutbox(list)
}
// Rebuild the /api/feedback payload for a queued item (same shape as the live AUTO_FILE_ERROR path).
function autoFilePayloadFor(item: AutoFileOutboxItem): SubmitReportPayload {
  const body = [
    `**Page:** ${item.pageUrl}`,
    `**Time:** ${new Date(item.timestamp).toISOString()}`,
    '',
    item.stack ? `**Stack trace:**\n\`\`\`\n${item.stack}\n\`\`\`` : '',
  ].filter(Boolean).join('\n')
  return {
    type: 'bug',
    description: `Auto: ${item.message}\n\n${body}`,
    context: { pageUrl: item.pageUrl, userAgent: '', screenSize: '', viewportSize: '', consoleErrors: [], networkFailures: [] },
    screenshots: [],
  }
}
// Best-effort drain: try each queued report; keep the ones that still fail (unless too old). Never throws.
async function flushAutoFileOutbox(settings: KlavitySettings): Promise<void> {
  const list = await readAutoFileOutbox()
  if (!list.length) return
  const now = Date.now()
  const remaining: AutoFileOutboxItem[] = []
  for (const item of list) {
    if (now - item.timestamp > AUTOFILE_OUTBOX_MAX_AGE_MS) continue // give up on stale reports
    try {
      await dispatchSubmit(autoFilePayloadFor(item), settings, { backend: backendSubmit })
    } catch {
      remaining.push(item) // still failing — keep for the next attempt
    }
  }
  if (remaining.length !== list.length) await writeAutoFileOutbox(remaining)
}

function getTrackerUrl(settings: KlavitySettings): string {
  // Klavity Cloud mode: the Klavity dashboard IS the ticket tracker.
  if (settings.backendUrl) return `${settings.backendUrl.replace(/\/+$/, '')}/dashboard`
  switch (settings.integration) {
    case 'jira': return settings.jira.baseUrl ? `${settings.jira.baseUrl}/browse` : ''
    case 'linear': return 'https://linear.app'
    case 'github': return settings.github.repo ? `https://github.com/${settings.github.repo}/issues` : ''
    case 'plane': {
      if (!settings.plane.workspace) return ''
      const h = (settings.plane.host || 'https://api.plane.so').replace(/\/+$/, '')
      const web = h === 'https://api.plane.so' ? 'https://app.plane.so' : h // self-hosted shares its origin
      return `${web}/${settings.plane.workspace}`
    }
  }
}

// ── captureVisibleTab rate-limit guard ───────────────────────────────────────
// Chrome enforces ~2 captures/s and returns lastError when a capture is already
// in flight. Track the last capture timestamp; if a new request arrives too soon,
// wait out the remainder of MIN_CAPTURE_INTERVAL_MS before calling the API.
// This keeps the content script's debounce as the primary rate-limiting layer
// while preventing hard errors from a burst of rapid captures.
const MIN_CAPTURE_INTERVAL_MS = 600
let lastCaptureAt = 0

async function captureWithRateLimit(winId?: number): Promise<{ dataUrl: string; error?: string }> {
  const now = Date.now()
  const wait = MIN_CAPTURE_INTERVAL_MS - (now - lastCaptureAt)
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))

  return new Promise((resolve) => {
    const captureOpts = { format: 'png' as const }
    const onResult = (dataUrl: string | undefined) => {
      const err = chrome.runtime.lastError?.message || ''
      if (err || !dataUrl) {
        resolve({ dataUrl: '', error: err || 'capture failed' })
      } else {
        lastCaptureAt = Date.now()
        resolve({ dataUrl })
      }
    }
    // Chrome can throw synchronously if the extension lacks the required permission
    // (neither <all_urls> nor an active activeTab grant covers the current tab).
    // Catch that here so it resolves with an error rather than rejecting the promise.
    try {
      if (winId != null) {
        chrome.tabs.captureVisibleTab(winId, captureOpts, onResult)
      } else {
        chrome.tabs.captureVisibleTab(captureOpts, onResult)
      }
    } catch (e: any) {
      resolve({ dataUrl: '', error: e?.message ?? String(e) })
    }
  })
}

// ── Live activation config sync (P3b, R5) ────────────────────────────────────
// Fetch GET /api/extension/config and cache { monitored patterns, review_mode per
// project, dedicated ext token } in chrome.storage.LOCAL under `klavConfig`. This
// runs on onInstalled / onStartup / after CONNECT — NEVER on popup-open. The content
// script reads this cache to decide where (and whether) to auto-comment.
//
// MV3 note: the service worker can be evicted at any time. We persist everything to
// storage so a cold SW can answer KLAV_GET_CONFIG/KLAV_REVIEW without re-deriving
// in-memory state; the fetch handlers below are short and finish well within the SW
// keep-alive window granted while a message port is open.
function backendBase(settings: KlavitySettings): string {
  return (settings.backendUrl || 'https://klavity.in').replace(/\/+$/, '')
}

async function syncConfig(): Promise<KlavConfig | null> {
  const settings = await getSettings()
  // The dedicated ext token is minted by /api/extension/config; the *bootstrap* auth
  // is the session token from CONNECT (cookie OR Bearer). Without it we can't sync.
  if (!settings.klavToken) return null
  const base = backendBase(settings)
  try {
    const res = await fetch(`${base}/api/extension/config`, {
      headers: { Authorization: `Bearer ${settings.klavToken}` },
    })
    if (!res.ok) return null
    const data = await res.json() as { email: string; token: string; projects: KlavConfig['projects']; configVersion?: string }
    const config: KlavConfig = {
      email: data.email,
      token: data.token,                 // narrow-scope ext token — used for all live-activation calls
      backendUrl: base,
      projects: Array.isArray(data.projects) ? data.projects : [],
      syncedAt: Date.now(),
      // Version stamp we revalidate against (KLAVITYKLA-320). An older backend omits it;
      // the cache then always looks stale, which just means we probe more often.
      configVersion: typeof data.configVersion === 'string' ? data.configVersion : undefined,
    }
    await chrome.storage.local.set({ klavConfig: config })
    // Push to any open tabs so their content scripts refresh without a reload.
    broadcastConfig(config)
    // New/removed monitored URLs may change which granted origins need a content script.
    void reconcileDynamicScripts()
    return config
  } catch {
    return null // offline / not signed in — keep whatever cache we have
  }
}

async function getConfig(): Promise<KlavConfig | null> {
  const r = await chrome.storage.local.get('klavConfig')
  return (r.klavConfig as KlavConfig | undefined) ?? null
}

// KLAVITYKLA-320: an admin editing the project config in the dashboard used to be
// invisible to an already-installed extension until the next browser restart. Probe
// the cheap /config/version endpoint (at most once per TTL) and resync when it moved.
function maybeRevalidateConfig(): Promise<boolean> {
  return revalidateConfig({
    getConfig,
    syncConfig,
    saveConfig: (config) => chrome.storage.local.set({ klavConfig: config }),
  }).catch(() => false)
}

function broadcastConfig(config: KlavConfig | null) {
  chrome.tabs.query({}, (tabs) => {
    for (const t of tabs) {
      if (t.id != null) void safeSend(t.id, { kind: 'KLAV_CONFIG_UPDATED', config })
    }
  })
}

// ── Dynamic content-script registration for granted monitored origins ───────────
// Passive auto-review runs ONLY on the specific origins the user/admin has granted
// (optional host permissions), registered at runtime — instead of a static <all_urls>
// content script. The click-driven "Analyze this page" / Report flows are covered by
// activeTab and need no host grant. The content MODULE is web-accessible to <all_urls>
// (see vite.config), so the loader can import it on any granted/active tab.
function contentFiles(): { js: string[]; css: string[] } {
  const cs = chrome.runtime.getManifest().content_scripts?.[0]
  return { js: cs?.js ?? [], css: cs?.css ?? [] }
}

// Monitored URL patterns ("host/path*") → bare hosts. reconcileDynamicScripts() maps each
// host to a scheme-consistent match pattern (see roam-scope.ts): the popup grants the exact
// active origin (e.g. https://host/*), so we must check/register that concrete scheme rather
// than the broad `*://host/*` (which permissions.contains() won't confirm from an https-only
// grant — the KLA-783 bug that left roaming Sims unregistered).
function monitoredHosts(config: KlavConfig | null): string[] {
  const set = new Set<string>()
  for (const p of config?.projects ?? []) {
    for (const pat of p.monitoredUrls ?? []) {
      const host = monitoredHost(pat)
      if (host) set.add(host)
    }
  }
  return [...set]
}

// Re-register our dynamic content scripts to match the granted ∩ monitored origins.
// Clears ours first, so it also refreshes hashed file paths across extension updates
// and handles add/remove uniformly. Dynamic scripts persist across SW restarts.
async function reconcileDynamicScripts(): Promise<void> {
  if (!chrome.scripting?.registerContentScripts) return
  const config = await getConfig()
  const hosts = monitoredHosts(config)
  // KLA-783 (round-2): register the origins the user has ACTUALLY granted (permissions.getAll)
  // that match a monitored host glob — not guessed candidate patterns. Covers exact single-scheme
  // grants, both schemes granted, and wildcard-subdomain monitored patterns; each registered
  // pattern is verbatim a granted one, so registration can't fail on an ungranted scheme.
  let grantedOrigins: string[] = []
  try { grantedOrigins = (await chrome.permissions.getAll())?.origins ?? [] } catch { grantedOrigins = [] }
  const granted = registrablePatterns(hosts, grantedOrigins)
  let existing: chrome.scripting.RegisteredContentScript[] = []
  try { existing = await chrome.scripting.getRegisteredContentScripts() } catch { /* ignore */ }
  const ours = existing.filter((s) => s.id.startsWith('klav-')).map((s) => s.id)
  if (ours.length) { try { await chrome.scripting.unregisterContentScripts({ ids: ours }) } catch { /* ignore */ } }
  if (!granted.length) return
  const { js, css } = contentFiles()
  // KLA-830: inject at document_start (was document_idle) so content.ts wires the contextmenu handler as
  // soon as the document exists — right-clicking BEFORE the page finishes loading now shows the Klavity menu
  // instead of Chrome's native menu. The handler binds to `document` (present at document_start); every
  // body-touching path (context menu, toast, evidence dock) runs on user action or behind async awaits by
  // which point <body> exists, so the earlier injection is safe.
  const scripts = granted.map((o) => ({
    id: 'klav-' + o, matches: [o], js, css, runAt: 'document_start' as const,
  }))
  try { await chrome.scripting.registerContentScripts(scripts) }
  catch (e) { console.warn('[Klavity] registerContentScripts failed:', e) }
}

// ── Native context menu (hybrid) ─────────────────────────────────────────────
// The content script shows a styled overlay on a normal right-click (it preventDefaults,
// so the native menu — and these items — stay hidden then). On Shift+right-click (or the
// overlay's "Show browser menu"), the native menu IS shown, now carrying a "Klavity"
// submenu. So our actions live in BOTH places with no gesture conflict. Items only show
// on real web pages (documentUrlPatterns) — clicks route to the same openModal/tracker
// paths the overlay and popup use.
//
// setupContextMenus is called from onInstalled AND onStartup (Chrome fires both at
// extension install/update). removeAll→create is non-atomic, so two concurrent calls
// interleave: the second removeAll's callback tries to create items the first already
// created → "Cannot create item with duplicate id" lastError.
//
// Fix: serialize via a module-level in-flight promise. Concurrent callers coalesce onto
// the active run (no second removeAll), and each create() ignores lastError defensively.
let _menuSetupInflight: Promise<void> | null = null

function setupContextMenus(): Promise<void> {
  if (!chrome.contextMenus) return Promise.resolve()
  // If a setup is already running, return its promise — don't start a second removeAll.
  if (_menuSetupInflight) return _menuSetupInflight
  _menuSetupInflight = new Promise<void>((resolve) => {
    chrome.contextMenus.removeAll(() => {
      void chrome.runtime.lastError  // consume any removeAll error (e.g. menus already absent)
      const eat = () => void chrome.runtime.lastError  // consume create errors defensively
      const common = { contexts: ['all'] as chrome.contextMenus.ContextType[], documentUrlPatterns: ['http://*/*', 'https://*/*'] }
      chrome.contextMenus.create({ id: 'klavity-root', title: 'Klavity', ...common }, eat)
      chrome.contextMenus.create({ id: 'klavity-bug', parentId: 'klavity-root', title: 'Report a Bug', ...common }, eat)
      chrome.contextMenus.create({ id: 'klavity-feature', parentId: 'klavity-root', title: 'Request a Feature', ...common }, eat)
      chrome.contextMenus.create({ id: 'klavity-analyze', parentId: 'klavity-root', title: 'Analyse with Sims', ...common }, eat)
      chrome.contextMenus.create({ id: 'klavity-sep', parentId: 'klavity-root', type: 'separator', ...common }, eat)
      chrome.contextMenus.create({ id: 'klavity-tracker', parentId: 'klavity-root', title: 'View submissions', ...common }, eat)
      resolve()
    })
  }).finally(() => { _menuSetupInflight = null })
  return _menuSetupInflight
}

chrome.contextMenus?.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'klavity-bug' && tab?.id) void openModal(tab.id, 'bug', tab)
  else if (info.menuItemId === 'klavity-feature' && tab?.id) void openModal(tab.id, 'feature', tab)
  else if (info.menuItemId === 'klavity-analyze') void runAnalyze(tab)
  else if (info.menuItemId === 'klavity-tracker') {
    getSettings().then((settings) => { const url = getTrackerUrl(settings); if (url) chrome.tabs.create({ url }) })
  }
})

// The active project for context-menu actions: the popup's saved selection, else the first project.
async function activeProjectIdFor(config: KlavConfig | null): Promise<string | null> {
  const r = await chrome.storage.local.get('klavSelectedProjectId')
  const saved = r.klavSelectedProjectId as string | undefined
  const ids = (config?.projects ?? []).map((p) => p.id)
  if (saved && ids.includes(saved)) return saved
  return config?.projects?.[0]?.id ?? null
}

// ── Project-follows-URL: auto-select the matching project when the admin
// navigates to a monitored URL, so Analyze-with-Sims / Deploy / the popup
// always operate on the right project for the current page.
//
// Only writes klavSelectedProjectId when a project claims the URL — no match
// leaves the existing (possibly explicit) selection intact.
async function autoSelectProjectForUrl(url: string): Promise<void> {
  if (!url || /^(chrome|chrome-extension|about|data|blob):/.test(url)) return
  const config = await getConfig()
  const match = findProjectForUrl(url, config)
  if (!match) return
  await chrome.storage.local.set({ klavSelectedProjectId: match.id })
}

// How many Sims this project has. -1 = couldn't tell (offline/error) → don't block the review.
async function projectSimCount(config: KlavConfig, pid: string): Promise<number> {
  try {
    const res = await fetch(`${config.backendUrl}/api/personas?project=${encodeURIComponent(pid)}`, {
      headers: { Authorization: `Bearer ${config.token}` },
    })
    if (!res.ok) return -1
    const d = (await res.json()) as { personas?: unknown[] }
    return Array.isArray(d.personas) ? d.personas.length : 0
  } catch {
    return -1
  }
}

// Show a Chrome notification or badge to let the user know about a background action failure.
// Used in right-click paths where no popup is open to surface an error message.
function notifyUser(title: string, message: string): void {
  if (chrome.notifications?.create) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title,
      message,
    })
  } else {
    // Fallback: set the action badge for a few seconds.
    chrome.action?.setBadgeText?.({ text: '!' })
    chrome.action?.setBadgeBackgroundColor?.({ color: '#E94F37' })
    setTimeout(() => chrome.action?.setBadgeText?.({ text: '' }), 4000)
  }
}

// Request an optional host permission for a tab URL. Returns true if already granted or
// newly granted. The contextMenus.onClicked callback IS a user gesture in MV3, so
// chrome.permissions.request() is allowed there.
async function ensureHostPermission(url: string): Promise<boolean> {
  let origin: string
  try { origin = new URL(url).origin } catch { return false }
  if (!origin || origin === 'null') return false
  const pattern = `${origin}/*`
  if (await chrome.permissions.contains({ origins: [pattern] }).catch(() => false)) return true
  try {
    const granted = await chrome.permissions.request({ origins: [pattern] })
    if (granted) {
      // Reconcile dynamic scripts so passive monitoring also kicks in on this origin.
      void reconcileDynamicScripts()
    }
    return granted
  } catch {
    return false
  }
}

// "Analyze this page" (context menu): with 0 Sims, send the user to create one; otherwise run the
// on-demand review in the tab — injecting the content module first if it isn't loaded there yet.
// On customer domains not in host_permissions, request the optional permission first (the
// contextMenus.onClicked handler is a user gesture, so the request is allowed). Never silent-fail.
async function runAnalyze(tab?: chrome.tabs.Tab): Promise<void> {
  if (!tab?.id) return
  const config = await getConfig()
  const pid = await activeProjectIdFor(config)
  if (!config || !pid) {
    const settings = await getSettings()
    chrome.tabs.create({ url: `${backendBase(settings)}/dashboard` })
    return
  }
  if ((await projectSimCount(config, pid)) === 0) {
    chrome.tabs.create({ url: `${config.backendUrl}/dashboard?project=${encodeURIComponent(pid)}&create-sim=1` })
    return
  }
  const tabId = tab.id
  const tabUrl = tab.url || ''
  const msg = { kind: 'KLAV_ADHOC_REVIEW', projectId: pid }

  // Helper: inject content script and retry sending the message.
  const injectAndSend = async (): Promise<boolean> => {
    const cs = chrome.runtime.getManifest().content_scripts?.[0]
    if (!cs?.js?.length) return false
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: cs.js })
    } catch {
      return false
    }
    // crxjs module worker wakes async — poll briefly.
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 250))
      try { await chrome.tabs.sendMessage(tabId, msg); return true } catch { /* waking */ }
    }
    return false
  }

  // Try direct send first (content script already active).
  try {
    await chrome.tabs.sendMessage(tabId, msg)
    return
  } catch { /* not loaded yet */ }

  // Try injection without additional permission (covers already-granted origins + localhost).
  if (await injectAndSend()) return

  // Injection failed — likely a customer domain. Request optional host permission.
  if (tabUrl && !/^(chrome|chrome-extension|about|data|blob|file|moz-extension):/.test(tabUrl)
      && !/chromewebstore\.google\.com|chrome\.google\.com\/webstore/.test(tabUrl)) {
    const granted = await ensureHostPermission(tabUrl)
    if (!granted) {
      notifyUser('Klavity – permission needed', 'Click "Allow" in the permission prompt to analyse this site with Sims.')
      return
    }
    // Retry injection with the freshly-granted permission.
    if (await injectAndSend()) return
    notifyUser('Klavity – reload required', 'Reload the page and try Analyse with Sims again.')
    return
  }

  notifyUser('Klavity – can\'t run here', 'Analyse with Sims doesn\'t work on this type of page.')
}

chrome.runtime.onInstalled.addListener(() => {
  void setupContextMenus()
  void syncConfig()
  void reconcileDynamicScripts() // refresh registrations (e.g. file paths after an update)
})
chrome.runtime.onStartup?.addListener?.(() => { void setupContextMenus(); void syncConfig() })

// Changing the Backend URL in Options must invalidate the klavConfig cache (and the
// in-memory copy every open content script holds) — otherwise the extension keeps
// calling the OLD backend until a manual storage.clear() + reload (KLAVITYKLA-320).
chrome.storage.onChanged.addListener((changes, areaName) => {
  void onSettingsChanged(changes, areaName, { broadcastConfig, syncConfig })
})

// SPA backstop (P3b): the content script watches history in-page, but some SPA route
// changes only surface to the platform via tabs.onUpdated. When a monitored tab's URL
// changes: nudge the content script to re-evaluate AND auto-select the matching project.
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) {
    void safeSend(tabId, { kind: 'KLAV_NUDGE_ROUTE' })
    void autoSelectProjectForUrl(changeInfo.url)
  }
  // #442: multi-page evidence survives cross-origin navigation via chrome.storage (extension-scoped). But
  // content.ts only auto-injects on localhost, so on a fresh cross-origin page it isn't present to resurface
  // the dock. When the tab finishes loading AND an evidence session is in progress, inject the content
  // script (only where we already hold host permission — never prompts) so its boot re-shows the dock.
  if (changeInfo.status === 'complete') void maybeInjectForEvidence(tabId)
})

// If a multi-page evidence report is in progress, ensure the content script is present on the tab so its
// boot (evResumeDockOnBoot) re-shows the dock. Permission-guarded + best-effort: on origins we don't hold
// permission for, the session still persists and resumes when the user next opens the extension there.
let _evActiveCache = false
let _evActiveCacheAt = 0
async function evidenceSessionActive(): Promise<boolean> {
  const now = Date.now()
  if (now - _evActiveCacheAt < 1500) return _evActiveCache
  const r = await chrome.storage.local.get(EVIDENCE_KEY)
  const s = r[EVIDENCE_KEY] as { shots?: unknown[]; updatedAt?: number } | undefined
  _evActiveCache = !!(s && Array.isArray(s.shots) && s.shots.length > 0 && (now - (s.updatedAt || 0)) < 30 * 60 * 1000)
  _evActiveCacheAt = now
  return _evActiveCache
}
async function maybeInjectForEvidence(tabId: number): Promise<void> {
  try {
    if (!(await evidenceSessionActive())) return
    const tab = await chrome.tabs.get(tabId).catch(() => null)
    const url = tab?.url || ''
    if (!/^https?:\/\//.test(url)) return
    if (/chromewebstore\.google\.com|chrome\.google\.com\/webstore/.test(url)) return
    let origin = ''
    try { origin = new URL(url).origin + '/*' } catch { return }
    const has = await chrome.permissions.contains({ origins: [origin] }).catch(() => false)
    if (!has) return // never prompt from a passive navigation; resume happens on the next explicit action
    // Already there? A no-op ping avoids a duplicate injection.
    if (await safeSend(tabId, { kind: 'KLAV_NUDGE_ROUTE' })) return
    const cs = chrome.runtime.getManifest().content_scripts?.[0]
    if (cs?.css?.length) await chrome.scripting.insertCSS({ target: { tabId }, files: cs.css }).catch(() => {})
    if (cs?.js?.length) await chrome.scripting.executeScript({ target: { tabId }, files: cs.js }).catch(() => {})
  } catch { /* best-effort */ }
}

// Project-follows-URL: when the user switches to a tab, resolve which project
// monitors that tab's URL and make it the active project.  Uses chrome.tabs.get
// (with lastError consumed) so it's safe even if the tab was just closed.
chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId, (tab) => {
    void chrome.runtime.lastError  // consume "No tab with id" if tab was already closed
    if (tab?.url) void autoSelectProjectForUrl(tab.url)
  })
})

// Send to a tab's content script via the callback form, which CONSUMES
// chrome.runtime.lastError (no "Could not establish connection" promise
// rejection). Resolves true if a content script received it.
function safeSend(tabId: number, msg: ContentMessage): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, msg, () => resolve(!chrome.runtime.lastError))
  })
}

// Open the report modal in a tab. If the content script isn’t there yet (the tab
// was open before the extension loaded/updated — an MV3 gotcha), inject it and retry.
// On customer domains, requests optional host permission first (contextMenus.onClicked
// is a user gesture). Shows a notification instead of silently failing.
async function openModal(tabId: number, reportType: ReportType, tab?: chrome.tabs.Tab) {
  const msg = { kind: 'OPEN_MODAL', reportType } satisfies ContentMessage
  if (await safeSend(tabId, msg)) return

  const cs = chrome.runtime.getManifest().content_scripts?.[0]

  const tryInject = async (): Promise<boolean> => {
    try {
      if (cs?.css?.length) await chrome.scripting.insertCSS({ target: { tabId }, files: cs.css })
      if (cs?.js?.length) await chrome.scripting.executeScript({ target: { tabId }, files: cs.js })
    } catch {
      return false
    }
    // crxjs registers the content-script listener asynchronously (loader → dynamic
    // import), so the first message can race it — retry briefly until it answers.
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 120))
      if (await safeSend(tabId, msg)) return true
    }
    return false
  }

  // Try injection without extra permission first (covers already-granted origins and localhost).
  if (await tryInject()) return

  // Injection failed — try requesting optional host permission for this origin.
  const tabUrl = tab?.url || ''
  if (tabUrl && !/^(chrome|chrome-extension|about|data|blob|file|moz-extension):/.test(tabUrl)
      && !/chromewebstore\.google\.com|chrome\.google\.com\/webstore/.test(tabUrl)) {
    const granted = await ensureHostPermission(tabUrl)
    if (!granted) {
      notifyUser('Klavity - permission needed', 'Click "Allow" to use Klavity on this site.')
      return
    }
    // Retry injection with freshly granted permission.
    if (await tryInject()) return
    notifyUser('Klavity - reload required', 'Reload the page and try again.')
    return
  }

  console.warn('[Klavity] can\'t inject into this page (restricted page like chrome:// or the Web Store?)')
  notifyUser('Klavity - can\'t run here', 'Klavity doesn\'t work on this type of page.')
}

chrome.runtime.onMessage.addListener((msg: BackgroundMessage, sender, sendResponse) => {
  // ── Live activation (P3b) — config read / forced sync ──────────────────────
  if (msg.kind === 'KLAV_GET_CONFIG') {
    // Answer from cache immediately (this is on the page-load hot path), but kick off a
    // TTL-gated revalidation; if the dashboard config moved, syncConfig() broadcasts the
    // fresh copy to open tabs a moment later (KLAVITYKLA-320).
    getConfig().then((config) => sendResponse({ ok: true, config }))
      .catch(() => sendResponse({ ok: false, config: null }))
    void maybeRevalidateConfig()
    return true
  }
  if (msg.kind === 'KLAV_SYNC_CONFIG') {
    syncConfig().then((config) => sendResponse({ ok: true, config }))
      .catch(() => sendResponse({ ok: false, config: null }))
    return true
  }
  // Popup calls this after the user grants host permission for monitored sites, so the
  // content script is registered for the newly-granted origins without waiting for a sync.
  if (msg.kind === 'KLAV_RECONCILE_SCRIPTS') {
    reconcileDynamicScripts().then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }))
    return true
  }

  // ── Capture the visible tab for a Sim review (distinct from the bug CAPTURE_TAB
  //    so a review never collides with an open bug modal's capture). Viewport-only,
  //    foreground tab — same captureVisibleTab affordance, with the Arc winId fallback.
  if (msg.kind === 'KLAV_CAPTURE_REVIEW') {
    const tabId = sender.tab?.id
    const winId = sender.tab?.windowId
    const tabUrl = sender.tab?.url ?? ''
    const reply = (dataUrl: string, error?: string) => {
      if (tabId != null) void safeSend(tabId, { kind: 'KLAV_CAPTURE_REVIEW_RESULT', dataUrl, error })
    }

    // Pre-check: captureVisibleTab requires either an active activeTab grant (gesture-
    // triggered, so it expires after the gesture) or a host permission for the tab's
    // origin. The live-Sim watch fires on scroll/mutation with no user gesture, so
    // activeTab may have expired. Verify the optional host permission is granted before
    // attempting; if not, reply gracefully with a single warning instead of throwing an
    // "Uncaught (in promise)" permission error.
    const checkPermission = async (): Promise<boolean> => {
      if (!tabUrl) return true  // no URL info — attempt and let the try-catch catch it
      try {
        const origin = new URL(tabUrl).origin
        if (origin === 'null' || origin === 'chrome-extension:') return true
        return await chrome.permissions.contains({ origins: [`${origin}/*`] })
      } catch {
        return true  // malformed URL — attempt anyway
      }
    }

    checkPermission().then(async (hasPermission) => {
      if (!hasPermission) {
        console.warn('[Klavity] KLAV_CAPTURE_REVIEW skipped: host permission not granted for', tabUrl,
          '— grant it in the Klavity popup for continuous Sim monitoring.')
        reply('', 'permission-denied')
        return
      }
      // Use the rate-limit guard. Try the default window first; fall back to the
      // sender's windowId if the first attempt errors (Arc multi-window pattern).
      const r1 = await captureWithRateLimit()
      if (r1.dataUrl) { reply(r1.dataUrl); return }
      if (winId != null) {
        const r2 = await captureWithRateLimit(winId)
        if (r2.dataUrl) { reply(r2.dataUrl); return }
        console.warn('[Klavity] KLAV_CAPTURE_REVIEW failed (winId fallback):', r2.error)
        reply('', r2.error)
      } else {
        console.warn('[Klavity] KLAV_CAPTURE_REVIEW failed:', r1.error)
        reply('', r1.error)
      }
    }).catch((e: unknown) => {
      // Belt-and-suspenders: prevent any uncaught promise rejection in this path.
      const err = (e as Error)?.message ?? String(e)
      console.warn('[Klavity] KLAV_CAPTURE_REVIEW unexpected error:', err)
      reply('', err)
    })
    return true
  }

  // ── POST /api/sim/review with the dedicated ext token. The SW (not the page) holds
  //    the token and performs the cross-origin fetch. Returns the parsed JSON + status
  //    so the content script can branch on the gate `reason` (needsConsent / paused / etc).
  if (msg.kind === 'KLAV_REVIEW') {
    getConfig().then(async (config) => {
      if (!config) { sendResponse({ ok: false, status: 0, body: { reason: 'noConfig' } }); return }
      try {
        const res = await fetch(`${config.backendUrl}/api/sim/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.token}` },
          body: JSON.stringify({ projectId: msg.projectId, url: msg.url, domSig: msg.domSig, screenshotDataUrl: msg.screenshotDataUrl, adhoc: msg.adhoc === true }),
        })
        const body = await res.json().catch(() => ({}))
        // budgetExhausted / paused changes server state — refresh cached review_mode.
        if (body?.reason === 'budgetExhausted' || body?.reason === 'paused') void syncConfig()
        sendResponse({ ok: res.ok, status: res.status, body })
      } catch (e) {
        sendResponse({ ok: false, status: 0, body: { reason: 'error', error: String((e as Error)?.message ?? e) } })
      }
    }).catch((e) => {
      sendResponse({ ok: false, status: 0, body: { reason: 'error', error: String((e as Error)?.message ?? e) } })
    })
    return true
  }

  // ── POST /api/consent (grant / pause / revoke) for the caller on a project. The
  //    server is the source of truth; the content script mirrors locally for instant UX.
  if (msg.kind === 'KLAV_CONSENT') {
    getConfig().then(async (config) => {
      if (!config) { sendResponse({ ok: false, status: 0 }); return }
      try {
        const res = await fetch(`${config.backendUrl}/api/consent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.token}` },
          body: JSON.stringify({ projectId: msg.projectId, status: msg.status }),
        })
        const body = await res.json().catch(() => ({}))
        sendResponse({ ok: res.ok, status: res.status, body })
      } catch (e) {
        sendResponse({ ok: false, status: 0, body: { error: String((e as Error)?.message ?? e) } })
      }
    }).catch((e) => {
      sendResponse({ ok: false, status: 0, body: { error: String((e as Error)?.message ?? e) } })
    })
    return true
  }

  // No sendResponse on this one (fire-and-forget: opens a tab, nothing to report back) — don't
  // return true, or the message port stays open promising a response that never comes, which Chrome
  // logs as "A listener indicated an asynchronous response... but the message channel closed".
  if (msg.kind === 'OPEN_TRACKER_URL') {
    getSettings().then(settings => {
      const url = getTrackerUrl(settings)
      if (url) chrome.tabs.create({ url })
    })
    return
  }

  if (msg.kind === 'AUTO_FILE_ERROR') {
    getSettings().then(async settings => {
      // Guard again on the background side in case the flag changed between
      // the content script reading it and the message arriving.
      if (!settings.autoFileErrors) return

      // KLA-735: first, best-effort drain any previously-failed auto-file reports (the SW woke for this
      // error, so we have a live network window). A still-failing item stays queued; this never throws.
      await flushAutoFileOutbox(settings)

      const body = [
        `**Page:** ${msg.pageUrl}`,
        `**Time:** ${new Date(msg.timestamp).toISOString()}`,
        '',
        msg.stack ? `**Stack trace:**\n\`\`\`\n${msg.stack}\n\`\`\`` : '',
      ].filter(Boolean).join('\n')

      const payload = {
        type: 'bug' as const,
        description: `Auto: ${msg.message}\n\n${body}`,
        context: {
          pageUrl: msg.pageUrl,
          userAgent: '',
          screenSize: '',
          viewportSize: '',
          consoleErrors: [],
          networkFailures: [],
        },
        screenshots: [],
      }

      return dispatchSubmit(payload, settings, { backend: backendSubmit })
    }).catch((err) => {
      // KLA-735: an auto-filed error report used to vanish here — a terminal no-op catch with NO diagnostic,
      // NO retry and NO outbox meant an offline/DNS/HTTP failure silently lost the report. Now: log a
      // diagnostic AND stash it in a small bounded chrome.storage outbox for a best-effort resend on the next
      // AUTO_FILE_ERROR (SW wake). Best-effort throughout — a failing outbox write must never throw.
      const reason = String((err as Error)?.message ?? err)
      console.warn('[Klavity] auto-file error report failed to submit:', reason, '— queued to outbox for retry')
      void enqueueAutoFileOutbox({ message: msg.message, stack: msg.stack, pageUrl: msg.pageUrl, timestamp: msg.timestamp })
    })
    // No sendResponse here (fire-and-forget) — don't return true, see OPEN_TRACKER_URL above.
    return
  }

  if (msg.kind === 'CAPTURE_TAB') {
    const tabId = sender.tab?.id
    const winId = sender.tab?.windowId
    const reply = (dataUrl: string, error?: string) => {
      if (tabId != null) void safeSend(tabId, { kind: 'CAPTURE_TAB_RESULT', dataUrl, error })
    }
    // Route through the rate-limit guard (same as KLAV_CAPTURE_REVIEW) so the bug-report
    // screenshot waits out Chrome's ~2/s captureVisibleTab limit instead of flash-failing
    // the first capture (e.g. right after the SW wakes, or just after a Sim review). Try
    // the default window first, then the sender's windowId (Arc multi-window pattern).
    captureWithRateLimit().then(async (r1) => {
      if (r1.dataUrl) { reply(r1.dataUrl); return }
      if (winId != null) {
        const r2 = await captureWithRateLimit(winId)
        if (r2.dataUrl) { reply(r2.dataUrl); return }
        console.warn('[Klavity] CAPTURE_TAB failed (winId fallback):', r2.error)
        reply('', r2.error)
        return
      }
      console.warn('[Klavity] CAPTURE_TAB failed:', r1.error)
      reply('', r1.error)
    })
    // The real answer goes to the tab via CAPTURE_TAB_RESULT (reply() above), not sendResponse — don't
    // return true, see OPEN_TRACKER_URL above.
    return
  }

  // Large-file upload proxy (core/large-upload.ts): the content script slices a big attachment and sends each
  // /api/uploads/* call here; the SW posts it to the backend with the same auth a report submit uses. Only
  // the three upload paths are allowed, so this can't be used to call anything else with the user's token.
  if (msg.kind === 'LARGE_UPLOAD') {
    const allowed = ['/api/uploads/start', '/api/uploads/chunk', '/api/uploads/complete']
    if (!allowed.includes(msg.path)) { sendResponse({ status: 400, text: JSON.stringify({ error: 'bad upload path' }) }); return }
    getSettings().then(async (settings) => {
      const base = (settings.backendUrl || DEFAULT_BACKEND_URL).replace(/\/+$/, '')
      const headers: Record<string, string> = {}
      if (settings.connectionMode === 'klavity' && settings.klavToken) headers.Authorization = `Bearer ${settings.klavToken}`
      let body: BodyInit | undefined
      if (typeof msg.b64 === 'string') {
        const bin = atob(msg.b64)
        const bytes = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
        headers['content-type'] = 'application/octet-stream'
        body = bytes
      } else if (msg.json !== undefined) {
        headers['content-type'] = 'application/json'
        body = JSON.stringify(msg.json)
      }
      const qs = msg.query ? '?' + new URLSearchParams(msg.query).toString() : ''
      try {
        const res = await fetch(base + msg.path + qs, { method: 'POST', headers, body })
        sendResponse({ status: res.status, text: await res.text().catch(() => '') })
      } catch (e) {
        sendResponse({ status: 0, text: JSON.stringify({ error: String((e as Error)?.message || e) }) })
      }
    }).catch((e) => {
      sendResponse({ status: 0, text: JSON.stringify({ error: String((e as Error)?.message || e) }) })
    })
    return true
  }

  if (msg.kind === 'SUBMIT_REPORT') {
    getSettings().then(settings => {
      // KLA-727 + KLA-729 (ext↔widget parity): the enhanced composer's full evidence set — Title, precise
      // issue kind (Task/Query), file attachments, recordings, annotations, reporter/clientInfo, reporter_email
      // and screenshot thumbnails — now flows through the SHARED core path. KLA-729 pushed all of that
      // serialization into buildFeedbackFormData + submitReport (via IntegrationConfig), so the previous
      // extension-local submitToBackendWithExtras is redundant. dispatchSubmit maps the whole SubmitReportPayload
      // onto IntegrationConfig, so a single shared call now carries everything for BOTH backend + default modes.
      return dispatchSubmit(msg.payload, settings, { backend: backendSubmit })
    }).then(result => {
      const tabId = sender.tab?.id
      if (tabId) void safeSend(tabId, { kind: 'SUBMIT_SUCCESS', ...result })
      // Persist to recent list for popup
      const type = msg.payload.type
      const desc = msg.payload.description.slice(0, 80)
      chrome.storage.local.get('klavRecent', (r) => {
        const list: Array<{ type: string; desc: string; issueKey: string; issueUrl: string; ts: number }> = r.klavRecent ?? []
        list.unshift({ type, desc, issueKey: result.issueKey, issueUrl: result.issueUrl, ts: Date.now() })
        chrome.storage.local.set({ klavRecent: list.slice(0, 10) })
      })
    }).catch(err => {
      const tabId = sender.tab?.id
      if (tabId) void safeSend(tabId, { kind: 'SUBMIT_ERROR', message: String(err?.message ?? err) })
    })
    // The real answer goes to the tab via SUBMIT_SUCCESS/SUBMIT_ERROR (safeSend above), not
    // sendResponse — don't return true, see OPEN_TRACKER_URL above.
    return
  }
})

// ── External messages from the Klavity web app ───────────────────────────────
// Receives PING or { type: 'CONNECT', token: string, backendUrl: string } from Sim Studio.
chrome.runtime.onMessageExternal.addListener((msg, _sender, sendResponse) => {
  if (!msg) { sendResponse({ ok: false }); return }

  // PING — lets the web app check if the extension is installed + whether it has a token.
  if (msg.type === 'PING') {
    chrome.storage.sync.get('klavSettings', (result) => {
      if (chrome.runtime.lastError) { sendResponse({ ok: false }); return }
      const s = result.klavSettings ?? {}
      sendResponse({ ok: true, klavToken: !!s.klavToken })
    })
    return true
  }

  if (msg.type !== 'CONNECT' || !msg.token) {
    sendResponse({ ok: false, error: 'invalid message' })
    return
  }
  chrome.storage.sync.get('klavSettings', (result) => {
    if (chrome.runtime.lastError) { sendResponse({ ok: false, error: chrome.runtime.lastError.message }); return }
    const current = result.klavSettings ?? {}
    const updated = { ...current, klavToken: msg.token, backendUrl: msg.backendUrl || '' }
    chrome.storage.sync.set({ klavSettings: updated }, () => {
      if (chrome.runtime.lastError) { sendResponse({ ok: false, error: chrome.runtime.lastError.message }); return }
      // Sync the live-activation config now that we have a session token (P3b: post-CONNECT, not popup-open).
      void syncConfig()
      sendResponse({ ok: true })
    })
  })
  return true
})
