// KD-217: a ticket comment can carry images and videos. The composer has an Attach button (and takes pasted / dropped files), shows
// the picked files as removable chips, and sends them as multipart with the text; posted comments show image thumbnails (click →
// the media preview) and inline video players.
// KD-3325: ANY file is accepted — a PDF was rejected with "is not an image or video", and the comment endpoint was the only place
// in the product with a type allowlist. Only image/* and video/* render inline; everything else (PDF, .xlsx, .txt, .zip, an unknown
// extension) shows as a labelled link that opens in a new tab, in the composer chips, the posted comment and the edit view.
import { expect, test } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/dashboard.html").text()
function extractFn(src: string, sig: string) {
  const i = src.indexOf(sig); if (i < 0) throw new Error("not found: " + sig)
  let j = src.indexOf("{", i), d = 0
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}") { d--; if (d === 0) return src.slice(i, j + 1) } }
  throw new Error("unbalanced")
}
const esc = (x: any) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
// The SHIPPED helpers and a stub icon, so commentAttsHtml is exercised exactly as it runs in the page.
const attachIsMedia = new Function(extractFn(HTML, "function attachIsMedia(") + "; return attachIsMedia")() as (t: any) => boolean
const attachExtLabel = new Function(extractFn(HTML, "function attachExtLabel(") + "; return attachExtLabel")() as (n: any) => string
const kicon = (_n: string, _o?: any) => "<svg></svg>"
const commentAttsHtml = new Function("esc", "attachIsMedia", "attachExtLabel", "kicon",
  extractFn(HTML, "function commentAttsHtml(") + "; return commentAttsHtml")(esc, attachIsMedia, attachExtLabel, kicon) as (a: any) => string

test("no attachments (or none with a link yet) renders nothing", () => {
  expect(commentAttsHtml(undefined)).toBe("")
  expect(commentAttsHtml([])).toBe("")
  expect(commentAttsHtml([{ filename: "x.png", contentType: "image/png" }])).toBe("")        // no signed url → nothing to show
})
test("images render as a clickable thumbnail button, videos as an inline player; indexes follow the shown list", () => {
  const html = commentAttsHtml([
    { filename: "a.png", contentType: "image/png", url: "https://s3/a.png" },
    { filename: "clip.mp4", contentType: "video/mp4", url: "https://s3/clip.mp4" },
    { filename: "b.jpg", contentType: "image/jpeg", url: "https://s3/b.jpg" },
  ])
  expect(html).toContain('<button type="button" class="tkt-cmt-att-img" data-i="0" title="a.png"><img src="https://s3/a.png"')
  expect(html).toContain('<video class="tkt-cmt-att-vid" src="https://s3/clip.mp4" controls')
  expect(html).toContain('data-i="2" title="b.jpg"')
})
test("file names and links are escaped", () => {
  const html = commentAttsHtml([{ filename: '"><script>x</script>.png', contentType: "image/png", url: 'https://s3/a.png?x="y' }])
  expect(html).not.toContain("<script>")
  expect(html).toContain("&quot;&gt;&lt;script&gt;")
})
test("a posted comment shows its attachments under the text and images open in the media preview", () => {
  expect(HTML).toContain("${commentAttsHtml(item.attachments)}")
  expect(HTML).toContain('attWrapEl.querySelectorAll(".tkt-cmt-att-img").forEach(')
  expect(HTML).toContain('openMediaPreview({ url: a.url, name: String(a.filename || "attachment"), kind: "image", openUrl: a.url })')
  expect(HTML).toContain(".tkt-cmt-body:empty {")                                   // an attachments-only comment has no empty text gap
})
test("the composer has an Attach button, a file input with NO type restriction, and a chips row", () => {
  expect(HTML).toContain('class="btn btn-ghost btn-sm tkt-cmt-attach"')
  const at = HTML.indexOf('<input type="file" class="tkt-cmt-file"')
  const inp = HTML.slice(at, HTML.indexOf(">", at) + 1)
  // KD-3325: no accept= at all — an accept list is what hid documents from the picker in the first place.
  expect(inp).not.toContain("accept=")
  expect(inp).toContain("multiple")
  expect(HTML).toContain('<div class="tkt-cmt-chips hide"></div>')
})
test("files can be added by picker, paste and drop; limits reuse the ticket attachment limits", () => {
  const fn = HTML.slice(HTML.indexOf("function addPending(list)"), HTML.indexOf("function addPending(list)") + 1500)
  expect(fn).toContain("ATTACH_MAX_FILES"); expect(fn).toContain("ATTACH_IMG_MAX"); expect(fn).toContain("ATTACH_VIDEO_MAX"); expect(fn).toContain("ATTACH_TOTAL_MAX")
  // KD-3325: the type gate is GONE — only size is enforced, and a non-video file takes the image cap.
  expect(fn).not.toContain("is not an image")
  expect(fn).toContain("isVid ? ATTACH_VIDEO_MAX : ATTACH_IMG_MAX")
  expect(HTML).toContain('ta.addEventListener("paste"')
  expect(HTML).toContain('cmtForm.addEventListener("drop"')
  expect(HTML).toContain('fileInp.addEventListener("change", () => { addPending(fileInp.files); fileInp.value = "" })')
})
test("posting: text-only stays JSON; with files it is multipart (body + files); an attachments-only comment can be sent", () => {
  expect(HTML).toContain("if (!text && !pendingFiles.length) return")
  expect(HTML).toContain('const fd = new FormData(); fd.set("body", text); pendingFiles.forEach(f => fd.append("files", f))')
  expect(HTML).toContain('reqInit = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: text }) }')
  expect(HTML).toContain("attachments: c.attachments || [],")                         // the optimistic local copy keeps them
})

test("picked files show a preview card (thumbnail for images, first frame for videos) that can be enlarged, with a remove button; preview URLs are released", () => {
  const paint = HTML.slice(HTML.indexOf("function paintChips()"), HTML.indexOf("function cmtMsg("))
  expect(paint).toContain('<img class="th" src="')
  expect(paint).toContain('<video class="th" src="')
  expect(paint).toContain('class="tkt-cmt-chip tkt-cmt-chip-p"')
  expect(paint).toContain('data-pv="')
  expect(paint).toContain('class="rm" data-rm="')
  expect(HTML).toContain("URL.createObjectURL(f)")
  expect(HTML).toContain("URL.revokeObjectURL(u)")                                     // freed when the file is removed / posted / cancelled
  expect(paint).toContain("tkt-cmt-th-doc")                                          // KD-3325: a non-media chip shows an icon + extension, never a broken <img>
  expect(HTML).toContain('openMediaPreview({ url: chipUrl(f), name: f.name, kind: vid ? "video" : "image" })')
  expect(HTML).toContain('if (!attachIsMedia(f.type)) window.open(chipUrl(f), "_blank", "noopener")')
})

test("editing a comment lists its files with a remove button each; removals are applied on Save, and Cancel keeps everything", () => {
  const i = HTML.indexOf("let removeKeys = []")
  const edit = HTML.slice(i, i + 3800)
  expect(edit).toContain("const keepAtts = () =>")
  expect(edit).toContain('data-rmkey="')
  expect(edit).toContain("removeKeys.push(b.getAttribute(\"data-rmkey\")); paintEditAtts()")
  expect(HTML).toContain("body: JSON.stringify({ body: next, removeAttachments: removeKeys })")
  expect(HTML).toContain("if (!next && !keepAtts().length) return")                    // text may be empty only while a file is left
  expect(HTML).toContain('if (attWrapEl) attWrapEl.style.display = ""')                // Cancel / Save show the (unchanged / updated) files again
  expect(HTML).toContain("if (attWrapEl) { attWrapEl.innerHTML = commentAttsHtml(item.attachments); wireAtts() }")   // repainted from the saved result
  expect(HTML).toContain('<div class="tkt-cmt-attwrap">${commentAttsHtml(item.attachments)}</div>')
})

// ── KD-3325: documents on a comment ─────────────────────────────────────────────────────────────────
test("a posted PDF renders as a link that opens in a new tab, not as an image thumbnail", () => {
  const html = commentAttsHtml([{ filename: "klavity-walk-walk3fb.pdf", contentType: "application/pdf", url: "https://s3/w.pdf" }])
  expect(html).toContain('class="tkt-cmt-att-doc"')
  expect(html).toContain('href="https://s3/w.pdf"')
  expect(html).toContain('target="_blank"')
  expect(html).toContain('rel="noopener noreferrer"')
  expect(html).toContain("klavity-walk-walk3fb.pdf")
  expect(html).toContain(">PDF<")                                   // the extension badge
  expect(html).not.toContain("<img")                                // a PDF has no thumbnail to show
  expect(html).not.toContain("tkt-cmt-att-img")                     // ...so it must not open the media lightbox
})

test("Word and Excel attachments render the same way, with their own extension badge", () => {
  const docx = commentAttsHtml([{ filename: "spec.docx", contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", url: "https://s3/s.docx" }])
  expect(docx).toContain('class="tkt-cmt-att-doc"')
  expect(docx).toContain(">DOCX<")
  const xlsx = commentAttsHtml([{ filename: "data.xlsx", contentType: "application/vnd.ms-excel", url: "https://s3/d.xlsx" }])
  expect(xlsx).toContain(">XLSX<")
})

test("images and videos are untouched by the document branch", () => {
  const html = commentAttsHtml([
    { filename: "a.png", contentType: "image/png", url: "https://s3/a.png" },
    { filename: "clip.mp4", contentType: "video/mp4", url: "https://s3/c.mp4" },
  ])
  expect(html).toContain('class="tkt-cmt-att-img"')
  expect(html).toContain('class="tkt-cmt-att-vid"')
  expect(html).not.toContain("tkt-cmt-att-doc")
})

test("a document filename and url are escaped in the link", () => {
  const html = commentAttsHtml([{ filename: '"><script>x</script>.pdf', contentType: "application/pdf", url: 'https://s3/a.pdf?x="y' }])
  expect(html).not.toContain("<script>")
  expect(html).toContain("&quot;&gt;&lt;script&gt;")
  expect(html).toContain('x=&quot;y')
})

test("a non-media type is never rendered INLINE, whatever its name says", () => {
  // The safety-relevant property now that any type is accepted: only image/* and video/* are embedded in the
  // page. Anything else — including a type a browser would execute — is a link the reader must choose to open,
  // never an <img>/<video> the page loads on its own.
  for (const ct of ["text/html", "application/zip", "application/pdf", "text/plain", ""]) {
    const html = commentAttsHtml([{ filename: "thing.bin", contentType: ct, url: "https://s3/e" }])
    expect(html).toContain("tkt-cmt-att-doc")
    expect(html).not.toContain("<img")
    expect(html).not.toContain("<video")
  }
  // image/svg+xml IS image/*, so it renders in an <img> like any other image — that is correct and safe:
  // an SVG loaded through <img> cannot run script. Only a direct navigation to one would, which is the
  // link path, and that is the reader's explicit choice.
  expect(commentAttsHtml([{ filename: "v.svg", contentType: "image/svg+xml", url: "https://s3/v" }])).toContain("<img")
})

test("KD-3325: Attach, drop and paste all accept any file", () => {
  // Drop routes straight to addPending (so it was free); paste had its own image/video filter.
  expect(HTML).toContain("const media = files.slice()")
  expect(HTML).toContain('cmtForm.addEventListener("drop"')
})

test("KD-3325: editing a comment shows a non-media file as an icon chip, not a broken thumbnail", () => {
  const i = HTML.indexOf("const paintEditAtts = () =>")
  const edit = HTML.slice(i, i + 1400)
  expect(edit).toContain("!attachIsMedia(a.contentType)")
  expect(edit).toContain("tkt-cmt-th-doc")
  expect(edit).toContain('<img class="th" src="')                                    // the <img> path is still there for real images
})

test("KD-3325: attachIsMedia is what decides inline rendering, for any type", () => {
  expect(attachIsMedia("image/png")).toBe(true)
  expect(attachIsMedia("video/mp4")).toBe(true)
  for (const t of ["application/pdf", "text/plain", "application/zip", "", undefined as any]) {
    expect(attachIsMedia(t)).toBe(false)
  }
  expect(attachExtLabel("klavity-walk-walk3fb.pdf")).toBe("PDF")
  expect(attachExtLabel("sheet.xlsx")).toBe("XLSX")
  expect(attachExtLabel("notes")).toBe("FILE")
})
