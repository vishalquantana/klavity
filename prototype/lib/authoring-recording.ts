// KD-3264: video recording for an AUTHORING run (new test case / re-record). The authoring drive already has a browser page;
// this attaches Chrome's screencast to that same page (no second browser, no replay) and, only when the authoring run
// crystallizes (or, KD-3222, stalls with a partial draft), saves the frames against the run the authoring pass created - using the same lifecycle the replay engine
// uses (markRecordingPending -> captureAndPersistRecording, lib/trails-runner.ts).
//
// Rules this module enforces:
//   - recording disabled (shouldRecordWalk() false, or enabled=false)  -> nothing starts, nothing is saved
//   - stop() is idempotent: the screencast is stopped exactly once, on every exit path
//   - save() runs at most once, only with frames, and never throws: a persistence failure must not fail authoring
//   - a failed authoring run with no trail is never saved (its caller simply never calls save()); a stalled run that left a partial draft IS (KD-3222)

import { RunRecorder, shouldRecordWalk, captureAndPersistRecording, markRecordingPending } from "./trails-recording"
import { startCdpScreencast } from "./trails-browser-page"

/** The part of RunRecorder this module uses (lets tests inject a fake). */
export interface RecorderLike {
  addFrame(dataUrl: string, now?: number): void
  readonly frameCount: number
}

export interface AuthoringRecordingContext {
  projectId: string
  runId: string
  stepCount: number | null
  failedStep: number | null
}

/** Injectable seams. Production leaves them unset and gets the real screencast, recorder and persistence. */
export interface AuthoringRecordingSeams {
  /** Default: shouldRecordWalk() (recording on by default, and S3 configured). */
  enabled?: boolean
  newRecorder?: () => RecorderLike
  startScreencast?: (page: unknown, onFrame: (dataUrl: string) => void) => Promise<() => Promise<void>>
  markPending?: (projectId: string, runId: string) => Promise<void>
  persist?: (ctx: AuthoringRecordingContext, recorder: RecorderLike) => Promise<unknown>
  warn?: (message: string, error: unknown) => void
}

export interface AuthoringRecording {
  /** Attaches the screencast to the authoring page. Does nothing when disabled, already started, or already stopped. */
  start(page: unknown): Promise<void>
  /** KD-3336: the page was reopened after its tab/browser closed: keep recording the new page into the same video. Never throws. */
  reattach(page: unknown): Promise<void>
  /** KD-3099: the user paused / continued the run. Paused time is left out, so the video goes straight on instead of freezing. */
  setPaused(paused: boolean): void
  /** Stops the screencast. Idempotent: the screencast is stopped exactly once however many times this is called. */
  stop(): Promise<void>
  /** Saves the captured frames against `ctx.runId`. Only for a crystallized run or a stalled run's partial draft (KD-3222). Returns false when nothing was saved. Never throws. */
  save(ctx: AuthoringRecordingContext): Promise<boolean>
}

export function createAuthoringRecording(seams: AuthoringRecordingSeams = {}): AuthoringRecording {
  const enabled = seams.enabled ?? shouldRecordWalk()
  const warn = seams.warn ?? ((message: string, error: unknown) => console.warn(`[authoring-recording] ${message}:`, String(error)))
  let recorder: RecorderLike | null = null
  let stopScreencast: (() => Promise<void>) | null = null
  let started = false
  let stopped = false
  let saved = false
  let pausedAt: number | null = null
  let skippedMs = 0
  let heldFrame: string | null = null   // newest picture that arrived while paused: shown on Continue (a still page sends no new one)
  const feed = (rec: RecorderLike, dataUrl: string) => { if (pausedAt == null) rec.addFrame(dataUrl, Date.now() - skippedMs); else heldFrame = dataUrl }
  // The authoring page is the app's BrowserPage wrapper, which knows its own underlying page (Playwright or Steel/Puppeteer).
  const attach = seams.startScreencast ?? ((p: unknown, onFrame: (dataUrl: string) => void) => {
    const wrapped = p as { startScreencast?: (cb: (dataUrl: string) => void) => Promise<() => Promise<void>> }
    if (typeof wrapped.startScreencast === "function") return wrapped.startScreencast(onFrame)
    return startCdpScreencast(p as Parameters<typeof startCdpScreencast>[0], (frame) => onFrame(frame.dataUrl))
  })

  return {
    async start(page: unknown): Promise<void> {
      if (!enabled || started || stopped) return
      started = true
      const next = seams.newRecorder ? seams.newRecorder() : new RunRecorder()
      try {
        stopScreencast = await attach(page, (dataUrl) => feed(next, dataUrl))
        recorder = next
      } catch (e) {
        // Recording is best-effort: authoring carries on without a video.
        warn("recording not started (authoring continues)", e)
      }
    },

    async reattach(page: unknown): Promise<void> {
      const rec = recorder
      if (!rec || stopped) return
      stopScreencast = null // the old screencast ended with its page
      try {
        const stop = await attach(page, (dataUrl) => feed(rec, dataUrl))
        if (stopped) await stop(); else stopScreencast = stop
      } catch (e) { warn("recording not continued on the reopened page (authoring continues)", e) }
    },

    setPaused(paused: boolean): void {
      if (paused) pausedAt ??= Date.now()
      else if (pausedAt != null) { 
        skippedMs += Date.now() - pausedAt; pausedAt = null
        if (heldFrame && recorder && !stopped) feed(recorder, heldFrame)
        heldFrame = null
      }
    },

    async stop(): Promise<void> {
      if (stopped) return
      stopped = true
      const stop = stopScreencast
      stopScreencast = null
      if (!stop) return
      try { await stop() } catch (e) { warn("screencast stop failed (ignored)", e) }
    },

    async save(ctx: AuthoringRecordingContext): Promise<boolean> {
      if (!recorder || saved || recorder.frameCount === 0) return false
      saved = true
      try {
        await (seams.markPending ?? markRecordingPending)(ctx.projectId, ctx.runId)
        await (seams.persist ?? ((c, r) => captureAndPersistRecording(c, r as RunRecorder)))(ctx, recorder)
        return true
      } catch (e) {
        warn("recording not saved (authoring result is unchanged)", e)
        return false
      }
    },
  }
}
