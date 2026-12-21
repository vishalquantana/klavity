// Real page data must never be erased by the icon-glyph heuristic.
//
// Reported on PX4: the Sims reviewed a capture where the Agreements card showed four rows reading only
// "Current" — every reference (C-TEST_9, COMM-TEST_6, C-TEST_16, C-JV_17) had been deleted from the image,
// along with document names like Completed_Actions_1736442562609. Cause: shouldBlankIconGlyph's GENERIC
// branch blanks any underscore-joined single token in a named font "we couldn't embed". Its safety valve is
// `embeddedFamilies.has(primary)` — but the Sims path renders with skipFonts:true, so embeddedFamilies is
// always EMPTY and the valve can never open. The guess therefore ran unchecked over real identifiers.
//
// Fix: the generic branch requires fontsAttempted !== false. Known icon FAMILIES are still blanked, because
// that test is on the family name and needs no embedding evidence.
import { describe, it, expect } from "vitest"
import { shouldBlankIconGlyph, isLigatureToken } from "./capture"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

const NONE = new Set<string>()
const APP_FONT = "Roboto, Arial, sans-serif"
/** The reference codes that disappeared from the PX4 Agreements card. */
const PX4_REFS = ["C-TEST_9", "COMM-TEST_6", "C-TEST_16", "C-JV_17"]

describe("icon-glyph blanking vs real page data", () => {
  it("the reported case: PX4 agreement references survive a skipFonts capture", () => {
    for (const text of PX4_REFS) {
      expect(isLigatureToken(text), `${text} looks like a ligature token`).toBe(true)   // why it was caught
      expect(shouldBlankIconGlyph({ fontFamily: APP_FONT, text, embeddedFamilies: NONE, fontsAttempted: false }),
        `${text} must not be erased`).toBe(false)
    }
  })

  it("other underscore-joined real data survives too", () => {
    for (const text of ["Completed_Actions_1736442562609", "test_action", "invoice_2024_final", "user_name"]) {
      expect(shouldBlankIconGlyph({ fontFamily: APP_FONT, text, embeddedFamilies: NONE, fontsAttempted: false })).toBe(false)
    }
  })

  it("known icon FONTS are still blanked even when fonts were skipped — the heuristic that has evidence", () => {
    for (const fam of ["Material Icons", "Material Symbols Outlined", "FontAwesome", "icomoon", "Glyphicons Halflings"]) {
      expect(shouldBlankIconGlyph({ fontFamily: fam, text: "check_circle", embeddedFamilies: NONE, fontsAttempted: false }),
        `${fam} ligature should still blank`).toBe(true)
    }
  })

  it("the Snap path is unchanged: with embedding attempted, the generic branch still fires", () => {
    expect(shouldBlankIconGlyph({ fontFamily: APP_FONT, text: "circle_call", embeddedFamilies: NONE, fontsAttempted: true })).toBe(true)
    // default (flag omitted) keeps the original behaviour for every existing caller
    expect(shouldBlankIconGlyph({ fontFamily: APP_FONT, text: "circle_call", embeddedFamilies: NONE })).toBe(true)
  })

  it("a successfully embedded face is never blanked, whatever the flag says", () => {
    const embedded = new Set(["material icons"])
    for (const attempted of [true, false]) {
      expect(shouldBlankIconGlyph({ fontFamily: "Material Icons", text: "check_circle", embeddedFamilies: embedded, fontsAttempted: attempted })).toBe(false)
    }
  })

  it("the Sims capture pins all three: fonts embedded, 1x, and the generic guess off", () => {
    const src = readFileSync(resolve(process.cwd(), "src/widget.ts"), "utf8")
    const helper = src.slice(src.indexOf("async function simsPageCapture"), src.indexOf("async function simsPageCapture") + 1400)
    expect(helper).toContain("blankGenericLigatures: false")  // identifiers are never deleted
    expect(helper).toContain("pixelRatio: 1")                 // a 1920x4214 page must not render at 2x
    // The OPTION must be absent (a comment may mention it): skipFonts:true is what caused the re-wrap.
    expect(helper).not.toMatch(/skipFonts\s*:/)
  })

  it("ordinary prose is untouched in every mode", () => {
    for (const text of ["Current", "Approved", "Hyderabad", "MDL 24544", "new name testing", "23 on 23 (testing)"]) {
      for (const attempted of [true, false]) {
        expect(shouldBlankIconGlyph({ fontFamily: APP_FONT, text, embeddedFamilies: NONE, fontsAttempted: attempted })).toBe(false)
      }
    }
  })
})
