// Session-replay VIDEO (KLAVITYKLA-490) through the Node walk worker. REAL worker + real Chromium + the replay-baseline fixture + real ffmpeg.
// Cause being pinned: the worker's S3 client is a stub that throws (lib/walk-node-bridge.ts), so the run recording was assembled and then silently dropped
// ("persist skipped (non-fatal)") on every Windows/Bun walk: no webm, no manifest row, no Replay for the run. Same class as N-3 (screenshots): the worker must hand the
// bytes to the SERVER, which uploads them with its own S3 client. Requires ffmpeg on PATH (or KLAV_FFMPEG_PATH).
// Run: bun test ./lib/trails-worker-recording.e2e.test.ts   (skipped in the full suite)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { spawnSync } from "node:child_process"
import { writeFileSync, unlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const file = join(tmpdir(), `klav-worker-recording-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
const { pickWalkTrail, inProcessWalkBlocked } = await import("./test-walk")   // FIRST: blanks the S3 env (hermetic)
const { reconnectDb, applySchema, migrateV2 } = await import("./db")
const { crystallize } = await import("./trails-crystallize")
const T = await import("./trails")
const { getRecordingManifest } = await import("./trails-recording")
const walkTrail = await pickWalkTrail()

const RUN = process.env.KLAV_E2E === "1" || Bun.argv.some((a) => a.includes("trails-worker-recording.e2e.test.ts"))
const workerPath = await inProcessWalkBlocked()   // the worker is the walk path only on Bun+Windows (or AUTOSIM_NODE_WALK=1)
const test = (RUN && workerPath ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped: ${RUN ? "walk runs in-process here, not in the Node worker" : "skipped in full suite"})`, ...rest)) as typeof bunTest)

const PORT = 18784
const ROOT = `http://127.0.0.1:${PORT}/`
let db: any
let fixture: ReturnType<typeof Bun.spawn> | null = null
beforeAll(async () => {
  db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db)
  if (!RUN) return
  fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-replay-baseline.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
  for (let i = 0; i < 40; i++) { try { if ((await fetch(ROOT + "state.json")).ok) return } catch {} await Bun.sleep(150) }
  throw new Error("fixture did not start")
}, 30_000)
afterAll(() => { try { fixture?.kill() } catch {} })

// same step shape as lib/trails-replay-baseline.e2e.test.ts (a proven-green trail)
const tgt = (role: string, name: string, sel: string) => ({ role, accessibleName: name, text: name, resolvedSelector: sel })
const nav = (path: string) => ({ action: "navigate", actionValue: ROOT + path, url: ROOT + path, domHash: "n" })
const assertOk = (path: string, sel: string, value: string) =>
  ({ action: "assert", url: ROOT + path, domHash: "a", checkpoint: { kind: "textEquals", value, description: `${sel} textEquals ${value}` }, target: tgt("status", value, sel) })

let n = 0
async function mk(steps: any[]) {
  const projectId = `proj_rec_${++n}`
  const { trailId } = await crystallize(projectId, { name: "rec", baseUrl: ROOT, authorKind: "llm", steps })
  await T.setTrailStatus(projectId, trailId, "active")
  return { projectId, trailId }
}
// a walk long enough, and with enough on-screen change, for the screencast to deliver frames
const click = (path: string, sel: string, name: string) => ({ action: "click", url: ROOT + path, domHash: "c", target: tgt("link", name, sel) })
const steps = () => [nav(""), click("", "#to-next", "Next page"), assertOk("next", "#ok", "arrived"), nav("slow?ms=2000"), assertOk("slow", "#ok", "slow-arrived")]

// what the dashboard sees for this project's newest run: its status, and which recording markers exist
async function runState(projectId: string) {
  const run: any = (await db.execute({ sql: "SELECT id,status FROM trail_runs WHERE project_id=? ORDER BY started_at DESC LIMIT 1", args: [projectId] })).rows[0]
  const kinds = (await db.execute({ sql: "SELECT kind FROM walk_artifacts WHERE project_id=? AND run_id=? AND kind LIKE 'recording%'", args: [projectId, run.id] })).rows.map((x: any) => String(x.kind))
  return { status: String(run.status), kinds }
}

test("[REGRESSION replay-video] a walk through the Node worker saves its run recording: the SERVER uploads real webm bytes and a recording manifest row exists for the run", async () => {
  const p = await mk(steps())
  const up: Array<{ ct: string; ext: string; n: number; head: number[] }> = []
  let webmBytes: Uint8Array | null = null
  let during: { status: string; kinds: string[] } | null = null
  const recordingUploader = async (bytes: Uint8Array, ct: string, ext: string) => { if (!during) during = await runState(p.projectId); if (ext === "webm") webmBytes = new Uint8Array(bytes); up.push({ ct, ext, n: bytes.length, head: Array.from(bytes.slice(0, 4)) }); return { key: `fake/rec-${up.length}.${ext}` } }
  const r: any = await walkTrail(p.projectId, p.trailId, { fixtureUrl: ROOT, deadlineMs: 120_000, record: true, recordingUploader } as any)
  expect(r.verdict).toBe("green")
  // [REGRESSION replay-processing] while the video is being uploaded the run is ALREADY finished, and the "recording is coming" marker is ALREADY there (never a gap where
  // the run looks done with no recording and nothing to say one is on its way); once saved the marker is gone.
  expect(during).not.toBeNull()
  expect(during!.status).not.toBe("running")
  expect(during!.kinds).toContain("recording_pending")
  expect((await runState(p.projectId)).kinds.sort()).toEqual(["recording"])
  const webm = up.find((u) => u.ext === "webm")
  expect(webm).toBeDefined()                                                       // before the fix: nothing was uploaded at all
  expect(webm!.ct).toBe("video/webm"); expect(webm!.n).toBeGreaterThan(500)
  expect(webm!.head).toEqual([0x1a, 0x45, 0xdf, 0xa3])                             // EBML header: the real video bytes crossed the process boundary intact
  const m = await getRecordingManifest(p.projectId, r.runId)
  expect(m).not.toBeNull()                                                         // before the fix: null, so the dashboard had no recording for the run
  expect(String(m!.webmKey)).toMatch(/^fake\/rec-\d+\.webm$/)
  expect(m!.frameCount).toBeGreaterThan(0)
  // The video lasts as long as the run: decode the real file and count its frames. At 4 fps over the captured span there are span/250 ms ticks (+ a 1 s tail) even though the
  // screencast delivered only a handful of frames (before: frames were played back-to-back, so a 6 s run was a ~1 s clip).
  const dec = spawnSync(process.env.KLAV_FFMPEG_PATH || "ffmpeg", ["-hide_banner", "-i", "pipe:0", "-f", "null", "-"], { input: Buffer.from(webmBytes!), encoding: "utf8", maxBuffer: 1 << 26 })
  const decoded = Number([...String(dec.stderr).matchAll(/frame=\s*(\d+)/g)].pop()?.[1] ?? 0)
  const expected = Math.floor(m!.durationMs / 250) + 1 + 4
  console.log(`[recording] span ${m!.durationMs} ms, captured frames ${m!.frameCount}, decoded video frames ${decoded}, expected ~${expected}`)
  // The screencast only delivers a frame when the page repaints, so whether the slow page's final repaint lands before the walk ends varies (span ~1.2 s or ~3.3 s across runs). The
  // timeline contract is pinned by the decoded-frame assertions below; this only guards against a degenerate single-instant capture.
  expect(m!.durationMs).toBeGreaterThan(1000)
  expect(Math.abs(decoded - expected)).toBeLessThanOrEqual(2)
  expect(decoded).toBeGreaterThan(m!.frameCount * 2)                                // real time, not one video frame per captured frame
  // The container itself carries its duration (a webm written to a pipe has none, so the report player "repairs" it by seeking past the end and Chrome fails to decode).
  const f = join(tmpdir(), `klav-rec-check-${Date.now()}.webm`); writeFileSync(f, webmBytes!)
  try {
    const probe = spawnSync(process.env.KLAV_FFMPEG_PATH || "ffmpeg", ["-hide_banner", "-i", f], { encoding: "utf8" })
    const dur = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(String(probe.stderr))
    expect(dur).not.toBeNull()                                                       // before: "Duration: N/A"
    const secs = Number(dur![1]) * 3600 + Number(dur![2]) * 60 + Number(dur![3])
    expect(Math.abs(secs - expected / 4)).toBeLessThanOrEqual(0.6)                   // the header duration is the real clip length
    expect(String(probe.stderr)).toMatch(/yuv420p\(tv, bt709/)                       // limited range + bt709: a full-range ("pc") VP9 stream stalls Chrome with a decode error mid-playback
  } finally { try { unlinkSync(f) } catch {} }
}, 180_000)

test("[REGRESSION replay-video] when the server-side upload FAILS the walk still finishes GREEN, no manifest is saved, and the failure is reported (not silent, not a crash)", async () => {
  const p = await mk(steps())
  const warns: string[] = []; const ow = console.warn; console.warn = (...a: any[]) => { warns.push(a.join(" ")) }
  try {
    const r: any = await walkTrail(p.projectId, p.trailId, { fixtureUrl: ROOT, deadlineMs: 120_000, record: true, recordingUploader: async () => { throw new Error("storage down") } } as any)
    expect(r.verdict).toBe("green")
    expect(await getRecordingManifest(p.projectId, r.runId)).toBeNull()
    expect(warns.some((w) => /recording upload failed: storage down/.test(w))).toBe(true)   // logged by the server-side bridge
    expect((await runState(p.projectId)).kinds).toEqual(["recording_failed"])               // [REGRESSION replay-processing] the dashboard can say "unavailable" instead of spinning
  } finally { console.warn = ow }
}, 180_000)
