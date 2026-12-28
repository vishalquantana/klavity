// The daily blog commit must not trigger a prod restart; anything else must. Runs the real helper against a real git repo.
import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const helper = readFileSync(join(here, "blog-only-change.sh"), "utf8").replace(/\r\n/g, "\n")
const autodeploy = readFileSync(join(here, "autodeploy.sh"), "utf8").replace(/\r\n/g, "\n")

const dir = mkdtempSync(join(tmpdir(), "blogonly-"))
const sh = join(dir, "helper.sh")
writeFileSync(sh, helper)
const git = (...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8" }).trim()
git("init", "-q"); git("config", "user.email", "t@example.test"); git("config", "user.name", "t")
const put = (f, c) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), c) }
const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); return git("rev-parse", "HEAD") }
const base = (put("site/blog/index.html", "a"), put("site/llms.txt", "a"), put("prototype/server.ts", "a"), commit("base"))
const verdict = (from, to) => {
  try { execFileSync("bash", ["-c", `. "${sh.replace(/\\/g, "/")}"; only_blog_content_changed ${from} ${to}`], { cwd: dir }); return true } catch { return false }
}

test("a commit that only adds blog content is blog-only (no restart)", () => {
  put("site/blog/new-post.html", "x"); put("site/blog/index.json", "[]"); put("site/blog/new-post.svg", "<svg/>"); put("site/blog/index.html", "b"); put("site/llms.txt", "b")
  assert.equal(verdict(base, commit("blog: post")), true)
})

test("a commit that touches anything else deploys, even alongside blog files", () => {
  const from = git("rev-parse", "HEAD")
  put("site/blog/other.html", "x"); put("prototype/server.ts", "changed")
  assert.equal(verdict(from, commit("mixed")), false)
  const from2 = git("rev-parse", "HEAD")
  put("site/kit.css", "x")
  assert.equal(verdict(from2, commit("site css")), false)
  const from3 = git("rev-parse", "HEAD")
  put("site/blog-notes.md", "x")        // a look-alike path is not blog content
  assert.equal(verdict(from3, commit("lookalike")), false)
})

test("an empty diff or an unknown commit falls back to a normal deploy", () => {
  const head = git("rev-parse", "HEAD")
  assert.equal(verdict(head, head), false)
  assert.equal(verdict("deadbeef", head), false)
})

test("autodeploy sources the helper, skips the flip for blog-only commits, and still deploys when the helper is absent", () => {
  assert.match(autodeploy, /blog-only-change\.sh/)
  assert.match(autodeploy, /only_blog_content_changed "\$previous" "\$target"/)
  const skip = autodeploy.slice(autodeploy.indexOf("only_blog_content_changed"), autodeploy.indexOf('log "deploying origin/master'))
  assert.match(skip, /git reset -q --hard origin\/master/)
  assert.match(skip, /exit 0/)
  assert.ok(autodeploy.indexOf("only_blog_content_changed") < autodeploy.indexOf('( cd "$REPO/prototype" && "$BUN_BIN" install )'))
  assert.match(autodeploy, /if \[ -f "\$BLOG_ONLY_HELPER" \]/)
})

test.after(() => rmSync(dir, { recursive: true, force: true }))
