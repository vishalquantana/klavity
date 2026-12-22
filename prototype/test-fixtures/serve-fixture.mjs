// Tiny static server for a disposable demo fixture: node test-fixtures/serve-fixture.mjs <fixture-dir-name> [port]
// Binds 0.0.0.0 so a Dockerised Steel browser can reach it via host.docker.internal. Serves only files inside the fixture folder.
import { createServer } from "node:http"
import { readFileSync, existsSync } from "node:fs"
import { join, resolve, normalize } from "node:path"
import { fileURLToPath } from "node:url"

const name = process.argv[2] || "pending-actions"
const port = Number(process.argv[3]) || 8765
const root = resolve(fileURLToPath(new URL(".", import.meta.url)), name)
if (!existsSync(root)) { console.error("no such fixture:", root); process.exit(1) }

createServer((req, res) => {
  const p = normalize(decodeURIComponent((req.url || "/").split("?")[0])).replace(/^([/\\])+/, "")
  const file = resolve(root, p === "" ? "index.html" : p)
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); return res.end("not found") }
  res.writeHead(200, { "content-type": file.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" })
  res.end(readFileSync(file))
}).listen(port, "0.0.0.0", () => console.log(`fixture "${name}" on http://0.0.0.0:${port}`))
