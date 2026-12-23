// KD-3247: isBlankPng — server-side refusal of blank Sim screenshots (PM-SIM-70 was a fully-transparent PNG).
import { test, expect } from "bun:test"
import { deflateSync } from "node:zlib"
import { isBlankPng } from "./blank-png"

// Build a real 8-bit PNG (filter 0 on every row) from a per-pixel colour function.
function crc32(buf: Uint8Array): number {
  let c = ~0
  for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)) }
  return ~c >>> 0
}
function chunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, "ascii"), Buffer.from(data)])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(w: number, h: number, colorType: 2 | 6, px: (x: number, y: number) => number[]): Uint8Array {
  const bpp = colorType === 6 ? 4 : 3
  const raw = Buffer.alloc((w * bpp + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * bpp + 1)] = 0
    for (let x = 0; x < w; x++) px(x, y).slice(0, bpp).forEach((v, i) => { raw[y * (w * bpp + 1) + 1 + x * bpp + i] = v })
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = colorType
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", new Uint8Array(0))]))
}

test("fully transparent RGBA PNG (the PM-SIM-70 capture) is blank", () => {
  expect(isBlankPng(png(200, 300, 6, () => [0, 0, 0, 0]))).toBe(true)
})

test("solid white RGB PNG is blank", () => {
  expect(isBlankPng(png(120, 80, 2, () => [255, 255, 255]))).toBe(true)
})

test("a page with content (header bar + text-ish pixels) is NOT blank", () => {
  const page = png(200, 300, 6, (x, y) => (y < 40 ? [24, 80, 160, 255] : (x % 17 === 0 && y % 9 === 0 ? [30, 30, 30, 255] : [255, 255, 255, 255])))
  expect(isBlankPng(page)).toBe(false)
})

test("a single non-white region deep in the page is enough to count as content", () => {
  expect(isBlankPng(png(140, 400, 2, (x, y) => (y > 390 && x < 14 ? [0, 0, 0] : [255, 255, 255])))).toBe(false)
})

test("a tiny image (1×1 test stand-in) is never judged blank", () => {
  expect(isBlankPng(png(1, 1, 6, () => [255, 255, 255, 255]))).toBe(false)
  expect(isBlankPng(png(31, 200, 2, () => [255, 255, 255]))).toBe(false)
})

test("non-PNG / garbage / JPEG bytes are never called blank", () => {
  expect(isBlankPng(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]))).toBe(false)
  expect(isBlankPng(new Uint8Array(0))).toBe(false)
  expect(isBlankPng(new Uint8Array(64).fill(7))).toBe(false)
})
