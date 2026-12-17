// @vitest-environment jsdom
// KD-3151: "Full Page" never opens the browser's share dialog. It renders the page, and when that render is
// blank/partial (cross-origin frames/images) the suggest-Snap callout offers the exact-pixel capture, which
// prompts only if the reporter clicks it. Hosts with a prompt-free sharp capture (the extension) still use it.
import { describe, it, expect, vi } from 'vitest'
import { buildModal } from '../src/modal'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const SHARP_PNG = 'data:image/png;base64,U0hBUlA='
const q = (c: any, sel: string) => c.shadowRoot.querySelector(sel)
const tick = () => new Promise(r => setTimeout(r, 0))

function build(fullResult: any, sharpMode: 'ok' | 'decline' = 'ok', over: any = {}) {
  const sharpSpy = sharpMode === 'ok'
    ? vi.fn(async () => ({ dataUrl: SHARP_PNG, quality: 'real-pixel' as const }))
    : vi.fn(async () => undefined)
  const c = buildModal('bug', {
    onCaptureFull: async () => fullResult,
    onCaptureSharp: sharpSpy,
    onSubmit: async () => ({ issueKey: '1', issueUrl: '' }),
    ...over,
  })
  return { c, sharpSpy }
}

describe('Full Page → page render, no share dialog (KD-3151) + KLA-473 callout', () => {
  it('clicking Full Page never opens the share dialog, even when the render is incomplete', async () => {
    const { c, sharpSpy } = build({ dataUrl: PNG, quality: 'rendered', suggestSharp: true })
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick()
    expect(sharpSpy).not.toHaveBeenCalled()
    expect((q(c, '#klavity-sharphint') as HTMLElement).hidden).toBe(false)
    expect((q(c, '#klavity-sharp') as HTMLElement).classList.contains('kl-suggest')).toBe(true)
    c.close()
  })

  it('uses the real-pixel capture when the host needs no prompt for it (extension)', async () => {
    const { c, sharpSpy } = build({ dataUrl: PNG, quality: 'rendered', suggestSharp: true }, 'ok', { snapWithoutSharePrompt: true })
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick()
    expect(sharpSpy).toHaveBeenCalledTimes(1)
    expect((q(c, '#klavity-sharphint') as HTMLElement).hidden).toBe(true)
    c.close()
  })

  it('keeps the visible-page preview and suggests Snap when the full render comes back blank', async () => {
    const onShotReplaced = vi.fn()
    const { c } = build({ dataUrl: SHARP_PNG, quality: 'rendered', blank: true }, 'ok', { onCaptureViewport: async () => ({ dataUrl: PNG, quality: 'rendered' }), onShotReplaced })
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick(); await tick()
    expect(onShotReplaced).not.toHaveBeenCalled()
    expect((q(c, '#klavity-sharphint') as HTMLElement).hidden).toBe(false)
    c.close()
  })

  it('swaps the full page into its own slot, not an identical on-open shot', async () => {
    const onShotReplaced = vi.fn()
    const { c } = build({ dataUrl: SHARP_PNG, quality: 'rendered' }, 'ok', { onCaptureViewport: async () => ({ dataUrl: PNG, quality: 'rendered' }), onShotReplaced })
    ;(c as any).addCapturedShot(PNG, 'rendered')
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick(); await tick()
    expect(onShotReplaced).toHaveBeenCalledWith(1, SHARP_PNG, 'rendered')
    c.close()
  })

  it('does NOT auto-invoke the tab-share capture on modal OPEN (#460 guard)', async () => {
    const { c, sharpSpy } = build({ dataUrl: PNG, quality: 'rendered', suggestSharp: false }, 'ok')
    await tick(); await tick()
    // Nobody clicked a capture button — the share prompt must not fire on its own.
    expect(sharpSpy).not.toHaveBeenCalled()
    c.close()
  })

  it('a complete render shows NO callout', async () => {
    const { c } = build({ dataUrl: PNG, quality: 'rendered', suggestSharp: false }, 'decline')
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick()
    expect((q(c, '#klavity-sharphint') as HTMLElement).hidden).toBe(true)
    expect((q(c, '#klavity-sharp') as HTMLElement).classList.contains('kl-suggest')).toBe(false)
    c.close()
  })

  it('the callout\'s "Use Screen" invokes the tab-share capture on the user\'s click', async () => {
    const { c, sharpSpy } = build({ dataUrl: PNG, quality: 'rendered', suggestSharp: true }, 'decline')
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick()
    expect(sharpSpy).not.toHaveBeenCalled()
    ;(q(c, '.kl-sh-use') as HTMLButtonElement).click()
    await tick()
    expect(sharpSpy).toHaveBeenCalledTimes(1) // fired only by the user's "Use Screen" click
    c.close()
  })

  it('Dismiss hides the callout and it does not nag again', async () => {
    const { c } = build({ dataUrl: PNG, quality: 'rendered', suggestSharp: true }, 'decline')
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick()
    expect((q(c, '#klavity-sharphint') as HTMLElement).hidden).toBe(false)
    ;(q(c, '.kl-sh-x') as HTMLButtonElement).click()
    expect((q(c, '#klavity-sharphint') as HTMLElement).hidden).toBe(true)
    // A second flagged fallback must stay dismissed for the session.
    ;(q(c, '#klavity-full') as HTMLButtonElement).click()
    await tick(); await tick()
    expect((q(c, '#klavity-sharphint') as HTMLElement).hidden).toBe(true)
    c.close()
  })
})
