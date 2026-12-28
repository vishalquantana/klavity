// /vendor/autosim-projects.js is ~350 KB and is fetched on every dashboard load. `no-cache` means
// "revalidate before use" — but with no validator to revalidate WITH, the answer is always the whole
// file. These tests pin the validator, the 304, and that a changed file is still served fresh.
import { test, expect, beforeAll, afterAll } from "bun:test"
import * as net from "node:net"
import { createClient } from "@libsql/client"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { readFile, writeFile } from "node:fs/promises"

const freePort = () => new Promise<number>((res, rej) => {
  const s = net.createServer(); s.on("error", rej)
  s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)) })
})
const ts = `${Date.now()}-${Math.random().toString(36).slice(2)}`
const dbFile = join(tmpdir(), `klav-asset-${ts}.db`)
const ASSET = join(import.meta.dir, "public/vendor/autosim-projects.js")
let BASE = "", proc: ReturnType<typeof Bun.spawn>
const raw = createClient({ url: "file:" + dbFile })

beforeAll(async () => {
  const { applySchema } = await import("./lib/db"); await applySchema(raw)
  const port = await freePort(); BASE = `http://localhost:${port}`
  proc = Bun.spawn(["bun", "run", "server.ts"], {
    cwd: import.meta.dir, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, PORT: String(port), TURSO_DATABASE_URL: "file:" + dbFile, TURSO_AUTH_TOKEN: "",
      KLAV_SECRET: Buffer.alloc(32, 7).toString("base64"), KLAV_BASE_URL: BASE, KLAV_ALLOWED_DOMAINS: "test.local",
      SENDGRID_API_KEY: "", KLAV_MAIL_FROM: "", OPENROUTER_API_KEY: "k" },
  })
  const dl = Date.now() + 30_000
  while (Date.now() < dl) { const r = await fetch(`${BASE}/favicon.svg`).catch(() => null); if (r && r.status < 500) break; await Bun.sleep(200) }
}, 60_000)
afterAll(() => { proc?.kill(); raw.close() })

const get = (h: Record<string, string> = {}) => fetch(`${BASE}/vendor/autosim-projects.js`, { headers: h })

test("the bundle is served with a validator, so a refresh has something to revalidate with", async () => {
  const r = await get()
  expect(r.status).toBe(200)
  expect(r.headers.get("etag")).toMatch(/^W\/"/)
  expect(r.headers.get("cache-control")).toBe("no-cache")
  expect((await r.arrayBuffer()).byteLength).toBeGreaterThan(100_000)
})

test("a refresh costs a 304 with no body, not the whole file again", async () => {
  const first = await get()
  const etag = first.headers.get("etag")!
  const sent = (await first.arrayBuffer()).byteLength
  const again = await get({ "if-none-match": etag })
  expect(again.status).toBe(304)
  expect((await again.arrayBuffer()).byteLength).toBe(0)
  expect(sent).toBeGreaterThan(0)   // and the first load did send it
})

test("an edited bundle is served fresh: the validator must not pin a stale build", async () => {
  const first = await get()
  const etag = first.headers.get("etag")!
  const src = await readFile(ASSET, "utf8")
  try {
    await writeFile(ASSET, src + "\n// touched by a test\n")
    const after = await get({ "if-none-match": etag })
    expect(after.status).toBe(200)                       // not 304
    expect(after.headers.get("etag")).not.toBe(etag)
    expect(await after.text()).toContain("touched by a test")
  } finally {
    await writeFile(ASSET, src)
  }
})

test("a stale or absent validator still gets the file, never an empty 304", async () => {
  for (const h of [{}, { "if-none-match": 'W/"nonsense"' }]) {
    const r = await get(h)
    expect(r.status).toBe(200)
    expect((await r.arrayBuffer()).byteLength).toBeGreaterThan(100_000)
  }
})
