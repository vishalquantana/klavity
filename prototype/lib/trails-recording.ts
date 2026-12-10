// KLAVITYKLA-490 — AutoSim run RECORDING: persist the walk's CDP screencast as a compact,
// hosted artifact (webm full video + a small GIF teaser + a PNG thumbnail) keyed by run_id, and
// serve/play it on the Klavity report + attach the teaser to the connector comment on export.
//
// Capture reuses the SAME CDP screencast stream the live-watch feature already drives (no second
// heavy capture). Frames are throttled + capped so the artifact stays cheap on every AutoSim walk:
//   • min interval between kept frames  (KLAV_AUTOSIM_RECORD_FPS, default 4fps)
//   • hard frame-count cap              (KLAV_AUTOSIM_RECORD_MAX_FRAMES, default 600)
//   • downscale is inherited from the screencast's maxWidth/maxHeight (1024×768).
//
// Assembly (ffmpeg) and persistence (S3 + a walk_artifacts manifest row) are split behind injectable
// seams so the assembly + S3-persist paths are unit-testable WITHOUT a real ffmpeg binary or S3.
//
// DEFAULT-ON for AutoSim/Trail walks; opt-out with KLAV_AUTOSIM_RECORD=0. All I/O is best-effort:
// a capture/encode/upload failure logs a warning and NEVER changes a walk verdict.

import { spawn as nodeSpawn } from "node:child_process"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { db } from "./db"
import { uploadRecordingObject, s3Configured } from "./s3"
import { recordS3Storage } from "./cost-events"

// ── Config (env-tunable; conservative defaults) ─────────────────────────────────
function numEnv(v: string | undefined, dflt: number): number {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : dflt
}

/** Recording is DEFAULT-ON for AutoSim walks; KLAV_AUTOSIM_RECORD=0 opts out. */
export function recordingEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.KLAV_AUTOSIM_RECORD !== "0"
}

/**
 * Whether to actually CAPTURE + persist a recording for this walk: the feature must be enabled AND S3
 * must be configured (no point spending screencast/ffmpeg cost when there's nowhere to store it — this
 * also cleanly disables the overhead in tests/dev without object storage). The runner still honours an
 * explicit opts.record override on top of this.
 */
export function shouldRecordWalk(env: Record<string, string | undefined> = process.env): boolean {
  return recordingEnabled(env) && s3Configured()
}

const FFMPEG_BIN = () => process.env.KLAV_FFMPEG_PATH || "ffmpeg"
const CAPTURE_FPS = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_FPS, 4)          // frames/sec kept
const MAX_FRAMES = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_MAX_FRAMES, 600)  // hard cap (~2.5min @4fps)
const WEBM_CRF = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_CRF, 40)            // vp9 quality (higher=smaller)
const GIF_FPS = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_GIF_FPS, 5)
const GIF_WIDTH = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_GIF_WIDTH, 420)
const GIF_SECONDS = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_GIF_SECONDS, 6)  // teaser length window
const THUMB_WIDTH = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_THUMB_WIDTH, 480)
/** Attachment cap the teaser must fit under to ride along on the comment (Jira default 10MB; target ~2MB). */
export const GIF_TEASER_MAX_BYTES = () => numEnv(process.env.KLAV_AUTOSIM_RECORD_GIF_MAX_BYTES, 2 * 1024 * 1024)

// ── Types ───────────────────────────────────────────────────────────────────────
export type RecordingFrame = { bytes: Uint8Array; tMs: number }

export type RecordingArtifacts = {
  /** Full recording — VP9 webm (the PRIMARY hosted artifact behind the "Watch full recording" link). */
  webm: Uint8Array | null
  /** Short, downscaled, capped motion teaser — rides along on the connector comment when under cap. */
  gif: Uint8Array | null
  /** Static failure-moment/last-frame thumbnail (PNG) — the teaser fallback when the GIF is over cap. */
  png: Uint8Array | null
  /** Wall-clock duration of the captured window (ms). */
  durationMs: number
  frameCount: number
  /** Which full-recording format actually assembled: "webm" | "frames" (frames = encode infeasible). */
  format: "webm" | "frames"
}

export type RecordingManifest = {
  runId: string
  webmKey: string | null
  gifKey: string | null
  pngKey: string | null
  /** Content type of the primary (video) artifact. */
  contentType: string
  durationMs: number
  frameCount: number
  stepCount: number | null
  /** 1-based failed step number for the comment meta line ("failed at step 6"), or null. */
  failedStep: number | null
  format: "webm" | "frames"
  createdAt: number
}

// ── Frame recorder — throttled/capped accumulator fed by the screencast onFrame callback ─────────
export class RunRecorder {
  private frames: RecordingFrame[] = []
  private startMs: number | null = null
  private lastKeptMs = -Infinity
  private stopped = false
  private readonly minIntervalMs: number
  private readonly maxFrames: number

  constructor(opts?: { fps?: number; maxFrames?: number }) {
    const fps = opts?.fps ?? CAPTURE_FPS()
    this.minIntervalMs = Math.max(1, Math.floor(1000 / fps))
    this.maxFrames = opts?.maxFrames ?? MAX_FRAMES()
  }

  /** Feed a screencast frame (a `data:image/jpeg;base64,...` URL). Throttled + capped; never throws. */
  addFrame(dataUrl: string, now = Date.now()): void {
    if (this.stopped) return
    try {
      if (this.startMs == null) this.startMs = now
      if (now - this.lastKeptMs < this.minIntervalMs) return
      const bytes = decodeDataUrl(dataUrl)
      if (!bytes || bytes.byteLength === 0) return
      this.frames.push({ bytes, tMs: now - this.startMs })
      this.lastKeptMs = now
      if (this.frames.length >= this.maxFrames) this.stopped = true // stop accepting once capped
    } catch {
      /* best-effort: a decode blip never affects the walk */
    }
  }

  get frameCount(): number { return this.frames.length }

  /** Wall-clock span of the captured frames (ms). */
  get durationMs(): number {
    if (this.frames.length < 2) return 0
    return this.frames[this.frames.length - 1].tMs - this.frames[0].tMs
  }

  getFrames(): RecordingFrame[] { return this.frames }
}

/** Decode a `data:...;base64,<b64>` URL to bytes. Returns null when the shape is unexpected. */
export function decodeDataUrl(dataUrl: string): Uint8Array | null {
  const comma = dataUrl.indexOf(",")
  if (comma < 0) return null
  const b64 = dataUrl.slice(comma + 1)
  try {
    return new Uint8Array(Buffer.from(b64, "base64"))
  } catch {
    return null
  }
}

// ── ffmpeg seam ─────────────────────────────────────────────────────────────────
/** Run ffmpeg with args, piping `stdin` in and returning stdout bytes. Injectable for hermetic tests. */
export type FfmpegRunner = (args: string[], stdin: Uint8Array, opts?: { seekableOutput?: boolean }) => Promise<{ code: number; stdout: Uint8Array; stderr: string }>

/**
 * Default runner: spawn the ffmpeg binary via node:child_process. NOT Bun.spawn: this module also runs inside the Node walk worker
 * (lib/walk-worker.ts), where Bun APIs do not exist, and every encode there threw "Bun.spawn is not available" (no recording, silently).
 * node:child_process behaves the same under Bun and Node. A missing binary rejects (callers log "encode threw (continuing)").
 */
export const defaultFfmpeg: FfmpegRunner = async (args, stdin, opts) => {
  // seekableOutput: ffmpeg cannot rewind a pipe, so a webm written to pipe:1 has NO Duration and NO seek index; the player then "repairs" it by seeking past the end of a
  // stream with few keyframes and Chrome fails to decode. Write to a real temp file instead (ffmpeg finalises duration + cues there), then read it back.
  let tmpDir: string | null = null, outPath: string | null = null
  let argv = args
  if (opts?.seekableOutput && args[args.length - 1] === "pipe:1") {
    tmpDir = await mkdtemp(join(tmpdir(), "klav-rec-"))
    outPath = join(tmpDir, "out.webm")
    argv = [...args.slice(0, -1), "-y", outPath]
  }
  try {
    const res = await new Promise<{ code: number; stdout: Uint8Array; stderr: string }>((resolve, reject) => {
      const proc = nodeSpawn(FFMPEG_BIN(), argv, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true })
      const out: Buffer[] = []; let err = ""
      proc.stdout.on("data", (d: Buffer) => out.push(d))
      proc.stderr.on("data", (d: Buffer) => { err += d; if (err.length > 20_000) err = err.slice(-20_000) })
      proc.on("error", reject)
      proc.stdin.on("error", () => { /* ffmpeg closed its input early (bad stream): the exit code reports it */ })
      proc.on("close", (code) => resolve({ code: code ?? -1, stdout: new Uint8Array(Buffer.concat(out)), stderr: err }))
      proc.stdin.end(Buffer.from(stdin))
    })
    if (outPath && res.code === 0) res.stdout = new Uint8Array(await readFile(outPath))
    return res
  } finally {
    if (tmpDir) await rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

/** Concatenate JPEG frame bytes into one buffer for ffmpeg's image2pipe/mjpeg demuxer. */
function concatFrames(frames: RecordingFrame[]): Uint8Array {
  let total = 0
  for (const f of frames) total += f.bytes.byteLength
  const out = new Uint8Array(total)
  let off = 0
  for (const f of frames) { out.set(f.bytes, off); off += f.bytes.byteLength }
  return out
}

// ── Real-time timeline ───────────────────────────────────────────────────────────
// The CDP screencast delivers a frame only when the page repaints, so captured frames are sparse in time. Feeding them to ffmpeg at a fixed fps (the old behaviour) ignored
// every tMs and fast-forwarded the run: a 16 s run with 12 frames became a ~3 s clip. Instead, lay the frames on a uniform grid and hold each one until the next arrives, so
// the video lasts as long as the run (VP9 compresses the repeats to almost nothing). Bounded: a very long run lowers the fps instead of growing the encode without limit.
const TIMELINE_MAX_TICKS = 1200
const TIMELINE_TAIL_MS = 1000   // keep the last frame (usually the failure moment) on screen for a second after the run ends
export function resampleToTimeline(
  frames: RecordingFrame[], fps: number, maxTicks = TIMELINE_MAX_TICKS, tailMs = TIMELINE_TAIL_MS,
): { ticks: RecordingFrame[]; fps: number } {
  if (!frames.length) return { ticks: [], fps }
  const t0 = frames[0].tMs
  const span = Math.max(0, frames[frames.length - 1].tMs - t0)
  const effFps = Math.min(fps, (maxTicks - 1) / ((span + tailMs) / 1000))
  const interval = 1000 / effFps
  const n = Math.floor(span / interval) + 1 + (tailMs > 0 ? Math.max(1, Math.round((tailMs * effFps) / 1000)) : 0)
  const ticks: RecordingFrame[] = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const t = t0 + i * interval
    while (j + 1 < frames.length && frames[j + 1].tMs <= t) j++
    ticks.push(frames[j])
  }
  return { ticks, fps: effFps }
}

// ── Assembly ─────────────────────────────────────────────────────────────────────
/**
 * Assemble the recording artifacts from captured frames. All three encodes are best-effort and
 * independent: a webm failure falls the full recording back to `format:"frames"` (bytes null) so the
 * caller can still ship the frame set behind the hosted player; a gif/png failure just omits that
 * artifact. Never throws.
 */
export async function assembleRecording(
  frames: RecordingFrame[],
  durationMs: number,
  ffmpeg: FfmpegRunner = defaultFfmpeg,
): Promise<RecordingArtifacts> {
  const out: RecordingArtifacts = {
    webm: null, gif: null, png: null,
    durationMs, frameCount: frames.length, format: "frames",
  }
  if (!frames.length) return out
  // 1) Full recording — VP9 webm on a real-time timeline (each frame held until the next one; see resampleToTimeline).
  try {
    const tl = resampleToTimeline(frames, CAPTURE_FPS())
    const r = await ffmpeg([
      "-hide_banner", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", tl.fps.toFixed(4), "-i", "pipe:0",
      // JPEG screencast frames are FULL-range BT.601 YUV. Left as-is the VP9 is full-range ("pc") and untagged, which Chrome's decoder rejects partway through a real run
      // (PIPELINE_ERROR_DECODE; ffmpeg decodes it fine). Convert to limited (tv) BT.709 and tag it, which is what browsers expect from web video.
      "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
      "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(WEBM_CRF()),
      "-g", String(Math.max(2, Math.round(tl.fps * 2))), "-keyint_min", "2",   // a keyframe about every 2 s of video: any seek is cheap
      "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-an", "-f", "webm", "pipe:1",
    ], concatFrames(tl.ticks), { seekableOutput: true })
    if (r.code === 0 && r.stdout.byteLength > 0) { out.webm = r.stdout; out.format = "webm" }
    else console.warn("[trails-recording] webm encode failed (code", r.code + "):", r.stderr.slice(0, 300))
  } catch (e) {
    console.warn("[trails-recording] webm encode threw (continuing):", String(e))
  }

  // 2) GIF teaser — downscaled, capped fps, first GIF_SECONDS window (from the leading frames).
  try {
    const gifFps = GIF_FPS()
    // the first GIF_SECONDS of the run, in real time (same timeline as the video, no tail)
    const tl = resampleToTimeline(frames, CAPTURE_FPS(), TIMELINE_MAX_TICKS, 0)
    const teaserFrames = tl.ticks.slice(0, Math.max(2, Math.ceil(tl.fps * GIF_SECONDS())))
    const r = await ffmpeg([
      "-hide_banner", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", tl.fps.toFixed(4), "-i", "pipe:0",
      "-vf", `fps=${gifFps},scale=${GIF_WIDTH()}:-1:flags=lanczos`,
      "-loop", "0", "-f", "gif", "pipe:1",
    ], concatFrames(teaserFrames))
    if (r.code === 0 && r.stdout.byteLength > 0) out.gif = r.stdout
    else console.warn("[trails-recording] gif encode failed (code", r.code + "):", r.stderr.slice(0, 300))
  } catch (e) {
    console.warn("[trails-recording] gif encode threw (continuing):", String(e))
  }

  // 3) PNG thumbnail — the LAST frame (failure moment), downscaled. Teaser fallback when GIF is over cap.
  try {
    const last = frames[frames.length - 1]
    const r = await ffmpeg([
      "-hide_banner", "-loglevel", "error",
      "-f", "image2pipe", "-i", "pipe:0",
      "-frames:v", "1", "-vf", `scale=${THUMB_WIDTH()}:-1`,
      "-f", "image2", "-c:v", "png", "pipe:1",
    ], last.bytes)
    if (r.code === 0 && r.stdout.byteLength > 0) out.png = r.stdout
  } catch (e) {
    console.warn("[trails-recording] png thumbnail threw (continuing):", String(e))
  }

  return out
}

// ── Persistence ───────────────────────────────────────────────────────────────────
export type RecordingPersistDeps = {
  uploadObject: (bytes: Uint8Array, contentType: string, ext: string) => Promise<{ key: string }>
  saveManifest: (m: RecordingManifest) => Promise<void>
  recordStorage: (bytes: number) => void
}

const realPersistDeps: RecordingPersistDeps = {
  uploadObject: async (bytes, contentType, ext) => {
    const up = await uploadRecordingObject(bytes, contentType, ext)
    return { key: up.key }
  },
  saveManifest: saveRecordingManifest,
  recordStorage: (bytes) => { void recordS3Storage({ bytes, meta: { kind: "autosim_recording" } }) },
}

/**
 * Upload the assembled artifacts to S3 and persist a manifest row keyed by run_id. Uploads only the
 * artifacts that assembled (webm/gif/png may each be null). Best-effort: returns the manifest that was
 * saved, or null if there was nothing to persist / a save failed. Never throws.
 */
export async function persistRecording(
  ctx: { projectId: string; runId: string; stepCount: number | null; failedStep: number | null },
  artifacts: RecordingArtifacts,
  deps: RecordingPersistDeps = realPersistDeps,
): Promise<RecordingManifest | null> {
  try {
    if (!artifacts.webm && !artifacts.gif && !artifacts.png) return null
    let webmKey: string | null = null
    let gifKey: string | null = null
    let pngKey: string | null = null
    let stored = 0
    if (artifacts.webm) {
      webmKey = (await deps.uploadObject(artifacts.webm, "video/webm", "webm")).key
      stored += artifacts.webm.byteLength
    }
    if (artifacts.gif) {
      gifKey = (await deps.uploadObject(artifacts.gif, "image/gif", "gif")).key
      stored += artifacts.gif.byteLength
    }
    if (artifacts.png) {
      pngKey = (await deps.uploadObject(artifacts.png, "image/png", "png")).key
      stored += artifacts.png.byteLength
    }
    const manifest: RecordingManifest = {
      runId: ctx.runId,
      webmKey, gifKey, pngKey,
      contentType: "video/webm",
      durationMs: artifacts.durationMs,
      frameCount: artifacts.frameCount,
      stepCount: ctx.stepCount,
      failedStep: ctx.failedStep,
      format: artifacts.format,
      createdAt: Date.now(),
    }
    await deps.saveManifest({ ...manifest, projectId: ctx.projectId } as any)
    if (stored > 0) deps.recordStorage(stored)
    return manifest
  } catch (e) {
    console.warn("[trails-recording] persist failed (non-fatal):", String(e))
    return null
  }
}

/** Assemble + persist in one shot with real deps — the runner's entry point. Never throws. */
export async function captureAndPersistRecording(
  ctx: { projectId: string; runId: string; stepCount: number | null; failedStep: number | null },
  recorder: RunRecorder,
  uploader?: (bytes: Uint8Array, contentType: string, ext: string) => Promise<{ key: string }>,
): Promise<RecordingManifest | null> {
  let saved: RecordingManifest | null = null
  try {
    if (recorder.frameCount === 0) return null
    const artifacts = await assembleRecording(recorder.getFrames(), recorder.durationMs)
    saved = await persistRecording(ctx, artifacts, uploader ? { ...realPersistDeps, uploadObject: uploader } : realPersistDeps)
  } catch (e) {
    console.warn("[trails-recording] captureAndPersist failed (non-fatal):", String(e))
  }
  // Whatever happened, the "recording is on its way" marker must not outlive this call: saved -> gone, not saved -> "failed" (so the dashboard says so).
  if (recorder.frameCount > 0) await settleRecording(ctx.projectId, ctx.runId, saved != null)
  return saved
}

// ── "Recording is on its way" markers (walk_artifacts kind='recording_pending' / 'recording_failed') ──
// The video is assembled and uploaded AFTER the run is marked finished (VP9 encode + upload can take a minute or more). So the runner leaves a pending marker BEFORE it finishes the
// run: the dashboard then never sees a finished run with neither a recording nor any hint that one is coming. Saving the video clears the marker; a failure turns it into a failed
// marker. A pending marker older than RECORDING_PENDING_TTL_MS is read as failed (the process died mid-encode), never as "processing" forever.
export const RECORDING_PENDING_TTL_MS = 15 * 60_000

async function insertMarker(projectId: string, runId: string, kind: "recording_pending" | "recording_failed"): Promise<void> {
  await db!.execute({
    sql: `INSERT INTO walk_artifacts (id, project_id, trail_id, run_id, kind, artifact_gz, byte_size, created_at) VALUES (?,?,?,?,?,?,?,?)`,
    args: ["wa_" + crypto.randomUUID(), projectId, null, runId, kind, "", 0, Date.now()],
  })
}

/** Mark that a recording for this run is being produced. Best-effort, never throws. */
export async function markRecordingPending(projectId: string, runId: string): Promise<void> {
  try { await insertMarker(projectId, runId, "recording_pending") } catch (e) { console.warn("[trails-recording] pending marker skipped (non-fatal):", String(e)) }
}

/** Resolve the pending marker: ok -> removed; not ok -> replaced by a failed marker. Best-effort, never throws. */
export async function settleRecording(projectId: string, runId: string, ok: boolean): Promise<void> {
  try {
    await db!.execute({ sql: `DELETE FROM walk_artifacts WHERE project_id=? AND run_id=? AND kind='recording_pending'`, args: [projectId, runId] })
    if (!ok) await insertMarker(projectId, runId, "recording_failed")
  } catch (e) { console.warn("[trails-recording] settle skipped (non-fatal):", String(e)) }
}

// ── Manifest storage (walk_artifacts kind='recording'; the manifest JSON is stored, video lives in S3) ──
/** Persist the recording manifest (S3 keys + meta) as a walk_artifacts row keyed by run_id. */
export async function saveRecordingManifest(m: RecordingManifest & { projectId?: string }): Promise<void> {
  const projectId = (m as any).projectId as string
  const json = JSON.stringify(stripProjectId(m))
  const gz = Buffer.from(Bun.gzipSync(Buffer.from(json))).toString("base64")
  await db!.execute({
    sql: `INSERT INTO walk_artifacts (id, project_id, trail_id, run_id, kind, artifact_gz, byte_size, created_at)
          VALUES (?,?,?,?,?,?,?,?)`,
    args: [
      "wa_" + crypto.randomUUID(),
      projectId,
      null,
      m.runId,
      "recording",
      gz,
      json.length,
      Date.now(),
    ],
  })
}

function stripProjectId(m: RecordingManifest & { projectId?: string }): RecordingManifest {
  const { projectId: _drop, ...rest } = m as any
  return rest
}

/** Read back the latest recording manifest for a run, or null when none exists. */
export async function getRecordingManifest(projectId: string, runId: string): Promise<RecordingManifest | null> {
  const r = await db!.execute({
    sql: `SELECT artifact_gz FROM walk_artifacts WHERE project_id=? AND run_id=? AND kind='recording'
          ORDER BY created_at DESC LIMIT 1`,
    args: [projectId, runId],
  })
  if (!r.rows.length) return null
  try {
    const json = Buffer.from(Bun.gunzipSync(Buffer.from(String((r.rows[0] as any).artifact_gz), "base64"))).toString("utf8")
    return JSON.parse(json) as RecordingManifest
  } catch (e) {
    console.warn("[trails-recording] manifest decode failed:", String(e))
    return null
  }
}
