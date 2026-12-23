// KD-3247: makePngThumbnail — small server-side thumbnails for Sim screenshots (list view loads fast).
import { test, expect } from "bun:test"
import { deflateSync, inflateSync } from "node:zlib"
import { makePngThumbnail, THUMB_WIDTH, THUMB_MAX_HEIGHT } from "./png-thumb"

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
function png(w: number, h: number, px: (x: number, y: number) => [number, number, number, number]): Uint8Array {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(x, y).forEach((v, i) => { raw[y * (w * 4 + 1) + 1 + x * 4 + i] = v })
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", new Uint8Array(0))]))
}
// Decode our own RGB/filter-1 output back to pixels for assertions.
function readThumb(t: Uint8Array) {
  const b = Buffer.from(t)
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20)
  expect(b[24]).toBe(8); expect(b[25]).toBe(2)
  let p = 8; const idat: Buffer[] = []
  while (p < b.length) { const len = b.readUInt32BE(p); const type = b.toString("ascii", p + 4, p + 8); if (type === "IDAT") idat.push(b.subarray(p + 8, p + 8 + len)); p += 12 + len }
  const raw = inflateSync(Buffer.concat(idat)); const stride = w * 3; const px = Buffer.alloc(stride * h)
  for (let y = 0; y < h; y++) for (let i = 0; i < stride; i++) {
    const v = raw[y * (stride + 1) + 1 + i]; px[y * stride + i] = (v + (i >= 3 ? px[y * stride + i - 3] : 0)) & 255
  }
  return { w, h, at: (x: number, y: number) => [px[y * stride + x * 3], px[y * stride + x * 3 + 1], px[y * stride + x * 3 + 2]] }
}

test("downscales a wide full-page PNG to THUMB_WIDTH, keeping aspect", () => {
  const t = makePngThumbnail(png(1280, 800, () => [200, 40, 40, 255]))!
  const r = readThumb(t)
  expect(r.w).toBe(THUMB_WIDTH); expect(r.h).toBe(200)
  expect(r.at(10, 10)).toEqual([200, 40, 40])
})

test("keeps the TOP of a very tall page (height capped)", () => {
  // Top quarter blue, rest white — the cap keeps the top, so the thumb's first row must be blue.
  const t = makePngThumbnail(png(640, 6000, (_x, y) => (y < 1500 ? [0, 0, 255, 255] : [255, 255, 255, 255])))!
  const r = readThumb(t)
  expect(r.w).toBe(THUMB_WIDTH); expect(r.h).toBe(THUMB_MAX_HEIGHT)
  expect(r.at(5, 0)).toEqual([0, 0, 255])
  expect(r.at(5, THUMB_MAX_HEIGHT - 1)).toEqual([255, 255, 255])
})

test("transparent pixels are composited over white", () => {
  const r = readThumb(makePngThumbnail(png(400, 100, () => [0, 0, 0, 0]))!)
  expect(r.at(0, 0)).toEqual([255, 255, 255])
})

test("is much smaller than the source for a content-ful page", () => {
  const src = png(1920, 3000, (x, y) => [(x * 7) & 255, (y * 3) & 255, (x ^ y) & 255, 255])
  const t = makePngThumbnail(src)!
  expect(t.length).toBeLessThan(src.length / 5)
})

test("small images are not upscaled", () => {
  const r = readThumb(makePngThumbnail(png(100, 60, () => [1, 2, 3, 255]))!)
  expect(r.w).toBe(100); expect(r.h).toBe(60)
})

test("non-PNG / JPEG / garbage → null (caller keeps serving the full image)", () => {
  expect(makePngThumbnail(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70]))).toBeNull()
  expect(makePngThumbnail(new Uint8Array(0))).toBeNull()
  expect(makePngThumbnail(new Uint8Array(80).fill(3))).toBeNull()
})
