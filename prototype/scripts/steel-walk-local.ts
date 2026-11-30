// R5: production-path, NON-MUTATING replay through the LOCAL Steel (the real Node walk worker + acquireRemotePlaywrightBrowser + release).
//   bun scripts/steel-walk-local.ts
// A Trail of navigate + read-only assertions against the fixture's GET / (no click, no form). Checks that the worker used Steel (not Chromium), the run
// is green, our Steel session is released, the live/idle session total did not grow, and the fixture saw ZERO mutation requests.
// Local only: refuses a non-loopback Steel. Uses a throwaway temp DB; never prints a key.
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const API = "http://localhost:3000"
process.env.KLAV_ENV = "local"
process.env.STEEL_API_URL = API
process.env.AUTOSIM_CDP_URL = "ws://localhost:3000"
process.env.STEEL_API_KEY = process.env.STEEL_API_KEY || "local-placeholder"      // any non-empty value is accepted by the local Steel
delete process.env.AUTOSIM_ALLOW_LOCAL_CHROMIUM; delete process.env.AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK
process.env.AUTOSIM_CDP_NO_FALLBACK = "1"                                           // a Steel failure must FAIL, never quietly become Chromium
const file = join(tmpdir(), `klav-r5-steelwalk-${Date.now()}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET ||= Buffer.from("autosims-steelwalk-32bytesecretxx").toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("../lib/db")
const { crystallize } = await import("../lib/trails-crystallize")
const { walkTrailViaNode } = await import("../lib/walk-node-bridge")
const T = await import("../lib/trails")
const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db)

const PORT = 18773
const fixture = Bun.spawn(["node", resolve(import.meta.dir, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdout: "ignore", stderr: "ignore" })
const sessions = async () => (((await (await fetch(API + "/v1/sessions", { headers: { "Steel-Api-Key": process.env.STEEL_API_KEY! } })).json()) as any).sessions ?? []) as any[]
const live = (l: any[]) => l.filter((s) => ["live", "idle", "active"].includes(s.status))
let failed = 0
const check = (name: string, ok: boolean, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  - " + detail : ""}`) }
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/state.json`)).ok) break } catch {} await Bun.sleep(150) }
  await fetch(`http://127.0.0.1:${PORT}/reset`, { method: "POST" })
  const BASE = `http://host.docker.internal:${PORT}/`                                 // the fixture as the Steel container sees it
  const t = (role: string, name: string, sel: string) => ({ role, accessibleName: name, text: name, resolvedSelector: sel })
  const { trailId } = await crystallize("proj_steelwalk", { name: "steel-readonly", baseUrl: BASE, authorKind: "llm", steps: [
    { action: "navigate", actionValue: BASE, url: BASE, domHash: "n" },
    { action: "assert", checkpoint: { kind: "textContains", value: "Pending Actions", description: "heading shows" }, url: BASE, domHash: "a1", target: t("heading", "Pending Actions", "h1") },
    { action: "assert", checkpoint: { kind: "textContains", value: "Completed: 0 - Pending: 3", description: "summary shows nothing completed" }, url: BASE, domHash: "a2", target: t("status", "summary", "#summary") },
  ] })
  const before = await sessions()
  const r: any = await walkTrailViaNode("proj_steelwalk", trailId, { fixtureUrl: BASE, replay: true, deadlineMs: 120_000 })
  const row = await T.getWalk("proj_steelwalk", r.runId)
  check("replay ran through the Node worker on Steel and is green", r.verdict === "green", `verdict=${r.verdict} browserKind=${(row?.summary as any)?.browserKind} steps=${r.steps?.length}`)
  check("the browser was Steel, not local Chromium", String((row?.summary as any)?.browserKind ?? "").startsWith("steel"), String((row?.summary as any)?.browserKind))
  await Bun.sleep(1500)
  const after = await sessions()
  const mineActive = after.filter((s) => !before.some((b) => b.id === s.id) && ["live", "active"].includes(s.status))
  check("no leaked session: live/idle total did not grow, none of ours still active", live(after).length <= live(before).length && mineActive.length === 0, `live/idle ${live(before).length} -> ${live(after).length}, new active: ${mineActive.length}`)
  const st: any = await (await fetch(`http://127.0.0.1:${PORT}/state.json`)).json()
  check("non-mutating: fixture saw zero mutation requests, all records Pending", st.completeRequests === 0 && st.actions.every((a: any) => a.status === "Pending"), `requests=${st.completeRequests}`)
} catch (e: any) {
  check("ABORT", false, String(e?.message ?? e).slice(0, 300))
} finally {
  try { fixture.kill() } catch {}
}
console.log(failed ? `\nRESULT: ${failed} check(s) FAILED` : "\nRESULT: all checks passed")
process.exit(failed ? 1 : 0)
