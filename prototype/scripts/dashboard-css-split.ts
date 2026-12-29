// KD-3279: maintains lib/dashboard-css-deferred.json â the rules of dashboard.html's main <style> block that are NOT needed for the
// first paint and so are served in a second, non-blocking stylesheet (see lib/css-split.ts).
//
//   bun scripts/dashboard-css-split.ts atoms <out.json>            list the rules (selector + key) for the browser usage probe
//   bun scripts/dashboard-css-split.ts build <used.json> [--write] used.json = keys the probe saw on screen; prints stats,
//                                                                  --write refreshes lib/dashboard-css-deferred.json
//   used.json comes from probing the PLAIN OVERVIEW only (both themes, desktop + mobile, a fresh and a populated account, up to ~9 s
//   after load): everything else is fetched on demand by the page (see klavRestCss in dashboard.html).
import { minifyCss } from "../lib/page-assets"
import { atomKey, cascadeConflicts, parseCss } from "../lib/css-split"
import { loadDashboardCssParts, ruleHash, DEFERRED_FILE } from "../lib/dashboard-css"

const [cmd, file, flag] = process.argv.slice(2)
const { atoms, later } = await loadDashboardCssParts()

if (cmd === "atoms") {
  const rows = atoms.map((a, i) => ({ i, key: atomKey(a), selector: a.selector, fixed: !!a.fixed }))
  await Bun.write(file, JSON.stringify(rows))
  console.log(`${rows.length} atoms, ${rows.filter((r) => r.fixed).length} fixed`)
} else if (cmd === "build") {
  const probe = JSON.parse(await Bun.file(file).text()) as { visible: string[]; inDom: string[] }
  const visible = new Set(probe.visible), inDom = new Set(probe.inDom)
  // A rule needed for the first paint matches something on screen. A rule that matches a hidden element and changes whether or how
  // it is laid out (display:none, position:fixed, ...) is needed too: without it the element would flash up unstyled.
  const LAYOUT = /(^|;)(display|visibility|opacity|position|transform|pointer-events|width|height|max-height|overflow|clip|clip-path|inset|left|top|right|bottom|z-index)\s*:/
  // html[data-rest-wait] (hides the content while the deferred part loads) matches nothing until a view is opened, yet must be critical.
  const needed = (a: (typeof atoms)[number]) => a.selector.includes("data-rest-wait") || visible.has(atomKey(a)) || (inDom.has(atomKey(a)) && LAYOUT.test(a.body))
  // The list is by rule key (media + selector), so every rule sharing a key moves together: iterate until that is conflict-free.
  const keys = atoms.map(atomKey)
  const deferredKeys = new Set(atoms.filter((a) => !a.fixed && !needed(a)).map(atomKey))
  const want = atoms.map((a) => !a.fixed && !needed(a))
  let pulled = new Set<number>()
  for (;;) {
    const flags = atoms.map((a, i) => !a.fixed && deferredKeys.has(keys[i]))
    pulled = cascadeConflicts(atoms, flags, later)
    if (!pulled.size) break
    for (const i of pulled) deferredKeys.delete(keys[i])
  }
  const deferred = new Set<string>([...deferredKeys].map(ruleHash))
  const size = (pred: (i: number) => boolean) => atoms.reduce((n, a, i) => (pred(i) ? n + (a.fixed ?? `${a.selector}{${a.body}}`).length : n), 0)
  const dSize = size((i) => deferredKeys.has(keys[i]) && !atoms[i].fixed)
  console.log(`rules ${atoms.length}; unused on first paint ${want.filter(Boolean).length}; deferred ${deferred.size} keys (cascade check left ${pulled.size} conflicts)`)
  console.log(`bytes (minified): deferred ${dSize} of ${size(() => true)}`)
  if (flag === "--write") { await Bun.write(DEFERRED_FILE, JSON.stringify([...deferred].sort()) + "\n"); console.log("wrote", DEFERRED_FILE) }
}
