// @vitest-environment jsdom
// KLA-602(a): a finished "Record me" recording drops STRAIGHT into the photos/videos gallery as a selected,
// removable video tile (reusing the KLA-591 video-tile look) — no separate Preview→Attach modal, no text chip.

import { describe, it, expect, beforeEach, vi } from "vitest"
import { buildModal } from "./modal"

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function modalShadow(): ShadowRoot {
  for (const el of Array.from(document.body.children) as HTMLElement[]) {
    if (el.shadowRoot) return el.shadowRoot
  }
  throw new Error("no modal shadow root found")
}

beforeEach(() => { document.body.innerHTML = "" })

// ── KLA-602(a): recording → gallery video tile ─────────────────────────────────────────────────────────
describe("KLA-602(a) recording auto-adds to the gallery as a selected, removable video tile", () => {
  const recCbs = (onRecord: any) => ({
    onCaptureFull: vi.fn().mockResolvedValue({ dataUrl: "data:image/png;base64,FULL", quality: "rendered" as const }),
    onClose: vi.fn(),
    onSubmit: vi.fn().mockResolvedValue({ issueKey: "KLA-1", issueUrl: "" }),
    allowRecording: true,
    onRecord,
  })
  const fakeRecording = () => ({
    id: "rec_1", dataUrl: "data:video/webm;base64,AAAA", mime: "video/webm",
    durationMs: 12000, bytes: 2048, width: 1280, height: 720, screenOnly: false,
  })

  it("stopping a recording drops it into the strip as an active video tile with play + Re-record + Remove — NO preview/chip", async () => {
    const onRecord = vi.fn().mockResolvedValue(fakeRecording())
    buildModal("bug", recCbs(onRecord) as any, { theme: "light" } as any)
    const shadow = modalShadow()
    // The finished recording resolves through onRecord (the recorder no longer gates on a Preview→Attach modal).
    ;(shadow.getElementById("klavity-record") as HTMLButtonElement).click()
    await wait(30)
    expect(onRecord).toHaveBeenCalledTimes(1)
    // It renders as a KLA-591-style video TILE in the unified strip — not the old text chip / recordings box.
    const tile = shadow.querySelector(".klavity-strip .kl-rec-tile") as HTMLElement | null
    expect(tile).not.toBeNull()
    expect(tile!.classList.contains("kl-video-thumb")).toBe(true)
    expect(tile!.querySelector("video")).not.toBeNull()          // inline play (poster/first frame)
    expect(tile!.classList.contains("kl-thumb-active")).toBe(true) // auto-selected as the hero
    expect(tile!.querySelector(".kl-rerec")).not.toBeNull()        // Re-record affordance
    expect(tile!.querySelector(".klavity-rm")).not.toBeNull()      // removable
    // The selected recording owns the hero as an inline <video controls> preview.
    expect(shadow.querySelector("#klavity-hero-stage video")).not.toBeNull()
    // The old separate recordings chip row is gone entirely.
    expect(shadow.getElementById("klavity-recordings")).toBeNull()
    expect(shadow.querySelector(".kl-rec-chip")).toBeNull()
  })

  it("the reporter can delete the recording from the gallery", async () => {
    const onRecord = vi.fn().mockResolvedValue(fakeRecording())
    buildModal("bug", recCbs(onRecord) as any, { theme: "light" } as any)
    const shadow = modalShadow()
    ;(shadow.getElementById("klavity-record") as HTMLButtonElement).click()
    await wait(30)
    expect(shadow.querySelector(".kl-rec-tile")).not.toBeNull()
    ;(shadow.querySelector(".kl-rec-tile .klavity-rm") as HTMLButtonElement).click()
    await wait(10)
    expect(shadow.querySelector(".kl-rec-tile")).toBeNull()
    // Hero falls back to the empty state (no shots, no recording).
    expect(shadow.querySelector("#klavity-hero-stage video")).toBeNull()
  })

  it("a recording-only report is valid evidence and submits with the dedicated `recordings` field", async () => {
    const onRecord = vi.fn().mockResolvedValue(fakeRecording())
    const cbs = recCbs(onRecord)
    buildModal("bug", cbs as any, { theme: "light" } as any)
    const shadow = modalShadow()
    ;(shadow.getElementById("klavity-record") as HTMLButtonElement).click()
    await wait(30)
    const submit = shadow.getElementById("klavity-submit") as HTMLButtonElement
    expect(submit.disabled).toBe(false) // recording = evidence → submit enabled with no typed prose
    submit.click()
    await wait(40)
    expect(cbs.onSubmit).toHaveBeenCalledTimes(1)
    const payload = cbs.onSubmit.mock.calls[0][0]
    expect(Array.isArray(payload.recordings)).toBe(true)
    expect(payload.recordings.length).toBe(1)
    expect(payload.recordings[0].id).toBe("rec_1")
  })

  it("deduplicates recordings so identical recording is not added twice ('double time')", async () => {
    const onRecord = vi.fn().mockResolvedValue(fakeRecording())
    const ctrl = buildModal("bug", recCbs(onRecord) as any, { theme: "light" } as any)
    const shadow = modalShadow()
    ;(shadow.getElementById("klavity-record") as HTMLButtonElement).click()
    await wait(30)
    expect(shadow.querySelectorAll(".klavity-strip .kl-rec-tile").length).toBe(1)

    // A second record with same ID updates in place, never duplicates tiles
    ;(shadow.getElementById("klavity-record") as HTMLButtonElement).click()
    await wait(30)
    expect(shadow.querySelectorAll(".klavity-strip .kl-rec-tile").length).toBe(1)
    ctrl.close()
  })

  it("mounts hero video cleanly without triggering download error fallback", async () => {
    const rec = fakeRecording()
    const onRecord = vi.fn().mockResolvedValue(rec)
    const ctrl = buildModal("bug", recCbs(onRecord) as any, { theme: "light" } as any)
    const shadow = modalShadow()
    ;(shadow.getElementById("klavity-record") as HTMLButtonElement).click()
    await wait(30)
    const heroVid = shadow.querySelector("#klavity-hero-stage video") as HTMLVideoElement | null
    expect(heroVid).not.toBeNull()
    const errEl = shadow.querySelector("#klavity-hero-stage .kl-hero-verror") as HTMLElement | null
    expect(errEl).not.toBeNull()
    expect(errEl!.style.display).toBe("none")
    ctrl.close()
  })
})
