import { describe, expect, test } from "bun:test"
import { atomKey, cascadeConflicts, parseCss, specificity, splitAtoms } from "./css-split"
import { deferredRules, dashboardCssParts, ruleHash, splitDashboardCss } from "./dashboard-css"
import { minifyCss } from "./page-assets"

describe("css-split (KD-3279)", () => {
  test("parseCss flattens @media and keeps other at-rules whole", () => {
    const atoms = parseCss('a{color:red}@media (max-width:600px){b{x:1}c,d{y:2}}@keyframes k{from{a:1}to{a:2}}@import "x.css";')
    expect(atoms.map((a) => [a.media, a.selector, a.fixed])).toEqual([
      [[], "a", undefined],
      [["@media (max-width:600px)"], "b", undefined],
      [["@media (max-width:600px)"], "c,d", undefined],
      [[], "", "@keyframes k{from{a:1}to{a:2}}"],
      [[], "", '@import "x.css";'],
    ])
  })
  test("braces and semicolons inside strings do not end a rule", () => {
    const atoms = parseCss('a::after{content:"}{;"}b{c:d}')
    expect(atoms.map((a) => a.selector)).toEqual(["a::after", "b"])
    expect(atoms[0].body).toBe('content:"}{;"')
  })
  test("splitAtoms keeps relative order and re-wraps media", () => {
    const atoms = parseCss("a{p:1}@media x{b{p:2}c{p:3}}d{p:4}")
    const out = splitAtoms(atoms, (a) => a.selector === "b" || a.selector === "d")
    expect(out.critical).toBe("a{p:1}@media x{c{p:3}}")
    expect(out.deferred).toBe("@media x{b{p:2}}d{p:4}")
  })
  test("specificity", () => {
    expect(specificity("#a .b:hover > li::before")).toEqual([1, 2, 2])
    expect(specificity('[data-theme="dark"] .x')).toEqual([0, 2, 0])
    expect(specificity(":where(.a) b")).toEqual([0, 0, 1])
    expect(specificity(":not(.a, #b)")).toEqual([1, 0, 0])
  })
  test("an earlier deferred rule that would now lose to a later one stays critical", () => {
    const atoms = parseCss(".a{color:red}.b{margin:0}.a{color:blue}")
    // deferring the first .a would put it after the second .a and flip the colour
    expect([...cascadeConflicts(atoms, [true, true, false])]).toEqual([0])
  })
  test("different specificity, other properties or other elements are safe to defer", () => {
    const atoms = parseCss(".x .a{color:red}.a{color:blue}.b{color:red}.c{margin:0}p{color:red}.d{color:blue}")
    expect(cascadeConflicts(atoms, [true, true, true, false, true, false]).size).toBe(0)
  })
  test("a deferred rule is pulled back when it conflicts with later critical CSS", () => {
    const atoms = parseCss(".a{color:red}")
    expect([...cascadeConflicts(atoms, [true], parseCss(".a{color:blue}"))]).toEqual([0])
  })
})

describe("dashboard.html main stylesheet split (KD-3279)", async () => {
  const html = await Bun.file(import.meta.dir + "/../public/dashboard.html").text()
  const { atoms, later } = dashboardCssParts(html)
  const deferred = deferredRules()

  test("the deferred list is not empty and every entry is a rule that exists", () => {
    expect(deferred.size).toBeGreaterThan(500)
    const keys = new Set(atoms.map((a) => ruleHash(atomKey(a))))
    const stale = [...deferred].filter((h) => !keys.has(h))
    // a few stale entries are harmless, but a large number means the list needs regenerating
    expect(stale.length).toBeLessThan(deferred.size * 0.05)
  })
  test("deferring those rules cannot change which rule wins (regenerate with scripts/dashboard-css-split.ts if this fails)", () => {
    const flags = atoms.map((a) => !a.fixed && deferred.has(ruleHash(atomKey(a))))
    expect(cascadeConflicts(atoms, flags, later).size).toBe(0)
  })
  test("the rule that hides the content while the rest of the CSS loads is critical (it matches nothing until a view is opened)", () => {
    const css = minifyCss(/<style>([\s\S]*?)<\/style>/.exec(html)![1])
    const { critical, deferred: def } = splitDashboardCss(css)
    expect(critical).toContain("html[data-rest-wait] .content")
    expect(def).not.toContain("data-rest-wait")
  })
  test("critical + deferred hold every rule exactly once", () => {
    const css = minifyCss(/<style>([\s\S]*?)<\/style>/.exec(html)![1])
    const { critical, deferred: def } = splitDashboardCss(css)
    expect(def.length).toBeGreaterThan(100_000)
    const norm = (s: string) => parseCss(s).map((a) => atomKey(a) + "{" + (a.fixed ?? a.body)).sort()
    expect(norm(critical + def)).toEqual(norm(css))
  })
})
