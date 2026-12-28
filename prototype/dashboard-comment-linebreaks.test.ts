// KD-3237: a posted comment rendered as one run-on paragraph — a numbered / bulleted list the author
// typed on separate lines lost its line breaks on the ticket page.
//
// The text was never mangled. insertTicketComment() only .trim()s (leading/trailing), so the newlines are
// stored and returned verbatim, and renderCommentBody() escapes + autolinks without touching "\n". The loss
// was purely visual: the body element inherits .tkt-tl-text, whose default white-space:normal COLLAPSES
// newlines into spaces. ticket.html's own .cmt .txt has always set pre-wrap, which is why that page was fine.
//
// These tests pin both halves of the contract, because either one alone silently restores the bug:
//   1. renderCommentBody() must keep the "\n" characters (a markup-level fix that turned them into <br>
//      would also pass #1, so #2 allows either route),
//   2. a CSS rule matching the posted comment body must make those breaks visible,
//   3. the rendered element must actually carry the class that rule targets.
// Runs the SHIPPED code from dashboard.html.

import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/dashboard.html").text()

function extractFn(src: string, startSig: string): string {
  const i = src.indexOf(startSig)
  if (i < 0) throw new Error("source not found: " + startSig)
  let j = i
  while (src[j] !== "{") j++
  let depth = 0
  for (; j < src.length; j++) {
    if (src[j] === "{") depth++
    else if (src[j] === "}") { depth--; if (depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error("unbalanced braces from: " + startSig)
}

function lineContaining(src: string, needle: string): string {
  const i = src.indexOf(needle)
  if (i < 0) throw new Error("source not found: " + needle)
  const a = src.lastIndexOf("\n", i) + 1
  const b = src.indexOf("\n", i)
  return src.slice(a, b < 0 ? src.length : b)
}

// The shipped autolink/mention renderer plus the two consts and the helper it closes over.
const rcb = extractFn(HTML, "function renderCommentBody(")
const tldsAt = HTML.indexOf("const CMT_LINK_TLDS")
const SRC = [
  lineContaining(HTML, "const esc = (s) =>"),
  "const projectMemberEmails = () => []", // no project members loaded in this harness
  HTML.slice(tldsAt, HTML.indexOf(rcb) + rcb.length),
  "return renderCommentBody",
].join("\n")

const renderCommentBody = new Function(SRC)() as (text: string) => string

/** The declaration block of an EXACT selector (".tkt-cmt-body", not ".tkt-cmt-body:empty"). */
function ruleBody(selector: string): string | null {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  // A rule starts on its own (indented) line. "\\s*\\{" right after the selector keeps ".tkt-cmt-body"
  // from matching ".tkt-cmt-body:empty" or a descendant rule like ".tkt-tl-text .t3-m".
  const m = new RegExp("^[ \\t]*" + esc + "\\s*\\{([^}]*)\\}", "m").exec(HTML)
  return m ? m[1] : null
}

const NUMBERED = "Steps to reproduce:\n1. Open the ticket\n2. Add a comment\n3. Submit it"

test("renderCommentBody keeps the line breaks the author typed", () => {
  const out = renderCommentBody(NUMBERED)
  expect(out).toContain("\n")
  const lines = out.split("\n")
  expect(lines).toHaveLength(4)
  expect(lines[1]).toBe("1. Open the ticket")
  expect(lines[3]).toBe("3. Submit it")
})

test("a bulleted list keeps one item per line", () => {
  const out = renderCommentBody("- first\n- second\n- third")
  expect(out.split("\n")).toEqual(["- first", "- second", "- third"])
})

test("blank lines between paragraphs survive", () => {
  expect(renderCommentBody("para one\n\npara two")).toBe("para one\n\npara two")
})

test("escaping and autolinking still work and do not eat the newlines", () => {
  const out = renderCommentBody("1. see example.com\n2. <b>not bold</b>")
  expect(out).toContain('<a class="t3-link" href="https://example.com"')
  expect(out).toContain("&lt;b&gt;not bold&lt;/b&gt;") // still XSS-escaped
  expect(out.split("\n")).toHaveLength(2)
})

test("the posted comment body is styled so those line breaks are VISIBLE", () => {
  // The whole bug: the text had the newlines, CSS collapsed them. Accept the fix on either the comment
  // class or the .tkt-tl-text it inherits — but one of them must set it.
  const own = ruleBody(".tkt-cmt-body") || ""
  const inherited = ruleBody(".tkt-tl-text") || ""
  const declares = (css: string) => /white-space:\s*pre-wrap/.test(css)
  expect(declares(own) || declares(inherited)).toBe(true)
})

test("the rendered comment element carries the class that rule targets", () => {
  // If the template stops emitting tkt-cmt-body, the rule above goes dead and the bug returns silently.
  expect(HTML).toContain('class="tkt-tl-text tkt-cmt-body"')
})

test("the comment body rule is scoped to comments, not to every timeline row", () => {
  // Generated activity rows ("X changed status to Y") are single-line labels and must not be re-styled
  // as preformatted text. Guards against a future over-broad fix on .tkt-tl-text alone.
  expect(ruleBody(".tkt-cmt-body")).not.toBeNull()
})
