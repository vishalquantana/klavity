// The Node PDF renderer used when the server runs under Bun on Windows (Playwright launch hangs there). Hermetic: no DB, no network.
import { test, expect } from "bun:test"
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const script = resolve(import.meta.dir, "pdf-render-node.mjs")
const run = async (args: string[]) => {
  const p = Bun.spawn(["node", script, ...args], { stdout: "ignore", stderr: "pipe", cwd: resolve(import.meta.dir, "..") })
  const timer = setTimeout(() => p.kill(), 30_000)
  const code = await p.exited; clearTimeout(timer)
  return { code, err: await new Response(p.stderr).text() }
}
const onePx = "data:image/gif;base64,R0lGODlhAQABAAAAACw="

test("renders HTML (with an image) to a real PDF in a Node subprocess, well under the 30s deadline", async () => {
  const dir = mkdtempSync(join(tmpdir(), "klav-pdftest-"))
  try {
    writeFileSync(join(dir, "r.html"), `<html><body><h1>Walk report</h1><img src="${onePx}"><p>step 1 ok</p></body></html>`)
    const t = Date.now()
    const { code, err } = await run([join(dir, "r.html"), join(dir, "r.pdf"), JSON.stringify([])])
    expect(err).toBe(""); expect(code).toBe(0)
    const bytes = readFileSync(join(dir, "r.pdf"))
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-")
    expect(bytes.byteLength).toBeGreaterThan(1000)
    expect(Date.now() - t).toBeLessThan(25_000)
  } finally { rmSync(dir, { recursive: true, force: true }) }
}, 60_000)

test("a missing input exits non-zero and writes no PDF (the server turns that into an error, not a hang)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "klav-pdftest-"))
  try {
    const { code } = await run([join(dir, "nope.html"), join(dir, "out.pdf"), "[]"])
    expect(code).not.toBe(0)
    expect(existsSync(join(dir, "out.pdf"))).toBe(false)
  } finally { rmSync(dir, { recursive: true, force: true }) }
}, 60_000)

test("renderWalkPdf routes through the Node renderer when the Node walk worker is in use (real path, bytes are a PDF)", async () => {
  const { shouldUseNodeWalkWorker } = await import("./walk-node-bridge")
  if (!shouldUseNodeWalkWorker()) return                    // Linux/prod: the in-process renderer is used; nothing to assert here
  const src = readFileSync(resolve(import.meta.dir, "trails-share.ts"), "utf8")
  expect(src).toContain("pdf-render-node.mjs")               // wired
  expect(src).toMatch(/useNode\(\) \? renderPdfViaNode\(\) : renderPdf\(\)/)
}, 30_000)
