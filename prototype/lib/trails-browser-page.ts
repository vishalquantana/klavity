// Browser adapter for the AutoSims AUTHOR drive. One small selector-based interface, two impls:
//   • Playwright (default) — local chromium.launch, keeps Playwright's auto-wait/actionability.
//   • Puppeteer-over-CDP — connects to a remote browser (Steel.dev) when AUTOSIM_CDP_URL is set;
//     re-adds actionability explicitly (waitForSelector visible) since Puppeteer has no Locator.
// Rationale + cost/perf: docs/steel-remote-browser.md (Steel section) + the 2026-07-04 spike.
// The runner (trails-runner.ts) keeps a native Playwright Browser (its heal ladder is deeply coupled
// to Playwright getByRole/getByText/networkidle), but its REMOTE/Steel connect now bridges through
// puppeteer-core: Playwright's connectOverCDP HANGS against Steel, so puppeteer connects first and
// hands Playwright the resolved devtools endpoint. See acquirePlaywrightBrowser + createSteelSession.
import { visibleErrorTextsInPage } from "./trails-app-error"
import type { Fingerprint, NetworkMock as TrailNetworkMock, TrailViewport } from "./trails-types"
import { KREF_SNAPSHOT_CAP } from "./trails-snapshot"
import { clickWithTransitionFallback, selectOptionAnyWidget, gotoPastRedirect } from "./trails-click"
// Runs in the browser: a native <select>'s chosen option, or null for anything that is not one.
export const SELECTED_OPTION = (e: any): { value: string; text: string } | null => {
  const o = e && e.tagName === "SELECT" ? e.selectedOptions?.[0] : null
  return o ? { value: String(o.value), text: String(o.text).trim() } : null
}
// Runs in the browser. Native date/time inputs ignore typed keystrokes in ISO form (Chrome splits them into mm/dd/yyyy segments), so
// Puppeteer's type() left Charantra's Meeting/Start/Due Date empty and the submit failed "Due Date is required". Set the value the
// way React sees it instead (native setter + input/change), after normalising: "04:20 PM" -> "16:20", "2026-12-25 16:20" -> "...T16:20".
// true = set, false = the input rejected the value, null = not a date/time input (type it as before).
export const SET_PICKER_VALUE = (el: any, raw: string): boolean | null => {
  const t = el && el.tagName === "INPUT" ? String(el.type).toLowerCase() : ""
  if (!["date", "time", "datetime-local", "month", "week"].includes(t)) return null
  let v = String(raw).trim()
  const hm = (x: string) => {
    const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap])\.?\s*m\.?$/i.exec(x) || /^(\d{1,2}):(\d{2})(?::(\d{2}))?()$/.exec(x)
    if (!m) return x
    let h = Number(m[1]) % (m[4] ? 12 : 24); if (m[4] && /p/i.test(m[4])) h += 12
    return `${String(h).padStart(2, "0")}:${m[2]}${m[3] ? ":" + m[3] : ""}`
  }
  if (t === "time") v = hm(v)
  if (t === "date") v = v.replace(/^(\d{4})\/(\d{2})\/(\d{2})$/, "$1-$2-$3")
  if (t === "datetime-local") { const m = /^(\d{4}-\d{2}-\d{2})[ T](.+)$/.exec(v); if (m) v = `${m[1]}T${hm(m[2])}` }
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, v)
  el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }))
  return el.value !== "" && el.value === v
}
// Runs in the browser: the value of the <select>'s option whose value or visible text is `want` (value first), else null.
export const OPTION_VALUE_FOR = (e: any, want: string): string | null => {
  const opts = Array.from((e && e.options) || []) as any[]
  const w = String(want).trim().replace(/\s+/g, " ")
  const o = opts.find((x) => x.value === want) || opts.find((x) => String(x.text).trim().replace(/\s+/g, " ") === w)
  return o ? String(o.value) : null
}
import { SteelPolicyError, assertSteelEndpointAllowed, detectEnvironment, describeProvider, resolveBrowserProvider, localFallbackAllowed } from "./steel-provider"
export { SteelPolicyError } from "./steel-provider"
// KLA-786 (dialog-capture): keep at most the last N captured dialogs per page so an alert-spamming page
// can't grow the buffer unbounded between drains. The author loop drains every loop-top, so N need only
// cover a burst within one action.
const DIALOG_BUFFER_CAP = 20
// ── Network mocking (KLA-111) ─────────────────────────────────────────────────────────────────────
// A Trail can declare zero or more mocks. Each mock matches browser requests by URL pattern
// (exact string, glob-style "*" wildcard, or RegExp). The first matching mock wins.
//
// Two actions:
//   stub  — reply with a canned body + optional status/contentType (default 200 + text/plain).
//   block — abort the request (like an ad-blocker); the browser sees a network error.
//
// Usage:
//   const page = await handle.newPage()
//   await page.interceptNetwork([{ url: '**/api/flags', stub: { body: '{"dark":true}', contentType: 'application/json' } }])
//   await page.goto(url, timeout)
export type NetworkMockStub = {
  /** HTTP status code. Default 200. */
  status?: number
  /** Response body as a string. Default empty string. */
  body?: string
  /** Content-Type header. Default 'text/plain'. */
  contentType?: string
}
/**
 * Describes a single network interception rule.
 * Match order: the first rule whose `url` pattern matches a request wins.
 * `url` accepts an exact URL string, a glob pattern ("**", "*"), or a RegExp.
 */
export type BrowserNetworkMock =
  | { url: string | RegExp; stub: NetworkMockStub; block?: never }
  | { url: string | RegExp; block: true; stub?: never }
export type NetworkMock = BrowserNetworkMock | TrailNetworkMock

function isBlockedMock(mock: NetworkMock): boolean {
  return Boolean((mock as any).block) || (mock as any).action === "block"
}

function stubForMock(mock: NetworkMock): NetworkMockStub {
  const raw = mock as any
  return raw.stub ?? {
    status: raw.status,
    body: raw.body,
    contentType: raw.contentType,
  }
}

/** Return true if `requestUrl` matches `pattern` (string glob or RegExp). */
export function matchesMock(pattern: string | RegExp, requestUrl: string): boolean {
  if (pattern instanceof RegExp) return pattern.test(requestUrl)
  if (!pattern.includes("*") && !/^[a-z][a-z0-9+.-]*:/i.test(pattern)) {
    return requestUrl.includes(pattern)
  }
  // Build a regex from the glob pattern. Process ** before * to avoid double-substitution:
  // replace ** with a placeholder first, then * with [^/]*, then restore the placeholder as .*
  // This prevents ".* " from having its "*" re-replaced by the single-star handler.
  const DSTAR = "\u0000DSTAR\u0000"
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&") // escape regex special chars (not *)
    .replace(/\*\*/g, DSTAR)                    // save ** as placeholder
    .replace(/\*/g, "[^/]*")                     // single * → within-segment glob
    .replace(new RegExp(DSTAR, "g"), ".*")        // restore ** → any-segment glob
  // When the pattern starts with ".*" (i.e. started with "**"), it must match from anywhere
  // in the URL, so we skip the "^" anchor to allow prefix-matching.
  const anchored = escaped.startsWith(".*") ? escaped + "$" : "^" + escaped + "$"
  return new RegExp(anchored).test(requestUrl)
}


// ── Page-context evaluate bodies (run in the browser; NO module-scope closures). Shared verbatim by
//    both drivers — Playwright and Puppeteer both serialize a function to the page identically. ──────
/* eslint-disable */
export function krefSnapshotBody(): string {
  document.querySelectorAll("[data-kref]").forEach((el) => el.removeAttribute("data-kref"))
  let n = 0
  const lines: string[] = []
  // Keep the allocation bounded inside the page context. The adapter's outer cap only truncates the
  // returned string; a hostile notice with many leaves could otherwise allocate a large array first.
  let totalChars = 0, truncated = false
  const MAX_SNAP_CHARS = 24_000
  const push = (line: string) => {
    if (truncated) return
    totalChars += line.length + 1
    if (totalChars > MAX_SNAP_CHARS) { truncated = true; return }
    lines.push(line)
  }
  // Page-controlled text is embedded in the model's untrusted <<< >>> snapshot block. Neutralize the
  // delimiters everywhere they can enter the emitted snapshot, including names and notice text.
  const clean = (s: string) => s.replace(/<<<|>>>/g, "·")
  const SKIP = new Set(["script", "style", "noscript", "svg", "template", "iframe"])
  const INTERACTIVE = new Set(["a", "button", "input", "select", "textarea", "summary", "option"])
  const TEXTUAL = new Set(["label", "p", "li", "td", "th", "figcaption", "blockquote"])
  // Generic container text is useful for modal/toast confirmations, but only within a recognizable notice
  // context so ordinary page divs do not bloat the model observation.
  const NOTICE_SEL = '[role="dialog"],[role="alertdialog"],[role="alert"],[role="status"],[aria-live],[aria-modal="true"],' +
    '[class*="modal" i],[class*="dialog" i],[class*="toast" i],[class*="snackbar" i],[class*="notif" i],' +
    '[class*="alert" i],[class*="popup" i],[class*="swal" i],[id*="modal" i],[id*="dialog" i],[id*="popup" i]'
  const pageHasNotice = (() => { try { return !!document.querySelector(NOTICE_SEL) } catch { return false } })()
  const inNoticeContext = (el: Element): boolean => {
    if (!pageHasNotice) return false
    try { return !!el.closest(NOTICE_SEL) } catch { return false }
  }
  // Shared visibility gate: reject hidden/inert/aria-hidden and wholly offscreen content. Do not reject
  // below-the-fold content; the snapshot is intentionally allowed to include it.
  const visible = (el: Element): boolean => {
    const r = (el as HTMLElement).getBoundingClientRect?.()
    if (!r || r.width === 0 || r.height === 0) return false
    const s = getComputedStyle(el as HTMLElement)
    if (s.display === "none" || s.visibility === "hidden" || s.opacity === "0") return false
    try {
      if (el.closest('[aria-hidden="true"],[inert]')) return false
      if (r.right <= 0 || r.bottom <= 0 || r.left >= window.innerWidth) return false
      let a: Element | null = el.parentElement, hops = 0
      while (a && hops++ < 25) {
        const cs = getComputedStyle(a as HTMLElement)
        if (cs.opacity === "0" || cs.visibility === "hidden" || cs.display === "none") return false
        a = a.parentElement
      }
    } catch { /* own box/style checks above still apply */ }
    return true
  }
  const roleOf = (el: Element): string | null => {
    const explicit = el.getAttribute("role")
    if (explicit) return explicit
    const t = el.tagName.toLowerCase()
    if (t === "a" && el.hasAttribute("href")) return "link"
    if (t === "button" || (t === "input" && ["button", "submit"].includes((el as HTMLInputElement).type))) return "button"
    if (t === "input") {
      const ty = (el as HTMLInputElement).type
      return ty === "checkbox" ? "checkbox" : ty === "radio" ? "radio" : "textbox"
    }
    if (t === "select") return "combobox"
    if (t === "textarea") return "textbox"
    if (t === "summary") return "button"
    if (t === "option") return "option"
    if (/^h[1-6]$/.test(t)) return "heading"
    if (t === "img" && el.getAttribute("alt")) return "img"
    // Dropdown panel without ARIA (Bootstrap "dropdown-menu", CSS-module "_add_dropdown_menu_x1y2"):
    // emit it as a container so its items nest under it.
    if (/dropdown[-_]?menu/i.test(el.getAttribute("class") || "")) return "menu"
    return null
  }
  // Clickable elements with no semantic role (<a> without href, <div onclick>, Bootstrap data-toggle,
  // React onClick divs). Without a ref the model cannot target them and picks a look-alike (PX4: nav
  // "Projects" instead of the header Add menu's "Project"). Wrappers of other clickables are skipped.
  const CLICKABLE_INSIDE = "a,button,input,select,textarea,[role],[onclick],[data-toggle],[data-bs-toggle],[tabindex]"
  const reactClick = (el: Element): boolean => {
    for (const k of Object.keys(el)) {
      if (k.startsWith("__reactProps$") || k.startsWith("__reactEventHandlers$")) {
        const p = (el as any)[k]
        return !!(p && (p.onClick || p.onMouseDown || p.onPointerDown))
      }
    }
    return false
  }
  const handlers = new Set<Element>()
  const wrappers = new Set<Element>()
  if (document.body) {
    document.body.querySelectorAll("*").forEach((el) => { if (reactClick(el)) handlers.add(el) })
    for (const el of [...Array.from(handlers), ...Array.from(document.body.querySelectorAll(CLICKABLE_INSIDE))]) {
      for (let p = el.parentElement; p && !wrappers.has(p); p = p.parentElement) wrappers.add(p)
    }
  }
  const isPointer = (el: Element | null) => { try { return !!el && getComputedStyle(el as HTMLElement).cursor === "pointer" } catch { return false } }
  const isUntypedClickable = (el: Element): boolean => {
    if (wrappers.has(el)) return false
    const t = el.tagName.toLowerCase()
    const explicit = t === "a" || handlers.has(el) || el.hasAttribute("onclick") || el.hasAttribute("data-toggle") ||
      el.hasAttribute("data-bs-toggle") || el.hasAttribute("aria-haspopup") ||
      (el.hasAttribute("tabindex") && el.getAttribute("tabindex") !== "-1")
    return explicit || (isPointer(el) && !isPointer(el.parentElement)) // cursor is inherited: outermost only
  }
  const inMenu = (el: Element) => !!el.closest('[class*="dropdown-menu"],[class*="dropdown_menu"],[class*="dropdownMenu"],[role="menu"],[role="listbox"]')
  const LABEL_TAGS = new Set(["span", "div", "i", "b", "strong", "small", "em", "font"])
  const ownText = (el: Element): string => Array.from(el.childNodes)
    .filter((c) => c.nodeType === 3).map((c) => c.textContent || "").join(" ").trim().replace(/\s+/g, " ")
  // Compact HTML identity so the model can check WHICH element a label belongs to (nav link vs dropdown item),
  // not just what it looks like in the screenshot.
  const htmlHint = (el: Element): string => {
    let h = "<" + el.tagName.toLowerCase()
    const cls = (el.getAttribute("class") || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((c) => c.slice(0, 28))
    if (cls.length) h += "." + cls.join(".")
    const href = el.getAttribute("href")
    if (href && !/^javascript:|^#$/i.test(href)) {
      let p = href
      try { const u = new URL(href, location.href); p = u.origin === location.origin ? u.pathname + u.search : u.host + u.pathname } catch {}
      h += ` href=${p.slice(0, 50)}`
    }
    return clean(h + ">")
  }
  const labelFor = (el: Element): string => {
    const id = el.getAttribute("id")
    if (id) {
      const label = document.querySelector(`label[for="${CSS.escape(id)}"]`)
      const text = (label?.textContent || "").trim()
      if (text) return text
    }
    const wrapping = el.closest("label")
    return (wrapping?.textContent || "").trim()
  }
  const isFormControl = (el: Element): boolean => {
    const t = el.tagName.toLowerCase()
    return t === "input" || t === "textarea" || t === "select"
  }
  const nameOf = (el: Element): string => {
    const cand = isFormControl(el)
      ? labelFor(el) || el.getAttribute("aria-label") || el.getAttribute("placeholder") ||
        el.getAttribute("name") || el.getAttribute("title") || ""
      // A table row's cells are glued together by textContent ("Task 1vamsi investor demo..."): join them with spaces instead.
      : el.getAttribute("aria-label") || (el as HTMLImageElement).alt ||
        (el.tagName === "TR" ? Array.from(el.children).map((c) => (c.textContent || "").trim()).filter(Boolean).join(" ") : (el.textContent || "").trim()) ||
        el.getAttribute("name") || el.getAttribute("title") || ""
    return clean(cand.replace(/\s+/g, " ").slice(0, 80))
  }
  // Dropdown HTML: select2/chosen hide the real <select> (field label + options) behind a span that just
  // reads "Select", so two dropdowns look identical. Read the backing <select> and expose its field and
  // options. Same resolution as selectCheckBody / trails-click selectOptionAnyWidget (page bodies can't share).
  const backingSelect = (el: Element): HTMLSelectElement | null => {
    if (el.tagName === "SELECT") return el as HTMLSelectElement
    const inner = el.querySelector("select"); if (inner) return inner
    const prev = el.closest(".select2-container, .chosen-container")?.previousElementSibling
    if (prev?.tagName === "SELECT") return prev as HTMLSelectElement
    for (const id of [el.id, el.getAttribute("aria-labelledby"), el.querySelector("[id^='select2-']")?.id]) {
      const m = id?.match(/^select2-(.+)-container$/); const s = m && document.getElementById(m[1])
      if (s?.tagName === "SELECT") return s as HTMLSelectElement
    }
    return null
  }
  const fieldOf = (s: Element): string => {
    let t = labelFor(s) || s.getAttribute("aria-label") || ""
    for (let p = s.parentElement, i = 0; !t && p && i < 3; p = p.parentElement, i++) t = (p.querySelector("label")?.textContent || "").trim()
    return clean((t || s.getAttribute("name") || s.id || "").replace(/\s+/g, " ").slice(0, 60))
  }
  const dropdownInfo = (el: Element): string => {
    const s = backingSelect(el); if (!s) return ""
    const opts = Array.from(s.options).map((o) => clean((o.text || "").trim().replace(/\s+/g, " ").slice(0, 40))).filter(Boolean)
    const field = fieldOf(s)
    return (field && field !== nameOf(el) ? ` {field: "${field}"}` : "") +
      (opts.length ? ` {options: ${opts.slice(0, 15).map((o) => `"${o}"`).join(" | ")}${opts.length > 15 ? ` | …+${opts.length - 15} more` : ""}}` : "")
  }
  const walk = (el: Element, depth: number, inCtl = false) => {
    if (truncated) return
    for (const child of Array.from(el.children)) {
      if (truncated) return
      const t = child.tagName.toLowerCase()
      if (SKIP.has(t)) continue
      let emitted = false
      let refd = false
      if (visible(child)) {
        let role = roleOf(child)
        let clickable = false
        if (!role && isUntypedClickable(child) && nameOf(child)) {
          role = inMenu(child) ? "menuitem" : "button"
          clickable = true
        }
        const indent = "  ".repeat(Math.min(depth, 6))
        if (role) {
          let line = `${indent}${clean(role.replace(/\s+/g, " "))} "${nameOf(child)}"`
          if ((child as HTMLInputElement).disabled) line += " {disabled}"
          // Fill-state signal (KLA: criticalpath1 stall): without it the model cannot see that its
          // own `type` succeeded (the accessible name is just the placeholder) and loops re-typing.
          // Deliberately length-only — resolved {{cred:...}} values must never enter LLM context.
          if (isFormControl(child)) {
            const iv = child as HTMLInputElement
            if (role === "checkbox" || role === "radio") { if (iv.checked) line += " {checked}" }
            else if (child.tagName.toLowerCase() === "select") {
              const sel = child as unknown as HTMLSelectElement
              const optText = clean((sel.selectedOptions?.[0]?.textContent || "").trim().slice(0, 40))
              if (optText) line += ` {selected: "${optText}"}`
            }
            else {
              // A date/time box is often unlabelled (`textbox ""`), so the model could not tell Start Date from Due Date and re-typed
              // the one it had already filled (Charantra Create Task). Name it by its field, and show date/time values (never secrets).
              const f = nameOf(child) ? "" : fieldOf(child)
              if (f) line += ` {field: "${f}"}`
              if (typeof iv.value === "string" && iv.value.length)
                line += /^(date|time|datetime-local|month|week)$/i.test(iv.type || "") ? ` {value: "${clean(iv.value.slice(0, 20))}"}` : ` {filled: ${iv.value.length} chars}`
            }
          }
          if (role === "combobox" || role === "listbox") line += dropdownInfo(child)
          // Headings get a ref too: they are the natural target of a visibility check ("the Task Detail popup is open").
          if (clickable || INTERACTIVE.has(t) || child.getAttribute("role") || role === "heading") {
            const ref = `e${++n}`
            child.setAttribute("data-kref", ref)
            line += ` [ref=${ref}]`
            refd = true
            if (clickable || t === "a") line += " " + htmlHint(child)
          }
          push(line)
          emitted = true
        } else if (!inCtl && LABEL_TAGS.has(t) && /^.{2,30}$/.test(ownText(child)) && !inNoticeContext(child)) {
          // Short visible label in a generic container whose click handler we cannot see (jQuery/delegated
          // listeners): give it a ref so the model can click it like a person; the click bubbles to the handler.
          const ref = `e${++n}`
          child.setAttribute("data-kref", ref)
          push(`${indent}text "${clean(ownText(child))}" [ref=${ref}] ${htmlHint(child)}`)
          emitted = true
          refd = true
        } else {
          const isNotice = inNoticeContext(child)
          if (TEXTUAL.has(t) || isNotice) {
            const own = (child.textContent || "").trim().replace(/\s+/g, " ")
            if (own && own.length >= 3 && child.children.length === 0) {
              push(`${indent}${isNotice ? "notice" : "text"} "${clean(own.slice(0, 80))}"`)
              emitted = true
            }
          }
        }
      }
      walk(child, emitted ? depth + 1 : depth, inCtl || refd)
    }
  }
  // Mid-navigation the new document can exist before <body> is parsed; emit an empty snapshot so the author
  // loop's empty-snapshot re-capture kicks in instead of throwing "Cannot read properties of null".
  if (document.body) walk(document.body, 0)
  return lines.join("\n")
}

export type TargetCheck = { ok: boolean; html: string; candidates: string[] }
/**
 * HTML cross-check before a click: does the element the model picked actually carry the label it
 * says it is clicking? Compares normalized visible text / aria-label / title / value / alt / own label
 * EXACTLY (so "Projects" ≠ "Project"); on mismatch returns the element's HTML plus the visible
 * elements whose HTML text IS that label, with their location, so the model can re-pick.
 */
export function targetCheckBody(arg: { selector: string; label: string }): TargetCheck {
  const norm = (s: string | null | undefined) => (s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
  const want = norm(arg.label)
  const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "…" : s).replace(/<<<|>>>/g, "·")
  const describe = (el: Element): string => {
    // Never leak field contents (passwords, OTPs) into model context: drop value/style attrs, no text for fields.
    const shell = el.cloneNode(false) as Element
    for (const a of ["value", "style", "srcdoc"]) shell.removeAttribute(a)
    const open = shell.outerHTML.replace(/<\/[^>]+>$/, "")
    const isField = /^(input|textarea|select)$/i.test(el.tagName)
    const txt = isField ? "" : ((el as HTMLElement).innerText || el.textContent || "").trim().replace(/\s+/g, " ")
    const r = el.getBoundingClientRect()
    const where = r.top < window.innerHeight * 0.15 ? "top" : r.top > window.innerHeight * 0.85 ? "bottom" : "middle"
    const side = r.left < window.innerWidth * 0.33 ? "left" : r.left > window.innerWidth * 0.66 ? "right" : "center"
    const ctx: string[] = []
    for (let p = el.parentElement, i = 0; p && p !== document.body && i < 3; p = p.parentElement, i++) {
      const c = (p.getAttribute("class") || "").trim().split(/\s+/)[0]
      ctx.push(p.tagName.toLowerCase() + (p.id ? "#" + p.id : c ? "." + c.slice(0, 28) : ""))
    }
    return `${clip(open, 160)}${clip(txt, 40)} (${where}-${side}${ctx.length ? ", inside " + ctx.join(" < ") : ""})`
  }
  const names = (el: Element): string[] => {
    const h = el as HTMLElement & { value?: string; alt?: string }
    const out = [h.innerText, el.textContent, el.getAttribute("aria-label"), el.getAttribute("title"), h.value, h.alt, el.getAttribute("placeholder")]
    // multi-line innerText (icon line + label line, badge counts): any single line may be the label
    for (const line of (h.innerText || "").split("\n")) out.push(line)
    for (const n of Array.from(el.childNodes)) if (n.nodeType === 3) out.push(n.textContent)
    if (el.id) { try { out.push(document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent) } catch {} }
    out.push(el.closest("label")?.textContent)
    // KD-2255: a form field is also known by its name/id and by the unlinked <label> beside it in its own
    // field group (PX4: <label>Project Name</label><input name="project_name">). select2 boxes answer for the
    // hidden <select> behind them. A group with more than one field is skipped so a neighbour's label can't match.
    let ctl: Element | null = /^(input|textarea|select)$/i.test(el.tagName) ? el : null
    if (!ctl && (el.getAttribute("role") === "combobox" || /select2-selection/.test(el.getAttribute("class") || ""))) {
      const prev = el.closest(".select2-container")?.previousElementSibling
      if (prev?.tagName === "SELECT") ctl = prev
    }
    if (ctl) {
      out.push(ctl.getAttribute("name"), ctl.id)
      for (let p = ctl.parentElement, i = 0; p && i < 3; p = p.parentElement, i++) {
        if (p.querySelectorAll("input:not([type=hidden]),select,textarea").length > 1) break
        const l = p.querySelector("label"); if (l) { out.push(l.textContent); break }
      }
    }
    return out.map(norm).filter(Boolean)
  }
  const el = document.querySelector(arg.selector)
  if (!el) return { ok: true, html: "", candidates: [] }
  if (!want || names(el).includes(want)) return { ok: true, html: "", candidates: [] }
  // A clickable row / list item is named by one of its cells ("click the task Task 1" -> the <tr> whose cell reads "Task 1"). Its own
  // text is the whole row, so it never equals the label - accept it when a cell or child inside it carries the label exactly.
  if (el.matches("tr, [role=row], li, [role=listitem], [role=option]") && Array.from(el.querySelectorAll("*")).some((c) => names(c).includes(want)))
    return { ok: true, html: "", candidates: [] }
  // ...or by the row's own snapshot name, which the snapshot cuts at 80 characters: a label that is the start of the row's text is it.
  if (el.matches("tr, [role=row]") && want.length >= 3 && [Array.from(el.children).map((c) => c.textContent).join(" "), el.textContent].some((t) => norm(t).startsWith(want)))
    return { ok: true, html: "", candidates: [] }
  // A checkbox/radio has no visible text, so the model names it by role ("checkbox", "1st check box on the page"). That is a
  // correct description of an <input type=checkbox>, not a mismatch (PX4 Pending Actions rejected it 4 times).
  const inType = el.tagName === "INPUT" ? ((el as HTMLInputElement).type || "").toLowerCase() : ""
  if ((inType === "checkbox" && /\bcheck ?box\b/.test(want)) || (inType === "radio" && /\bradio\b/.test(want))) {
    // But NEVER let a "select all" / header checkbox stand in for "the 1st check box": completing after it acts on EVERY row
    // (a live run on qa2 did exactly that). A row checkbox is not in a header and not an all-rows toggle.
    const hay = `${el.id} ${el.getAttribute("name") || ""} ${el.getAttribute("class") || ""} ${el.getAttribute("aria-label") || ""}`
    const isAllToggle = /select[_ -]?all|check[_ -]?all|toggle[_ -]?all|\ball[_-]?(rows|items)\b/i.test(hay) || !!el.closest("thead, th") || (el as HTMLInputElement).disabled
    if (!isAllToggle) {
      if (!/\b(1st|first)\b/.test(want)) return { ok: true, html: "", candidates: [] }
      // "1st/first check box": it must be the first VISIBLE row checkbox of ITS OWN table (not of the whole page: hidden modal
      // or filter checkboxes elsewhere in the DOM must not make the genuine first row look like the second).
      const scope: ParentNode = el.closest("table") || document
      const rowBoxes = Array.from(scope.querySelectorAll('input[type="checkbox"]')).filter((c) => {
        const h = `${c.id} ${c.getAttribute("name") || ""} ${c.getAttribute("class") || ""}`
        return !/select[_ -]?all|check[_ -]?all|toggle[_ -]?all/i.test(h) && !c.closest("thead, th") && !(c as HTMLInputElement).disabled
          && (c as HTMLElement).getClientRects().length > 0
      })
      if (rowBoxes[0] === el) return { ok: true, html: "", candidates: [] }
    }
  }
  const visible = (e: Element) => {
    const r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return false
    const s = getComputedStyle(e); return s.display !== "none" && s.visibility !== "hidden" && s.opacity !== "0"
  }
  const cands: string[] = []
  const all = Array.from(document.body.querySelectorAll("*"))
  for (const c of all) {
    if (cands.length >= 6) break
    if (c === el || !visible(c) || /^(script|style|svg|path|html|body)$/i.test(c.tagName)) continue
    if (!names(c).includes(want)) continue
    // innermost match only (skip ancestors whose child also matches)
    if (Array.from(c.children).some((k) => visible(k) && names(k).includes(want))) continue
    cands.push(describe(c))
  }
  return { ok: false, html: describe(el), candidates: cands }
}

/**
 * HTML cross-check before a `select`: does the chosen dropdown (or the hidden <select> behind a select2/chosen
 * widget) really contain the option? On mismatch, name the chosen field, its closest options, and the fields
 * whose HTML does contain it. Custom widgets with no <select> can't be verified here and pass.
 */
export function selectCheckBody(arg: { selector: string; value: string }): TargetCheck {
  const ok = { ok: true, html: "", candidates: [] as string[] }
  const backingSelect = (el: Element): HTMLSelectElement | null => {
    if (el.tagName === "SELECT") return el as HTMLSelectElement
    const inner = el.querySelector("select"); if (inner) return inner
    const prev = el.closest(".select2-container, .chosen-container")?.previousElementSibling
    if (prev?.tagName === "SELECT") return prev as HTMLSelectElement
    for (const id of [el.id, el.getAttribute("aria-labelledby"), el.querySelector("[id^='select2-']")?.id]) {
      const m = id?.match(/^select2-(.+)-container$/); const s = m && document.getElementById(m[1])
      if (s?.tagName === "SELECT") return s as HTMLSelectElement
    }
    return null
  }
  const fieldOf = (s: Element): string => {
    let t = ""
    if (s.id) { try { t = (document.querySelector(`label[for="${CSS.escape(s.id)}"]`)?.textContent || "").trim() } catch {} }
    t = t || (s.closest("label")?.textContent || "").trim() || s.getAttribute("aria-label") || ""
    for (let p = s.parentElement, i = 0; !t && p && i < 3; p = p.parentElement, i++) t = (p.querySelector("label")?.textContent || "").trim()
    return (t || s.getAttribute("name") || s.id || "?").replace(/\s+/g, " ").slice(0, 60).replace(/<<<|>>>/g, "·")
  }
  const texts = (s: HTMLSelectElement) => Array.from(s.options).map((o) => (o.text || "").trim().replace(/\s+/g, " "))
  const want = arg.value.trim()
  const has = (s: HTMLSelectElement) => Array.from(s.options).some((o) => (o.text || "").trim().replace(/\s+/g, " ") === want || o.value === want)
  const el = document.querySelector(arg.selector)
  const s = el && backingSelect(el)
  if (!s || has(s)) return ok
  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")
  const near = texts(s).filter((t) => t && (norm(t).includes(norm(want)) || norm(want).includes(norm(t)))).slice(0, 5)
  const html = `field "${fieldOf(s)}" (options: ${texts(s).filter(Boolean).slice(0, 10).map((t) => `"${t.slice(0, 40)}"`).join(", ")})` +
    (near.length ? `; closest options here: ${near.map((t) => `"${t}"`).join(", ")} — use the exact text` : "")
  const candidates = Array.from(document.querySelectorAll("select")).filter((x) => x !== s && has(x)).slice(0, 5).map((x) => `field "${fieldOf(x)}"`)
  return { ok: false, html, candidates }
}

const freshKref = () => `e${90000 + Math.floor(Math.random() * 9999)}` // outside the e1… range a snapshot assigns

/** Page-side (Puppeteer has no Playwright engine): resolve `base:has-text("T")`, `:text("T")`, `text=T`
 *  (plus a trailing `:visible`) to its single visible match and tag it with `data-kref`. */
function pwSelectorKrefBody(arg: { selector: string; id: string }): { selector: string | null; count: number } {
  let sel = arg.selector.trim().replace(/:visible\b/g, "")
  let base = "*", want = "", exact = false
  const t = sel.match(/^text=(["']?)(.*)\1$/s)
  const m = sel.match(/^(.*?):(has-text|text-is|text)\((["'])(.*)\3\)\s*$/s)
  // Role shorthand the model also invents: heading=Onboarding, button="Save" (dev: three SyntaxErrors in a row stalled a passing run).
  const r = sel.match(/^(heading|button|link|textbox|checkbox|dialog|row|cell)=(["']?)(.+)\2$/is)
  if (t) { want = t[2]; exact = !!t[1] } else if (m) { base = m[1].trim() || "*"; want = m[4]; exact = m[2] === "text-is" } else if (r) { base = r[1]; want = r[3] } else return { selector: null, count: 0 }
  // The model often writes an ARIA role where CSS wants a tag: heading:has-text("Completed Actions"). "heading" is not an
  // element, so it matched 0 and three misses in a row stalled the run. Map the common roles to the elements that carry them.
  const ROLE_BASE: Record<string, string> = {
    heading: 'h1,h2,h3,h4,h5,h6,[role="heading"]',
    button: 'button,[role="button"],input[type="button"],input[type="submit"]',
    link: 'a,[role="link"]',
    textbox: 'input:not([type]),input[type="text"],input[type="email"],input[type="password"],textarea,[role="textbox"]',
    checkbox: 'input[type="checkbox"],[role="checkbox"]',
    dialog: '[role="dialog"],dialog,.modal',
    row: 'tr,[role="row"]',
    cell: 'td,th,[role="cell"]',
  }
  base = ROLE_BASE[base.toLowerCase()] ?? base
  const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase()
  const w = norm(want)
  const hit = (el: Element) => { const x = norm((el as HTMLElement).innerText ?? el.textContent ?? ""); return exact ? x === w : x.includes(w) }
  const visible = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" }
  let els: Element[]
  try { els = Array.from(document.querySelectorAll(base)).filter(hit) } catch { return { selector: null, count: 0 } }
  if (base === "*") els = els.filter((e) => !Array.from(e.children).some(hit)) // innermost element carrying the text
  if (els.length > 1) { const v = els.filter(visible); if (v.length) els = v }
  if (els.length !== 1) return { selector: null, count: els.length }
  els[0].setAttribute("data-kref", arg.id)
  return { selector: `[data-kref="${arg.id}"]`, count: 1 }
}

function fingerprintBody(el: Element): Fingerprint {
  const tag = el.tagName.toLowerCase()
  const roleMap: Record<string, string> = { button: "button", a: "link", input: "textbox", select: "combobox", textarea: "textbox" }
  const text = (el.textContent || "").trim().slice(0, 80)
  const accName = el.getAttribute("aria-label") || (el as any).placeholder || text
  let path = "", cur: Element | null = el
  for (let d = 0; cur && d < 4; d++) {
    let i = 1, sib = cur.previousElementSibling
    while (sib) { if (sib.tagName === cur.tagName) i++; sib = sib.previousElementSibling }
    path = cur.tagName.toLowerCase() + ":nth-of-type(" + i + ")" + (path ? ">" + path : "")
    cur = cur.parentElement
  }
  return {
    role: el.getAttribute("role") || roleMap[tag] || undefined,
    accessibleName: accName || undefined, text: text || undefined,
    testId: el.getAttribute("data-testid") || undefined, domPath: path,
    inputType: tag === "input" ? ((el as HTMLInputElement).type || undefined) : undefined,
    allToggle: tag === "input" && (el as HTMLInputElement).type === "checkbox"
      && (/select[_ -]?all|check[_ -]?all|toggle[_ -]?all|\ball[_-]?(rows|items)\b/i.test(`${el.id} ${el.getAttribute("name") || ""} ${el.getAttribute("class") || ""} ${el.getAttribute("aria-label") || ""}`)
        || !!el.closest("thead, th")) || undefined,
  }
}

// A selector is POSITIONAL when it depends on sibling order (`:nth-of-type`, `:nth-child`, `:first-child`...), which drifts when a list,
// sidebar or table gains/loses/reorders items. Quoted text (names, has-text) is ignored so a label like "a:nth-child(2)" can't trip it.
// Lets a later Trail-quality check find positional-only steps without storing extra metadata on the fingerprint.
export function isPositionalSelector(sel: string): boolean {
  const bare = sel.replace(/"(?:\\.|[^"\\])*"/g, '""')
  return /:(nth-of-type|nth-child|nth-last-child|nth-last-of-type|first-child|last-child|first-of-type|last-of-type|only-child|only-of-type)\b/.test(bare)
}

// A selector produced by the role + accessible-name tiers (`role=link[name="X"s]`, optionally scoped `tr:has-text("Y") >> role=…`).
// These are Playwright selector-engine strings: replay resolves them with page.locator(), the Puppeteer author adapter never executes them.
const SEMANTIC_TAIL = /role=([a-z]+)\[name="((?:\\.|[^"\\])*)"s\]$/
function isSemanticSelector(sel: string): boolean { return SEMANTIC_TAIL.test(sel) && (sel.startsWith("role=") || sel.includes(" >> role=")) }

// Large-page safeguard: the scoped (`container:has-text(…) >> role=…`) tier costs ~rows x labels (measured 1.4 s at 3,000 rows, 8.9 s at 10,000 -
// near the author's 8-10 s stableSelector bound, after which the author would lose the unique positional path). With this many or more interactive
// candidates of the target's role on the page the scoped tier is skipped and the existing positional fallback is used. The role + name tier is not capped.
export const SCOPED_TIER_MAX_CANDIDATES = 3000

// opts.skipSemantic = the caller's engine cross-check rejected the semantic candidate -> go straight to the positional path.
// opts.maxScoped    = skip the scoped tier at/above this many same-role candidates (adapters pass SCOPED_TIER_MAX_CANDIDATES; in-page code cannot see module constants).
function stableSelectorBody(el: Element, opts?: { skipSemantic?: boolean; maxScoped?: number }): string | null {
  const skipSemantic = !!opts?.skipSemantic, maxScoped = opts?.maxScoped ?? Infinity
  const esc = (v: string) => v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
  const tag = el.tagName.toLowerCase()
  // Each candidate must resolve to EXACTLY ONE element AND that element must be `el` itself — else a replay
  // could act on the wrong node. The `=== el` check is defense-in-depth: it guarantees a candidate built from
  // a normalized IDL property (which can diverge from the matching content attribute) can never anchor onto a
  // different element that merely happens to be unique.
  const uniq = (sel: string): boolean => { try { return document.querySelectorAll(sel).length === 1 && document.querySelector(sel) === el } catch { return false } }
  // Ordered most→least robust. Returns null (→ author keeps the positional domPath) only if NONE anchor.
  // KLA (BookJoy replay locator_drift): sites without id/testid/aria (e.g. CodeIgniter forms) previously
  // fell straight to a brittle positional path; `name`/`placeholder`/`type` anchor those cleanly.
  if (el.id) { const s = "#" + CSS.escape(el.id); if (uniq(s)) return s }
  const tid = el.getAttribute("data-testid"); if (tid) { const s = `[data-testid="${esc(tid)}"]`; if (uniq(s)) return s }
  const nm = el.getAttribute("name"); if (nm) { const s = `${tag}[name="${esc(nm)}"]`; if (uniq(s)) return s }
  const al = el.getAttribute("aria-label"); if (al) { const s = `${tag}[aria-label="${esc(al)}"]`; if (uniq(s)) return s }
  const ph = (el as HTMLInputElement).placeholder; if (ph) { const s = `${tag}[placeholder="${esc(ph)}"]`; if (uniq(s)) return s }
  // Read the content ATTRIBUTE, not the IDL `.type` property (which normalizes a missing/invalid type to
  // "text") — otherwise a bare `<input>` would build `input[type="text"]` and could anchor onto a DIFFERENT
  // explicit text input. Absent/invalid attribute → skip (fall through to the positional path).
  if (tag === "input") { const ty = el.getAttribute("type"); if (ty) { const s = `input[type="${esc(ty)}"]`; if (uniq(s)) return s } }
  // Semantic tiers (links / buttons with a visible name but no id/aria-label/testid): `role=<role>[name="<accessible name>"s]` - the same signal
  // replay's heal tier uses (getByRole exact) - validated here to match EXACTLY this element among the page's visible elements of that role. When the
  // name repeats (the same "Edit" in every table row), scope it to the nearest row/item/card/dialog that has distinguishing text:
  // `tr:has-text("Acme") >> role=button[name="Edit"s]`. Position-independent, so inserted list items / shifted wrappers do not break it.
  // Anything ambiguous falls through to the positional path below. Playwright's `s` flag = case-sensitive exact match on the whitespace-normalised name.
  if (!skipSemantic) {
    const sem = ((): string | null => {
      const escQ = (v: string) => v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
      const norm = (s: string) => s.replace(/\s+/g, " ").trim()
      const roleOf = (n: Element): string => {
        const r = (n.getAttribute("role") || "").trim().split(/\s+/)[0].toLowerCase()
        if (r) return r
        const t = n.tagName.toLowerCase()
        if (t === "a") return n.hasAttribute("href") ? "link" : ""
        if (t === "button") return "button"
        if (t === "input") return /^(button|submit|reset|image)$/.test((n.getAttribute("type") || "").toLowerCase()) ? "button" : ""
        return ""
      }
      const selfHidden = (n: Element) => { const cs = getComputedStyle(n); return cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse" }
      // hidden for accessibility = display:none / visibility:hidden on it, display:none or aria-hidden on it or any ancestor (getByRole ignores these by default)
      const hiddenForAria = (n: Element): boolean => {
        for (let c: Element | null = n; c; c = c.parentElement) { if (c.getAttribute("aria-hidden") === "true" || getComputedStyle(c).display === "none") return true }
        return selfHidden(n)
      }
      // accessible-name text from content: hidden / aria-hidden subtrees are skipped; block-level children are space separated; <img> contributes its alt.
      const textOf = (n: Node, isRoot: boolean, depth: number): string => {
        if (depth > 15) return ""
        if (n.nodeType === 3) return n.textContent || ""
        if (n.nodeType !== 1) return ""
        const e = n as Element, t = e.tagName.toLowerCase()
        if (/^(script|style|noscript|template|svg)$/.test(t)) return ""
        if (!isRoot && (e.getAttribute("aria-hidden") === "true" || selfHidden(e))) return ""
        if (t === "img") return e.getAttribute("alt") || ""
        let s = ""
        for (const c of Array.from(e.childNodes)) s += textOf(c, false, depth + 1)
        const d = getComputedStyle(e).display
        return d === "inline" || d === "contents" ? s : " " + s + " "
      }
      const nameOf = (n: Element): string => {
        const lb = n.getAttribute("aria-labelledby")
        if (lb) {
          const refs = lb.trim().split(/\s+/).map((id) => document.getElementById(id)).filter(Boolean) as Element[]
          const s = norm(refs.map((r) => textOf(r, true, 0)).join(" "))
          if (s) return s
        }
        const al = norm(n.getAttribute("aria-label") || "")
        if (al) return al
        if (n.tagName.toLowerCase() === "input") {
          const ty = (n.getAttribute("type") || "").toLowerCase()
          const v = norm(n.getAttribute("value") || "")
          const nm = ty === "image" ? norm(n.getAttribute("alt") || "") || v || "Submit" : v || (ty === "submit" ? "Submit" : ty === "reset" ? "Reset" : "")
          if (nm) return nm
        }
        return norm(textOf(n, true, 0)) || norm(n.getAttribute("title") || "")
      }
      const ELIGIBLE = /^(link|button|tab|menuitem)$/
      const role = roleOf(el)
      if (!ELIGIBLE.test(role) || hiddenForAria(el)) return null
      const name = nameOf(el)
      if (!name || name.length > 80) return null
      const matches = (root: ParentNode): Element[] =>
        Array.from(root.querySelectorAll("a[href],button,input,[role]")).filter((n) => roleOf(n) === role && !hiddenForAria(n) && nameOf(n) === name)
      const leaf = `role=${role}[name="${escQ(name)}"s]`
      const all = matches(document)
      if (all.length === 1 && all[0] === el) return leaf
      // Large page: skip the (quadratic-ish) scoped tier and fall through to the positional path. Counted without any style work, so this check is cheap.
      if (Array.from(document.querySelectorAll("a[href],button,input,[role]")).filter((n) => roleOf(n) === role).length >= maxScoped) return null
      // Scoped: nearest few row / list-item / card / dialog ancestors; try their own visible text (never the target's) as the distinguishing label.
      const CONTAINER = 'tr,li,article,dialog,[role="row"],[role="listitem"],[role="dialog"]'
      let c: Element | null = el.parentElement ? el.parentElement.closest(CONTAINER) : null
      for (let tries = 0; c && tries < 3; tries++, c = c.parentElement ? c.parentElement.closest(CONTAINER) : null) {
        const tg = c.tagName.toLowerCase()
        const csel = /^(tr|li|article|dialog)$/.test(tg) ? tg : `[role="${escQ(c.getAttribute("role") || "")}"]`
        const labels: string[] = []
        const walker = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let tn = walker.nextNode(); tn && labels.length < 12; tn = walker.nextNode()) {
          const pe = tn.parentElement
          if (!pe || el.contains(pe) || /^(script|style|noscript)$/i.test(pe.tagName) || hiddenForAria(pe)) continue
          const seg = norm(tn.textContent || "")
          if (seg.length >= 2 && seg.length <= 60 && /[\p{L}\p{N}]/u.test(seg) && !labels.includes(seg)) labels.push(seg)
        }
        for (const lab of labels) {
          const want = lab.toLowerCase()
          const scopes = Array.from(document.querySelectorAll(csel)).filter((s) => norm(s.textContent || "").toLowerCase().includes(want))
          const hit = new Set<Element>()
          for (const s of scopes) for (const m of matches(s)) hit.add(m)
          if (hit.size === 1 && hit.has(el)) return `${csel}:has-text("${escQ(lab)}") >> ${leaf}`
        }
      }
      return null
    })()
    if (sem) return sem
  }
  // Last resort (a bare <a>/<div>/<td> - e.g. the "1st project" link in a list): the fingerprint's domPath is only the last 4 levels,
  // NOT anchored to the page, so it can match dozens of elements (dev, 2026-11-16: 21 matches -> replay "ambiguous_selector"). Build the
  // path from the nearest ancestor with a unique id (else <body>) down to el, and keep it only if it resolves to exactly `el`.
  const seg = (n: Element): string => {
    let i = 1, sib = n.previousElementSibling
    while (sib) { if (sib.tagName === n.tagName) i++; sib = sib.previousElementSibling }
    return n.tagName.toLowerCase() + ":nth-of-type(" + i + ")"
  }
  // Prefer the SHORTEST unique suffix of that chain (dev v15: the full body-anchored path began with a positional
  // `body>div:nth-of-type(6)` that drifted between author and replay -> a 93s vision heal). Fewer positional levels
  // = less to drift. Walk up one level at a time and stop at the first suffix (>= 2 segments when available) that
  // resolves to exactly `el`; fall back to the full anchored path.
  let path = seg(el), cur: Element | null = el.parentElement, depth = 1
  let anchored = ""
  while (cur && cur !== document.documentElement) {
    if (depth >= 2 && uniq(path)) return path
    if (cur === document.body) { anchored = "body>" + path; break }
    if (cur.id) { const a = "#" + CSS.escape(cur.id); if (document.querySelectorAll(a).length === 1) { anchored = a + ">" + path; break } }
    path = seg(cur) + ">" + path
    depth++
    cur = cur.parentElement
  }
  if (anchored) return uniq(anchored) ? anchored : null
  return uniq(path) ? path : null
}

// READ-ONLY element map for Sim screenshot review (Rule 2: accurate UI identification). Runs in the page context right after the
// screenshot is taken: it only READS layout and text — no clicks, typing, scrolling, navigation or form access. Input VALUES are never
// read (only labels / placeholders / aria-labels). Boxes are normalised 0..1 against the same viewport (or full document) the screenshot shows.
function pageElementsBody(fullPage: boolean): any {
  const W = fullPage ? Math.max(document.documentElement.scrollWidth, 1) : Math.max(window.innerWidth, 1)
  const H = fullPage ? Math.max(document.documentElement.scrollHeight, 1) : Math.max(window.innerHeight, 1)
  const offX = fullPage ? window.scrollX : 0, offY = fullPage ? window.scrollY : 0
  const INTERACTIVE = /^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL)$/
  const out: any[] = []
  let heading = ""
  const all = document.querySelectorAll("body *")
  const limit = Math.min(all.length, 4000)
  const clean = (t: string | null | undefined, c: number) => (t || "").replace(/\s+/g, " ").trim().slice(0, c)
  for (let i = 0; i < limit && out.length < 160; i++) {
    const el = all[i] as HTMLElement
    const tag = el.tagName
    if (/^(SCRIPT|STYLE|NOSCRIPT|META|LINK|PATH|BR|HEAD)$/.test(tag)) continue
    const isHeading = /^H[1-6]$/.test(tag) || el.getAttribute("role") === "heading"
    const role = el.getAttribute("role") || ""
    const interactive = INTERACTIVE.test(tag) || !!role
    let own = ""
    for (const n of Array.from(el.childNodes)) if (n.nodeType === 3) own += " " + (n.textContent || "")
    own = clean(own, 90)
    let text = interactive || isHeading ? clean(el.innerText, 90) : own
    const name = clean(el.getAttribute("aria-label") || (tag === "IMG" ? el.getAttribute("alt") : "") || el.getAttribute("title") || (tag === "INPUT" || tag === "TEXTAREA" ? el.getAttribute("placeholder") : ""), 90)
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") text = ""
    if (isHeading && text) heading = text
    if (!text && !name && tag !== "IMG" && !/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) continue
    const cs = getComputedStyle(el)
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity || "1") === 0) continue
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2) continue
    const x0 = (r.left + offX) / W, y0 = (r.top + offY) / H, x1 = (r.right + offX) / W, y1 = (r.bottom + offY) / H
    if (!fullPage && (x1 <= 0 || y1 <= 0 || x0 >= 1 || y0 >= 1)) continue
    const cx = Math.max(0, x0), cy = Math.max(0, y0), cw = Math.min(1, x1) - cx, ch = Math.min(1, y1) - cy
    if (cw <= 0 || ch <= 0) continue
    const id = el.getAttribute("id") || ""
    const tid = el.getAttribute("data-testid") || ""
    const selector = id && /^[A-Za-z][\w-]*$/.test(id) ? "#" + id : tid && /^[\w .:-]{1,60}$/.test(tid) ? '[data-testid="' + tid + '"]' : ""
    out.push({ tag: tag.toLowerCase(), role, text, name, selector, heading: isHeading ? "" : heading, box: { x: cx, y: cy, w: cw, h: ch } })
  }
  return { title: clean(document.title, 120), elements: out }
}

// Chromium's full-page screenshot renders a document taller than one viewport in bands rather than a
// single continuous shot. A `position: fixed` element (a modal, a cookie banner, a floating feedback
// widget) is pinned to the viewport on EVERY band's render pass, so it shows up once per band in the
// final stitched image instead of once — the "same floating widget repeated down the page" artifact.
// Hiding fixed elements just for the capture (then restoring them right after) avoids that and matches
// what a full-page review screenshot should show: the page's own content, not transient chrome.
function hideFixedOverlaysBody(): string[] {
  const ids: string[] = []
  let n = 0
  for (const el of Array.from(document.querySelectorAll("body *")) as HTMLElement[]) {
    const cs = getComputedStyle(el)
    if (cs.position !== "fixed" || cs.visibility === "hidden" || cs.display === "none") continue
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) continue
    const id = "klavity-ovl-" + n++
    el.setAttribute("data-klavity-ovl-id", id)
    el.setAttribute("data-klavity-ovl-vis", el.style.visibility)
    el.style.visibility = "hidden"
    ids.push(id)
  }
  return ids
}
function restoreFixedOverlaysBody(ids: string[]): void {
  for (const id of ids) {
    const el = document.querySelector('[data-klavity-ovl-id="' + id + '"]') as HTMLElement | null
    if (!el) continue
    el.style.visibility = el.getAttribute("data-klavity-ovl-vis") || ""
    el.removeAttribute("data-klavity-ovl-id")
    el.removeAttribute("data-klavity-ovl-vis")
  }
}

// Sim-preview readiness (KLAVITYKLA): resolve once the DOM has gone `stableMs` without a mutation
// (an animated splash screen / streamed-in content has finished changing the page), or `maxMs` total
// has elapsed — whichever comes first. A page with continuous background activity (a live ticker,
// polling) never blocks past maxMs; the caller gets `stabilized:false` back instead of hanging, so it
// can proceed with a shot anyway rather than waiting forever. Mutations are not filtered by node/
// attribute type: a false "still changing" read (e.g. a blinking cursor) only costs waiting, never a
// wrong screenshot, and maxMs bounds that cost. Once quiet, also waits (briefly, itself bounded) for
// webfonts + two animation frames so the paint the caller's screenshot sees matches the DOM it just
// confirmed is settled.
//
// Known limitation: this detects an ONGOING or just-finished transition (continuous/step-wise DOM
// changes — the common real case, e.g. a splash with multiple loading states), not a FUTURE one. A
// page that sits completely inert for longer than `stableMs` and then makes one sudden, unheralded
// change (no prior mutation, no network activity for waitForPageReady's settleNetwork to catch
// either) will read as stable just before that change — no observation-based check can distinguish
// "truly done" from "quiet so far, for reasons unknown" without either a fixed wait long enough to
// cover that silence (reintroducing the inflexible-delay problem this replaces) or a longer `stableMs`
// paid by every page. Callers needing to rule this out for a specific known-slow target should raise
// `stableMs`/`maxMs` for that call.
function domStableBody(opts: { stableMs: number; maxMs: number }): Promise<{ stabilized: boolean; waitedMs: number; mutations: number }> {
  return new Promise((resolve) => {
    const start = Date.now()
    let lastMutation = start
    let mutations = 0
    const obs = new MutationObserver((records) => { mutations += records.length; lastMutation = Date.now() })
    try { obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true }) } catch { }
    const finish = (stabilized: boolean) => {
      try { obs.disconnect() } catch { }
      const fontsReady = (document as any).fonts?.ready ? (document as any).fonts.ready.catch(() => { }) : Promise.resolve()
      const twoFrames = new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
      Promise.race([
        Promise.all([fontsReady, twoFrames]),
        new Promise<void>((r) => setTimeout(r, 300)), // never let the paint-settle check itself overrun the caller's budget
      ]).then(() => resolve({ stabilized, waitedMs: Date.now() - start, mutations }))
    }
    const tick = () => {
      const now = Date.now()
      if (now - start >= opts.maxMs) { finish(false); return }
      if (now - lastMutation >= opts.stableMs) { finish(true); return }
      setTimeout(tick, 100)
    }
    setTimeout(tick, 100)
  })
}
/* eslint-enable */

const cap = (s: string, c: number) => (s.length > c ? s.slice(0, c - 20) + "\n…[snapshot truncated]" : s)

// A click that navigates (e.g. a form POST) can destroy the page's JS context while the next snapshot's
// evaluate() is in flight. That is a transient race, not a walk failure: wait a beat and retry on the new page.
// Caught at the wrong instant, evaluate() can also just hang on the dying context instead of throwing, so each
// attempt is capped (4 tries × 3s + gaps stays under the author loop's 15s snapshot bound).
// "Attempted to use detached Frame" is deliberately NOT here (KD-3336): Puppeteer raises it once the tab or browser is gone, so the
// same page never answers again. The author loop reopens the page instead (see isBrowserGoneError).
const NAV_RACE_RE = /Execution context was destroyed|Cannot find context with specified id|Inspected target navigated or closed|attempt hung/i
export async function retryNavRace<T>(fn: () => Promise<T>, tries = 4, attemptMs = 3_000): Promise<T> {
  for (let i = 1; ; i++) {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      // The losing attempt keeps running; when it later fails (e.g. the browser was closed by a cancel)
      // nothing awaits it any more - mark it handled so it can't crash the server (KD-2255).
      const attempt = fn(); attempt.catch(() => {})
      return await Promise.race([attempt, new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error("snapshot attempt hung")), attemptMs) })])
    } catch (e) {
      if (i >= tries || !NAV_RACE_RE.test(String((e as any)?.message ?? e))) throw e
      await new Promise((r) => setTimeout(r, 750))
    } finally { clearTimeout(timer) }
  }
}

// ── Interfaces the author drive programs against ─────────────────────────────────────────────────
export interface BrowserPage {
  url(): string
  goto(url: string, timeoutMs: number): Promise<void>
  /**
   * base64 JPEG, no data: prefix.
   * `opts.fullPage` captures the WHOLE scrollable document rather than just the viewport — used by
   * the /bug-check Sim walk-through, which scroll-animates the captured page in the browser and
   * anchors Sim speech bubbles to reaction regions. Regions returned by the vision model are
   * normalised against whatever image it was shown, so display and model MUST share one capture.
   */
  screenshotJpeg(quality: number, timeoutMs: number, opts?: { fullPage?: boolean }): Promise<string>
  krefSnapshot(capChars?: number): Promise<string>
  /** READ-ONLY element map for Sim screenshot review (no interaction). Optional: only the real drivers implement it. */
  pageElements?(opts?: { fullPage?: boolean }): Promise<unknown>
  count(selector: string): Promise<number>
  fingerprint(selector: string): Promise<Fingerprint>
  /** HTML cross-check that `selector`'s element carries `label` (see targetCheckBody). Optional for fakes. */
  targetCheck?(selector: string, label: string): Promise<TargetCheck>
  /** HTML cross-check that `selector`'s dropdown contains option `value` (see selectCheckBody). Optional for fakes. */
  selectCheck?(selector: string, value: string): Promise<TargetCheck>
  /** Resolve a Playwright-only selector (`:has-text`, `text=`…) to a `[data-kref="eN"]` on its one match; null if not exactly 1. */
  krefFor?(selector: string): Promise<{ selector: string | null; count: number }>
  stableSelector(selector: string): Promise<string | null>
  click(selector: string, timeoutMs: number): Promise<void>
  fill(selector: string, value: string, timeoutMs: number, sensitive?: boolean): Promise<void>
  /** Current value of an input/textarea (null if it has none / can't be read). Used to avoid re-typing what a field already holds. */
  fieldValue?(selector: string): Promise<string | null>
  /** A native <select>'s chosen option {value, text}; null for anything else (custom dropdown widgets). */
  selectedOption?(selector: string): Promise<{ value: string; text: string } | null>
  /** KD-3263: visible error messages on the page. */
  errorTexts?(): Promise<string[]>
  /** Whether a checkbox/radio is currently checked (null if it isn't one / can't be read). Lets a repeated click be skipped only when it WOULD un-select. */
  isChecked?(selector: string): Promise<boolean | null>
  selectOption(selector: string, value: string, timeoutMs: number): Promise<void>
  hover(selector: string, timeoutMs: number): Promise<void>
  keyPress(selector: string, key: string, timeoutMs: number): Promise<void>
  clearField(selector: string, timeoutMs: number): Promise<void>
  /** Set files on an <input type=file>. `files` are absolute local paths. */
  setInputFiles(selector: string, files: string[], timeoutMs: number): Promise<void>
  /** Wait for a selector to become visible (dynamic content — e.g. a chatbot reply). */
  waitForSelector(selector: string, timeoutMs: number): Promise<void>
  assertVisible(selector: string, timeoutMs: number): Promise<void>
  assertTextEquals(selector: string, value: string, timeoutMs: number): Promise<void>
  assertTextContains(selector: string, text: string, timeoutMs: number): Promise<void>
  assertUrlMatches(pattern: RegExp | string, timeoutMs: number): Promise<void>
  assertElementCount(selector: string, expected: number, timeoutMs: number): Promise<void>
  waitMs(ms: number): Promise<void>
  /**
   * KLA (BookJoy Save-loop): wait (bounded) for in-flight network requests to settle. Used by AUTHORING
   * after a commit-style action (click/submit/select/upload) so the NEXT snapshot captures the AJAX result
   * (a "Saved" toast / updated list) instead of the pre-response DOM — otherwise a no-page-nav AJAX save
   * looks unchanged and trips the no-op stagnation guard into re-clicking Save. Never throws; on timeout it
   * just returns (best-effort). Mirrors the replay runner's post-action networkidle wait.
   */
  settleNetwork(timeoutMs: number): Promise<void>
  /**
   * Wait until the DOM has stopped mutating for `stableMs` ms (a load-time transition — splash
   * screen, streamed-in content — has finished), or `maxMs` total has elapsed (bounded fallback: a
   * page with continuous background activity never blocks past this). Optional: only the real
   * drivers implement it; callers treat a missing implementation as "no DOM-stability signal
   * available" and fall back to their own flat wait.
   */
  waitForDomStable?(opts: { stableMs: number; maxMs: number }): Promise<{ stabilized: boolean; waitedMs: number; mutations: number }>
  /**
   * KLA-786 (dialog-capture): return the JS dialogs (alert/confirm/prompt/beforeunload) that fired since
   * the last call, clearing the buffer. The adapter installs a dialog handler so these are captured
   * (with their text) and closed — without a handler the automation framework silently auto-dismisses
   * them, so a confirmation like BookJoy's "Customer notes updated" alert leaves NO trace in the DOM and
   * the author loop can't tell a save succeeded. Surfacing the text gives the model/verifier the success
   * (or failure) signal a human sees. `alert`/`beforeunload` are accepted (OK); `confirm`/`prompt` are
   * dismissed (cancel) to preserve the prior safe default (never auto-confirm a destructive prompt).
   */
  drainDialogs(): { type: string; message: string }[]
  /** KD-3264: CDP screencast on this page; each frame is handed to onFrame as a data: URL. Optional: the real drivers implement it. */
  startScreencast?(onFrame: (dataUrl: string) => void): Promise<() => Promise<void>>
  /**
   * KLA-111: Install network mocks before navigating. Subsequent requests whose URL matches a mock
   * rule are either stubbed with a canned response or aborted (blocked). Call before goto() so
   * mocks are in place for the initial page load. Calling again REPLACES all previously installed
   * mocks (idempotent: unroutes old handlers then installs fresh ones). No-op when mocks is empty.
   */
  interceptNetwork(mocks: NetworkMock[]): Promise<void>
  /**
   * SSRF hardening for headless previews (KLAVITYKLA-405 / QA#1). The browser follows HTTP 3xx
   * redirects itself, so validating only the initial URL leaves a redirect-to-internal hole: a
   * public URL that 302s to 169.254.169.254 / 127.0.0.1 / a private host would be fetched and its
   * content rendered into the returned screenshot. Install this BEFORE goto() to re-validate EVERY
   * navigation request (the initial load AND each redirect hop) against `isAllowed`; a hop that
   * fails the guard is aborted so no internal content is ever fetched or returned. Non-navigation
   * sub-resource requests are left untouched (kept cheap — no per-asset DNS lookup).
   */
  guardNavigations(isAllowed: (url: string) => boolean | Promise<boolean>): Promise<void>
}
export interface BrowserHandle {
  newPage(viewport?: TrailViewport | null, opts?: { keepSession?: boolean; startUrl?: string }): Promise<BrowserPage>
  close(): Promise<void>
  /**
   * Leave the remote (Steel) browser session open under `key` for a limited time instead of releasing it, so a RESUME of the
   * stopped run can reconnect to it still logged in (acquireBrowser({ reuseKey: key })). Returns false when not supported
   * (local/Playwright handles); the caller then just closes normally. After true, close() is a no-op.
   */
  keepAlive?(key: string): Promise<boolean>
  /** True when another run now owns this browser, so it must be neither reconnected to nor replaced. */
  takenOver?(): boolean
  /** "local" | "steel:<region>" — for logging/evidence. */
  readonly kind: string
}

/**
 * Run a cleanup promise with a hard timeout; silently proceeds after ms (exported for tests).
 * Prevents a hung browser.close() / disconnect() from pinning a worker slot indefinitely.
 */
export async function safeClose(p: Promise<unknown>, ms = 5_000): Promise<void> {
  await Promise.race([
    p.then(() => {}, () => {}),
    new Promise<void>(res => { const t = setTimeout(res, ms); t.unref?.() }),
  ])
}

// ── Playwright impl (default) — wraps a Playwright Page, preserving current auto-wait behavior ─────
class PlaywrightPage implements BrowserPage {
  // KLA-786 (dialog-capture): JS dialogs fired since the last drain. Without a handler Playwright silently
  // auto-dismisses every dialog, so an alert-based save confirmation ("Customer notes updated") vanishes
  // with no DOM trace and the author loop can't tell the save worked.
  private dialogs: { type: string; message: string }[] = []
  constructor(private page: import("playwright").Page) {
    this.page.on("dialog", (d) => {
      try { this.dialogs.push({ type: d.type(), message: String(d.message() ?? "") }); if (this.dialogs.length > DIALOG_BUFFER_CAP) this.dialogs.splice(0, this.dialogs.length - DIALOG_BUFFER_CAP) } catch {}
      // Accept informational alerts / beforeunload (OK); dismiss confirm/prompt to preserve the prior safe
      // default (never auto-confirm a possibly-destructive prompt). Best-effort; a race on an already-handled
      // dialog just no-ops.
      const t = (() => { try { return d.type() } catch { return "" } })()
      const p = t === "alert" || t === "beforeunload" ? d.accept() : d.dismiss()
      p.catch(() => {})
    })
  }
  drainDialogs() { const out = this.dialogs; this.dialogs = []; return out }
  startScreencast(onFrame: (dataUrl: string) => void): Promise<() => Promise<void>> { return startCdpScreencast(this.page, (f) => onFrame(f.dataUrl)) }
  url() { return this.page.url() }
  async goto(url: string, timeoutMs: number) { await gotoPastRedirect(this.page, url, { timeout: timeoutMs, waitUntil: "domcontentloaded" }) }
  async screenshotJpeg(quality: number, timeoutMs: number, opts?: { fullPage?: boolean }) {
    if (!opts?.fullPage) return (await this.page.screenshot({ type: "jpeg", quality, timeout: timeoutMs })).toString("base64")
    const ids = await this.page.evaluate(hideFixedOverlaysBody).catch(() => [] as string[])
    try { return (await this.page.screenshot({ type: "jpeg", quality, timeout: timeoutMs, fullPage: true })).toString("base64") }
    finally { await this.page.evaluate(restoreFixedOverlaysBody, ids).catch(() => {}) }
  }
  async errorTexts() { return await this.page.evaluate(visibleErrorTextsInPage) }
  async krefSnapshot(capChars = KREF_SNAPSHOT_CAP) { return cap(await retryNavRace(() => this.page.evaluate(krefSnapshotBody)), capChars) }
  async pageElements(opts?: { fullPage?: boolean }) { return await this.page.evaluate(pageElementsBody, !!opts?.fullPage) }
  async count(selector: string) { return await this.page.locator(selector).count() }
  async fingerprint(selector: string) { return await this.page.locator(selector).first().evaluate(fingerprintBody) }
  async targetCheck(selector: string, label: string) { return await this.page.evaluate(targetCheckBody, { selector, label }) }
  async selectCheck(selector: string, value: string) { return await this.page.evaluate(selectCheckBody, { selector, value }) }
  async krefFor(selector: string) {
    // Playwright's own engine understands :has-text / text= etc.; prefer the visible match when several exist.
    let loc = this.page.locator(selector)
    let count = await loc.count()
    if (count > 1) { const vis = loc.filter({ visible: true }); if (await vis.count() === 1) { loc = vis; count = 1 } }
    if (count !== 1) return { selector: null, count }
    const id = freshKref()
    await loc.evaluate((el: Element, v: string) => el.setAttribute("data-kref", v), id)
    return { selector: `[data-kref="${id}"]`, count }
  }
  async stableSelector(selector: string) {
    try {
      const loc = this.page.locator(selector).first()
      const first = await loc.evaluate(stableSelectorBody, { maxScoped: SCOPED_TIER_MAX_CANDIDATES })
      if (!first || !isSemanticSelector(first)) return first
      // Cross-check with the REAL selector engine replay uses: it must resolve to exactly this element, else fall back to the positional path.
      const found = this.page.locator(first)
      if ((await found.count()) === 1) {
        const [a, b] = [await loc.elementHandle(), await found.elementHandle()]
        if (a && b && await a.evaluate((x: Element, y: Element) => x === y, b)) return first
      }
      return await loc.evaluate(stableSelectorBody, { skipSemantic: true })
    } catch { return null }
  }
  async click(selector: string, timeoutMs: number) { await clickWithTransitionFallback(this.page.locator(selector), timeoutMs) }
  async fill(selector: string, value: string, timeoutMs: number, sensitive = false) {
    const loc = this.page.locator(selector)
    await loc.fill(value, { timeout: timeoutMs })
    if (sensitive) await loc.first().evaluate((el) => el.setAttribute("data-autosim-sensitive", "1")).catch(() => {})
  }
  async selectOption(selector: string, value: string, timeoutMs: number) { await selectOptionAnyWidget(this.page.locator(selector), value, timeoutMs) }
  async hover(selector: string, timeoutMs: number) { await this.page.locator(selector).hover({ timeout: timeoutMs }) }
  async keyPress(selector: string, key: string, timeoutMs: number) { await this.page.locator(selector).press(key, { timeout: timeoutMs }) }
  async clearField(selector: string, timeoutMs: number) { await this.page.locator(selector).clear({ timeout: timeoutMs }) }
  async fieldValue(selector: string) { try { return await this.page.locator(selector).first().inputValue({ timeout: 2_000 }) } catch { return null } }
  async selectedOption(selector: string) { try { return await this.page.locator(selector).first().evaluate(SELECTED_OPTION, undefined, { timeout: 2_000 }) } catch { return null } }
  async isChecked(selector: string) { try { return await this.page.locator(selector).first().isChecked({ timeout: 2_000 }) } catch { return null } }
  async setInputFiles(selector: string, files: string[], timeoutMs: number) { await this.page.locator(selector).setInputFiles(files, { timeout: timeoutMs }) }
  async waitForSelector(selector: string, timeoutMs: number) { await this.page.locator(selector).first().waitFor({ state: "visible", timeout: timeoutMs }) }
  async assertVisible(selector: string, timeoutMs: number) { await this.page.locator(selector).waitFor({ state: "visible", timeout: timeoutMs }) }
  async assertTextEquals(selector: string, value: string, timeoutMs: number) {
    const locator = this.page.locator(selector)
    await locator.waitFor({ state: "visible", timeout: timeoutMs })
    const text = (await locator.allInnerTexts()).join(" ").trim()
    if (text !== value) throw new Error(`assertTextEquals: expected "${value}" but got "${text}"`)
  }
  async assertTextContains(selector: string, text: string, timeoutMs: number) {
    const locator = this.page.locator(selector)
    await locator.waitFor({ state: "visible", timeout: timeoutMs })
    const elText = (await locator.allInnerTexts()).join(" ").trim()
    if (!elText.includes(text)) throw new Error(`assertTextContains: "${text}" not found in "${elText}"`)
  }
  async assertUrlMatches(pattern: RegExp | string, timeoutMs: number) {
    const re = pattern instanceof RegExp ? pattern : new RegExp("^" + pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$")
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      if (re.test(this.page.url())) return
      await this.waitMs(100)
    }
    throw new Error(`assertUrlMatches: URL "${this.page.url()}" did not match ${pattern}`)
  }
  async assertElementCount(selector: string, expected: number, timeoutMs: number) {
    const locator = this.page.locator(selector)
    await locator.first().waitFor({ state: "visible", timeout: timeoutMs })
    let n = await locator.count()
    if (n === expected) return
    // Poll a few times in case of async list rendering.
    for (let i = 0; i < 5; i++) {
      await this.waitMs(100)
      n = await locator.count()
      if (n === expected) return
    }
    throw new Error(`assertElementCount: expected ${expected} but found ${n}`)
  }
  async waitMs(ms: number) { await new Promise((r) => setTimeout(r, ms)) }
  async settleNetwork(timeoutMs: number) { await this.page.waitForLoadState("networkidle", { timeout: timeoutMs }).catch(() => {}) }
  async waitForDomStable(opts: { stableMs: number; maxMs: number }) {
    try { return await this.page.evaluate(domStableBody, opts) }
    catch { return { stabilized: false, waitedMs: 0, mutations: 0 } }
  }
  async interceptNetwork(mocks: NetworkMock[]): Promise<void> {
    // Remove any previously installed Klavity route handlers before installing fresh ones.
    await this.page.unroute("**/*").catch(() => {})
    if (!mocks.length) return
    await this.page.route("**/*", (route) => {
      const reqUrl = route.request().url()
      for (const mock of mocks) {
        if (!matchesMock(mock.url, reqUrl)) continue
        if (isBlockedMock(mock)) { route.abort("blockedbyclient").catch(() => {}); return }
        const stub = stubForMock(mock)
        route.fulfill({
          status: stub.status ?? 200,
          contentType: stub.contentType ?? "text/plain",
          body: stub.body ?? "",
        }).catch(() => {})
        return
      }
      route.continue().catch(() => {})
    })
  }
  async guardNavigations(isAllowed: (url: string) => boolean | Promise<boolean>): Promise<void> {
    await this.page.route("**/*", async (route) => {
      const req = route.request()
      // Only guard top-level/frame NAVIGATIONS; sub-resources are left cheap (no per-asset DNS).
      if (!req.isNavigationRequest()) { await route.continue().catch(() => {}); return }
      // 1) Validate the URL of THIS hop.
      let ok = false
      try { ok = await isAllowed(req.url()) } catch { ok = false }
      if (!ok) { await route.abort("blockedbyclient").catch(() => {}); return }
      // 2) CRITICAL (QA#1 re-open): a plain route.continue() makes Playwright follow HTTP 3xx redirects
      //    INTERNALLY without re-invoking this handler — confirmed against real Chromium: a guard on the
      //    initial /start hop never saw the 302 target /private, which was fetched and rendered. Fix:
      //    fetch this hop with maxRedirects:0 (do NOT auto-follow), and if it is a 3xx, validate the
      //    Location target against the guard BEFORE letting the browser go there. Fulfilling the 3xx back
      //    to the browser makes it issue a FRESH navigation to Location, which re-enters this handler and
      //    is validated again (defense in depth). A non-redirect response is fulfilled as-is (the browser
      //    does not re-request it, so there is no double navigation for normal pages).
      let response: import("playwright").APIResponse
      try {
        response = await route.fetch({ maxRedirects: 0 })
      } catch {
        // A fetch failure (DNS/refused/etc.) — do not render anything.
        await route.abort("failed").catch(() => {})
        return
      }
      const status = response.status()
      if (status >= 300 && status < 400) {
        const loc = response.headers()["location"]
        if (loc) {
          let next: string | null = null
          try { next = new URL(loc, req.url()).toString() } catch { next = null }
          let nextOk = false
          try { nextOk = next ? await isAllowed(next) : false } catch { nextOk = false }
          if (!nextOk) { await route.abort("blockedbyclient").catch(() => {}); return }
        }
      }
      await route.fulfill({ response }).catch(() => { route.abort("failed").catch(() => {}) })
    })
  }
}

class PlaywrightHandle implements BrowserHandle {
  readonly kind = "local"
  private watchdog: ReturnType<typeof setTimeout> | null = null
  private closed = false
  constructor(private browser: import("playwright").Browser, watchdogMs?: number) {
    if (watchdogMs && watchdogMs > 0) {
      this.watchdog = setTimeout(() => {
        try { (this.browser as any).process?.()?.kill?.("SIGKILL") } catch {}
        this.browser.close().catch(() => {})
      }, watchdogMs)
      this.watchdog.unref?.()
    }
  }
  async newPage(viewport?: TrailViewport | null) {
    if (viewport) {
      const context = await this.browser.newContext(playwrightContextOptionsForTrailViewport(viewport))
      return new PlaywrightPage(await context.newPage())
    }
    return new PlaywrightPage(await this.browser.newPage())
  }
  async close() {
    if (this.closed) return
    this.closed = true
    if (this.watchdog) clearTimeout(this.watchdog)
    this.watchdog = null
    await safeClose(this.browser.close())
  }
}

/**
 * Runs IN the page (serialized by puppeteer's evaluate, so it must stay self-contained): focus the field and
 * select ALL of its current text, so the next type() REPLACES it - what Playwright's fill() does. The old
 * triple-click did not select anything on some React inputs (PX4's pre-filled login "identity" field), so a
 * re-typed email was APPENDED ("a@b.coa@b.co") and Login failed.
 */
export function selectAllBody(node: any): void {
  node.focus?.()
  if (typeof node.select === "function") { node.select(); return }
  const r = document.createRange()
  r.selectNodeContents(node)
  const s = getSelection()
  s?.removeAllRanges()
  s?.addRange(r)
}

// ── Puppeteer-over-CDP impl — remote browser (Steel). Actionability re-added via waitForSelector. ──
export class PuppeteerPage implements BrowserPage {
  // KLA-786 (dialog-capture): mirror PlaywrightPage — capture JS dialog text before closing it. Puppeteer
  // does NOT auto-dismiss by default (a dialog can hang the page), so a handler is doubly important here.
  private dialogs: { type: string; message: string }[] = []
  constructor(private page: any) {
    this.page.on("dialog", async (d: any) => {
      try { this.dialogs.push({ type: d.type(), message: String(d.message?.() ?? "") }); if (this.dialogs.length > DIALOG_BUFFER_CAP) this.dialogs.splice(0, this.dialogs.length - DIALOG_BUFFER_CAP) } catch {}
      const t = (() => { try { return d.type() } catch { return "" } })()
      try { await (t === "alert" || t === "beforeunload" ? d.accept() : d.dismiss()) } catch {}
    })
  }
  drainDialogs() { const out = this.dialogs; this.dialogs = []; return out }
  startScreencast(onFrame: (dataUrl: string) => void): Promise<() => Promise<void>> { return startCdpScreencast(this.page, (f) => onFrame(f.dataUrl)) }
  url() { return this.page.url() }
  async goto(url: string, timeoutMs: number) { await this.page.goto(url, { timeout: timeoutMs, waitUntil: "domcontentloaded" }) }
  async screenshotJpeg(quality: number, timeoutMs: number, opts?: { fullPage?: boolean }) {
    // KD-3334: Puppeteer's screenshot() has no timeout option, so a picture Chrome never returned was waited on forever.
    const shoot = async (extra: { fullPage?: boolean } = {}): Promise<string> => {
      const shot: Promise<string> = this.page.screenshot({ type: "jpeg", quality, encoding: "base64", ...extra })
      shot.catch(() => {}) // may fail after we have given up on it (page closed): never an unhandled rejection
      let timer: ReturnType<typeof setTimeout> | undefined
      try { return await Promise.race([shot, new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error(`screenshot timed out after ${timeoutMs}ms`)), timeoutMs) })]) }
      finally { clearTimeout(timer) }
    }
    if (!opts?.fullPage) return await shoot()
    const ids = await this.page.evaluate(hideFixedOverlaysBody).catch(() => [] as string[])
    try { return await shoot({ fullPage: true }) }
    finally { await this.page.evaluate(restoreFixedOverlaysBody, ids).catch(() => {}) }
  }
  async errorTexts() { return await this.page.evaluate(visibleErrorTextsInPage) }
  async krefSnapshot(capChars = KREF_SNAPSHOT_CAP) { return cap(await retryNavRace(() => this.page.evaluate(krefSnapshotBody)), capChars) }
  async pageElements(opts?: { fullPage?: boolean }) { return await this.page.evaluate(pageElementsBody, !!opts?.fullPage) }
  async count(selector: string) { return await this.page.evaluate((s: string) => document.querySelectorAll(s).length, selector) }
  async fingerprint(selector: string) { return await this.page.$eval(selector, fingerprintBody) }
  async targetCheck(selector: string, label: string) { return await this.page.evaluate(targetCheckBody, { selector, label }) }
  async selectCheck(selector: string, value: string) { return await this.page.evaluate(selectCheckBody, { selector, value }) }
  async krefFor(selector: string) { return await this.page.evaluate(pwSelectorKrefBody, { selector, id: freshKref() }) }
  async stableSelector(selector: string) {
    try {
      const first = await this.page.$eval(selector, stableSelectorBody, { maxScoped: SCOPED_TIER_MAX_CANDIDATES })
      if (!first || !isSemanticSelector(first)) return first
      // Puppeteer has no Playwright selector engine, so cross-check the role + name with Chrome's own accessibility tree for this exact element.
      // Any mismatch or failure -> the positional path (conservative: never save a semantic selector that was not confirmed).
      const tail = first.match(SEMANTIC_TAIL)!
      const handle = await this.page.$(selector)
      let ok = false
      try {
        const ax = handle ? await this.page.accessibility.snapshot({ root: handle, interestingOnly: false }) : null
        const want = tail[2].replace(/\\(.)/g, "$1")
        ok = !!ax && String(ax.role) === tail[1] && String(ax.name ?? "").replace(/\s+/g, " ").trim() === want
        if (!ok) console.warn(`[trails-browser-page] semantic selector not confirmed by the accessibility tree (want ${tail[1]} "${want}", got ${ax?.role} "${ax?.name}"); using the positional path`)
      } catch (e) { console.warn("[trails-browser-page] accessibility cross-check failed; using the positional path:", String((e as any)?.message ?? e).slice(0, 120)) }
      finally { await handle?.dispose().catch(() => {}) }
      return ok ? first : await this.page.$eval(selector, stableSelectorBody, { skipSemantic: true })
    } catch { return null }
  }
  async click(selector: string, timeoutMs: number) { await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs }); await this.page.click(selector) }
  async fill(selector: string, value: string, timeoutMs: number, sensitive = false) {
    const el = await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs })
    const picked = await el.evaluate(SET_PICKER_VALUE, value).catch(() => null)
    if (picked === false) throw new Error(`the field did not accept "${value}" (a date field needs yyyy-mm-dd, a time field hh:mm)`)
    if (picked !== true) {
      await el.evaluate(selectAllBody).catch(() => {}) // select existing text so type() replaces it (mirrors fill)
      await el.type(value)
    }
    if (sensitive) await el.evaluate((node: Element) => node.setAttribute("data-autosim-sensitive", "1")).catch(() => {})
  }
  async selectOption(selector: string, value: string, timeoutMs: number) {
    await this.page.waitForSelector(selector, { timeout: timeoutMs })
    // page.select() matches option VALUES only and silently selects nothing on a miss. The model names options by their visible text
    // (Charantra's Investor Deal: text "vamsi investor demo", value a UUID), so resolve value-or-label first - as Playwright's
    // selectOption does - and fail loudly when neither matches, instead of leaving the dropdown unchanged and reporting success.
    const v = await this.page.$eval(selector, OPTION_VALUE_FOR, value)
    if (v == null) throw new Error(`the dropdown has no option "${value}"`)
    await this.page.select(selector, v)
  }
  async hover(selector: string, timeoutMs: number) { await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs }); await this.page.hover(selector) }
  async keyPress(selector: string, key: string, timeoutMs: number) { await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs }); await this.page.focus(selector); await this.page.keyboard.press(key) }
  async fieldValue(selector: string) { try { return await this.page.$eval(selector, (e: any) => (typeof e.value === "string" ? e.value : null)) } catch { return null } }
  async selectedOption(selector: string) { try { return await this.page.$eval(selector, SELECTED_OPTION) } catch { return null } }
  async isChecked(selector: string) { try { return await this.page.$eval(selector, (e: any) => (e.type === "checkbox" || e.type === "radio" ? !!e.checked : null)) } catch { return null } }
  async clearField(selector: string, timeoutMs: number) {
    const el = await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs })
    await el.evaluate(selectAllBody).catch(() => {})
    await this.page.keyboard.press("Backspace")
  }
  async setInputFiles(selector: string, files: string[], timeoutMs: number) {
    const el = await this.page.waitForSelector(selector, { timeout: timeoutMs })
    if (!el) throw new Error(`setInputFiles: selector "${selector}" not found`)
    await (el as any).uploadFile(...files)
  }
  async waitForSelector(selector: string, timeoutMs: number) { await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs }) }
  async assertVisible(selector: string, timeoutMs: number) { await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs }) }
  async assertTextEquals(selector: string, value: string, timeoutMs: number) {
    const el = await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs })
    if (!el) throw new Error(`assertTextEquals: selector "${selector}" not found`)
    const text = await el.evaluate((n) => (n.textContent || "").trim())
    if (text !== value) throw new Error(`assertTextEquals: expected "${value}" but got "${text}"`)
  }
  async assertTextContains(selector: string, text: string, timeoutMs: number) {
    const el = await this.page.waitForSelector(selector, { visible: true, timeout: timeoutMs })
    if (!el) throw new Error(`assertTextContains: selector "${selector}" not found`)
    const elText = await el.evaluate((n) => (n.textContent || "").trim())
    if (!elText.includes(text)) throw new Error(`assertTextContains: "${text}" not found in "${elText}"`)
  }
  async assertUrlMatches(pattern: RegExp | string, timeoutMs: number) {
    const re = pattern instanceof RegExp ? pattern : new RegExp("^" + pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$")
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      if (re.test(this.page.url())) return
      await this.waitMs(100)
    }
    throw new Error(`assertUrlMatches: URL "${this.page.url()}" did not match ${pattern}`)
  }
  async assertElementCount(selector: string, expected: number, timeoutMs: number) {
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      const n = await this.page.evaluate((s: string) => document.querySelectorAll(s).length, selector)
      if (n === expected) return
      await this.waitMs(100)
    }
    const n = await this.page.evaluate((s: string) => document.querySelectorAll(s).length, selector)
    throw new Error(`assertElementCount: expected ${expected} but found ${n}`)
  }
  async waitMs(ms: number) { await new Promise((r) => setTimeout(r, ms)) }
  async settleNetwork(timeoutMs: number) {
    // Puppeteer's waitForNetworkIdle (idleTime 500ms); fall back to a short flat wait on older builds.
    try { await this.page.waitForNetworkIdle({ timeout: timeoutMs, idleTime: 500 }) } catch { await this.waitMs(Math.min(timeoutMs, 800)) }
  }
  async waitForDomStable(opts: { stableMs: number; maxMs: number }) {
    try { return await this.page.evaluate(domStableBody, opts) }
    catch { return { stabilized: false, waitedMs: 0, mutations: 0 } }
  }
  async interceptNetwork(mocks: NetworkMock[]): Promise<void> {
    // Puppeteer: enable request interception and handle each request against the mock list.
    // setRequestInterception(true) is idempotent in Puppeteer; safe to call repeatedly.
    if (!mocks.length) return
    await this.page.setRequestInterception(true)
    // Remove any previously registered Klavity listener to avoid double-handling.
    this.page.removeAllListeners("request")
    this.page.on("request", (req: any) => {
      const reqUrl: string = req.url()
      for (const mock of mocks) {
        if (!matchesMock(mock.url, reqUrl)) continue
        if (mock.block) { req.abort().catch(() => {}); return }
        req.respond({
          status: mock.stub.status ?? 200,
          contentType: mock.stub.contentType ?? "text/plain",
          body: mock.stub.body ?? "",
        }).catch(() => {})
        return
      }
      req.continue().catch(() => {})
    })
  }
  async guardNavigations(isAllowed: (url: string) => boolean | Promise<boolean>): Promise<void> {
    await this.page.setRequestInterception(true)
    // Note: this shares the request-interception channel with interceptNetwork(); the headless preview
    // path (sim-preview) never installs both, so there is no double-handling here.
    this.page.on("request", async (req: any) => {
      if (typeof req.isNavigationRequest === "function" && !req.isNavigationRequest()) { req.continue().catch(() => {}); return }
      let ok = false
      try { ok = await isAllowed(req.url()) } catch { ok = false }
      if (ok) req.continue().catch(() => {})
      else req.abort().catch(() => {})
    })
  }
}

// Steel sessions left open by a stopped (resumable) run, keyed by its author session id. A resume takes its session back
// (takeKeptSteelSession); one nobody resumes is released when its window ends, so it never lingers.
const keptSteelSessions = new Map<string, { session: SteelSession; timer: ReturnType<typeof setTimeout> }>()
const STEEL_KEEPALIVE_MS = Number(process.env.STEEL_RESUME_KEEPALIVE_MS) || 10 * 60_000
function keepSteelSession(key: string, session: SteelSession): void {
  takeKeptSteelSession(key)?.release().catch(() => {})
  const timer = setTimeout(() => { const k = keptSteelSessions.get(key); keptSteelSessions.delete(key); k?.session.release().catch(() => {}) }, STEEL_KEEPALIVE_MS)
  timer.unref?.()
  keptSteelSessions.set(key, { session, timer })
}
function takeKeptSteelSession(key: string): SteelSession | null {
  const k = keptSteelSessions.get(key); if (!k) return null
  clearTimeout(k.timer); keptSteelSessions.delete(key); return k.session
}
function forgetKeptSteelSessions(): void {   // drop without releasing: their browser has already been replaced
  for (const k of keptSteelSessions.values()) clearTimeout(k.timer)
  keptSteelSessions.clear()
}
let latestSingleSteelSessionId = ""
function isSingleBrowserSteel(apiUrl: string): boolean {
  try { return /^(localhost|127\.0\.0\.1|\[::1\]|host\.docker\.internal)$/i.test(new URL(apiUrl).hostname) } catch { return false }
}

class PuppeteerHandle implements BrowserHandle {
  readonly kind: string
  private kept = false
  constructor(private browser: any, private release: () => Promise<void>, region: string, private session?: SteelSession) { this.kind = region.startsWith("local") ? region : "steel:" + region }
  takenOver() { return !!this.session?.replaced?.() }
  async keepAlive(key: string): Promise<boolean> {
    if (!this.session || this.kept) return false
    keepSteelSession(key, this.session); this.kept = true
    await safeClose(this.browser.disconnect())   // drop OUR connection only; the Steel browser (and its login) stays up
    return true
  }
  // A NEW run must always start from a clean browser: no cookies, storage or cache left by an earlier run, so a test case with
  // "Execute with credentials" really starts at the login page and its first step. The shared Steel browser's profile outlives
  // every run, so it is wiped here (cookies, cache, and storage of the origin the previous run left open).
  // A RESUME (opts.keepSession) must NOT wipe it: it continues from the saved checkpoint inside the logged-in session the
  // stopped run left behind. Wiping it would bounce the app to its login page and the run would start over from step 1.
  async newPage(viewport?: TrailViewport | null, opts?: { keepSession?: boolean; startUrl?: string }) {
    let page: any = null
    {
      const pages = await this.browser.pages()
      page = pages[0] ?? (await this.browser.newPage())
      if (!opts?.keepSession) try {
        const cdp = await page.createCDPSession()
        await cdp.send("Network.clearBrowserCookies").catch(() => {})
        await cdp.send("Network.clearBrowserCache").catch(() => {})
        // Storage is per origin: clear the one left open AND the run's own Start URL (a fresh local Steel session opens on a blank
        // page but can still carry the app's local storage over from an earlier run).
        const originOf = (u?: string) => { try { return u && /^https?:/.test(u) ? new URL(u).origin : "" } catch { return "" } }
        for (const origin of new Set([originOf(page.url()), originOf(opts?.startUrl)].filter(Boolean))) await cdp.send("Storage.clearDataForOrigin", { origin, storageTypes: "all" }).catch(() => {})
        await cdp.detach().catch(() => {})
        await page.goto("about:blank").catch(() => {})
      } catch { /* best effort */ }
    }
    if (viewport) {
      await page.setViewport({
        width: viewport.width,
        height: viewport.height,
        deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
        isMobile: !!viewport.isMobile,
        hasTouch: !!viewport.isMobile,
      }).catch(() => {})
    }
    return new PuppeteerPage(page)
  }
  async close() { if (this.kept) return; await safeClose(this.browser.disconnect()); await safeClose(this.release()) }
}

// ── Factory ───────────────────────────────────────────────────────────────────────────────────────
export interface AcquireOpts {
  headless?: boolean; launchArgs?: string[]; watchdogMs?: number
  /** Resume: reconnect to the Steel session the stopped run left open under this key (see BrowserHandle.keepAlive); falls back to a new session when it has expired. */
  reuseKey?: string
  /** Authoring run that may stop resumable: give its Steel session the keep-alive time on top of the drive deadline. */
  keepAliveHeadroom?: boolean
}

function mergeLocalChromiumArgs(args?: string[]): string[] {
  return Array.from(new Set(args ?? []))
}

/**
 * Raised when the walk browser cannot be started at all (local Chromium missing/OOM, or a remote CDP
 * endpoint refused). This is an INFRASTRUCTURE failure, NOT a trail regression: the walk never ran, so
 * there are no steps to inspect. Callers finalize the run RED with failureKind "crash" and surface this
 * message verbatim so the walk report explains WHY (and, on prod, what to configure) instead of showing
 * a misleading "regression or hard failure" with an empty report.
 */
export class BrowserLaunchError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message)
    this.name = "BrowserLaunchError"
  }
}

/**
 * The walk browser launch/connect never returned. Seen with Playwright's Chromium under Bun on Windows (the
 * pipe/WebSocket transport hangs), which left the Verification Walk stuck BEFORE its first step with no heartbeat
 * until the stale reaper killed the AutoSim as "stale heartbeat". A hung launch is not transient, so it is NOT retried.
 */
export class BrowserAcquireTimeoutError extends BrowserLaunchError {
  constructor(readonly timeoutMs: number) {
    super(
      `The walk browser did not start within ${Math.round(timeoutMs / 1000)}s. Playwright's Chromium can hang on launch under Bun on Windows; ` +
      `run the server where Playwright works (Linux/Node), or set AUTOSIM_CDP_URL to a remote browser. Override the wait with AUTOSIM_BROWSER_ACQUIRE_TIMEOUT_MS.`,
    )
    this.name = "BrowserAcquireTimeoutError"
  }
}

/** Reject with BrowserAcquireTimeoutError if `p` has not settled within `ms` (the pending launch is abandoned). */
export async function withAcquireTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([p, new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new BrowserAcquireTimeoutError(ms)), ms) })])
  } finally { if (timer) clearTimeout(timer) }
}

const REMOTE_HINT =
  "To move the browser off the box, set AUTOSIM_CDP_URL (+ STEEL_API_KEY for Steel.dev) so walks run on a remote browser."

// ── Steel session helpers (shared by the authoring drive and the walk runner) ─────────────────────
// Steel exposes a per-session CDP WebSocket. The POST /v1/sessions response returns a `websocketUrl`
// that ALREADY routes to the session's region (multi-region: lax / iad). We connect to THAT url +
// &apiKey=…, rather than re-assembling `${cdpBase}?apiKey=&sessionId=` by hand, so a session created
// in a non-default region is reachable. If the response omits websocketUrl (older/self-hosted Steel),
// we fall back to the assembled base?apiKey=&sessionId= form. STEEL_REGION picks the region on create.
//
// IMPORTANT (KLAVITYKLA-195 / 278): Playwright's chromium.connectOverCDP() HANGS against Steel's
// connect proxy (it never finishes CDP target discovery over the proxy — a known Playwright bug where
// the WebSocket opens but connectOverCDP times out). puppeteer-core's raw-CDP puppeteer.connect()
// works. So the runner's remote path connects with puppeteer FIRST, reads the resolved per-browser
// devtools endpoint (`ws://…/devtools/browser/<id>`, which Playwright can attach to directly WITHOUT
// its broken discovery step), then hands that resolved endpoint to Playwright.

export interface SteelSession {
  id: string
  region: string
  /** The exact ws endpoint to connect to (websocketUrl from the API + apiKey), or null to assemble. */
  connectUrl: string
  release: () => Promise<void>
  /** True once a newer session replaced this one on a single-browser (self-hosted) Steel: the browser now belongs to that run. */
  replaced?: () => boolean
}

/**
 * Steel may accept POST /v1/sessions before the session's browser is ready to take a CDP WebSocket (self-hosted Steel: ~1-1.5 s;
 * the first connect gets ECONNRESET / "Connection ended"). Retry ONLY those connection-level errors, bounded (default ~6 s total),
 * so a slow start is not reported as a dead Steel - while a genuinely unreachable endpoint still fails with the original error.
 */
export function isTransientCdpConnectError(e: unknown): boolean {
  return /ECONNRESET|ECONNREFUSED|Connection ended|socket hang up|socket connection was closed|Expected 101|Unexpected server response: (502|503|504)/i.test(String((e as any)?.message ?? e))
}
export async function connectWithTransientRetry<T>(
  connect: () => Promise<T>,
  opts: { tries?: number; delayMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<T> {
  const tries = opts.tries ?? 6, delayMs = opts.delayMs ?? 1000
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  let lastErr: unknown
  for (let i = 0; i < tries; i++) {
    try { return await connect() } catch (e) {
      lastErr = e
      if (!isTransientCdpConnectError(e) || i === tries - 1) throw e
      await sleep(delayMs)
    }
  }
  throw lastErr
}

/** Steel CDP connect timeout (ms). Small so an unreachable/hung endpoint fails fast (never 30s+). */
const STEEL_CONNECT_TIMEOUT_MS = Number(process.env.STEEL_CONNECT_TIMEOUT_MS) || 20_000

/**
 * Longest session `timeout` the Steel plan accepts. The launch plan caps it at 15 minutes and rejects a longer request with 400
 * `session_timeout_exceeded` (AUTOSIM_MAX_MS=15m + the 60s headroom = 16m failed every run). Raise STEEL_MAX_SESSION_MS after a plan
 * upgrade (Steel's own ceiling is 6h). When the cap is below the drive deadline Steel closes the browser first instead of the app.
 */
export function steelMaxSessionMs(): number {
  const n = Number(process.env.STEEL_MAX_SESSION_MS)
  return Math.min(6 * 60 * 60_000, Number.isFinite(n) && n >= 60_000 ? n : 15 * 60_000)
}

/**
 * Create a Steel session (honoring STEEL_REGION), returning the resolved connect URL + a release fn.
 * Prefers the API-provided `websocketUrl` (region-correct); falls back to `${cdpBase}?apiKey&sessionId`.
 */
export async function createSteelSession(cdpBase: string, key: string, extraMs = 0): Promise<SteelSession> {
  const apiUrl = process.env.STEEL_API_URL ?? "https://api.steel.dev"
  assertSteelEndpointAllowed(detectEnvironment().environment, apiUrl) // Dev/Production can never reach a local Steel (and Local never a remote one)
  const region = process.env.STEEL_REGION // e.g. "lax" (Los Angeles) or "iad" (Washington DC)
  // Steel's default session timeout is 300000ms (5m). Without this, a Steel browser dies at 5m even
  // when the app-side drive deadline (AUTOSIM_MAX_MS) is longer, so long runs get cut off by a dead
  // socket rather than a clean stall. Match the session timeout to the drive deadline + 60s headroom
  // so the app's deadline always fires first. Clamp to Steel's [60s, plan max] range (see steelMaxSessionMs).
  const driveMs = Number(process.env.AUTOSIM_MAX_MS) || 300_000
  // `extraMs` is the keep-alive window for an authoring run: if it stops resumable its session is left open so a resume can reuse
  // the login. Finished / cancelled runs release at once, so this headroom only ever applies to a session kept for resume.
  const sessionTimeout = Math.min(steelMaxSessionMs(), Math.max(60_000, driveMs + 60_000 + extraMs))
  const body = JSON.stringify({ ...(region ? { region } : {}), timeout: sessionTimeout })
  // A dropped connection on session create ("The socket connection was closed unexpectedly") killed whole runs with no retry.
  // ponytail: a create whose response was lost may leave an orphan session; Steel reaps it at its own `timeout`.
  const res = await connectWithTransientRetry(() => fetch(`${apiUrl}/v1/sessions`, {
    method: "POST", headers: { "Steel-Api-Key": key, "Content-Type": "application/json" }, body,
  }), { tries: 3 }).catch((e) => {
    throw new BrowserLaunchError(`Steel API at ${new URL(apiUrl).host} is unreachable (${String((e as any)?.message ?? e)}). No browser was started and no local fallback was used. Check that Steel is running and STEEL_API_URL is correct.`, e)
  })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new BrowserLaunchError(
      `Steel session create failed (${res.status} ${res.statusText}) at ${apiUrl}/v1/sessions${text ? `: ${text.slice(0, 200)}` : ""}. Check STEEL_API_KEY / STEEL_REGION.`,
    )
  }
  const session: any = await res.json()
  // A local (self-hosted) Steel runs ONE browser: creating a session replaces the previous one, and releasing that old id then
  // closes the browser of the run now in progress ("Attempted to use detached Frame"). So a replaced session is never released,
  // and sessions kept for resume are forgotten (their browser is gone; a resume of them simply starts a new session).
  const single = isSingleBrowserSteel(apiUrl)
  if (single) { latestSingleSteelSessionId = session.id; forgetKeptSteelSessions() }
  const release = async () => {
    if (single && latestSingleSteelSessionId !== session.id) return
    await fetch(`${apiUrl}/v1/sessions/${session.id}/release`, { method: "POST", headers: { "Steel-Api-Key": key } }).catch(() => {})
  }
  // Prefer the region-correct websocketUrl the API returns; append apiKey if not already present.
  const apiWs: string | undefined = session.websocketUrl || session.webSocketUrl
  const connectUrl = apiWs
    ? (apiWs.includes("apiKey=") ? apiWs : `${apiWs}${apiWs.includes("?") ? "&" : "?"}apiKey=${key}`)
    : `${cdpBase}?apiKey=${key}&sessionId=${session.id}`
  return { id: session.id, region: session.region ?? region ?? "remote", connectUrl, release, replaced: () => single && latestSingleSteelSessionId !== session.id }
}

/**
 * Launch a local Playwright Chromium with the same resilience the post-deploy smoke script relies on:
 * headless:true defaults to the `chrome-headless-shell` build, which may NOT be installed on the prod
 * box (only the full `chromium` binary is). If the default launch fails, retry once with an explicit
 * executablePath (the full chromium that `playwright install chromium` provides). Only if BOTH fail do
 * we raise BrowserLaunchError with an actionable message — this is what turned into an instant, opaque
 * RED "hard failure" before (the throw escaped walkTrail's try, so no failureKind / report was written).
 */
export async function launchLocalChromium(
  chromium: typeof import("playwright").chromium,
  opts: AcquireOpts,
): Promise<import("playwright").Browser> {
  const headless = opts.headless ?? true
  const args = mergeLocalChromiumArgs(opts.launchArgs)
  try {
    return await chromium.launch({ headless, args })
  } catch (first) {
    // Fallback: force the full chromium binary in case chrome-headless-shell is not installed.
    try {
      return await chromium.launch({ headless, args, executablePath: chromium.executablePath() })
    } catch (second) {
      throw new BrowserLaunchError(
        `Could not start a local browser for the walk (${String((first as any)?.message ?? first)}). ` +
        `Install Playwright's Chromium on the host (\`bunx playwright install chromium\`), or run walks remotely. ${REMOTE_HINT}`,
        second,
      )
    }
  }
}

function localBrowserWatchdogMs(opts: AcquireOpts): number {
  const envMs = Number(process.env.AUTOSIM_BROWSER_WATCHDOG_MS)
  if (opts.watchdogMs != null) return opts.watchdogMs
  return Number.isFinite(envMs) && envMs > 0 ? envMs : 360_000
}

/**
 * Return a BrowserHandle (BrowserPage-based interface). Steel is required (see steel-provider.ts): local Chromium only when explicitly opted in, Local only.
 * When AUTOSIM_CDP_URL is set: connect to a remote browser via Puppeteer over CDP.
 *   - If STEEL_API_KEY is also set, AUTOSIM_CDP_URL is treated as the Steel connect base
 *     (e.g. wss://connect.steel.dev): a Steel session is created, connected, and released on close.
 *   - Otherwise AUTOSIM_CDP_URL is treated as a ready browser CDP ws endpoint (self-hosted).
 * Used by: trails-author (authoring drive) and sim-preview.
 */
export async function acquireBrowser(opts: AcquireOpts = {}): Promise<BrowserHandle> {
  const cdpBase = process.env.AUTOSIM_CDP_URL
  if (cdpBase) return await connectRemotePuppeteer(cdpBase, opts)
  console.log(describeProvider(resolveBrowserProvider())) // Steel is required: throws unless local Chromium was explicitly opted into (Local only)
  const { chromium } = await import("playwright")
  // Bun on Windows: Playwright's chromium.launch() never finishes (its pipe transport hangs under Bun), so local
  // previews/authoring timed out. Launch the same Chromium through puppeteer-core (WebSocket transport) instead.
  if (isBunOnWindows()) return await launchLocalPuppeteer(chromium.executablePath(), opts)
  const browser = await launchLocalChromium(chromium, opts)
  return new PlaywrightHandle(browser, localBrowserWatchdogMs(opts))
}

/**
 * Return a native Playwright Browser handle that honors AUTOSIM_CDP_URL / STEEL_API_KEY.
 * Used by trails-runner (walk engine), which depends on Playwright's BrowserContext / Page /
 * Locator / addInitScript APIs that the Puppeteer shim does not provide.
 *
 * Remote path (KLAVITYKLA-195 / 278): Playwright's connectOverCDP() HANGS against Steel's connect
 * proxy (WS opens but target discovery never completes → 30s timeout), even from the co-located box.
 * Fix: connect with puppeteer-core FIRST (raw CDP — works), read the resolved devtools browser ws
 * endpoint, then hand THAT to Playwright's connectOverCDP (skips its broken discovery). Self-hosted
 * CDP (no key) connects directly. AUTOSIM_CDP_URL unset → error unless Local + AUTOSIM_ALLOW_LOCAL_CHROMIUM=1 (see steel-provider.ts).
 *
 * Session lifecycle: caller gets a `close()` that both disconnects the browser AND releases any
 * Steel session, so runners only need to call `bh.close()` in their `finally` block.
 */
export interface PlaywrightBrowserHandle {
  readonly browser: import("playwright").Browser
  /** Disconnects the browser and releases any remote session (Steel). */
  readonly close: () => Promise<void>
  /** "local" | "cdp-remote" | "steel:<region>" */
  readonly kind: string
}

export function playwrightContextOptionsForTrailViewport(viewport?: TrailViewport | null): Record<string, unknown> | undefined {
  if (!viewport) return undefined
  return {
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: !!viewport.isMobile,
    hasTouch: !!viewport.isMobile,
    deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
  }
}

export interface CdpScreencastFrame {
  dataUrl: string
  sessionId: number
  metadata?: Record<string, unknown>
}

export interface CdpScreencastOptions {
  format?: "jpeg" | "png"
  quality?: number
  maxWidth?: number
  maxHeight?: number
  everyNthFrame?: number
}

/**
 * Start a best-effort Chrome DevTools Page.startScreencast stream for a Playwright page.
 * The caller owns persistence/transport; this helper only converts CDP frames to data URLs and
 * ACKs every frame immediately so Chrome keeps producing the stream.
 */
export async function startCdpScreencast(
  page: import("playwright").Page,
  onFrame: (frame: CdpScreencastFrame) => void,
  opts: CdpScreencastOptions = {},
): Promise<() => Promise<void>> {
  // Playwright pages open the session from their context; the authoring drive's Steel pages (Puppeteer-style) open it from the page.
  const anyPage = page as any
  const session: any = typeof anyPage.context === "function"
    ? await anyPage.context().newCDPSession(page)
    : await anyPage.createCDPSession()
  const format = opts.format ?? "jpeg"
  const handler = (ev: any) => {
    const sessionId = Number(ev?.sessionId)
    if (Number.isFinite(sessionId)) {
      session.send("Page.screencastFrameAck", { sessionId }).catch(() => {})
    }
    if (typeof ev?.data !== "string") return
    onFrame({
      dataUrl: `data:image/${format};base64,${ev.data}`,
      sessionId,
      metadata: ev.metadata,
    })
  }
  session.on("Page.screencastFrame", handler)
  try {
    await session.send("Page.enable").catch(() => {})
    await session.send("Page.startScreencast", {
      format,
      quality: opts.quality ?? 45,
      maxWidth: opts.maxWidth ?? 1024,
      maxHeight: opts.maxHeight ?? 768,
      everyNthFrame: opts.everyNthFrame ?? 2,
    })
  } catch (e) {
    try { (session as any).off?.("Page.screencastFrame", handler) } catch {}
    try { await session.detach() } catch {}
    throw e
  }
  return async () => {
    try { (session as any).off?.("Page.screencastFrame", handler) } catch {}
    try { await session.send("Page.stopScreencast") } catch {}
    try { await session.detach() } catch {}
  }
}

/**
 * Open a LOCAL Playwright Chromium as a PlaywrightBrowserHandle (the walker seam's default + fallback).
 * Extracted so both the no-AUTOSIM_CDP_URL default path AND the remote→local fallback share one impl.
 * `kind` is passed in so the fallback can label itself "local-fallback" for evidence/logging.
 */
async function openLocalPlaywrightBrowser(
  chromium: typeof import("playwright").chromium,
  opts: AcquireOpts,
  kind: string,
): Promise<PlaywrightBrowserHandle> {
  const browser = await launchLocalChromium(chromium, opts)
  let watchdog: ReturnType<typeof setTimeout> | null = null
  const watchdogMs = localBrowserWatchdogMs(opts)
  if (watchdogMs > 0) {
    watchdog = setTimeout(() => {
      try { (browser as any).process?.()?.kill?.("SIGKILL") } catch {}
      browser.close().catch(() => {})
    }, watchdogMs)
    watchdog.unref?.()
  }
  return {
    browser,
    close: async () => {
      if (watchdog) clearTimeout(watchdog)
      watchdog = null
      await safeClose(browser.close())
    },
    kind,
  }
}

/**
 * Injectable seam for hermetic fallback testing. `acquirePlaywrightBrowser` composes a remote-acquire
 * step and a local-open step; injecting fakes lets us prove the health-check/fallback path WITHOUT a
 * real browser or a live Steel endpoint (mirrors the launchLocalChromium(chromium, …) DI already here).
 */
export interface AcquirePlaywrightDeps {
  /** Attempt the remote (Steel / self-hosted CDP) acquire. Throws on an unreachable/dead endpoint. */
  acquireRemote: (cdpBase: string, opts: AcquireOpts) => Promise<PlaywrightBrowserHandle>
  /** Open a local Playwright browser with the given kind label. */
  openLocal: (opts: AcquireOpts, kind: string) => Promise<PlaywrightBrowserHandle>
}

/**
 * Walker seam (trails-runner). Returns a native Playwright Browser handle. Routing:
 *   • AUTOSIM_CDP_URL unset → error, unless Local + AUTOSIM_ALLOW_LOCAL_CHROMIUM=1 (or the test environment) allows local chromium.launch().
 *   • AUTOSIM_CDP_URL set   → connect to the remote browser (Steel / self-hosted CDP). If that connect
 *     FAILS (dead Steel session, unreachable endpoint), we do NOT let the scheduled/CI walk turn into a
 *     missed guard: we FALL BACK to a local browser so the walk still runs. The fallback is visible in
 *     two ways — a console.warn line AND kind="local-fallback" (surfaced in the walk's browser-kind
 *     evidence). Opt out of fallback (strict remote-only) with AUTOSIM_CDP_NO_FALLBACK=1, in which case
 *     the original BrowserLaunchError propagates (RED crash) exactly as before.
 *
 * `deps` is injectable for hermetic tests; prod always uses the real remote/local impls below.
 */
export async function acquirePlaywrightBrowser(
  opts: AcquireOpts = {},
  deps?: AcquirePlaywrightDeps,
): Promise<PlaywrightBrowserHandle> {
  const cdpBase = process.env.AUTOSIM_CDP_URL
  const openLocal = deps?.openLocal
    ?? (async (o: AcquireOpts, kind: string) => openLocalPlaywrightBrowser((await import("playwright")).chromium, o, kind))

  // Default (and byte-for-byte-unchanged) path: no remote endpoint configured → local browser.
  if (!cdpBase) {
    console.log(describeProvider(resolveBrowserProvider())) // Steel is required: throws unless local Chromium was explicitly opted into (Local only)
    return await openLocal(opts, "local")
  }

  // Remote configured. Try it; on an infra failure fall back to local so guards still run.
  const acquireRemote = deps?.acquireRemote ?? acquireRemotePlaywrightBrowser
  try {
    return await acquireRemote(cdpBase, opts)
  } catch (e) {
    if (e instanceof SteelPolicyError) throw e // misconfiguration is never masked by a local fallback
    const msg = String((e as any)?.message ?? e)
    // Never silently switch browser environments: local fallback happens ONLY when explicitly permitted
    // (AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK=1) and not vetoed by AUTOSIM_CDP_NO_FALLBACK=1.
    const allowed = localFallbackAllowed(detectEnvironment().environment)
    if (!allowed) {
      throw new BrowserLaunchError(
        `Remote browser (AUTOSIM_CDP_URL / Steel) is unavailable: ${msg}. No local fallback is configured, so the run was NOT started. ` +
        `Fix the Steel connection (STEEL_API_KEY / STEEL_REGION / AUTOSIM_CDP_URL), or (Local environment only) set AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK=1 to explicitly permit a local Chromium.`, e,
      )
    }
    console.warn(
      `[trails-browser] remote walk browser at AUTOSIM_CDP_URL is unreachable (${msg}); ` +
      `AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK=1 is set, so using a LOCAL browser (kind=local-fallback).`,
    )
    return await openLocal(opts, "local-fallback")
  }
}

/**
 * Heuristic: does this thrown error indicate a browser/CDP TRANSPORT failure — i.e. the connection to
 * the (remote Steel / self-hosted CDP / local) browser dropped or was never established — rather than a
 * product/flow problem? Used to (a) decide a browser-acquire is worth RETRYING (a transient Steel/CDP
 * hiccup self-heals on the next attempt), and (b) classify a mid-walk failure as INFRA (crash /
 * browser-unavailable) instead of a false "regression" against the product under test.
 *
 * Deliberately NARROW: a plain element/assertion timeout ("Timeout 5000ms exceeded", "locator ...") is
 * a genuine FLOW failure and must NOT match here, or infra retries/alerts would swallow real regressions.
 * A BrowserLaunchError is always infra by construction. (KLAVITYKLA-397..401.)
 */
export function isInfraTransportError(error: unknown): boolean {
  if (error instanceof BrowserLaunchError) return true
  const msg = String((error as any)?.message ?? error ?? "").toLowerCase()
  if (!msg) return false
  return (
    msg.includes("connection closed") ||
    msg.includes("connection was closed") ||
    msg.includes("websocket") ||
    msg.includes("ws endpoint") ||
    msg.includes("target closed") ||
    msg.includes("target page, context or browser has been closed") ||
    msg.includes("browser has been closed") ||
    msg.includes("browser has disconnected") ||
    msg.includes("session closed") ||
    msg.includes("browser closed unexpectedly") ||
    (msg.includes("browser.newcontext") && msg.includes("closed")) ||
    (msg.includes("protocol error") && (msg.includes("closed") || msg.includes("connection"))) ||
    msg.includes("econnrefused") ||
    msg.includes("econnreset")
  )
}

export interface WalkBrowserRetryOptions {
  /** Total attempts including the first (>=1). Default 3, or AUTOSIM_BROWSER_ACQUIRE_ATTEMPTS. */
  attempts?: number
  /** Base backoff in ms for the jittered exponential backoff between attempts. Default 500. */
  baseDelayMs?: number
  /** Per-attempt wall-clock limit for the launch/connect. Default 45s, or AUTOSIM_BROWSER_ACQUIRE_TIMEOUT_MS. */
  attemptTimeoutMs?: number
  /** Injectable sleep (tests pass a no-op so retries are instant). */
  sleep?: (ms: number) => Promise<void>
  /** Injectable jitter source (tests). Default Math.random. */
  rand?: () => number
  /** Injectable acquire fn (tests). Default the real acquirePlaywrightBrowser. */
  acquire?: (opts: AcquireOpts, deps?: AcquirePlaywrightDeps) => Promise<PlaywrightBrowserHandle>
  /** Passed through to the acquire fn (hermetic fallback tests). */
  deps?: AcquirePlaywrightDeps
}

/**
 * KLAVITYKLA-397..401: bounded, jittered RETRY around acquirePlaywrightBrowser. A transient Steel/CDP
 * hiccup ("connection was closed" on connect, a dead session, a proxy blip) previously turned into an
 * instant "browser/infra unavailable" RED. Here we retry a few times with jittered exponential backoff
 * before giving up, so a momentary infra wobble self-heals. Retries are STRICTLY bounded (attempts cap)
 * and only fire for infra/transport errors — a non-infra error (should not normally escape acquire) is
 * re-thrown immediately, and the acquire-per-attempt cost is capped so a real outage can't loop or
 * blow up cost. On exhaustion the last error is re-thrown for the caller to finalize as an infra crash.
 */
export async function acquireWalkBrowser(
  opts: AcquireOpts = {},
  retry: WalkBrowserRetryOptions = {},
): Promise<PlaywrightBrowserHandle> {
  const envAttempts = Number(process.env.AUTOSIM_BROWSER_ACQUIRE_ATTEMPTS)
  const attempts = Math.max(1, retry.attempts ?? (Number.isFinite(envAttempts) && envAttempts > 0 ? envAttempts : 3))
  const baseDelayMs = retry.baseDelayMs ?? 500
  const sleep = retry.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)))
  const rand = retry.rand ?? Math.random
  const acquire = retry.acquire ?? acquirePlaywrightBrowser
  const envTimeout = Number(process.env.AUTOSIM_BROWSER_ACQUIRE_TIMEOUT_MS)
  const attemptTimeoutMs = retry.attemptTimeoutMs ?? (Number.isFinite(envTimeout) && envTimeout > 0 ? envTimeout : 45_000)
  let lastErr: unknown
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await withAcquireTimeout(acquire(opts, retry.deps), attemptTimeoutMs)
    } catch (e) {
      lastErr = e
      // A launch that hangs is not transient - fail fast instead of burning attempts x timeout.
      if (e instanceof BrowserAcquireTimeoutError || e instanceof SteelPolicyError) break
      // Stop when we're out of attempts, or the failure is NOT a transient transport error.
      if (attempt >= attempts || !isInfraTransportError(e)) break
      // Jittered exponential backoff: base * 2^(attempt-1) * (0.5..1.5). Bounded — never unbounded.
      const backoff = Math.round(baseDelayMs * Math.pow(2, attempt - 1) * (0.5 + rand()))
      console.warn(
        `[trails-browser] walk browser acquire attempt ${attempt}/${attempts} failed ` +
        `(${String((e as any)?.message ?? e)}); reconnecting in ${backoff}ms`,
      )
      await sleep(backoff)
    }
  }
  throw lastErr
}

/**
 * The remote (AUTOSIM_CDP_URL) acquire path for the walker seam. Throws BrowserLaunchError when the
 * remote browser cannot be reached, so acquirePlaywrightBrowser can decide to fall back to local.
 * (Callers must NOT invoke this with AUTOSIM_CDP_URL unset.)
 */
export async function acquireRemotePlaywrightBrowser(cdpBase: string, _opts: AcquireOpts = {}): Promise<PlaywrightBrowserHandle> {
  console.log(describeProvider(resolveBrowserProvider())) // throws SteelPolicyError on a missing key / wrong-environment endpoint, before any connection
  const { chromium } = await import("playwright")
  const key = process.env.STEEL_API_KEY
  if (key) {
    // KLAVITYKLA-195 / 278: Playwright's connectOverCDP() HANGS against Steel's connect proxy (the WS
    // opens but target discovery never completes → "Timeout 30000ms exceeded"). Fix: connect with
    // puppeteer-core FIRST (its raw-CDP connect works against Steel — validated by the 2026-07-04
    // spike), read the resolved per-browser devtools endpoint, then attach Playwright to THAT resolved
    // ws://…/devtools/browser/<id> — which Playwright can do directly, skipping its broken discovery.
    // Under Bun, Playwright attaches only thanks to patches/playwright-core@*.patch (Bun's built-in ws instead of the bundled one).
    const session = await createSteelSession(cdpBase, key)
    const { default: puppeteer } = await import("puppeteer-core") // lazy: local path never loads it
    // Puppeteer is only a readiness probe: its wsEndpoint() is the URL it was given, not a resolved one. It MUST disconnect
    // before Playwright attaches - Steel's proxy does not serve a second CDP client on the session while the first is
    // connected, so Playwright's connect hung until the 45s acquire timeout ("did not start within 45s", every step Not reached).
    try {
      const pptr = await connectWithTransientRetry(() => puppeteer.connect({ browserWSEndpoint: session.connectUrl, defaultViewport: null }))
      await safeClose(pptr.disconnect())   // drops our connection only; the Steel browser stays up (same as PuppeteerHandle.keepAlive)
    } catch (e) {
      await session.release().catch(() => {})
      throw new BrowserLaunchError(
        `Could not connect to the Steel remote browser at ${cdpBase} (${String((e as any)?.message ?? e)}). Check AUTOSIM_CDP_URL / STEEL_API_KEY / STEEL_REGION.`, e,
      )
    }
    let browser: import("playwright").Browser
    try {
      browser = await chromium.connectOverCDP(session.connectUrl, { timeout: STEEL_CONNECT_TIMEOUT_MS })
    } catch (e) {
      await session.release().catch(() => {})
      throw new BrowserLaunchError(
        `Steel session is up but Playwright could not attach (${String((e as any)?.message ?? e)}). ` +
        `Check AUTOSIM_CDP_URL / STEEL_API_KEY / STEEL_REGION and that the Steel CDP endpoint is reachable.`, e,
      )
    }
    return {
      browser,
      close: async () => { await safeClose(browser.close()); await safeClose(session.release()) },
      kind: "steel:" + session.region,
    }
  }
  // Self-hosted CDP endpoint (no Steel key): connect directly. Bounded so an unreachable endpoint
  // fails fast with an actionable BrowserLaunchError instead of Playwright's silent 30s hang.
  let browser: import("playwright").Browser
  try {
    browser = await chromium.connectOverCDP(cdpBase, { timeout: STEEL_CONNECT_TIMEOUT_MS })
  } catch (e) {
    throw new BrowserLaunchError(
      `Could not connect to the remote browser at AUTOSIM_CDP_URL (${String((e as any)?.message ?? e)}). Check the CDP endpoint is reachable from the host.`, e,
    )
  }
  return { browser, close: () => safeClose(browser.close()), kind: "cdp-remote" }
}

function isBunOnWindows(): boolean { return !!(process.versions as any).bun && process.platform === "win32" }

/** Local Chromium via puppeteer-core — the path that works under Bun on Windows (see acquireBrowser). Closing kills the process. */
async function launchLocalPuppeteer(executablePath: string, opts: AcquireOpts): Promise<BrowserHandle> {
  const { default: puppeteer } = await import("puppeteer-core")
  let browser: any
  try {
    // --single-process (a Linux prod memory flag in CHROMIUM_PROD_ARGS) crashes Chromium on Windows at the
    // first keystroke ("Input.dispatchKeyEvent: Target closed"), so drop it on this Windows-only path.
    const args = (opts.launchArgs ?? []).filter(a => a !== "--single-process")
    browser = await puppeteer.launch({ executablePath, headless: opts.headless ?? true, args, defaultViewport: null, timeout: 30_000 })
  } catch (e) {
    throw new BrowserLaunchError(
      "Could not start a local browser (" + String((e as any)?.message ?? e) + "). Install Playwright's Chromium on the host (bunx playwright install chromium), or run walks remotely. " + REMOTE_HINT, e,
    )
  }
  const proc = browser.process?.()
  // proc.kill() ends only the parent on Windows and leaves Chromium's renderer/GPU children running — kill the whole tree.
  const killTree = async () => {
    try {
      if (proc?.pid) (await import("node:child_process")).spawnSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" })
    } catch { }
    try { proc?.kill() } catch { }
  }
  return new PuppeteerHandle(browser, killTree, "local-bun-win")
}

async function connectRemotePuppeteer(cdpBase: string, _opts: AcquireOpts): Promise<BrowserHandle> {
  console.log(describeProvider(resolveBrowserProvider()))
  const { default: puppeteer } = await import("puppeteer-core") // lazy: prod (flag off) never loads it
  const key = process.env.STEEL_API_KEY
  if (key) {
    // Resume: take back the session the stopped run left open (still logged in). Expired / unreachable -> a new session below.
    if (_opts.reuseKey) {
      const kept = takeKeptSteelSession(_opts.reuseKey)
      if (kept) {
        try {
          const browser = await puppeteer.connect({ browserWSEndpoint: kept.connectUrl, defaultViewport: null })
          return new PuppeteerHandle(browser, kept.release, kept.region, kept)
        } catch { await kept.release().catch(() => {}) }
      }
    }
    const session = await createSteelSession(cdpBase, key, _opts.keepAliveHeadroom ? STEEL_KEEPALIVE_MS : 0)
    let browser: any
    try {
      browser = await connectWithTransientRetry(() => puppeteer.connect({ browserWSEndpoint: session.connectUrl, defaultViewport: null }))
    } catch (e) {
      await session.release().catch(() => {})
      throw new BrowserLaunchError(
        `Could not connect to the Steel remote browser at ${cdpBase} (${String((e as any)?.message ?? e)}). Check AUTOSIM_CDP_URL / STEEL_API_KEY / STEEL_REGION.`, e,
      )
    }
    return new PuppeteerHandle(browser, session.release, session.region, session)
  }
  const browser = await puppeteer.connect({ browserWSEndpoint: cdpBase, defaultViewport: null })
  return new PuppeteerHandle(browser, async () => {}, "remote")
}

// ── KLAVITYKLA-126: environment-determinism artifacts (HAR record/replay + Playwright tracing) ──────
// Thin, dependency-free wrappers over Playwright's BrowserContext APIs so the Playwright/CDP layer
// stays the single place that touches recordHar / routeFromHAR / tracing. All are gated + best-effort
// at the call site (trails-runner): default walk behavior is byte-identical when the flags are off.

/**
 * Context option to RECORD a HAR to `harPath`. Merge this into the object passed to
 * `browser.newContext(...)` (before any navigation). `content:'embed'` inlines response bodies so the
 * HAR is self-contained (no sidecar files) and routeFromHAR can serve them back later; `mode:'full'`
 * records the complete request/response (not just timing), which replay needs.
 */
export function harRecordContextOptions(harPath: string): Record<string, unknown> {
  return { recordHar: { path: harPath, content: "embed", mode: "full" } }
}

/**
 * REPLAY all network for a context from a previously recorded HAR (true network determinism: the same
 * Trail can no longer green/red on live backend state). Call right after newContext, before goto.
 *   notFound:'fallback' (default) — unmatched requests still hit the live network (safe).
 *   notFound:'abort'              — strict determinism: an unmatched request becomes a network error.
 * update:false — never re-record over the baseline while replaying.
 */
export async function applyHarReplay(
  context: import("playwright").BrowserContext,
  harPath: string,
  notFound: "abort" | "fallback" = "fallback",
): Promise<void> {
  await context.routeFromHAR(harPath, { url: "**/*", notFound, update: false })
}

/**
 * Start Playwright tracing (screenshots + DOM snapshots) on a context. `sources:false` keeps the trace
 * lean (no app source embedding). Pair with stopContextTracing to write the zip.
 */
export async function startContextTracing(context: import("playwright").BrowserContext): Promise<void> {
  await context.tracing.start({ screenshots: true, snapshots: true, sources: false })
}

/** Stop tracing and write the trace zip to `tracePath` (openable via `npx playwright show-trace`). */
export async function stopContextTracing(
  context: import("playwright").BrowserContext,
  tracePath: string,
): Promise<void> {
  await context.tracing.stop({ path: tracePath })
}
