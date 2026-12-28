// KD-3337: the X that closes an opened ticket image sits over the image's top-right corner. It was a see-through white
// circle with a white x, so on a light screenshot it could not be seen. It must have a solid dark fill and a ring.
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const html = readFileSync(join(import.meta.dir, "public", "dashboard.html"), "utf8")
const rule = (html.match(/\.media-pv-close \{([\s\S]*?)\n\s*\}/) || [])[1] || ""

test("image viewer close button stays visible on a light image", () => {
  expect(rule).toContain("color: #fff")
  const bg = rule.match(/background:\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)
  expect(bg).not.toBeNull()
  const [, r, g, b, a] = bg!.map(Number)
  expect(Math.max(r, g, b)).toBeLessThan(60)   // dark fill, so the white x has contrast
  expect(a).toBeGreaterThanOrEqual(0.8)        // solid enough that a white image behind it doesn't show through
  expect(rule).toMatch(/border:\s*2px solid rgba\(255, 255, 255/)   // ring separates it from a dark image too
  expect(rule).toContain("box-shadow")
})
