// KD-3279: small WebP previews of ticket image attachments, made on request with Bun's built-in image codec.
import { getObjectBytes } from "./s3"

const WIDTH = 320 // tiles are ~100–160 CSS px; 2× for high-density screens
const MAX_BYTES = 15 * 1024 * 1024
const MAX_PIXELS = 40_000_000 // an attachment can come from anyone with the widget: never decode a pixel bomb

// null = no thumbnail (old Bun, odd format, too big, already small) → the caller serves the original.
export async function imageThumb(bytes: Uint8Array): Promise<Uint8Array | null> {
  const BunImage = (Bun as any).Image
  if (typeof BunImage !== "function" || bytes.length > MAX_BYTES) return null
  const { width, height } = await new BunImage(bytes).metadata()
  if (!(width > WIDTH) || !(height > 0) || width * height > MAX_PIXELS) return null
  const out: Uint8Array = await new BunImage(bytes).resize(WIDTH).webp({ quality: 75 }).bytes()
  return out.length < bytes.length ? out : null
}

export async function attachmentThumb(key: string, size: number): Promise<Uint8Array | null> {
  if (size > MAX_BYTES || typeof (Bun as any).Image !== "function") return null
  return imageThumb((await getObjectBytes(key)).bytes)
}
