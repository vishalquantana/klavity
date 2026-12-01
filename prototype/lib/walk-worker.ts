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
const pendingUploads = new Map<string, { resolve: (v: { key: string }) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>()
let uploadSeq = 0
function proxiedShotUploader(bytes: Uint8Array, contentType: string): Promise<{ key: string }> {
  const id = `u${++uploadSeq}`
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pendingUploads.delete(id); reject(new Error("screenshot upload: no answer from the server")) }, UPLOAD_TIMEOUT_MS)
    pendingUploads.set(id, { resolve, reject, timer })
    process.stdout.write("\n" + WALK_UPLOAD_MARK + JSON.stringify({ id, contentType, b64: Buffer.from(bytes).toString("base64") }) + "\n")
  })
}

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
      signal: abort.signal,
    })
    process.stdout.write("\n" + WALK_RESULT_MARK + JSON.stringify(summary) + "\n", () => process.exit(0))
  } catch (e: any) {
    process.stdout.write("\n" + WALK_ERROR_MARK + String(e?.stack || e?.message || e).slice(0, 2000) + "\n", () => process.exit(1))
  }
})
