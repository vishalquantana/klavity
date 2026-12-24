// KD-3279 (BUG-12): the guided-tour library (driver.css / driver.min.js) loads only when a tour starts, not with every dashboard page.
import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"

const html = readFileSync(new URL("./public/dashboard.html", import.meta.url), "utf8")
const head = html.slice(0, html.indexOf("</head>"))

describe("dashboard tour library is lazy", () => {
  test("the <head> no longer links driver.css or driver.min.js", () => {
    expect(head).not.toMatch(/<link[^>]+driver\.css/)
    expect(head).not.toMatch(/<script[^>]+driver\.min\.js/)
  })
  test("the URLs stay in the HTML as double-quoted meta values so the server can add ?v=<hash>", () => {
    expect(head).toContain('<meta name="klav-driver-css" content="/vendor/driver.css"')
    expect(head).toContain('<meta name="klav-driver-js" content="/vendor/driver.min.js"')
  })
  test("startTour loads the library first, guards against a double start, and does not mark the tour seen when the load fails", () => {
    const i = html.indexOf("function startTour()")
    const fn = html.slice(i, html.indexOf("function runTour", i))
    expect(fn).toContain("running = true")
    expect(fn).toMatch(/loadDriver\(\)\.then\(function \(\) \{ runTour\(steps\) \}, function \(\) \{ running = false \}\)/)
    expect(fn).not.toContain("markSeen()")
    const run = html.slice(html.indexOf("function runTour"), html.indexOf("function runTour") + 700)
    expect(run).toContain("markSeen()")
  })
  test("loadDriver injects both files, shares one in-flight load, and can retry after a failure", () => {
    const i = html.indexOf("function loadDriver()")
    const fn = html.slice(i, html.indexOf("function startTour", i))
    expect(fn).toContain("if (driverFn()) return Promise.resolve()")
    expect(fn).toContain("if (driverLoad) return driverLoad")
    expect(fn).toContain("Promise.all([")
    expect(fn).toContain('createElement("link")')
    expect(fn).toContain('createElement("script")')
    expect(fn).toContain("driverLoad = null")
  })
})
