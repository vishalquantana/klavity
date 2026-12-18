// @vitest-environment jsdom
// Right-click-drag / Region / Pick element crop to the EXACT selected rect. KD-3151: they never start a screen share.
// They reuse a share the reporter already gave (KLA-621), otherwise they crop the drawn page.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// Intercept the core crop so we can assert precisely WHAT rect/scale it was asked to crop from the Snap frame.
const cropCalls: any[] = []
// Keep the page render out of it: jsdom can't draw.
vi.mock('./capture', async (orig) => ({
  ...(await orig<any>()),
  safeToPngWithScale: async () => ({ dataUrl: 'data:image/png;base64,RENDER', scale: 1, quality: 'rendered', blank: false, partial: false }),
}))
vi.mock('@klavity/core/crop', async (orig) => {
  const actual = await (orig() as Promise<any>)
  return {
    ...actual,
    cropDataUrl: vi.fn(async (dataUrl: string, rect: any, sx: number, sy: number, scale: number) => {
      cropCalls.push({ dataUrl, rect, sx, sy, scale })
      return 'data:image/png;base64,SNAPCROP'
    }),
  }
})

import { acquireDisplayStream, captureRegionCrop, releaseSharedDisplayStream } from './widget'

class FakeTrack { readyState: 'live' | 'ended' = 'live'; kind = 'video'; stop() { this.readyState = 'ended' }; addEventListener() {} }
class FakeStream { tracks = [new FakeTrack()]; getTracks() { return this.tracks }; getVideoTracks() { return this.tracks } }

describe('region crop: exact rect, no share prompt', () => {
  let getDisplayMedia: ReturnType<typeof vi.fn>
  let realCreate: typeof document.createElement

  beforeEach(() => {
    cropCalls.length = 0
    releaseSharedDisplayStream()
    getDisplayMedia = vi.fn(async () => new FakeStream() as unknown as MediaStream)
    ;(navigator as any).mediaDevices = { getDisplayMedia }
    // A 1440px CSS viewport streamed at 2880 device px → scale 2 (retina tab). innerWidth drives the scale calc.
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true })
    // Fake <video> (frame ready) + <canvas> (drawImage/toDataURL) so grabDisplayViewportFrame produces a frame.
    realCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'video') return { videoWidth: 2880, videoHeight: 1800, muted: false, play: async () => {}, set srcObject(_v: any) {} } as any
      if (tag === 'canvas') return { width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/png;base64,SNAPFRAME' } as any
      return realCreate(tag)
    })
  })
  afterEach(() => { vi.restoreAllMocks(); releaseSharedDisplayStream() })

  it('crops the shared frame to the exact rect, and never prompts again, once the tab is already shared', async () => {
    await acquireDisplayStream() // e.g. the reporter clicked Retake sharp
    const rect = { x: 300, y: 200, w: 400, h: 150 }
    const out = await captureRegionCrop(rect)
    expect(cropCalls).toHaveLength(1)
    expect(cropCalls[0]).toEqual({ dataUrl: 'data:image/png;base64,SNAPFRAME', rect, sx: 0, sy: 0, scale: 2 })
    expect(out).toEqual({ dataUrl: 'data:image/png;base64,SNAPCROP', quality: 'real-pixel', suggestSharp: false })
    await captureRegionCrop({ x: 50, y: 50, w: 200, h: 120 })
    expect(cropCalls[1].rect).toEqual({ x: 50, y: 50, w: 200, h: 120 })
    expect(getDisplayMedia).toHaveBeenCalledTimes(1)
  })

  it('KD-3151: never opens the share dialog, even over a canvas; offers the exact shot instead', async () => {
    const map = realCreate('canvas')
    map.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 }) as any
    document.body.appendChild(map)
    const out = await captureRegionCrop({ x: 10, y: 10, w: 100, h: 100 })
    map.remove()
    expect(getDisplayMedia).not.toHaveBeenCalled()
    expect(out.quality).not.toBe('real-pixel')
    expect(out.suggestSharp).toBe(true)
  })
})
