// KD-3279: preview tiles get a small WebP; anything we can't or shouldn't shrink falls back to the original (null).
import { test, expect } from "bun:test"
import { join } from "node:path"
import { imageThumb } from "./attachment-thumb"

const og = new Uint8Array(await Bun.file(join(import.meta.dir, "..", "..", "site", "og.png")).arrayBuffer())

test("a large image becomes a much smaller 320px WebP", async () => {
  const t = (await imageThumb(og))!
  expect(t.length).toBeLessThan(og.length / 5)
  expect((await new (Bun as any).Image(t).metadata()).width).toBe(320)
})

test("already small → null", async () => {
  expect(await imageThumb((await imageThumb(og))!)).toBeNull()
})

test("a pixel bomb is refused from its header, without decoding", async () => {
  const bomb = og.slice()
  new DataView(bomb.buffer).setUint32(16, 60000); new DataView(bomb.buffer).setUint32(20, 60000)
  expect(await imageThumb(bomb).catch(() => null)).toBeNull()
})
