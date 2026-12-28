// KD-3325: a ticket COMMENT accepts any file, the same as a ticket attachment — the comment endpoint was the
// only place in the product with a type allowlist, which is what rejected "klavity-walk-walk3fb.pdf is not an
// image or video". Size is still capped (8MB per file, 100MB for video, 120MB total); only the TYPE gate went.
//
// What is left here is content-type resolution, not permission. Browsers routinely report an empty or generic
// type (application/octet-stream) for a .txt, .csv or Office file picked from disk. Storing that verbatim makes
// the file download as an opaque blob instead of opening, so a known extension is mapped to its real type.
// Mirrors lib/attachment-video.ts videoMimeFromName() in shape and intent.

/**
 * The canonical content-type for a document/text filename extension, or "" when the extension is unknown.
 *
 * Deliberately excludes types a browser would EXECUTE when served inline (html, htm, svg, xhtml, js). Those
 * keep whatever the client sent — see docContentType — so this mapping can never be the thing that turns an
 * uploaded file into active content on the storage origin.
 */
export function docMimeFromName(name: string): string {
  const ext = /\.([a-z0-9]+)$/i.exec(name || "")?.[1]?.toLowerCase()
  switch (ext) {
    case "pdf": return "application/pdf"
    case "txt": case "log": return "text/plain"
    case "csv": return "text/csv"
    case "md": return "text/markdown"
    case "json": return "application/json"
    case "rtf": return "application/rtf"
    case "doc": return "application/msword"
    case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    case "xls": return "application/vnd.ms-excel"
    case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    case "ppt": return "application/vnd.ms-powerpoint"
    case "pptx": return "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    case "odt": return "application/vnd.oasis.opendocument.text"
    case "ods": return "application/vnd.oasis.opendocument.spreadsheet"
    case "zip": return "application/zip"
    default: return ""
  }
}

/**
 * The content-type to STORE a file under. A type the client actually reported is kept as-is; only an empty or
 * generic type is filled in from the extension. The reported type is never replaced, so this cannot relabel a
 * file as something it is not — it only names files the browser declined to name.
 */
export function docContentType(type: string | undefined, name: string | undefined): string {
  const t = String(type || "").trim()
  if (t && t.toLowerCase() !== "application/octet-stream") return t
  return docMimeFromName(name || "") || "application/octet-stream"
}
