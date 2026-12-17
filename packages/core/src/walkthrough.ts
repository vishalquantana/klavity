// ── KD-3151: prompt-free walkthrough ("Report Multiple Issues") ───────────────────────────────────────
// Browsers never remember a screen-share grant, so a recorded walkthrough asked for permission every time.
// Instead the reporter uses the app as normal and clicks "Mark issue" at each problem: the host's own page
// capture (no getDisplayMedia / getUserMedia) takes the picture and a short typed note describes it. One mark
// = one ticket in the composer's review screen.
//
// This module is only the floating bar + note box. The composer (modal.ts) owns the issues afterwards; the host
// persists them through onChange so a page load in the middle of a walkthrough loses nothing.

import { safeRemove } from './safe-remove'

export const MAX_WALK_ISSUES = 8
export const WALK_NOTE_MAX = 1500

export interface WalkIssue { id: string; note: string; shot: string | null; pageUrl: string }
/** Saved with the report in progress. `active` = the bar is still up (not finished). */
export interface WalkState { active: boolean; issues: WalkIssue[] }

// Saved reports are shared by every tab of the site (extension: every tab of the browser), but the bar belongs
// only to the tab the walkthrough was started in. sessionStorage is per tab and survives its page loads.
const TAB_KEY = 'klavity_walk'
export function walkRunsInThisTab(): boolean {
  try { return sessionStorage.getItem(TAB_KEY) === '1' } catch { return false }
}
function markTab(on: boolean) {
  try { if (on) sessionStorage.setItem(TAB_KEY, '1'); else sessionStorage.removeItem(TAB_KEY) } catch { /* storage blocked */ }
}

export interface WalkthroughOptions {
  /** Issues marked before a page load. */
  initial?: WalkIssue[]
  /** Picture of the visible page, or null when it can't be captured (the note is kept either way). */
  capture: () => Promise<string | null>
  onChange?: (issues: WalkIssue[]) => void
}
export interface Walkthrough {
  /** The marked issues on Finish, null on Cancel. Never settles when torn down by dispose(). */
  done: Promise<WalkIssue[] | null>
  /** Remove the bar without ending the walkthrough (the composer behind it was closed by the host). */
  dispose: () => void
}

const CSS =
  ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
  '.bar{position:fixed;right:20px;top:50%;transform:translateY(-50%);width:210px;pointer-events:auto;background:#fff;color:#19140f;border:1px solid #e0ddf2;border-radius:14px;box-shadow:0 12px 40px rgba(28,22,40,.28);padding:14px;display:flex;flex-direction:column;gap:9px}' +
  '.t{font-size:14px;font-weight:700}.s{font-size:12px;color:#574f45;line-height:1.4}' +
  'button{border-radius:9px;padding:9px 12px;font-size:13.5px;font-weight:600;cursor:pointer;border:1px solid #d8d4ea;background:#fff;color:#19140f}' +
  'button:focus-visible,textarea:focus-visible{outline:2px solid #4f46e5;outline-offset:2px}button:disabled{opacity:.5;cursor:default}' +
  '.p{background:#4f46e5;border-color:#4f46e5;color:#fff}.row{display:flex;gap:8px}.row button{flex:1}' +
  '.dim{position:fixed;inset:0;pointer-events:auto;background:rgba(10,8,14,.45);display:grid;place-items:center}' +
  '.box{width:440px;max-width:92vw;background:#fff;color:#19140f;border-radius:14px;box-shadow:0 20px 60px rgba(28,22,40,.32);padding:16px;display:flex;flex-direction:column;gap:10px}' +
  '.box img{width:100%;max-height:210px;object-fit:contain;background:#f1f0f7;border:1px solid #e0ddf2;border-radius:9px}' +
  'textarea{width:100%;min-height:84px;resize:vertical;border:1px solid #c9c4e0;border-radius:9px;padding:10px;font-size:14px;color:#19140f;background:#fff}'

export function startWalkthrough(opts: WalkthroughOptions): Walkthrough {
  const issues: WalkIssue[] = (opts.initial || []).slice(0, MAX_WALK_ISSUES)
  const host = document.createElement('div')
  host.setAttribute('data-klavity-ui', 'walkthrough')
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none'
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = `<style>${CSS}</style><div id="ui"></div>`
  const ui = root.getElementById('ui')!
  const $ = <T extends HTMLElement>(id: string) => root.getElementById(id) as T | null
  // Typing a note must not trigger the app's own keyboard shortcuts.
  for (const ev of ['keydown', 'keyup', 'keypress']) host.addEventListener(ev, (e) => e.stopPropagation())

  let settled = false
  let resolveDone!: (v: WalkIssue[] | null) => void
  const done = new Promise<WalkIssue[] | null>((r) => { resolveDone = r })
  const finish = (v: WalkIssue[] | null) => {
    if (settled) return
    settled = true
    markTab(false)
    safeRemove(host)
    resolveDone(v)
  }
  const changed = () => { try { opts.onChange?.(issues.slice()) } catch { /* host persistence is best-effort */ } }
  const plural = (n: number) => `${n} issue${n === 1 ? '' : 's'}`

  function renderBar() {
    const n = issues.length, full = n >= MAX_WALK_ISSUES
    ui.innerHTML = `<div class="bar" role="region" aria-label="Walkthrough">` +
      `<div class="t" id="count" role="status">${n ? `${plural(n)} marked` : 'Walkthrough'}</div>` +
      `<div class="s">${full ? `That's the limit of ${MAX_WALK_ISSUES}. Finish to review them.` : 'Use your app as normal. Mark each problem you find.'}</div>` +
      `<button class="p" id="mark"${full ? ' disabled' : ''}>Mark issue</button>` +
      `<div class="row"><button id="finish"${n ? '' : ' disabled'}>Finish</button><button id="cancel">Cancel</button></div></div>`
    $('mark')!.onclick = () => { void mark() }
    $('finish')!.onclick = () => finish(issues.slice())
    $('cancel')!.onclick = () => { if (issues.length) renderCancel(); else finish(null) }
  }

  function renderCancel() {
    ui.innerHTML = `<div class="bar" role="alertdialog" aria-label="Cancel walkthrough"><div class="t">Discard ${plural(issues.length)}?</div>` +
      `<div class="s">The pictures and notes you marked will be deleted.</div>` +
      `<div class="row"><button class="p" id="keep">Keep</button><button id="discard">Discard</button></div></div>`
    $('keep')!.onclick = renderBar
    $('discard')!.onclick = () => finish(null)
    $('keep')!.focus()
  }

  async function mark() {
    const pageUrl = location.href
    host.style.display = 'none' // the extension captures real pixels, so the bar must be off screen
    let shot: string | null = null
    try { shot = await opts.capture() } catch { shot = null }
    if (settled) return
    host.style.display = ''
    ui.innerHTML = `<div class="dim"><div class="box" role="dialog" aria-modal="true" aria-label="Describe this issue">` +
      `<div class="t">What's wrong here?</div><div id="pic"></div>` +
      `<textarea id="note" maxlength="${WALK_NOTE_MAX}" aria-label="Describe the issue" placeholder="For example: the total doesn't match the rows"></textarea>` +
      `<div class="row"><button id="back">Cancel</button><button class="p" id="save" disabled>Add issue</button></div></div></div>`
    const pic = $('pic')!
    if (shot) { const img = document.createElement('img'); img.alt = 'Picture of the page'; img.src = shot; pic.appendChild(img) }
    else { pic.className = 's'; pic.textContent = "This page couldn't be pictured. Your note will still be saved." }
    const note = $<HTMLTextAreaElement>('note')!, save = $<HTMLButtonElement>('save')!
    const add = () => {
      const text = note.value.trim()
      if (!text) return
      issues.push({ id: `wk_${Date.now().toString(36)}_${issues.length}`, note: text, shot, pageUrl })
      changed()
      renderBar()
    }
    note.oninput = () => { save.disabled = !note.value.trim() }
    note.onkeydown = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); renderBar() }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add() }
    }
    save.onclick = add
    $('back')!.onclick = renderBar
    note.focus()
  }

  markTab(true)
  document.body.appendChild(host)
  renderBar()
  changed() // saved from the start, so a page load before the first mark still brings the bar back
  return { done, dispose: () => { if (!settled) { settled = true; safeRemove(host) } } }
}
