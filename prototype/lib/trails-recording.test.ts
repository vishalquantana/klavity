// KLAVITYKLA-490 — hermetic unit tests for the AutoSim run-recording pipeline.
//
// Covers: RunRecorder throttle/cap, assembleRecording with an INJECTED ffmpeg (no real binary),
// the webm-encode-fails → format:"frames" fallback, persistRecording with a FAKE uploader
// (no S3) asserting per-artifact upload + manifest keys + cost ledger, and the "nothing to
// persist" no-op. Comment formatting + the export-gate live in comment-sync/findings-gate tests.

import { test, expect } from "bun:test"
import {
  RunRecorder,
  decodeDataUrl,
  assembleRecording,
  persistRecording,
  recordingEnabled,
  type FfmpegRunner,
  type RecordingArtifacts,
  type RecordingManifest,
} from "./trails-recording"

function jpegDataUrl(marker: string): string {
  return "data:image/jpeg;base64," + Buffer.from("JPEG-" + marker).toString("base64")
}

// ── RunRecorder ─────────────────────────────────────────────────────────────────
test("RunRecorder throttles frames to the min interval (default 4fps → 250ms)", () => {
  const rec = new RunRecorder({ fps: 4, maxFrames: 100 })
  rec.addFrame(jpegDataUrl("a"), 1000)     // kept (first)
  rec.addFrame(jpegDataUrl("b"), 1100)     // dropped (<250ms)
  rec.addFrame(jpegDataUrl("c"), 1300)     // kept (>=250ms)
  rec.addFrame(jpegDataUrl("d"), 1400)     // dropped
  rec.addFrame(jpegDataUrl("e"), 1600)     // kept
  expect(rec.frameCount).toBe(3)
  // durationMs = span between first and last KEPT frame (relative timestamps)
  expect(rec.durationMs).toBe(600)
})

test("RunRecorder enforces the hard frame cap and then stops accepting", () => {
  const rec = new RunRecorder({ fps: 1000, maxFrames: 3 }) // fps high → no throttle
  for (let i = 0; i < 10; i++) rec.addFrame(jpegDataUrl("f" + i), 1000 + i)
  expect(rec.frameCount).toBe(3)
})

test("RunRecorder ignores malformed / empty frames without throwing", () => {
  const rec = new RunRecorder({ fps: 1000, maxFrames: 100 })
  rec.addFrame("not-a-data-url", 1000)
  rec.addFrame("data:image/jpeg;base64,", 1001) // empty payload
  expect(rec.frameCount).toBe(0)
})

test("decodeDataUrl returns bytes for a valid data URL and null otherwise", () => {
  expect(decodeDataUrl(jpegDataUrl("z"))!.byteLength).toBeGreaterThan(0)
  expect(decodeDataUrl("garbage")).toBeNull()
})

test("recordingEnabled: default-on, opt-out via KLAV_AUTOSIM_RECORD=0", () => {
  expect(recordingEnabled({})).toBe(true)
  expect(recordingEnabled({ KLAV_AUTOSIM_RECORD: "1" })).toBe(true)
  expect(recordingEnabled({ KLAV_AUTOSIM_RECORD: "0" })).toBe(false)
})

// ── assembleRecording (injected ffmpeg) ──────────────────────────────────────────
function fakeFfmpeg(overrides?: { webmCode?: number }): { run: FfmpegRunner; calls: string[][] } {
  const calls: string[][] = []
  const run: FfmpegRunner = async (args) => {
    calls.push(args)
    const joined = args.join(" ")
    if (joined.includes("webm")) {
      return { code: overrides?.webmCode ?? 0, stdout: new Uint8Array([1, 2, 3, 4]), stderr: "" }
    }
    if (joined.includes("gif")) return { code: 0, stdout: new Uint8Array([5, 6, 7]), stderr: "" }
    if (joined.includes("png")) return { code: 0, stdout: new Uint8Array([8, 9]), stderr: "" }
    return { code: 1, stdout: new Uint8Array(), stderr: "unexpected" }
  }
  return { run, calls }
}

function frames(n: number) {
  return Array.from({ length: n }, (_, i) => ({ bytes: new Uint8Array([i]), tMs: i * 250 }))
}

test("assembleRecording produces webm + gif + png from frames (format=webm)", async () => {
  const ff = fakeFfmpeg()
  const out = await assembleRecording(frames(8), 1750, ff.run)
  expect(out.format).toBe("webm")
  expect(out.webm).toEqual(new Uint8Array([1, 2, 3, 4]))
  expect(out.gif).toEqual(new Uint8Array([5, 6, 7]))
  expect(out.png).toEqual(new Uint8Array([8, 9]))
  expect(out.frameCount).toBe(8)
  expect(out.durationMs).toBe(1750)
  // three encodes attempted
  expect(ff.calls.length).toBe(3)
})

test("assembleRecording falls back to format=frames when webm encode fails (gif/png still attempted)", async () => {
  const ff = fakeFfmpeg({ webmCode: 1 })
  const out = await assembleRecording(frames(6), 1250, ff.run)
  expect(out.format).toBe("frames")
  expect(out.webm).toBeNull()
  // gif + png are independent best-effort and still produced
  expect(out.gif).toEqual(new Uint8Array([5, 6, 7]))
  expect(out.png).toEqual(new Uint8Array([8, 9]))
})

test("assembleRecording with no frames returns an empty frames-format artifact (no ffmpeg calls)", async () => {
  const ff = fakeFfmpeg()
  const out = await assembleRecording([], 0, ff.run)
  expect(out.webm).toBeNull()
  expect(out.gif).toBeNull()
  expect(out.png).toBeNull()
  expect(ff.calls.length).toBe(0)
})

// ── persistRecording (fake uploader + fake manifest save) ─────────────────────────
function fakePersistDeps() {
  const uploads: Array<{ contentType: string; ext: string; bytes: number }> = []
  const saved: RecordingManifest[] = []
  const storage: number[] = []
  return {
    uploads, saved, storage,
    deps: {
      uploadObject: async (bytes: Uint8Array, contentType: string, ext: string) => {
        uploads.push({ contentType, ext, bytes: bytes.byteLength })
        return { key: `key/${ext}` }
      },
      saveManifest: async (m: RecordingManifest) => { saved.push(m) },
      recordStorage: (bytes: number) => { storage.push(bytes) },
    },
  }
}

test("persistRecording uploads each artifact, saves a manifest with keys + meta, ledgers storage", async () => {
  const f = fakePersistDeps()
  const artifacts: RecordingArtifacts = {
    webm: new Uint8Array([1, 2, 3, 4]),
    gif: new Uint8Array([5, 6, 7]),
    png: new Uint8Array([8, 9]),
    durationMs: 24000, frameCount: 96, format: "webm",
  }
  const m = await persistRecording(
    { projectId: "proj_1", runId: "run_a1f9", stepCount: 7, failedStep: 6 },
    artifacts,
    f.deps,
  )
  expect(m).not.toBeNull()
  expect(f.uploads.map((u) => u.ext).sort()).toEqual(["gif", "png", "webm"])
  expect(m!.webmKey).toBe("key/webm")
  expect(m!.gifKey).toBe("key/gif")
  expect(m!.pngKey).toBe("key/png")
  expect(m!.durationMs).toBe(24000)
  expect(m!.stepCount).toBe(7)
  expect(m!.failedStep).toBe(6)
  expect(m!.contentType).toBe("video/webm")
  expect(f.saved).toHaveLength(1)
  // total bytes = 4 + 3 + 2 ledgered once
  expect(f.storage).toEqual([9])
})

test("persistRecording persists webm-only when gif/png absent", async () => {
  const f = fakePersistDeps()
  const m = await persistRecording(
    { projectId: "p", runId: "r", stepCount: 3, failedStep: null },
    { webm: new Uint8Array([1, 2]), gif: null, png: null, durationMs: 5000, frameCount: 20, format: "webm" },
    f.deps,
  )
  expect(m!.webmKey).toBe("key/webm")
  expect(m!.gifKey).toBeNull()
  expect(m!.pngKey).toBeNull()
  expect(f.uploads).toHaveLength(1)
})

test("persistRecording is a no-op when there are no artifacts", async () => {
  const f = fakePersistDeps()
  const m = await persistRecording(
    { projectId: "p", runId: "r", stepCount: null, failedStep: null },
    { webm: null, gif: null, png: null, durationMs: 0, frameCount: 0, format: "frames" },
    f.deps,
  )
  expect(m).toBeNull()
  expect(f.uploads).toHaveLength(0)
  expect(f.saved).toHaveLength(0)
})

// ── real-time timeline ────────────────────────────────────────────────────────────
// The screencast only delivers a frame when the page repaints, so frames are SPARSE in time. The encoder used to play them at a fixed 4 fps (ignoring tMs): a 12 s run with
// 3 frames became a ~1 s clip. The video must last as long as the run: each frame is held until the next one arrives.
test("[REGRESSION replay-video] the webm timeline is real time: a frame is held until the next one, so a sparse capture plays as long as the run (not a fast-forward)", async () => {
  const seen: Uint8Array[] = []
  const run: FfmpegRunner = async (args, stdin) => { if (args.includes("libvpx-vp9")) seen.push(stdin); return { code: 0, stdout: new Uint8Array([1]), stderr: "" } }
  const A = new Uint8Array([1, 1, 1]), B = new Uint8Array([2, 2, 2]), C = new Uint8Array([3, 3, 3])
  // 3 frames over 12 s: A at 0, B at 5 s, C at 12 s. At 4 fps (250 ms ticks): 0..12000 ms = 49 ticks, plus a 1 s hold on the last frame = 4 more.
  await assembleRecording([{ bytes: A, tMs: 0 }, { bytes: B, tMs: 5000 }, { bytes: C, tMs: 12000 }], 12000, run)
  expect(seen).toHaveLength(1)
  const frameIds = Array.from(seen[0]).filter((_, i) => i % 3 === 0)             // each frame is 3 identical bytes
  expect(frameIds.length).toBe(53)                                              // was 3 (a 0.75 s clip)
  expect(frameIds.slice(0, 20).every((v) => v === 1)).toBe(true)                // A holds from 0 until B arrives at 5000 ms (ticks 0..19)
  expect(frameIds.slice(20, 48).every((v) => v === 2)).toBe(true)               // B holds until C at 12000 ms (ticks 20..47)
  expect(frameIds.slice(48).every((v) => v === 3)).toBe(true)                   // C holds to the end, plus the 1 s tail
})

test("[REGRESSION replay-video] a very long run is bounded: the timeline never exceeds the tick cap (lower fps instead of an unbounded encode)", async () => {
  let n = 0
  const run: FfmpegRunner = async (args, stdin) => { if (args.includes("libvpx-vp9")) n = stdin.byteLength; return { code: 0, stdout: new Uint8Array([1]), stderr: "" } }
  await assembleRecording([{ bytes: new Uint8Array([9]), tMs: 0 }, { bytes: new Uint8Array([9]), tMs: 3_600_000 }], 3_600_000, run)   // a 1 hour run, 1-byte frames
  expect(n).toBeGreaterThan(0)
  expect(n).toBeLessThanOrEqual(1300)                                           // <= ~1200 ticks + tail, not 14,400
})

// ── seekable container ────────────────────────────────────────────────────────────
// A webm written to a PIPE has no Duration and no seek index (ffmpeg cannot rewind a pipe). The report page then runs its "unknown duration" repair, which seeks past the
// end of a stream with few keyframes, and Chrome fails with PIPELINE_ERROR_DECODE ("This recording couldn't play here"). The video must be written to a seekable output.
test("[REGRESSION replay-video] only the webm is encoded to a SEEKABLE output (duration + seek index), and with regular keyframes", async () => {
  const calls: Array<{ args: string[]; opts: any }> = []
  const run: FfmpegRunner = async (args, _stdin, opts) => { calls.push({ args, opts }); return { code: 0, stdout: new Uint8Array([1]), stderr: "" } }
  await assembleRecording([{ bytes: new Uint8Array([1]), tMs: 0 }, { bytes: new Uint8Array([2]), tMs: 4000 }], 4000, run)
  const webm = calls.find((c) => c.args.includes("libvpx-vp9"))!
  expect(webm.opts?.seekableOutput).toBe(true)
  const g = webm.args[webm.args.indexOf("-g") + 1]
  expect(Number(g)).toBeGreaterThan(0)                                          // a keyframe at least every few seconds, so any seek is cheap
  expect(Number(g)).toBeLessThanOrEqual(16)
  for (const c of calls.filter((c) => c !== webm)) expect(c.opts?.seekableOutput).toBeFalsy()   // gif / png stay on the pipe
})

// ── Chrome-safe colour ───────────────────────────────────────────────────────────
// Screencast frames are JPEGs, i.e. FULL-range YUV. VP9 written as full-range ("pc") with no colour tags is a stream Chrome's decoder rejects mid-playback
// (PIPELINE_ERROR_DECODE at a large keyframe, ~8 s into a real run) even though ffmpeg decodes it fine. The encode must convert to limited ("tv") range and tag it BT.709.
test("[REGRESSION replay-video] the webm is converted to limited (tv) range and tagged bt709 so Chrome can decode it", async () => {
  let args: string[] = []
  const run: FfmpegRunner = async (a) => { if (a.includes("libvpx-vp9")) args = a; return { code: 0, stdout: new Uint8Array([1]), stderr: "" } }
  await assembleRecording([{ bytes: new Uint8Array([1]), tMs: 0 }, { bytes: new Uint8Array([2]), tMs: 4000 }], 4000, run)
  const vf = args[args.indexOf("-vf") + 1]
  expect(vf).toMatch(/out_range=tv/)                                           // pixel data is actually converted, not just relabelled
  expect(args[args.indexOf("-color_range") + 1]).toBe("tv")
  expect(args[args.indexOf("-colorspace") + 1]).toBe("bt709")
  expect(args[args.indexOf("-color_primaries") + 1]).toBe("bt709")
  expect(args[args.indexOf("-color_trc") + 1]).toBe("bt709")
})
