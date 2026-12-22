// @vitest-environment jsdom
// Bug: the live Sim launcher pill ("Sim is analysing this page…", bottom-right fixed) was getting baked
// into the Sim-review screenshot itself, overlapping the host page's own UI in the captured image.
// Root cause: widget.ts's `notKlavityChrome` filter (passed to safeToPngFullPage/safeToPngViewport for both
// the Sim-review capture and the bug-report capture) only drops a node whose id is widget.ts's own
// "klavity-widget-host", or that carries [data-klavity-ui] — neither of which sims-live.ts's hostEl/overlayEl
// (id "klav-sims-live" / "klav-sims-overlay") ever had, so the renderer walked straight into them.
import { afterEach, describe, expect, it } from "vitest"
import { SimsLive } from "./sims-live"

const SIM = { id: "sim_a", name: "Alex Walker", initials: "AW", accent: "#7c3aed" }

afterEach(() => SimsLive.undeploy())

describe("sims-live hosts are marked for exclusion from page captures", () => {
  it("the launcher/panel shadow host carries data-klavity-ui", () => {
    SimsLive.deploy("all", [SIM])
    const host = document.querySelector("#klav-sims-live")
    expect(host).not.toBeNull()
    expect(host!.getAttribute("data-klavity-ui")).toBe("sims-live")
  })

  it("the jump-to halo overlay carries data-klavity-ui (ensureOverlay() runs as part of deploy())", () => {
    SimsLive.deploy("all", [SIM])
    const overlay = document.querySelector("#klav-sims-overlay")
    expect(overlay).not.toBeNull()
    expect(overlay!.getAttribute("data-klavity-ui")).toBe("sims-live-overlay")
  })
})
