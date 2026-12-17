// @vitest-environment jsdom
// KD-3151: "Report Multiple Issues" must never trigger a browser permission prompt, must turn each marked issue
// into its own ticket, and must survive a page load in the middle of the walkthrough.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildModal } from './modal'
import { walkRunsInThisTab, type WalkState } from './walkthrough'

// jsdom can't decode images: report the rects the composer asks for, but never manage to paint them.
const mask = vi.hoisted(() => ({ rects: [] as any[] }))
vi.mock('./mask-numbers', async (orig) => ({
  ...(await orig<any>()),
  collectNumberRects: () => ({ rects: [{ x: 0, y: 0, w: 1, h: 1 }] }),
  numberRectsToImage: () => mask.rects,
  bakeMaskRects: async (_u: string, f: any) => { f(10, 10); return null },
}))

const PNG = 'data:image/png;base64,AAAA'
const flush = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 5)) }
const bar = () => document.querySelector('[data-klavity-ui="walkthrough"]')?.shadowRoot ?? null
const btn = (id: string) => bar()!.getElementById(id) as HTMLButtonElement
const q = (c: any, s: string) => c.shadowRoot.querySelector(s) as HTMLElement | null
async function markIssue(note: string) {
  btn('mark').click(); await flush()
  const t = bar()!.getElementById('note') as HTMLTextAreaElement
  t.value = note; t.dispatchEvent(new Event('input'))
  btn('save').click(); await flush()
}
const getDisplayMedia = vi.fn(), getUserMedia = vi.fn()
const open = (over: any = {}, cfg: any = {}) => {
  const onSubmit = vi.fn(async (_p: any) => ({ issueKey: 'K-1', issueUrl: '' }))
  const c = buildModal('bug', { onCaptureFull: async () => PNG, onCaptureViewport: async () => PNG, allowWalkthrough: true, onSubmit, ...over } as any, cfg)
  return { c, onSubmit }
}
beforeEach(() => {
  document.body.innerHTML = ''; sessionStorage.clear(); vi.clearAllMocks()
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getDisplayMedia, getUserMedia } })
})

describe('prompt-free walkthrough', () => {
  it('files one ticket per marked issue with its own note + picture, without asking for any permission', async () => {
    const { c, onSubmit } = open()
    q(c, '#klavity-multi-start')!.click(); await flush()
    expect((c.shadowRoot.host as HTMLElement).style.display).toBe('none')
    expect(btn('finish').disabled).toBe(true)
    await markIssue('Total is wrong'); await markIssue('Export does nothing')
    btn('finish').click(); await flush()
    expect(bar()).toBeNull()
    expect([...c.shadowRoot.querySelectorAll('.kl-mr-t')].map((e) => e.textContent)).toEqual(['Total is wrong', 'Export does nothing'])
    q(c, '#kl-mr-submit')!.click(); await flush()
    expect(onSubmit).toHaveBeenCalledTimes(2)
    const sent = onSubmit.mock.calls.map(([p]) => p)
    expect(sent.map((p) => [p.title, p.screenshots])).toEqual([['Total is wrong', [PNG]], ['Export does nothing', [PNG]]])
    expect(sent[1].description).toContain('Export does nothing')
    expect(sent[1].description).not.toContain('recording')
    expect(sent.some((p) => p.recordings?.length)).toBe(false)
    expect(getDisplayMedia).not.toHaveBeenCalled(); expect(getUserMedia).not.toHaveBeenCalled()
  })

  it('records instead whenever the host can record, and says so when a clip has no narration to split', async () => {
    const onRecord = vi.fn(async () => ({ id: 'r1', dataUrl: 'data:video/webm;base64,QQ==', mime: 'video/webm', durationMs: 0, bytes: 1, width: 1, height: 1, screenOnly: true }))
    const { c } = open({ allowRecording: true, onRecord, onSplitRecording: async () => [] })
    expect(q(c, '#klavity-multi-start')!.textContent).toContain('Start walkthrough')
    expect(onRecord).not.toHaveBeenCalled()
    q(c, '#klavity-multi-start')!.click(); await flush()
    expect(onRecord).toHaveBeenCalledTimes(1)
    expect(bar()).toBeNull()
    expect(q(c, '#klavity-multi-status')!.textContent).toContain('no narration')
  })

  it('keeps the note when the page cannot be pictured and when AI fails', async () => {
    const { c, onSubmit } = open({ onCaptureViewport: async () => { throw new Error('x') }, onEnhance: async () => null })
    q(c, '#klavity-multi-start')!.click(); await flush()
    await markIssue('Menu is blank'); btn('finish').click(); await flush()
    q(c, '#kl-mr-submit')!.click(); await flush()
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ title: 'Menu is blank', screenshots: [] })
  })

  it('carries on after a page load: the host saves every change and the bar comes straight back', async () => {
    let saved: WalkState | null = null
    const onWalkChange = (w: WalkState | null) => { saved = w }
    const first = open({ onWalkChange })
    q(first.c, '#klavity-multi-start')!.click(); await flush()
    expect(saved).toEqual({ active: true, issues: [] })
    await markIssue('First page issue')
    document.body.innerHTML = '' // the page unloads
    expect(walkRunsInThisTab()).toBe(true)
    const { c } = open({ initialWalk: saved, onWalkChange })
    await flush()
    expect(btn('finish').disabled).toBe(false)
    await markIssue('Second page issue'); btn('finish').click(); await flush()
    expect(c.shadowRoot.querySelectorAll('.kl-mr-card')).toHaveLength(2)
    expect(saved!.active).toBe(false)
    expect(walkRunsInThisTab()).toBe(false)
  })

  it('restores finished tickets with edits and pictures from the saved review', async () => {
    const walk: WalkState = { active: false, issues: [{ id: 'a', note: 'note', shot: PNG, pageUrl: 'http://x/p' }] }
    const { c, onSubmit } = open({ initialWalk: walk, initialMultiIssues: { recordingId: '', original: null, reviewOpen: true, items: [{ id: 'a', title: 'Edited', description: 'd', selected: true }] } })
    await flush()
    expect(q(c, '.kl-mr-t')!.textContent).toBe('Edited')
    expect(q(c, '.kl-mr-thumb img')!.getAttribute('src')).toBe(PNG)
    q(c, '#kl-mr-submit')!.click(); await flush()
    expect(onSubmit.mock.calls[0][0].description).toContain('Page: http://x/p') // marked on another page
  })

  it('Cancel asks before discarding marked issues', async () => {
    let saved: any = 'unset'
    const { c } = open({ onWalkChange: (w: any) => { saved = w } })
    q(c, '#klavity-multi-start')!.click(); await flush()
    await markIssue('x'); btn('cancel').click()
    btn('keep').click(); expect(btn('finish').disabled).toBe(false)
    btn('cancel').click(); btn('discard').click(); await flush()
    expect(saved).toBeNull(); expect(bar()).toBeNull()
    expect((c.shadowRoot.host as HTMLElement).style.display).toBe('')
  })

  it('Mask numbers: drops a picture it could not mask, keeps one whose numbers are all off screen', async () => {
    const { c } = open({}, { maskNumbers: true })
    q(c, '#klavity-multi-start')!.click(); await flush()
    mask.rects = [{ x: 1, y: 1, w: 9, h: 9 }]
    btn('mark').click(); await flush()
    expect(bar()!.querySelector('#pic img')).toBeNull()
    btn('back').click()
    mask.rects = []
    btn('mark').click(); await flush()
    expect(bar()!.querySelector('#pic img')).not.toBeNull()
  })
})
