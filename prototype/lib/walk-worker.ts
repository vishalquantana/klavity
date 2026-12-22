// Entry point of the Node walk worker. The server (Bun) spawns this, bundled for Node, to run ONE replay walk, because
// Playwright cannot launch or attach to a browser under Bun on Windows (see lib/walk-node-bridge.ts).
//
// Protocol: stdin line 1 = JSON job {projectId, trailId, opts}; later stdin line "abort" cancels the walk.
// stdout: the walker may log freely; the result is one line  <WALK_RESULT_MARK><json WalkSummary>  (or WALK_ERROR_MARK).
import "./walk-worker-shims" // must evaluate first: installs the Bun stand-ins the rest of the import chain expects
import { createInterface } from "node:readline"
import { WALK_RESULT_MARK, WALK_ERROR_MARK, WALK_UPLOAD_MARK, WALK_UPLOAD_RESULT_MARK, platformSafeChromiumArgs } from "./walk-worker-protocol"

const rl = createInterface({ input: process.stdin })
const abort = new AbortController()
let started = false

// N-3: screenshot uploads are done by the server (see walk-worker-protocol.ts). Each request waits for its answer, bounded so a dead/wedged server can never hold the walk's teardown.
const UPLOAD_TIMEOUT_MS = 30_000
const RECORDING_UPLOAD_TIMEOUT_MS = 90_000   // a run recording (webm) is megabytes, not a screenshot
const pendingUploads = new Map<string, { resolve: (v: { key: string }) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>()
let uploadSeq = 0
function proxiedUpload(bytes: Uint8Array, contentType: string, what: string, timeoutMs: number, extra: Record<string, unknown> = {}): Promise<{ key: string }> {
  const id = `u${++uploadSeq}`
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pendingUploads.delete(id); reject(new Error(`${what} upload: no answer from the server`)) }, timeoutMs)
    pendingUploads.set(id, { resolve, reject, timer })
    process.stdout.write("\n" + WALK_UPLOAD_MARK + JSON.stringify({ id, contentType, b64: Buffer.from(bytes).toString("base64"), ...extra }) + "\n")
  })
}
function proxiedShotUploader(bytes: Uint8Array, contentType: string): Promise<{ key: string }> {
  return proxiedUpload(bytes, contentType, "screenshot", UPLOAD_TIMEOUT_MS)
}
// Run recording (webm/gif/png): same mechanism, tagged so the server uploads it with uploadRecordingObject (its own `recordings/` prefix).
function proxiedRecordingUploader(bytes: Uint8Array, contentType: string, ext: string): Promise<{ key: string }> {
  return proxiedUpload(bytes, contentType, "recording", RECORDING_UPLOAD_TIMEOUT_MS, { kind: "recording", ext })
}

// B-02: the server is the only thing that can read this walk's result. When its end of stdin closes (server stopped, crashed or was killed) nobody is waiting for it any more:
// abort the walk (it stops at the next step boundary, releases its browser and ends the row) and make sure the process cannot outlive that by more than a short grace period.
// Before this the worker kept running the whole walk unattended (observed on Linux; on Windows the OS killed it with the server).
const ORPHAN_GRACE_MS = Number(process.env.KLAV_WALK_ORPHAN_GRACE_MS) || 20_000
rl.on("close", () => {
  abort.abort()
  setTimeout(() => process.exit(2), ORPHAN_GRACE_MS).unref?.()
})

rl.on("line", async (line) => {
  const text = line.trim()
  if (text === "abort") { abort.abort(); return }
  if (text.startsWith(WALK_UPLOAD_RESULT_MARK)) {
    try {
      const r = JSON.parse(text.slice(WALK_UPLOAD_RESULT_MARK.length))
      const p = pendingUploads.get(r.id)
      if (p) { clearTimeout(p.timer); pendingUploads.delete(r.id); r.key ? p.resolve({ key: String(r.key) }) : p.reject(new Error(String(r.error || "screenshot upload failed"))) }
    } catch { /* unreadable answer: the request times out */ }
    return
  }
  if (started || !text.startsWith("{")) return
  started = true
  try {
    const job = JSON.parse(text)
    const { walkTrail } = await import("./trails-runner")
    const { configuredVisionResolver } = await import("./trails-vision")
    const { vision: wantVision, ...opts } = job.opts ?? {}
    const summary = await walkTrail(job.projectId, job.trailId, {
      ...opts,
      ...(opts.launchArgs ? { launchArgs: platformSafeChromiumArgs(opts.launchArgs) } : {}),
      ...(wantVision ? (() => { const v = configuredVisionResolver(); return v ? { vision: v } : {} })() : {}),
      ...(opts.stepShots ? { shotUploader: proxiedShotUploader } : {}),
      recordingUploader: proxiedRecordingUploader,
      signal: abort.signal,
    })
    process.stdout.write("\n" + WALK_RESULT_MARK + JSON.stringify(summary) + "\n", () => process.exit(0))
  } catch (e: any) {
    process.stdout.write("\n" + WALK_ERROR_MARK + String(e?.stack || e?.message || e).slice(0, 2000) + "\n", () => process.exit(1))
  }
})
