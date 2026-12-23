import { S3Client } from 'bun'
import { existsSync, mkdirSync, unlinkSync } from 'node:fs'
import { join, dirname } from 'node:path'

const ENDPOINT = process.env.S3_ENDPOINT || ''
const REGION = process.env.S3_REGION || 'us-east-1'
const BUCKET = process.env.S3_BUCKET || ''
const FOLDER = (process.env.S3_FOLDER || 'uploads').replace(/\/+$/, '')
const ACCESS = process.env.AWS_ACCESS_KEY_ID || ''
const SECRET = process.env.AWS_SECRET_ACCESS_KEY || ''

const LOCAL_PUB_DIR = join(import.meta.dir, '..', 'public')
function ensureLocalDir(filepath: string) {
  const dir = dirname(filepath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
}

// True only when the S3 credentials/bucket are fully configured. Callers use this to SKIP optional,
// best-effort capture work (e.g. AutoSim run recording) when there is nowhere to persist it — so no
// ffmpeg/upload cost is paid in envs (tests/dev) without object storage.
export function s3Configured(): boolean {
  return !!(ENDPOINT && BUCKET && ACCESS && SECRET)
}

export function s3Key(folder: string, ts: number, id: string, ext: string): string {
  return `${folder.replace(/\/+$/, '')}/${ts}-${id}.${ext}`
}

let client: S3Client | null = null
function getClient(): S3Client {
  if (!ENDPOINT || !BUCKET || !ACCESS || !SECRET) {
    throw new Error('S3 is not configured (set S3_ENDPOINT, S3_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)')
  }
  if (!client) {
    client = new S3Client({ accessKeyId: ACCESS, secretAccessKey: SECRET, bucket: BUCKET, endpoint: ENDPOINT, region: REGION })
  }
  return client
}

/**
 * Optional DETERMINISTIC object key (idempotent submissions). A retried / taken-over submission re-uploads each file under the SAME
 * key (`<ts>-<keyId>.<ext>`) so it overwrites its own earlier object instead of leaving an orphan behind. `keyId` must be an
 * unguessable per-(project, submission key, slot) id and `ts` a stable timestamp (the claim's creation time).
 */
export type DeterministicKey = { keyId: string; ts: number }

export type UploadedScreenshot = { url: string; key: string; bucket: string; contentType: string; acl: string }

// Upload one screenshot and return its storage metadata (key/bucket so callers can record a durable
// `screenshots` ledger row). `acl` defaults to 'private' (no public bucket exposure — CASA/PII): the
// returned `url` is the (non-public) path-style URL and callers MUST serve it via a signed GET
// (`presignGet`) — for the dashboard via the membership-checked /api/screenshots/:id endpoint, and for
// external trackers by embedding a short-lived presigned URL. 'public-read' remains available for any
// caller that explicitly needs a permanent direct link, but should be avoided for user content.
export async function uploadScreenshotMeta(
  bytes: ArrayBuffer | Uint8Array,
  contentType: string,
  acl: 'public-read' | 'private' = 'private',
  det?: DeterministicKey,
): Promise<UploadedScreenshot> {
  const ext = contentType.includes('jpeg') || contentType.includes('jpg') ? 'jpg' : 'png'
  const key = s3Key(FOLDER, det ? det.ts : Date.now(), det ? det.keyId : crypto.randomUUID(), ext)
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    ensureLocalDir(localPath)
    await Bun.write(localPath, bytes)
    return { url: `/${key}`, key, bucket: 'local', contentType, acl }
  }
  await getClient().write(key, bytes, { acl, type: contentType })
  return { url: `${ENDPOINT.replace(/\/+$/, '')}/${BUCKET}/${key}`, key, bucket: BUCKET, contentType, acl }
}

// AutoSim fixture attachments (file-upload steps). Stored PRIVATE under an `attachments/` prefix,
// keyed by a random id so filenames never collide or leak. The original filename's extension is
// preserved so the browser sends a sensible content-type when the fixture is uploaded to a file input.
export type UploadedAttachment = { key: string; bucket: string; filename: string; contentType: string }
export async function uploadAttachment(
  bytes: ArrayBuffer | Uint8Array,
  filename: string,
  contentType: string,
  det?: DeterministicKey,
): Promise<UploadedAttachment> {
  const extMatch = /\.([A-Za-z0-9]{1,8})$/.exec(filename)
  const ext = extMatch ? extMatch[1].toLowerCase() : 'bin'
  const key = s3Key(`${FOLDER}/attachments`, det ? det.ts : Date.now(), det ? det.keyId : crypto.randomUUID(), ext)
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    ensureLocalDir(localPath)
    await Bun.write(localPath, bytes)
    return { key, bucket: 'local', filename, contentType: contentType || 'application/octet-stream' }
  }
  await getClient().write(key, bytes, { acl: 'private', type: contentType || 'application/octet-stream' })
  return { key, bucket: BUCKET, filename, contentType: contentType || 'application/octet-stream' }
}

// AutoSim run RECORDINGS (KLAVITYKLA-490). Stored PRIVATE under a `recordings/` prefix, keyed by a
// random id. The full webm can be several MB, so it lives in S3 (never in the DB row); a walk_artifacts
// manifest row keeps only the S3 keys + meta. Served via the membership-checked recording route, which
// streams the bytes (getObjectBytes) — no public bucket exposure.
export async function uploadRecordingObject(
  bytes: ArrayBuffer | Uint8Array,
  contentType: string,
  ext: string,
): Promise<{ key: string; bucket: string; contentType: string }> {
  const safeExt = /^[a-z0-9]{1,8}$/i.test(ext) ? ext.toLowerCase() : 'bin'
  const key = s3Key(`${FOLDER}/recordings`, Date.now(), crypto.randomUUID(), safeExt)
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    ensureLocalDir(localPath)
    await Bun.write(localPath, bytes)
    return { key, bucket: 'local', contentType: contentType || 'application/octet-stream' }
  }
  await getClient().write(key, bytes, { acl: 'private', type: contentType || 'application/octet-stream' })
  return { key, bucket: BUCKET, contentType: contentType || 'application/octet-stream' }
}

// Session-replay blobs (KLA-757/759). The gzipped rrweb event buffer (100s of KB) is stored PRIVATE
// under a `replays/` prefix, keyed by a random id — never in the DB row, whose large-BLOB read out of
// remote Turso was the ~17s TTFB. A feedback_replays.s3_key column keeps the object key; the read path
// streams it back with Content-Encoding: gzip. `bytes` are the ALREADY-gzipped payload.
export async function uploadReplayObject(bytes: ArrayBuffer | Uint8Array): Promise<{ key: string; bucket: string }> {
  const key = s3Key(`${FOLDER}/replays`, Date.now(), crypto.randomUUID(), 'json.gz')
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    ensureLocalDir(localPath)
    await Bun.write(localPath, bytes)
    return { key, bucket: 'local' }
  }
  await getClient().write(key, bytes, { acl: 'private', type: 'application/gzip' })
  return { key, bucket: BUCKET }
}

// KLA-738: write one object to an EXPLICIT key (not a random one). Used by the OG social-card
// pre-render pipeline to store the rendered PNG at a deterministic, cacheable key (`og/<ref>.png`)
// so `GET /og/:ref.png` can look it up by ref. acl defaults to 'private' (KLA-739 C1): the /og route
// STREAMS the object back itself (getObjectStream, credentialed), so the bucket must NOT expose these
// ticket-derived PNGs publicly — a public-read object would let anyone bypass the /og access gate by
// hitting the S3 URL directly and read a private ticket's rendered card. 'public-read' stays available
// for callers that explicitly need a permanent direct link, but must be avoided for user content.
export async function uploadObject(
  key: string,
  bytes: ArrayBuffer | Uint8Array,
  contentType: string,
  acl: 'public-read' | 'private' = 'private',
): Promise<{ key: string; bucket: string; contentType: string }> {
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    ensureLocalDir(localPath)
    await Bun.write(localPath, bytes)
    return { key, bucket: 'local', contentType }
  }
  await getClient().write(key, bytes, { acl, type: contentType })
  return { key, bucket: BUCKET, contentType }
}

// Delete one object by key. Used by the data-retention sweep (C1) and GDPR erasure (C2) to remove the
// underlying S3 bytes when a screenshots ledger row is deleted. Best-effort: callers should catch/log.
export async function deleteObject(key: string): Promise<void> {
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    if (existsSync(localPath)) try { unlinkSync(localPath) } catch {}
    return
  }
  await getClient().delete(key)
}

// True iff an object exists at `key` (a cheap metadata HEAD via stat; never fetches the body).
export async function objectExists(key: string): Promise<boolean> {
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    return existsSync(localPath)
  }
  try { await getClient().file(key).stat(); return true } catch { return false }
}

// List object keys under a prefix (one page). Returns the page's keys + a continuation token when the
// listing is truncated, so callers can page through a large prefix.
export async function listObjectKeys(prefix: string, continuationToken?: string): Promise<{ keys: string[]; next?: string }> {
  const res: any = await getClient().list({ prefix, maxKeys: 1000, ...(continuationToken ? { continuationToken } : {}) })
  const keys: string[] = Array.isArray(res?.contents) ? res.contents.map((c: any) => String(c?.key)).filter(Boolean) : []
  const next = res?.isTruncated ? (res?.nextContinuationToken || undefined) : undefined
  return { keys, next }
}

// ── KLA-739 (C1-b): one-shot purge of LEGACY OG objects ──────────────────────────────────────────
// OG PNGs written BEFORE the hotfix were uploaded public-read AND without the redaction tier in the key,
// so they remain directly fetchable by bucket URL — leaking private (share_mode='off') tickets the old
// intake pre-rendered, and letting a teaser viewer's key collide with a cached 'full' object. They're
// throwaway (regenerate on demand — now private + tier-keyed + gated), so we DELETE the whole og/ prefix
// exactly once per environment, guarded by a marker object so it never runs again on subsequent boots.

// KLA-739 (C1-b round-4): marker bumped v1 → v2. ROUND-2's purge could write v1 on a FAILED delete (it
// wrote the marker unconditionally), so on an already-deployed env (v0.97.21) hasMarker(v1)=true would
// make the corrected round-3 purge no-op forever, leaving a surviving public legacy object un-retried.
// A NEW marker name forces the corrected purge (failed-delete-aware + legacy-scoped) to run once more.
export const OG_PURGE_MARKER = "og/.purged-legacy-v2"

// KLA-739 (C1-b residual b): a key is LEGACY (pre-hotfix, public-read, non-tier-keyed) iff it does NOT
// carry a tier segment. New objects are keyed og/<ref>-full-<v>.png / og/<ref>-teaser-<v>.png (via
// ogKeyVersion), so ANY key containing a `-full-` or `-teaser-` segment is a NEW private object and MUST
// be preserved — the purge must never delete a fresh private render (cold-cache churn / rolling-deploy
// race). Any purge marker (v1/v2/…) is bookkeeping, never a legacy object to delete.
export function isLegacyOgKey(key: string): boolean {
  if (!key || !key.startsWith("og/")) return false
  if (key.startsWith("og/.purged-legacy-")) return false // never delete a marker (any version)
  return !/-(?:full|teaser)-/.test(key)
}

export interface OgPurgeDeps {
  hasMarker: () => Promise<boolean>
  list: (continuationToken?: string) => Promise<{ keys: string[]; next?: string }>
  del: (key: string) => Promise<void>
  putMarker: () => Promise<void>
}

// Pure, injectable purge: skip if the marker exists; else delete every LEGACY (un-tiered) og/* key,
// paging to the end. The one-shot marker is written ONLY if EVERY delete succeeded (residual a): a single
// failed delete (AccessDenied/5xx) leaves a public legacy object alive, so we must NOT certify the purge
// done — skip the marker and retry on the next boot instead.
export async function purgeOgObjectsWith(deps: OgPurgeDeps): Promise<{ purged: number; failed: number; skipped: boolean }> {
  if (await deps.hasMarker()) return { purged: 0, failed: 0, skipped: true }
  let purged = 0
  let failed = 0
  let token: string | undefined
  do {
    const { keys, next } = await deps.list(token)
    for (const k of keys) {
      if (!isLegacyOgKey(k)) continue // preserve NEW tier-keyed private objects + the marker
      try { await deps.del(k); purged++ } catch { failed++ /* leave a public object alive → do not certify */ }
    }
    token = next
  } while (token)
  // Only mark done when nothing failed — otherwise a public legacy object survived and we must retry.
  if (failed === 0) await deps.putMarker()
  return { purged, failed, skipped: false }
}

// Wire the pure purge to the real S3 client. No-op when S3 is unconfigured. Best-effort; never throws.
export async function purgeLegacyOgObjects(): Promise<{ purged: number; failed: number; skipped: boolean }> {
  if (!s3Configured()) return { purged: 0, failed: 0, skipped: true }
  return purgeOgObjectsWith({
    hasMarker: () => objectExists(OG_PURGE_MARKER),
    list: (t) => listObjectKeys("og/", t),
    del: (k) => deleteObject(k),
    putMarker: async () => { await uploadObject(OG_PURGE_MARKER, new Uint8Array([1]), "application/octet-stream", "private") },
  })
}

// Read one PRIVATE object's bytes (used by the connector export path to pass bytes to trackers that
// natively attach the image). Throws if S3 isn't configured / not found. NOTE: this BUFFERS the whole
// object — do not use it for high-fanout HTTP serving; use getObjectStream instead (KLA-519).
export async function getObjectBytes(key: string): Promise<{ bytes: Uint8Array; contentType: string }> {
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    const f = Bun.file(localPath)
    const buf = await f.arrayBuffer()
    return { bytes: new Uint8Array(buf), contentType: f.type || "image/png" }
  }
  const f = getClient().file(key)
  const buf = await f.arrayBuffer()
  return { bytes: new Uint8Array(buf), contentType: f.type || "image/png" }
}

// KLA-519: stream one PRIVATE object WITHOUT buffering it in RAM. Returns the object body as a lazy
// Web ReadableStream plus its stat'd content-type and size, so the /img embed route can pipe the S3
// bytes straight to the HTTP response — a multi-MB screenshot never sits fully in the 1GB box's heap.
// Bun's S3File.type/size are NOT populated until a read ("" / NaN on a fresh handle), so we issue a
// cheap HEAD-style `stat()` (metadata only — never fetches the body) for accurate type + size. The
// S3File itself can't be used as the Response body (Bun rejects `new Response(s3File, {headers})`),
// so we hand over `file.stream()`; Bun.serve consumes it lazily as the client reads. Without a
// known-length body Bun serves chunked transfer-encoding (no content-length) — fine for <img> embeds.
// Throws if S3 isn't configured; a missing object throws from stat() and the caller maps to 404.
export async function getObjectStream(
  key: string,
  range?: { start: number; end: number },
): Promise<{ stream: ReadableStream<Uint8Array>; contentType: string; size: number | null }> {
  if (!s3Configured()) {
    const localPath = join(LOCAL_PUB_DIR, key)
    const f = Bun.file(localPath)
    if (!(await f.exists())) {
      throw new Error(`File not found: ${key}`)
    }
    let contentType = "application/octet-stream"
    let size: number | null = null
    const st = await f.stat()
    if (st && Number.isFinite(st.size) && st.size >= 0) size = st.size
    const target = range && Number.isFinite(range.start) && Number.isFinite(range.end)
      ? f.slice(range.start, range.end + 1)
      : f
    return { stream: target.stream() as unknown as ReadableStream<Uint8Array>, contentType: f.type || contentType, size }
  }
  const f = getClient().file(key)
  let contentType = "application/octet-stream"
  let size: number | null = null
  const st = await f.stat() // throws on not-found → caller 404s, same contract as getObjectBytes
  if (st?.type) contentType = st.type
  if (st && Number.isFinite(st.size) && st.size >= 0) size = st.size
  const target = range && Number.isFinite(range.start) && Number.isFinite(range.end)
    ? f.slice(range.start, range.end + 1)
    : f
  return { stream: target.stream() as unknown as ReadableStream<Uint8Array>, contentType, size }
}

// ── Large-file (chunked) uploads ─────────────────────────────────────────────────────────────────────
// A file too big for the single /api/feedback request is sent in fixed-size chunks (see lib/large-upload.ts).
// Each chunk is stored as its OWN private object, so any server instance can take any chunk (no in-memory
// state, safe across the zero-downtime slots) and a retried chunk simply overwrites itself. On "complete"
// the chunks are streamed, in order, into ONE final private attachment object (Bun's multipart writer —
// memory stays around one chunk) and then deleted. Chunks are never under the public dir in local mode.
const LOCAL_TMP_DIR = join(import.meta.dir, '..', '.tmp-uploads')
const safeUploadId = (id: string) => { if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) throw new Error('bad upload id'); return id }
export function uploadPartKey(uploadId: string, n: number): string {
  return `${FOLDER}/tmp-uploads/${safeUploadId(uploadId)}/${String(n).padStart(6, '0')}`
}
export function uploadPartsPrefix(): string { return `${FOLDER}/tmp-uploads/` }

export async function putUploadPart(uploadId: string, n: number, bytes: Uint8Array): Promise<void> {
  const key = uploadPartKey(uploadId, n)
  if (!s3Configured()) {
    const p = join(LOCAL_TMP_DIR, key)
    ensureLocalDir(p)
    await Bun.write(p, bytes)
    return
  }
  await getClient().write(key, bytes, { acl: 'private', type: 'application/octet-stream' })
}

/** Size of a stored part, or null when it is missing. */
export async function uploadPartSize(uploadId: string, n: number): Promise<number | null> {
  const key = uploadPartKey(uploadId, n)
  try {
    if (!s3Configured()) {
      const f = Bun.file(join(LOCAL_TMP_DIR, key))
      return (await f.exists()) ? f.size : null
    }
    const st = await getClient().file(key).stat()
    return st && Number.isFinite(st.size) ? st.size : null
  } catch { return null }
}

/** Size of an already-assembled final object (lets a retried "complete" return at once), or null. */
export async function attachmentObjectSize(key: string): Promise<number | null> {
  try {
    if (!s3Configured()) {
      const f = Bun.file(join(LOCAL_PUB_DIR, key))
      return (await f.exists()) ? f.size : null
    }
    const st = await getClient().file(key).stat()
    return st && Number.isFinite(st.size) ? st.size : null
  } catch { return null }
}

/** The final attachment key for an upload id (deterministic, so a retried complete rewrites the same object). */
export function largeAttachmentKey(uploadId: string, filename: string): string {
  const extMatch = /\.([A-Za-z0-9]{1,8})$/.exec(filename)
  const ext = extMatch ? extMatch[1].toLowerCase() : 'bin'
  return `${FOLDER}/attachments/${safeUploadId(uploadId)}.${ext}`
}

/**
 * Join parts 0..count-1 into the final private attachment object, in order, then delete the parts.
 * `onProgress` is called after each part (the route uses it to keep the HTTP connection alive).
 */
export async function assembleUploadParts(
  uploadId: string, count: number, finalKey: string, contentType: string, onProgress?: (done: number) => void,
): Promise<void> {
  const type = contentType || 'application/octet-stream'
  if (!s3Configured()) {
    const out = join(LOCAL_PUB_DIR, finalKey)
    ensureLocalDir(out)
    const w = Bun.file(out).writer()
    for (let n = 0; n < count; n++) {
      w.write(new Uint8Array(await Bun.file(join(LOCAL_TMP_DIR, uploadPartKey(uploadId, n))).arrayBuffer()))
      await w.flush()
      onProgress?.(n + 1)
    }
    await w.end()
  } else {
    const c = getClient()
    const w = c.file(finalKey).writer({ type, acl: 'private', partSize: 8 * 1024 * 1024, retry: 3 } as any)
    for (let n = 0; n < count; n++) {
      w.write(new Uint8Array(await c.file(uploadPartKey(uploadId, n)).arrayBuffer()))
      await w.flush()
      onProgress?.(n + 1)
    }
    await w.end()
  }
  await deleteUploadParts(uploadId, count)
}

/** Best-effort removal of an upload's parts. Never throws. */
export async function deleteUploadParts(uploadId: string, count: number): Promise<void> {
  for (let n = 0; n < count; n++) {
    const key = uploadPartKey(uploadId, n)
    try {
      if (!s3Configured()) { const p = join(LOCAL_TMP_DIR, key); if (existsSync(p)) unlinkSync(p) }
      else await getClient().delete(key)
    } catch { /* the stale-parts sweep catches anything left */ }
  }
}

/** Delete parts of uploads abandoned more than `olderThanMs` ago (upload ids start with a base36 timestamp). */
export async function sweepStaleUploadParts(olderThanMs: number, now = Date.now()): Promise<number> {
  if (!s3Configured()) return 0
  let removed = 0
  let token: string | undefined
  do {
    const { keys, next } = await listObjectKeys(uploadPartsPrefix(), token)
    for (const k of keys) {
      const id = k.slice(uploadPartsPrefix().length).split('/')[0] || ''
      const ts = parseInt(id.split('_')[0] || '', 36)
      if (Number.isFinite(ts) && now - ts > olderThanMs) { try { await getClient().delete(k); removed++ } catch { /* retry next sweep */ } }
    }
    token = next
  } while (token)
  return removed
}

// Upload one screenshot and return its public path-style URL.
export async function uploadScreenshot(bytes: ArrayBuffer | Uint8Array, contentType: string): Promise<string> {
  return (await uploadScreenshotMeta(bytes, contentType)).url
}

// Presigned, time-limited GET URL for a PRIVATE object (Sim/live-review screenshots, §5d). The caller
// is responsible for membership-checking before handing this out. expiresInSec defaults to 10 minutes.
// KD-3277: `filename` bakes `response-content-disposition: inline; filename=…` into the signed URL so S3 answers with it.
// The native <video> player's 3-dot "Download" ignores the page's <a download> and names the file from the response header /
// URL tail (our random-UUID storage key) — this gives it the real name. `inline` keeps in-page playback working.
export function contentDispositionInline(filename: string): string {
  const clean = String(filename).replace(/[\r\n"\\]/g, '_').replace(/[^\x20-\x7E]/g, '_')
  return `inline; filename="${clean}"; filename*=UTF-8''${encodeURIComponent(String(filename).replace(/[\r\n]/g, ' '))}`
}
// KD-3277: replay (AutoSims run recording) download name = <testcase_name>_<UUID>.webm. UUID is the one inside the storage key
// (`<folder>/recordings/<ts>-<uuid>.webm`); falls back to `fallbackId` (the runId) when the key has none.
export function recordingDownloadName(testcaseName: string | null | undefined, storageKey: string | null | undefined, fallbackId: string): string {
  const base = String(testcaseName || '').replace(/[\\\/:*?"<>|\x00-\x1f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'recording'
  const m = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.[A-Za-z0-9]{1,8}$/i.exec(String(storageKey || ''))
  return `${base}_${m ? m[1] : fallbackId}.webm`
}
export function presignGet(key: string, expiresInSec = 600, filename?: string): string {
  if (!s3Configured()) {
    return key.startsWith('/') ? key : '/' + key
  }
  const opts: Record<string, unknown> = { method: 'GET', expiresIn: expiresInSec }
  if (filename) opts.contentDisposition = contentDispositionInline(filename)
  return getClient().presign(key, opts as any)
}
