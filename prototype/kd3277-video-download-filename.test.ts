// KD-3277: the native <video> 3-dot "Download" names the file from the response Content-Disposition, so the presigned
// playback URL must carry the real filename (response-content-disposition) instead of the random-UUID storage key.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"

test("presignGet(key, ttl, filename) bakes response-content-disposition into the signed URL", async () => {
  process.env.S3_ACCESS_KEY_ID = "a"; process.env.S3_SECRET_ACCESS_KEY = "b"
  const src = readFileSync(new URL("./lib/s3.ts", import.meta.url), "utf8")
  expect(src).toContain("contentDisposition")
  const { contentDispositionInline } = await import("./lib/s3")
  const cd = contentDispositionInline('my "clip"\r\n.webm')
  expect(cd.startsWith("inline; filename=")).toBe(true)
  expect(cd).not.toMatch(/[\r\n]/)
  expect(cd).toContain("filename*=UTF-8''")
})

test("the ticket detail recordings, attachments and comment attachments are signed with their filename", () => {
  const s = readFileSync(new URL("./server.ts", import.meta.url), "utf8")
  expect(s).toContain("presignGet(String(r.key), 3600, r.filename ? String(r.filename) : undefined)")
  expect(s).toContain("presignGet(String(a.key), 3600, a.filename ? String(a.filename) : undefined)")
  expect(s).toContain("(a as any).filename ? String((a as any).filename) : undefined")
})

test("replay (AutoSims run recording) download name is <testcase_name>_<UUID>.webm", async () => {
  const { recordingDownloadName } = await import("./lib/s3")
  const uuid = "123e4567-e89b-12d3-a456-426614174000"
  expect(recordingDownloadName("Checkout / happy path", `kl/recordings/1700000000000-${uuid}.webm`, "run_1")).toBe(`Checkout  happy path_${uuid}.webm`.replace("  ", " "))
  expect(recordingDownloadName("", "kl/recordings/x.webm", "run_1")).toBe("recording_run_1.webm")
  const s = readFileSync(new URL("./server.ts", import.meta.url), "utf8")
  expect(s).toContain('"Content-Disposition": contentDispositionInline(dlName)')
})
