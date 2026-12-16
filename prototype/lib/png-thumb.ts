// KD-3247: server-side PNG thumbnails for Sim screenshots — no dependencies (node:zlib + PNG filter codec).
// Sim captures arrive as one full-page PNG (often 1920×3000+, 100–700 KB) with NO thumbnail, so the Sim Reports
// list downloaded the full image for every row. This box-downscales to a small RGB PNG (default 320px wide),
// alpha-composited over white. Returns null for anything it can't decode (JPEG, 16-bit, palette, interlaced,
// corrupt) — callers then simply keep serving the full image.
import { inflateSync, deflateSync } from "node:zlib"

const PNG_SIG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const MAX_RAW_BYTES = 128 * 1024 * 1024

export const THUMB_WIDTH = 320
export const THUMB_MAX_HEIGHT = 1200

let CRC_TABLE: Uint32Array | null = null
function crc32(buf: Uint8Array): number {
  if (!CRC_TABLE) {
    CRC_TABLE = new Uint32Array(256)
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE[n] = c >>> 0 }
  }
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, "ascii")
  Buffer.from(data.buffer, data.byteOffset, data.byteLength).copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length)
  return out
}

/** Downscale a PNG to a small RGB PNG thumbnail. Returns null if the input isn't a decodable 8-bit PNG. */
export function makePngThumbnail(bytes: Uint8Array, maxWidth = THUMB_WIDTH, maxHeight = THUMB_MAX_HEIGHT): Uint8Array | null {
  try {
    if (!bytes || bytes.length < 33) return null
    for (let i = 0; i < 8; i++) if (bytes[i] !== PNG_SIG[i]) return null
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    let p = 8, w = 0, h = 0, depth = 0, colorType = -1, interlace = 0
    const idat: Buffer[] = []
    while (p + 8 <= bytes.length) {
      const len = dv.getUint32(p)
      const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7])
      const start = p + 8
      if (start + len > bytes.length) return null
      if (type === "IHDR") { w = dv.getUint32(start); h = dv.getUint32(start + 4); depth = bytes[start + 8]; colorType = bytes[start + 9]; interlace = bytes[start + 12] }
      else if (type === "IDAT") idat.push(Buffer.from(bytes.buffer, bytes.byteOffset + start, len))
      else if (type === "IEND") break
      p = start + len + 4
    }
    const bpp = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 6 ? 4 : 0
    if (!w || !h || depth !== 8 || !bpp || interlace !== 0 || !idat.length) return null
    const stride = w * bpp
    if ((stride + 1) * h > MAX_RAW_BYTES) return null
    const raw = inflateSync(Buffer.concat(idat), { maxOutputLength: MAX_RAW_BYTES })
    if (raw.length < (stride + 1) * h) return null

    // Target size: fit width, keep aspect; a very tall page keeps only its TOP part (what the list preview shows).
    const scale = Math.min(1, maxWidth / w)
    const tw = Math.max(1, Math.round(w * scale))
    const fullTh = Math.max(1, Math.round(h * scale))
    const th = Math.min(fullTh, maxHeight)
    const srcRows = Math.min(h, Math.ceil(th / scale))          // source rows actually needed
    // Accumulators per destination pixel (box filter): sum of R,G,B (alpha-over-white) + count.
    const acc = new Float64Array(tw * th * 3)
    const cnt = new Uint32Array(tw * th)
    const colMap = new Uint32Array(w)
    for (let x = 0; x < w; x++) colMap[x] = Math.min(tw - 1, Math.floor(x * scale))

    let prev = new Uint8Array(stride), cur = new Uint8Array(stride)
    for (let y = 0; y < srcRows; y++) {
      const off = y * (stride + 1), f = raw[off]
      for (let i = 0; i < stride; i++) {
        const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0
        let v = raw[off + 1 + i]
        if (f === 1) v += a
        else if (f === 2) v += b
        else if (f === 3) v += (a + b) >> 1
        else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
        else if (f !== 0) return null
        cur[i] = v & 255
      }
      const dy = Math.min(th - 1, Math.floor(y * scale))
      const rowBase = dy * tw
      for (let x = 0; x < w; x++) {
        const o = x * bpp
        let r: number, g: number, bl: number, al: number
        if (bpp >= 3) { r = cur[o]; g = cur[o + 1]; bl = cur[o + 2]; al = bpp === 4 ? cur[o + 3] : 255 }
        else { r = g = bl = cur[o]; al = bpp === 2 ? cur[o + 1] : 255 }
        const A = al / 255, inv = 255 * (1 - A)
        const d = rowBase + colMap[x]
        acc[d * 3] += r * A + inv; acc[d * 3 + 1] += g * A + inv; acc[d * 3 + 2] += bl * A + inv
        cnt[d]++
      }
      const t = prev; prev = cur; cur = t
    }

    // Encode RGB, filter type 1 (Sub) per row — compresses screenshots well.
    const outRow = tw * 3
    const out = Buffer.alloc((outRow + 1) * th)
    const line = new Uint8Array(outRow)
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const d = y * tw + x, n = cnt[d] || 1
        line[x * 3] = cnt[d] ? Math.round(acc[d * 3] / n) : 255
        line[x * 3 + 1] = cnt[d] ? Math.round(acc[d * 3 + 1] / n) : 255
        line[x * 3 + 2] = cnt[d] ? Math.round(acc[d * 3 + 2] / n) : 255
      }
      const base = y * (outRow + 1)
      out[base] = 1
      for (let i = 0; i < outRow; i++) out[base + 1 + i] = (line[i] - (i >= 3 ? line[i - 3] : 0)) & 255
    }
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(tw, 0); ihdr.writeUInt32BE(th, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
    return new Uint8Array(Buffer.concat([Buffer.from(PNG_SIG), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(out, { level: 9 })), chunk("IEND", new Uint8Array(0))]))
  } catch { return null }
}
