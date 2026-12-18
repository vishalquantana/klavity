// C1 — data-retention / TTL sweep. Periodically purges expired credentials and screenshots so we don't
// retain personal data (OTP codes, sessions) or PII screenshots past their lifetime (GDPR storage
// limitation, OWASP). Wired in server.ts to run shortly after boot and every 6h thereafter; GUARDED so
// it never runs under tests (NODE_ENV==='test').
import { db, deleteExpiredOtps, deleteExpiredSessions, expiredScreenshotKeys, deleteScreenshotRow, pruneIdempotency } from "./db"
import { deleteObject } from "./s3"
import { pruneRunHistory } from "./trails-run-retention"
import { purgeExpiredShareTokens } from "./trails-share"

export type RetentionResult = { otps: number; sessions: number; screenshots: number; s3Errors: number; runsDeleted: number; shareTokensPurged: number; idempotencyPruned: number }

export async function runRetentionSweep(now = Date.now()): Promise<RetentionResult> {
  const result: RetentionResult = { otps: 0, sessions: 0, screenshots: 0, s3Errors: 0, runsDeleted: 0, shareTokensPurged: 0, idempotencyPruned: 0 }
  if (!db) return result // no DB configured → nothing to sweep

  result.otps = await deleteExpiredOtps(now)
  result.sessions = await deleteExpiredSessions(now)

  // Screenshots: delete the S3 object first (best-effort), then the ledger row. If S3 deletion fails we
  // still drop the DB row but count the error — a stale object is preferable to an un-prunable ledger.
  const expired = await expiredScreenshotKeys(now)
  for (const s of expired) {
    try {
      await deleteObject(s.s3Key)
    } catch (e: any) {
      result.s3Errors++
      console.warn(`retention: S3 delete failed for ${s.s3Key}: ${e?.message || e}`)
    }
    // KD-3247: the thumbnail is its own object — delete it too (best-effort; never blocks the row delete).
    if (s.thumbKey) {
      try { await deleteObject(s.thumbKey) } catch (e: any) {
        result.s3Errors++
        console.warn(`retention: S3 delete failed for ${s.thumbKey}: ${e?.message || e}`)
      }
    }
    await deleteScreenshotRow(s.id)
    result.screenshots++
  }

  // KLA-96: prune old run history (trail_runs + children) to prevent unbounded DB growth.
  const runPrune = await pruneRunHistory(db, { now }).catch((e: any) => {
    console.warn("retention: run-history prune failed:", e?.message || e)
    return null
  })
  if (runPrune) result.runsDeleted = runPrune.runsDeleted

  // KLA-121: purge expired/revoked share tokens.
  result.shareTokensPurged = await purgeExpiredShareTokens(now).catch((e: any) => {
    console.warn("retention: share-token purge failed:", e?.message || e)
    return 0
  })

  // KLA-560: prune the api_idempotency ledger (48h retention) so it can't grow unbounded.
  result.idempotencyPruned = await pruneIdempotency(undefined, now).catch((e: any) => {
    console.warn("retention: idempotency prune failed:", e?.message || e)
    return 0
  })

  if (result.otps || result.sessions || result.screenshots || result.runsDeleted || result.shareTokensPurged || result.idempotencyPruned) {
    console.log(`✓ retention sweep: ${result.otps} otps, ${result.sessions} sessions, ${result.screenshots} screenshots (${result.s3Errors} s3 errors), ${result.runsDeleted} old runs, ${result.shareTokensPurged} share tokens, ${result.idempotencyPruned} idempotency keys`)
  }
  return result
}
