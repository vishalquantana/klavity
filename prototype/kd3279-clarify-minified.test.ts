// KD-3279 (BUG-11): /autosim-clarify.js is served whitespace/comment-minified. The result has to stay a valid, smaller script.
import { expect, test } from "bun:test"
import { minifyJs } from "./lib/page-assets"

test("autosim-clarify.js minifies to a valid, smaller script", async () => {
  const src = await Bun.file(import.meta.dir + "/public/autosim-clarify.js").text()
  const min = minifyJs(src)
  expect(min.length).toBeLessThan(src.length * 0.85)
  expect(() => new Bun.Transpiler({ loader: "js" }).transformSync(min)).not.toThrow()
})
