// KD-3247: server-side guard against BLANK Sim screenshots. The widget's in-page DOM render can come back
// empty (e.g. PX4 /index.php/Resources → a 1920×3066 fully-TRANSPARENT PNG that reads as pure white). Older
// widget bundles still POST that to /api/sim/review, where the Sims then "see" a blank page, file false
// "Blank page" reports, and the Sim Report shows a blank screenshot. This detects a single-colour PNG with
// NO dependencies (node:zlib + PNG filter decoding) so the route can refuse it before storing or reviewing.
//
// Conservative by design: returns true ONLY when it decoded the image and every sampled pixel is the same
// colour (or fully transparent). Anything it can't decode (JPEG, 16-bit, palette, interlaced, corrupt) → false.
import { inflateSync } from "node:zlib"

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const MAX_RAW_BYTES = 128 * 1024 * 1024 // refuse to inflate absurd images (bounded memory)
const MIN_EDGE = 32                     // only judge images at least this big on both edges

export function isBlankPng(bytes: Uint8Array): boolean {
  try {
    if (!bytes || bytes.length < 33) return false
    for (let i = 0; i < 8; i++) if (bytes[i] !== PNG_SIG[i]) return false
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    let p = 8, w = 0, h = 0, depth = 0, colorType = -1, interlace = 0
    const idat: Uint8Array[] = []
    while (p + 8 <= bytes.length) {
      const len = dv.getUint32(p)
      const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7])
      const start = p + 8
      if (start + len > bytes.length) return false
      if (type === "IHDR") {
        w = dv.getUint32(start); h = dv.getUint32(start + 4)
        depth = bytes[start + 8]; colorType = bytes[start + 9]; interlace = bytes[start + 12]
      } else if (type === "IDAT") idat.push(bytes.subarray(start, start + len))
      else if (type === "IEND") break
      p = start + len + 4
    }
    // Supported: 8-bit greyscale (0), RGB (2), grey+alpha (4), RGBA (6), non-interlaced.
    const bpp = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 6 ? 4 : 0
    if (!w || !h || depth !== 8 || !bpp || interlace !== 0 || !idat.length) return false
    // A real page capture is viewport-sized; a tiny image (e.g. a 1×1 stand-in) is trivially one colour — don't judge it.
    if (w < MIN_EDGE || h < MIN_EDGE) return false
    const stride = w * bpp
    if ((stride + 1) * h > MAX_RAW_BYTES) return false
    const raw = inflateSync(Buffer.concat(idat.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength))), { maxOutputLength: MAX_RAW_BYTES })
    if (raw.length < (stride + 1) * h) return false

    let prev = new Uint8Array(stride), cur = new Uint8Array(stride)
    let first: string | null = null
    // Sample a grid (~every 7th pixel of every row) — every row is unfiltered anyway (filters chain row to row).
    for (let y = 0; y < h; y++) {
      const off = y * (stride + 1), f = raw[off]
      for (let i = 0; i < stride; i++) {
        const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0
        let v = raw[off + 1 + i]
        if (f === 1) v += a
        else if (f === 2) v += b
        else if (f === 3) v += (a + b) >> 1
        else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
        else if (f !== 0) return false
        cur[i] = v & 255
      }
      for (let x = 0; x < w; x += 7) {
        const o = x * bpp
        const alpha = colorType === 6 ? cur[o + 3] : colorType === 4 ? cur[o + 1] : 255
        const key = alpha === 0 ? "transparent" : Array.from(cur.subarray(o, o + bpp)).join(",")
        if (first === null) first = key
        else if (key !== first) return false
      }
      const t = prev; prev = cur; cur = t
    }
    return first !== null
  } catch { return false }
}
