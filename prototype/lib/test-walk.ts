// TEST INFRASTRUCTURE ONLY (Phase 0). Picks the same walk path the server uses, so a real-browser e2e test runs where Chromium works.
//
// Why: Playwright cannot launch a browser under Bun on Windows (chromium.launch() hangs; see lib/walk-node-bridge.ts). The server therefore runs
// every replay in a Node worker there (shouldUseNodeWalkWorker). A test that calls the in-process walkTrail on bun+win32 does not exercise a
// product bug, it just waits for the 45 s browser-acquire timeout and fails. Tests use pickWalkTrail() so they run the path production uses.
//
// The worker only understands the JSON-serialisable subset of WalkOptions (serializeWalkOptions). A test that needs functions or objects
// (vision resolver, credResolver, networkMocks, stepRetries, liveWatch...) cannot run through it: use inProcessWalkOnly() to mark it, and it
// is skipped with an explicit reason on bun+win32 only (it runs unchanged on Linux CI). That is a harness limit, not a Replay verdict;
// the worker dropping those options is a product limitation tracked as RB-14 in docs/autosims-audit/replay-browser.md.
import type { WalkOptions, WalkSummary } from "./trails-runner"

// HERMETIC STORAGE. A developer .env (Bun loads it for the test process, and the walk worker inherits it) can configure real object storage.
// A test must never write to it, and the Node walk worker cannot use it at all (its S3Client is a stub that throws, so every screenshot upload fails silently).
// Blanking these BEFORE lib/s3.ts is first imported makes storage the local-disk mode, which both paths support. Import this module first.
for (const k of ["S3_ENDPOINT", "S3_BUCKET", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"]) process.env[k] = ""

export type WalkFn = (projectId: string, trailId: string, opts?: WalkOptions) => Promise<WalkSummary>

/** True when this process cannot run Playwright in-process (bun on Windows). */
export async function inProcessWalkBlocked(): Promise<boolean> {
  const { shouldUseNodeWalkWorker } = await import("./walk-node-bridge")
  return shouldUseNodeWalkWorker()
}

/** The walk function production would use in this process: the Node worker where required, otherwise in-process. */
export async function pickWalkTrail(): Promise<WalkFn> {
  const { walkTrail } = await import("./trails-runner")
  const { shouldUseNodeWalkWorker, walkTrailViaNode } = await import("./walk-node-bridge")
  return (shouldUseNodeWalkWorker() ? walkTrailViaNode : walkTrail) as unknown as WalkFn
}

/** For tests that need non-serialisable WalkOptions: the in-process walk, plus a flag telling the caller to skip on bun+win32. */
export async function inProcessWalkOnly(): Promise<{ walkTrail: WalkFn; skip: boolean; reason: string }> {
  const { walkTrail } = await import("./trails-runner")
  const skip = await inProcessWalkBlocked()
  return { walkTrail: walkTrail as unknown as WalkFn, skip, reason: "needs the in-process walk (non-serialisable WalkOptions); Playwright cannot launch under Bun on Windows. Runs on Linux CI." }
}
