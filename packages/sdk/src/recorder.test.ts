// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import {
  pickRecordingMime,
  recordingSupported,
  startRecording,
  startCameraPreview,
  recordMe,
  RECORDING_MIME_CANDIDATES,
  RECORDING_MAX_BYTES,
  RECORDING_MAX_DURATION_MS,
  type RecorderDeps,
} from './recorder'

// ── Mock browser primitives ───────────────────────────────────────────────────────────────────────────
class FakeTrack {
  kind: string
  private handlers: Record<string, Array<() => void>> = {}
  stopped = false
  constructor(kind: string) { this.kind = kind }
  getSettings() { return { width: 1920, height: 1080, frameRate: 24 } }
  addEventListener(ev: string, cb: () => void) { (this.handlers[ev] ||= []).push(cb) }
  emit(ev: string) { (this.handlers[ev] || []).forEach((c) => c()) }
  stop() { this.stopped = true }
}
class FakeStream {
  private v: FakeTrack[]; private a: FakeTrack[]
  constructor(video = 1, audio = 0) {
    this.v = Array.from({ length: video }, () => new FakeTrack('video'))
    this.a = Array.from({ length: audio }, () => new FakeTrack('audio'))
  }
  getVideoTracks() { return this.v }
  getAudioTracks() { return this.a }
  getTracks() { return [...this.v, ...this.a] }
}

// A MediaRecorder mock whose start/stop/pause/resume + ondataavailable/onstop the test drives.
class FakeMediaRecorder {
  static _instances: FakeMediaRecorder[] = []
  static isTypeSupported(m: string) { return m === 'video/webm;codecs=vp9,opus' }
  state: 'inactive' | 'recording' | 'paused' = 'inactive'
  ondataavailable: ((ev: any) => void) | null = null
  onstop: (() => void) | null = null
  constructor(public stream: any, public opts: any) { FakeMediaRecorder._instances.push(this) }
  start(_timeslice?: number) { this.state = 'recording' }
  pause() { this.state = 'paused' }
  resume() { this.state = 'recording' }
  stop() { this.state = 'inactive'; this.onstop?.() }
  pushChunk(size: number) { this.ondataavailable?.({ data: new Blob([new Uint8Array(size)], { type: 'video/webm' }) }) }
}

function fakeCanvas() {
  return {
    width: 1280, height: 720,
    getContext: () => ({ fillRect() {}, drawImage() {}, beginPath() {}, arc() {}, fill() {}, strokeRect() {}, fillStyle: '', strokeStyle: '', lineWidth: 0 }),
    captureStream: () => new FakeStream(1, 0),
  } as any
}
function fakeVideo() { return { muted: false, playsInline: false, srcObject: null, videoWidth: 0, videoHeight: 0, play: async () => {} } as any }

function makeDeps(over: Partial<RecorderDeps> = {}, streams: { screen?: any; user?: any; userRejects?: boolean } = {}): RecorderDeps {
  let now = 0
  return {
    mediaDevices: {
      getDisplayMedia: vi.fn(async () => streams.screen ?? new FakeStream(1, 0)),
      getUserMedia: vi.fn(async () => { if (streams.userRejects) { const e: any = new Error('blocked'); e.name = 'NotAllowedError'; throw e } return streams.user ?? new FakeStream(1, 1) }),
    },
    MediaRecorder: FakeMediaRecorder as any,
    MediaStream: class { constructor(public tracks: any[]) {} getTracks() { return this.tracks } } as any,
    createElement: (tag) => (tag === 'canvas' ? fakeCanvas() : fakeVideo()),
    now: () => now,
    raf: () => 1,   // don't loop in tests
    caf: () => {},
    setInterval: () => 42 as any,
    clearInterval: () => {},
    // advance the clock via the returned now closure by monkeypatching below
    ...over,
  }
}

describe('pickRecordingMime', () => {
  it('picks the first supported candidate (vp9/opus webm target)', () => {
    expect(pickRecordingMime((m) => m === RECORDING_MIME_CANDIDATES[0])).toBe('video/webm;codecs=vp9,opus')
  })
  it('falls back to the Safari mp4 candidate when only mp4 is supported', () => {
    expect(pickRecordingMime((m) => m.startsWith('video/mp4'))).toBe('video/mp4;codecs=avc1,mp4a.40.2')
  })
  it('returns null when nothing is supported', () => {
    expect(pickRecordingMime(() => false)).toBeNull()
  })
})

describe('recordingSupported', () => {
  it('true when getDisplayMedia + MediaRecorder exist', () => {
    expect(recordingSupported({ mediaDevices: { getDisplayMedia() {} } as any, MediaRecorder: FakeMediaRecorder } as any)).toBe(true)
  })
  it('false when getDisplayMedia is missing (iOS Safari)', () => {
    expect(recordingSupported({ mediaDevices: {} as any, MediaRecorder: FakeMediaRecorder } as any)).toBe(false)
  })
})

describe('startRecording engine', () => {
  it('start → chunks → stop produces a non-empty blob with metadata + stable id', async () => {
    const deps = makeDeps()
    const ctrl = await startRecording({ wantCamera: true, wantMic: true }, deps)
    expect(ctrl.state()).toBe('recording')
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(1000)
    rec.pushChunk(2000)
    ctrl.stop()
    const r = await ctrl.done
    expect(r.blob.size).toBe(3000)
    expect(r.mime).toContain('video/webm')
    expect(r.id).toMatch(/^rec_/)
    expect(r.screenOnly).toBe(false) // camera+mic granted
    expect(r.hadCamera).toBe(true)
    expect(r.hadAudio).toBe(true)
  })

  it('enforces the size cap by auto-stopping when bytes exceed RECORDING_MAX_BYTES', async () => {
    const deps = makeDeps()
    const onState = vi.fn()
    const ctrl = await startRecording({ onState }, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(RECORDING_MAX_BYTES + 1) // one oversized chunk trips the cap
    const r = await ctrl.done
    expect(ctrl.state()).toBe('stopped')
    expect(r.bytes).toBeGreaterThan(RECORDING_MAX_BYTES)
    expect(onState).toHaveBeenCalledWith('stopped')
  })

  // KLA-831: huge-file-size fix — the MediaRecorder must be constructed with a COMPACT bitrate cap so a
  // few-second clip is a few hundred KB, not many MB. Assert the compact default and the caller override.
  it('applies a compact default bitrate cap (video ≤ 1Mbps, audio ≤ 128kbps) so clips stay small', async () => {
    const deps = makeDeps()
    await startRecording({ wantMic: true }, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    expect(rec.opts.videoBitsPerSecond).toBeLessThanOrEqual(1_000_000)
    expect(rec.opts.videoBitsPerSecond).toBeGreaterThan(0)
    expect(rec.opts.audioBitsPerSecond).toBeLessThanOrEqual(128_000)
  })

  it('honours an explicit videoBitsPerSecond / audioBitsPerSecond override', async () => {
    const deps = makeDeps()
    await startRecording({ videoBitsPerSecond: 600_000, audioBitsPerSecond: 64_000 }, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    expect(rec.opts.videoBitsPerSecond).toBe(600_000)
    expect(rec.opts.audioBitsPerSecond).toBe(64_000)
  })

  it('enforces the length cap via the interval tick (3 min auto-stop)', async () => {
    let intervalCb: (() => void) | null = null
    let clock = 0
    const deps = makeDeps({
      now: () => clock,
      setInterval: (cb: () => void) => { intervalCb = cb; return 7 as any },
    })
    const ctrl = await startRecording({}, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(500)
    clock = RECORDING_MAX_DURATION_MS + 1 // past the 3-min cap
    intervalCb!()                          // the tick observes the overrun and stops
    const r = await ctrl.done
    expect(ctrl.state()).toBe('stopped')
    expect(r.durationMs).toBeGreaterThanOrEqual(RECORDING_MAX_DURATION_MS)
  })

  it('screen-only fallback: getUserMedia rejection → onFallback + screenOnly recording still yields a blob', async () => {
    const onFallback = vi.fn()
    const deps = makeDeps({}, { userRejects: true })
    const ctrl = await startRecording({ wantCamera: true, wantMic: true, onFallback }, deps)
    expect(onFallback).toHaveBeenCalledWith('permissions-policy')
    expect(ctrl.screenOnly()).toBe(true)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(1234)
    ctrl.stop()
    const r = await ctrl.done
    expect(r.screenOnly).toBe(true)
    expect(r.hadCamera).toBe(false)
    expect(r.hadAudio).toBe(false)
    expect(r.blob.size).toBe(1234)
  })

  it('pause/resume toggles recorder state', async () => {
    const deps = makeDeps()
    const ctrl = await startRecording({}, deps)
    ctrl.pause(); expect(ctrl.state()).toBe('paused')
    ctrl.resume(); expect(ctrl.state()).toBe('recording')
    ctrl.stop(); await ctrl.done
  })

  it('native "stop sharing" (screen track ended) stops the recording', async () => {
    const screen = new FakeStream(1, 0)
    const deps = makeDeps({}, { screen })
    const ctrl = await startRecording({ wantCamera: false, wantMic: false }, deps)
    ;(screen.getVideoTracks()[0] as any).emit('ended')
    const r = await ctrl.done
    expect(ctrl.state()).toBe('stopped')
    expect(r).toBeTruthy()
  })

  it('throws when no codec is supported', async () => {
    const deps = makeDeps()
    ;(deps.MediaRecorder as any).isTypeSupported = () => false
    await expect(startRecording({}, deps)).rejects.toThrow(/recording-unsupported/)
    ;(deps.MediaRecorder as any).isTypeSupported = (m: string) => m === 'video/webm;codecs=vp9,opus'
  })

  // #474 (privacy): if init throws AFTER tracks were acquired, every camera/mic/screen track must be stopped
  // before the reject so nothing stays live (browser recording indicator clears).
  it('#474: an init throw (MediaStream ctor) stops ALL acquired camera/mic/screen tracks', async () => {
    const screen = new FakeStream(1, 0)
    const user = new FakeStream(1, 1)
    const deps = makeDeps(
      { MediaStream: class { constructor() { throw new Error('MediaStream boom') } } as any },
      { screen, user },
    )
    await expect(startRecording({ wantCamera: true, wantMic: true }, deps)).rejects.toThrow(/boom/)
    expect(screen.getTracks().every((t) => (t as any).stopped)).toBe(true)
    expect(user.getTracks().every((t) => (t as any).stopped)).toBe(true)
  })

  // #477: camera blocked by the site's Permissions-Policy but mic allowed → the combined getUserMedia rejects;
  // retry audio-only (mic, no camera) BEFORE giving up to screen-only so narration survives.
  it('#477: camera-blocked-but-mic-allowed retries audio-only and keeps the mic (not screen-only)', async () => {
    const calls: any[] = []
    const deps = makeDeps({
      mediaDevices: {
        getDisplayMedia: vi.fn(async () => new FakeStream(1, 0)),
        getUserMedia: vi.fn(async (c: any) => {
          calls.push(c)
          if (c.video) { const e: any = new Error('camera blocked'); e.name = 'NotAllowedError'; throw e }
          return new FakeStream(0, 1) // audio-only stream: no video track, one mic track
        }),
      } as any,
    })
    const onFallback = vi.fn()
    const ctrl = await startRecording({ wantCamera: true, wantMic: true, onFallback }, deps)
    expect(calls.length).toBe(2)          // full (cam+mic) attempt, then the audio-only retry
    expect(calls[1].video).toBe(false)     // retry drops the camera constraint
    expect(onFallback).toHaveBeenCalledWith('camera-blocked')
    expect(ctrl.screenOnly()).toBe(false)  // mic kept → NOT screen-only
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(777)
    ctrl.stop()
    const r = await ctrl.done
    expect(r.hadAudio).toBe(true)          // mic narration preserved
    expect(r.hadCamera).toBe(false)
    expect(r.screenOnly).toBe(false)
  })
})

// #474 (privacy) teardown hook: the recordMe overlay must stop every track when it is dismissed while a
// recording is active — here via Escape (which also stands in for the composer-close path).
describe('recordMe overlay teardown', () => {
  const tick = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)) }

  it('#474: dismissing the overlay (Escape) mid-recording stops every camera/mic/screen track', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const screen = new FakeStream(1, 0)
    const user = new FakeStream(1, 1)
    const deps = makeDeps({}, { screen, user })

    const p = recordMe({ deps })
    const card = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    expect(card).not.toBeNull()
    ;(card.querySelector('#klr-mic') as HTMLInputElement).checked = true
    ;(card.querySelector('#klr-start') as HTMLButtonElement).click()
    await tick()
    // now in the recording panel (Stop button present) with live tracks
    expect(card.querySelector('#klr-stop')).not.toBeNull()
    expect(screen.getTracks().some((t) => (t as any).stopped)).toBe(false)

    // Escape dismisses the overlay while recording is active → teardown stops every track.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    const result = await p
    expect(result).toBeNull()
    expect(screen.getTracks().every((t) => (t as any).stopped)).toBe(true)
    expect(user.getTracks().every((t) => (t as any).stopped)).toBe(true)
    expect(document.querySelector('[data-klavity-ui="recorder"]')).toBeNull()
  })
})

// PX4 (recorder window): camera/mic are still asked on the page, then handed to the window, which records.
describe('recordMe handOff', () => {
  it('passes the choices on, removes the overlay, ignores Escape, and resolves with the hand-off result', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    let done!: (v: any) => void
    const choices: any[] = []
    const p = recordMe({ deps, handOff: (c) => { choices.push(c); return new Promise((r) => { done = r }) } })
    const card = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    ;(card.querySelector('#klr-mic') as HTMLInputElement).checked = true
    ;(card.querySelector('#klr-start') as HTMLButtonElement).click()
    expect(choices).toEqual([{ wantCamera: false, wantMic: true }])
    expect(document.querySelector('[data-klavity-ui="recorder"]')).toBeNull()
    expect((deps as any).mediaDevices.getDisplayMedia).not.toHaveBeenCalled()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    done({ id: 'from-window' })
    expect(await p).toEqual({ id: 'from-window' })
  })

  it('records in-page when the hand-off is refused (popup blocked)', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    void recordMe({ deps, handOff: () => null })
    ;((document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement).querySelector('#klr-start') as HTMLButtonElement).click()
    await new Promise((r) => setTimeout(r, 0))
    expect((deps as any).mediaDevices.getDisplayMedia).toHaveBeenCalled()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  })
})

// KLA-555 (walkthrough mode): the ACTIVE recording phase must NOT block the page — the host goes
// transparent + pointer-events:none (clicks pass through to the live app) and a compact control docks at
// bottom-center, while the consent/preview panels keep the centered dim-backdrop modal.
describe('recordMe walkthrough mode (KLA-555)', () => {
  const tick = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)) }

  it('recording phase: host is click-through (no backdrop, pointer-events:none) with a right-docked bar and NO screen-preview box', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    const phases: string[] = []

    const p = recordMe({ deps, onPhase: (ph) => phases.push(ph) })
    const host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    // Consent panel: blocking centered modal (dim backdrop, clicks captured).
    expect(host.style.pointerEvents).not.toBe('none')
    expect(host.style.background).toContain('rgba(10, 8, 14')
    expect(phases[0]).toBe('consent')

    ;(host.querySelector('#klr-start') as HTMLButtonElement).click()
    await tick()

    // Recording panel: non-blocking — transparent host, clicks pass THROUGH to the page.
    expect(host.style.pointerEvents).toBe('none')
    expect(host.style.background).toBe('')
    expect(phases).toContain('recording')
    // KLA-831: compact control floats on the RIGHT edge (vertically centered), its own pointer-events so
    // Stop/Pause stay clickable while the rest of the host is click-through.
    const bar = host.firstElementChild as HTMLElement
    expect(bar.style.position).toBe('fixed')
    expect(bar.style.right).toBe('20px')
    expect(bar.style.top).toBe('50%')
    expect(bar.style.pointerEvents).toBe('auto')
    // Stop/pause/timer/meta present; the pointless "screen preview" box is gone.
    expect(host.querySelector('#klr-stop')).not.toBeNull()
    expect(host.querySelector('#klr-pause')).not.toBeNull()
    expect(host.querySelector('#klr-timer')).not.toBeNull()
    expect(host.querySelector('#klr-meta')).not.toBeNull()
    expect(host.textContent || '').not.toContain('screen preview')
    // KLA-831: the Stop control is a clearly-labelled, prominent affordance (not just a tiny "Stop").
    const stopBtn = host.querySelector('#klr-stop') as HTMLButtonElement
    expect(stopBtn.getAttribute('aria-label')).toBe('Stop recording')
    expect(stopBtn.textContent || '').toContain('Stop recording')

    // KLA-602(a): stopping from the docked bar AUTO-ATTACHES — the promise resolves DIRECTLY with the
    // recording (no "Preview → Attach to report" gate, no 'preview' phase) and the overlay is removed.
    ;(host.querySelector('#klr-stop') as HTMLButtonElement).click()
    const result = await p
    expect(phases).not.toContain('preview')
    expect(result).not.toBeNull()
    expect((result as any).dataUrl).toBeTruthy()
    expect(document.querySelector('[data-klavity-ui="recorder"]')).toBeNull()
  })

  it('onPhase fires consent → recording in order as the panels transition', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    const phases: string[] = []
    const p = recordMe({ deps, onPhase: (ph) => phases.push(ph) })
    const host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    ;(host.querySelector('#klr-start') as HTMLButtonElement).click()
    await tick()
    expect(phases.slice(0, 2)).toEqual(['consent', 'recording'])
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await p
  })

  // KLA-620: the consent card is a standard modal — clicking the dim BACKDROP (outside the card) dismisses it
  // exactly like Cancel (resolves null, tears down). Clicking INSIDE the card must NOT dismiss. Once recording is
  // active the backdrop-dismiss is disarmed so a stray page click can't kill a live capture.
  it('KLA-620: pointerdown on the backdrop (outside the card) dismisses the consent panel like Cancel', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    const p = recordMe({ deps })
    const host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    const card = host.firstElementChild as HTMLElement
    // dialog a11y attributes present on the consent card
    expect(card.getAttribute('role')).toBe('dialog')
    expect(card.getAttribute('aria-modal')).toBe('true')
    // Clicking INSIDE the card does NOT dismiss.
    card.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick(1)
    expect(document.querySelector('[data-klavity-ui="recorder"]')).not.toBeNull()
    // Clicking the backdrop (host itself) DOES dismiss → promise resolves null, overlay removed.
    host.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    const result = await p
    expect(result).toBeNull()
    expect(document.querySelector('[data-klavity-ui="recorder"]')).toBeNull()
  })

  it('KLA-620: backdrop-dismiss is disarmed once recording is active (stray page click cannot kill capture)', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    const p = recordMe({ deps })
    const host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    ;(host.querySelector('#klr-start') as HTMLButtonElement).click()
    await tick()
    // Now in the recording bar phase — a pointerdown on the host must NOT dismiss.
    host.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await tick(1)
    expect(document.querySelector('[data-klavity-ui="recorder"]')).not.toBeNull()
    ;(host.querySelector('#klr-stop') as HTMLButtonElement).click()
    await p
  })
})

// KLA-602(b): live camera self-view bubble. It is OPT-IN (only mounts when the camera is genuinely part of the
// capture) and DENIAL-SAFE (no camera track → no bubble, no error).
describe('startCameraPreview (KLA-602b camera self-view bubble)', () => {
  it('returns a rounded, aria-labelled bubble with a muted live <video> when a camera track is present', () => {
    const stream = new FakeStream(1, 0) as any
    const bubble = startCameraPreview(stream)
    expect(bubble).not.toBeNull()
    expect(bubble!.getAttribute('aria-label')).toMatch(/camera/i)
    expect(bubble!.style.borderRadius).toBe('50%')      // circular
    const video = bubble!.querySelector('video') as HTMLVideoElement
    expect(video).not.toBeNull()
    expect(video.muted).toBe(true)                       // never blares audio through the local preview
    expect((video as any).srcObject).toBe(stream)        // wired to the LIVE local camera stream
  })

  it('returns null when there is no camera video track (screen-only / camera blocked) — denial-safe, no bubble', () => {
    expect(startCameraPreview(null)).toBeNull()
    expect(startCameraPreview(new FakeStream(0, 1) as any)).toBeNull() // audio-only (mic kept, no camera)
  })

  it('recordMe shows a camera bubble while recording when the camera is granted, and none when screen-only', async () => {
    const tick = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)) }
    // Camera granted (user stream has a video track) → bubble appears during the recording phase.
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const withCam = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    const p1 = recordMe({ deps: withCam })
    let host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    // #639: camera is OFF by default — explicitly tick the (now-unchecked) camera box to opt in.
    ;(host.querySelector('#klr-cam') as HTMLInputElement).checked = true
    ;(host.querySelector('#klr-start') as HTMLButtonElement).click()
    await tick()
    expect(host.querySelector('[data-klavity-ui="camera-preview"]')).not.toBeNull()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await p1

    // Camera blocked (getUserMedia rejects) → screen-only recording → NO bubble, no error.
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const noCam = makeDeps({}, { screen: new FakeStream(1, 0), userRejects: true })
    const p2 = recordMe({ deps: noCam })
    host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    ;(host.querySelector('#klr-start') as HTMLButtonElement).click()
    await tick()
    expect(host.querySelector('[data-klavity-ui="camera-preview"]')).toBeNull()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await p2
  })
})

// #639: the webcam camera is OFF by default (opt-in). The engine must NOT request a camera video track unless
// wantCamera:true is passed, and the consent panel's camera checkbox starts unchecked (unless defaultCamera).
describe('#639 camera OFF by default (opt-in)', () => {
  it('startRecording default: does NOT request a camera video track (screen-only + mic narration)', async () => {
    const deps = makeDeps()
    const ctrl = await startRecording({}, deps) // no wantCamera → default OFF
    const gum = deps.mediaDevices.getUserMedia as any
    expect(gum).toHaveBeenCalled()
    expect(gum.mock.calls[0][0].video).toBe(false) // camera constraint suppressed by default
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(500); ctrl.stop()
    const r = await ctrl.done
    expect(r.hadCamera).toBe(false) // no PiP self-view by default
  })

  it('startRecording wantCamera:true still composites the camera (explicit opt-in)', async () => {
    const deps = makeDeps()
    const ctrl = await startRecording({ wantCamera: true }, deps)
    expect((deps.mediaDevices.getUserMedia as any).mock.calls[0][0].video).not.toBe(false)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(500); ctrl.stop()
    const r = await ctrl.done
    expect(r.hadCamera).toBe(true)
  })

  it('KD-3151: asks for nothing until Start, then only the screen; the mic prompt needs its box ticked', async () => {
    for (const mic of [false, true]) {
      document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
      const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(0, 1) })
      const p = recordMe({ deps })
      const host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
      const box = host.querySelector('#klr-mic') as HTMLInputElement
      expect(box.checked).toBe(false)
      expect(deps.mediaDevices.getDisplayMedia).not.toHaveBeenCalled()
      box.checked = mic
      ;(host.querySelector('#klr-start') as HTMLButtonElement).click()
      await new Promise((r) => setTimeout(r, 5))
      expect(deps.mediaDevices.getDisplayMedia).toHaveBeenCalledTimes(1)
      const gum = deps.mediaDevices.getUserMedia as any
      expect(gum).toHaveBeenCalledTimes(mic ? 1 : 0)
      if (mic) expect(gum.mock.calls[0][0].video).toBe(false)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      await p
    }
  })

  it('consent panel: camera checkbox is UNCHECKED by default, CHECKED when opts.defaultCamera', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    const p = recordMe({ deps })
    let host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    expect((host.querySelector('#klr-cam') as HTMLInputElement).checked).toBe(false)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await p

    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const p2 = recordMe({ deps: makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) }), defaultCamera: true })
    host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    expect((host.querySelector('#klr-cam') as HTMLInputElement).checked).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await p2
  })
})

// #640: nudge the getDisplayMedia picker toward the WHOLE MONITOR so multi-page/tab flows are captured, and
// surface an inline "choose Entire Screen" tip in the consent panel before the picker opens.
describe('#640 prefer Entire Screen (tab-switch capture)', () => {
  it('getDisplayMedia is invoked with displaySurface:monitor + preferCurrentTab:false hints', async () => {
    const deps = makeDeps()
    const ctrl = await startRecording({}, deps)
    const gdm = deps.mediaDevices.getDisplayMedia as any
    const arg = gdm.mock.calls[0][0]
    expect(arg.video.displaySurface).toBe('monitor')
    expect(arg.preferCurrentTab).toBe(false)
    ctrl.stop(); await ctrl.done
  })

  it('consent panel shows the Entire Screen guidance tip', async () => {
    document.querySelectorAll('[data-klavity-ui="recorder"]').forEach((n) => n.remove())
    const deps = makeDeps({}, { screen: new FakeStream(1, 0), user: new FakeStream(1, 1) })
    const p = recordMe({ deps })
    const host = document.querySelector('[data-klavity-ui="recorder"]') as HTMLElement
    expect((host.textContent || '')).toContain('Entire Screen')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await p
  })
})

describe('WebM duration injection on recording stop', () => {
  it('injects duration into a valid WebM blob when stopped', async () => {
    let clock = 1000
    const deps = makeDeps({ now: () => clock })
    const ctrl = await startRecording({}, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]

    // Construct a minimal WebM chunk with EBML + unknown Segment + Info (no duration)
    const ebml = new Uint8Array([
      0x1a, 0x45, 0xdf, 0xa3, 0x97,
      0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81, 0x01,
      0x42, 0xf2, 0x81, 0x04, 0x42, 0xf3, 0x81, 0x08,
      0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d,
    ])
    const segHdr = new Uint8Array([0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff])
    const info = new Uint8Array([0x15, 0x49, 0xa9, 0x66, 0x87, 0x2a, 0xd7, 0xb1, 0x83, 0x0f, 0x42, 0x40])
    const total = new Uint8Array(ebml.length + segHdr.length + info.length)
    total.set(ebml, 0)
    total.set(segHdr, ebml.length)
    total.set(info, ebml.length + segHdr.length)

    rec.ondataavailable?.({ data: new Blob([total], { type: 'video/webm' }) })
    clock = 36000 // 35 seconds elapsed
    ctrl.stop()
    const r = await ctrl.done

    expect(r.durationMs).toBe(35000)
    const buf = new Uint8Array(await r.blob.arrayBuffer())
    // Should have Duration tag 0x44 0x89 0x88
    let foundDur = false
    for (let i = 0; i < buf.length - 10; i++) {
      if (buf[i] === 0x44 && buf[i + 1] === 0x89 && buf[i + 2] === 0x88) {
        const val = new DataView(buf.buffer, buf.byteOffset + i + 3, 8).getFloat64(0, false)
        expect(val).toBe(35000)
        foundDur = true
        break
      }
    }
    expect(foundDur).toBe(true)
  })
})

describe('screen sharing tab switching & mute/unmute stability', () => {
  it('screen-only walkthrough routes native screenTrack directly to MediaRecorder', async () => {
    const screen = new FakeStream(1, 0)
    const expectedTrack = screen.getVideoTracks()[0]
    const deps = makeDeps({}, { screen })
    const ctrl = await startRecording({ wantCamera: false, wantMic: false }, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]

    // In screen-only mode, MediaRecorder receives the native screenTrack directly.
    // This bypasses intermediate canvas & RAF loop, ensuring tab/app switching never freezes.
    expect(rec.stream.getTracks()).toContain(expectedTrack)

    rec.pushChunk(100)
    ctrl.stop()
    const r = await ctrl.done
    expect(r.screenOnly).toBe(true)
    expect(r.bytes).toBe(100)
  })

  it('handles track mute and unmute events during tab switching without interrupting recording', async () => {
    const screen = new FakeStream(1, 0)
    const screenTrack = screen.getVideoTracks()[0] as any
    const deps = makeDeps({}, { screen })
    const onState = vi.fn()
    const ctrl = await startRecording({ wantCamera: false, onState }, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]

    expect(ctrl.state()).toBe('recording')

    // Simulate tab switch: Chromium temporarily fires 'mute' on the video track
    screenTrack.emit('mute')
    expect(ctrl.state()).toBe('recording') // must NOT stop or pause
    expect(onState).not.toHaveBeenCalledWith('stopped')

    rec.pushChunk(500)

    // Simulate switching back to the active tab: Chromium fires 'unmute'
    screenTrack.emit('unmute')
    expect(ctrl.state()).toBe('recording') // still recording smoothly

    rec.pushChunk(500)
    ctrl.stop()
    const r = await ctrl.done

    expect(ctrl.state()).toBe('stopped')
    expect(r.bytes).toBe(1000)
  })

  it('camera PiP mode arms watchdog timer and remains active across mute and unmute', async () => {
    const screen = new FakeStream(1, 0)
    const screenTrack = screen.getVideoTracks()[0] as any
    const intervals: Array<{ cb: () => void; ms: number }> = []
    const deps = makeDeps({
      setInterval: (cb: () => void, ms: number) => {
        intervals.push({ cb, ms })
        return intervals.length as any
      },
    }, { screen })

    const ctrl = await startRecording({ wantCamera: true }, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]

    // Watchdog interval timer should be registered to handle background tabs where RAF is paused
    expect(intervals.length).toBeGreaterThanOrEqual(1)

    // Fire mute & unmute during PiP
    screenTrack.emit('mute')
    expect(ctrl.state()).toBe('recording')

    // Trigger watchdog tick
    for (const item of intervals) {
      try { item.cb() } catch { /* no-op */ }
    }

    screenTrack.emit('unmute')
    expect(ctrl.state()).toBe('recording')

    rec.pushChunk(800)
    ctrl.stop()
    const r = await ctrl.done
    expect(r.hadCamera).toBe(true)
    expect(r.bytes).toBe(800)
  })
})


describe('startRecording — recorder-window options (PX4)', () => {
  it('defaults are unchanged: Entire Screen pre-selected, no capture controller, no onChunk needed', async () => {
    const deps = makeDeps()
    const ctrl = await startRecording({}, deps)
    const c = (deps.mediaDevices.getDisplayMedia as any).mock.calls[0][0]
    expect(c.video.displaySurface).toBe('monitor')
    expect('controller' in c).toBe(false)
    ctrl.stop(); await ctrl.done
  })

  it('preferSurface + focusCapturedSurface pre-select the tab and request Conditional Focus', async () => {
    const setFocusBehavior = vi.fn()
    const prev = (globalThis as any).CaptureController
    ;(globalThis as any).CaptureController = class { setFocusBehavior = setFocusBehavior }
    try {
      const deps = makeDeps()
      const ctrl = await startRecording({ preferSurface: 'browser', focusCapturedSurface: true }, deps)
      const c = (deps.mediaDevices.getDisplayMedia as any).mock.calls[0][0]
      expect(c.video.displaySurface).toBe('browser')
      expect(c.controller).toBeDefined()
      expect(setFocusBehavior).toHaveBeenCalledWith('focus-captured-surface')
      ctrl.stop(); await ctrl.done
    } finally { (globalThis as any).CaptureController = prev }
  })

  it('focusCapturedSurface is a no-op where CaptureController does not exist', async () => {
    const prev = (globalThis as any).CaptureController
    delete (globalThis as any).CaptureController
    try {
      const deps = makeDeps()
      const ctrl = await startRecording({ focusCapturedSurface: true }, deps)
      expect('controller' in (deps.mediaDevices.getDisplayMedia as any).mock.calls[0][0]).toBe(false)
      ctrl.stop(); await ctrl.done
    } finally { if (prev) (globalThis as any).CaptureController = prev }
  })

  it('onChunk receives each piece in order', async () => {
    const deps = makeDeps()
    const got: number[] = []
    const ctrl = await startRecording({ onChunk: (b) => got.push(b.size) }, deps)
    const rec = FakeMediaRecorder._instances[FakeMediaRecorder._instances.length - 1]
    rec.pushChunk(10); rec.pushChunk(20)
    expect(got).toEqual([10, 20])
    ctrl.stop(); await ctrl.done
  })
})
