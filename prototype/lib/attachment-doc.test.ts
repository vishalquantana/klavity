// KD-3325: a comment accepts ANY file (the type allowlist that rejected "klavity-walk-walk3fb.pdf is not an
// image or video" is gone — see server.attachments-upload.test.ts for the endpoint behaviour). What is left to
// pin here is content-type RESOLUTION: naming a file the browser declined to name, without ever relabelling a
// file whose type the browser did send.
import { expect, test } from "bun:test"
import { docMimeFromName, docContentType } from "./attachment-doc"

test("docMimeFromName maps documents, spreadsheets and text, case-insensitively", () => {
  expect(docMimeFromName("report.pdf")).toBe("application/pdf")
  expect(docMimeFromName("REPORT.PDF")).toBe("application/pdf")
  expect(docMimeFromName("notes.txt")).toBe("text/plain")
  expect(docMimeFromName("server.log")).toBe("text/plain")
  expect(docMimeFromName("rows.csv")).toBe("text/csv")
  expect(docMimeFromName("readme.md")).toBe("text/markdown")
  expect(docMimeFromName("payload.json")).toBe("application/json")
  expect(docMimeFromName("notes.doc")).toBe("application/msword")
  expect(docMimeFromName("notes.docx")).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document")
  expect(docMimeFromName("sheet.xls")).toBe("application/vnd.ms-excel")
  expect(docMimeFromName("sheet.xlsx")).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
  expect(docMimeFromName("deck.pptx")).toBe("application/vnd.openxmlformats-officedocument.presentationml.presentation")
  expect(docMimeFromName("bundle.zip")).toBe("application/zip")
})

test("docMimeFromName returns '' for an unknown extension — the caller then stores octet-stream", () => {
  for (const n of ["a.png", "clip.mp4", "noext", "", "trailing.", "x.weird"]) {
    expect(docMimeFromName(n)).toBe("")
  }
})

test("docMimeFromName never names a type a browser would EXECUTE inline", () => {
  // Deliberate omission: this mapping must not be what turns an upload into active content on the storage
  // origin. An .html/.svg keeps whatever the client sent (or octet-stream) rather than being named here.
  for (const n of ["page.html", "page.htm", "vector.svg", "doc.xhtml", "app.js"]) {
    expect(docMimeFromName(n)).toBe("")
  }
})

test("docContentType fills in a MISSING type from the extension", () => {
  expect(docContentType("", "report.pdf")).toBe("application/pdf")
  expect(docContentType(undefined, "notes.txt")).toBe("text/plain")
  expect(docContentType("application/octet-stream", "sheet.xlsx"))
    .toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
  expect(docContentType("  ", "rows.csv")).toBe("text/csv")
})

test("docContentType KEEPS a type the client actually reported", () => {
  // It names unnamed files; it is not a sanitiser and must not silently relabel.
  expect(docContentType("application/pdf", "report.pdf")).toBe("application/pdf")
  expect(docContentType("text/plain", "notes.docx")).toBe("text/plain")
  expect(docContentType("image/png", "a.png")).toBe("image/png")
})

test("docContentType falls back to octet-stream when nothing can name the file", () => {
  expect(docContentType("", "mystery")).toBe("application/octet-stream")
  expect(docContentType("application/octet-stream", "x.weird")).toBe("application/octet-stream")
})

test("the file from the ticket resolves to a real PDF type even with no reported type", () => {
  expect(docContentType("", "klavity-walk-walk3fb.pdf")).toBe("application/pdf")
})
