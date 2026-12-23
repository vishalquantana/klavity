import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { htmlCacheKey } from "./blog-html-cache"

const B = "/app/site/blog/"

test("blog pages are keyed by path + mtime, so an updated file is re-read without a restart", () => {
  expect(htmlCacheKey(B + "index.html", B, 100)).toBe(B + "index.html@100")
  expect(htmlCacheKey(B + "index.html", B, 200)).not.toBe(htmlCacheKey(B + "index.html", B, 100))
})

test("every other page keeps its plain path key (cached for the life of the process, as before)", () => {
  expect(htmlCacheKey("/app/site/index.html", B, 999)).toBe("/app/site/index.html")
  expect(htmlCacheKey("/app/public/dashboard.html", B, 999)).toBe("/app/public/dashboard.html")
})

test("htmlPage uses the key for blog pages and drops the superseded entry", () => {
  const src = readFileSync(join(import.meta.dir, "..", "server.ts"), "utf8")
  const i = src.indexOf("async function htmlPage(")
  const body = src.slice(i, i + 1800)
  expect(body).toContain("htmlCacheKey(path, SITE")
  expect(body).toContain("_htmlCache.delete(prevKey)")
  expect(body).toContain("_htmlCache.set(cacheKey, out)")
  expect(body).toContain("_htmlCache.get(cacheKey)")
})
