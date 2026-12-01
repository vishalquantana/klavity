// Renders an HTML file to a PDF in a plain NODE process. Used when the server runs under Bun on Windows, where Playwright's
// chromium.launch hangs (the walk worker has the same workaround). argv: <htmlPath> <pdfOutPath> <chromiumArgsJson>
import { readFileSync, writeFileSync } from "node:fs"
import { chromium } from "playwright"
const [htmlPath, outPath, argsJson] = process.argv.slice(2)
const args = JSON.parse(argsJson || "[]")
const browser = await chromium.launch({ headless: true, args })
try {
  const page = await browser.newPage()
  await page.setContent(readFileSync(htmlPath, "utf8"), { waitUntil: "domcontentloaded" })
  await page.evaluate(() => Promise.all(Array.from(document.images).filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = () => r(null) })))).catch(() => {})
  writeFileSync(outPath, await page.pdf({ format: "A4" }))
  await page.close()
} finally { await browser.close() }
