// @vitest-environment jsdom
//
// Unchecking "Attach console logs" is the reporter saying "do not send my logs". It used to clear
// consoleErrors ALONE, so the captured network requests (and performance entries) still rode along —
// and those are shown to the team under the ticket's own "Console logs" panel. A reporter who had
// deliberately withheld their logs still shipped a page's worth of request URLs.
//
// What the toggle governs is everything CAPTURED FROM THE PAGE. It does not govern who is reporting:
// identity/metadata are set deliberately by the host app via identify()/setMetadata(), and pageUrl /
// userAgent / screen + viewport are properties of the report itself, not log output.

import { describe, it, expect } from 'vitest'
import { withLogsWithheld, devtoolsLikelyOpen, shouldAttachLogs } from './widget'
import type { ReportContext } from '@klavity/core/types'

// A window whose viewport is `pane` px shorter/narrower than the window itself. ~110px of that gap is
// ordinary browser chrome (tabs + address bar) on every page, DevTools or not.
const win = (opts: { bottomPane?: number; sidePane?: number }) => ({
  outerWidth: 1600, innerWidth: 1600 - (opts.sidePane ?? 0),
  outerHeight: 1000, innerHeight: 1000 - 110 - (opts.bottomPane ?? 0),
})

function fullContext(): ReportContext {
  return {
    pageUrl: 'https://app.example.com/checkout',
    userAgent: 'Mozilla/5.0 Test',
    screenSize: '1920x1080',
    viewportSize: '1280x720',
    consoleErrors: [
      { message: 'TypeError: boom', level: 'error', timestamp: 1 },
      { message: '[Klavity] unknown icon: shield', level: 'warn', timestamp: 2 },
    ],
    networkFailures: [
      { url: 'https://api.example.com/v1/pay', status: 500, method: 'POST', timestamp: 3 },
      { url: 'https://api.example.com/v1/me', status: 200, method: 'GET', timestamp: 4 },
    ],
    perfEntries: [{ type: 'longtask', name: 'self', startMs: 10, durationMs: 120 }],
    identity: { id: 'u_42', email: 'user@acme.com' },
    metadata: { plan: 'pro' },
  } as ReportContext
}

describe('opting out of attaching logs', () => {
  it('withholds every kind of captured log, not just console output', () => {
    const ctx = withLogsWithheld(fullContext())
    expect(ctx.consoleErrors).toEqual([])
    // The regression: these used to survive the opt-out and show up under "Console logs" on the ticket.
    expect(ctx.networkFailures).toEqual([])
    expect(ctx.perfEntries).toBeUndefined()
  })

  it('keeps who is reporting and what the report is about', () => {
    const ctx = withLogsWithheld(fullContext())
    expect(ctx.identity).toEqual({ id: 'u_42', email: 'user@acme.com' })
    expect(ctx.metadata).toEqual({ plan: 'pro' })
    expect(ctx.pageUrl).toBe('https://app.example.com/checkout')
    expect(ctx.userAgent).toBe('Mozilla/5.0 Test')
    expect(ctx.screenSize).toBe('1920x1080')
    expect(ctx.viewportSize).toBe('1280x720')
  })

  it('leaves nothing loggable behind for the server to store', () => {
    // Whatever the shape grows, the opt-out must not serialize captured page activity. Catching it this
    // way means a newly captured field has to be considered here rather than silently riding along.
    const ctx = withLogsWithheld(fullContext())
    const json = JSON.stringify(ctx)
    expect(json).not.toContain('TypeError: boom')
    expect(json).not.toContain('unknown icon')
    expect(json).not.toContain('api.example.com/v1/pay')
    expect(json).not.toContain('api.example.com/v1/me')
    expect(json).not.toContain('longtask')
  })

  // The rule asked for: DevTools open AND ticked -> attach. Anything else -> do not.
  it('attaches logs only when DevTools is open AND the box is ticked', () => {
    expect(shouldAttachLogs(true, true)).toBe(true)     // open   + checked   -> attach
    expect(shouldAttachLogs(false, true)).toBe(false)   // open   + unchecked -> withhold
    expect(shouldAttachLogs(true, false)).toBe(false)   // closed + checked   -> withhold
    expect(shouldAttachLogs(false, false)).toBe(false)  // closed + unchecked -> withhold
  })

  it('is a no-op on a context that captured nothing', () => {
    const empty = { pageUrl: 'p', userAgent: 'u', screenSize: 's', viewportSize: 'v', consoleErrors: [], networkFailures: [] } as ReportContext
    expect(() => withLogsWithheld(empty)).not.toThrow()
    expect(withLogsWithheld(empty)).toMatchObject({ consoleErrors: [], networkFailures: [] })
  })
})

// Detecting DevTools has no API behind it — docking it shrinks the viewport without changing the window,
// which is what this reads. The failure modes matter more than the happy path, so they are pinned here.
describe('detecting an open DevTools pane', () => {
  it('reads a docked pane as open', () => {
    expect(devtoolsLikelyOpen(win({ bottomPane: 400 }))).toBe(true)   // docked to the bottom
    expect(devtoolsLikelyOpen(win({ sidePane: 500 }))).toBe(true)     // docked to the side
  })

  it('does not mistake ordinary browser chrome for DevTools', () => {
    // Tabs + address bar alone are ~110px: that must NOT read as open, or logs would always attach.
    expect(devtoolsLikelyOpen(win({}))).toBe(false)
    expect(devtoolsLikelyOpen({ outerWidth: 1600, innerWidth: 1584, outerHeight: 1000, innerHeight: 890 })).toBe(false)
  })

  it('a narrow pane stays below the threshold rather than guessing', () => {
    expect(devtoolsLikelyOpen(win({ bottomPane: 40 }))).toBe(false)
  })

  // Documented limit: DevTools popped out into its own window leaves the viewport untouched, so it reads
  // shut and logs are withheld. It fails toward withholding, never toward leaking.
  it('cannot see DevTools in a separate window (fails to withholding)', () => {
    expect(devtoolsLikelyOpen(win({}))).toBe(false)
  })

  it('never throws when there is no window at all', () => {
    expect(() => devtoolsLikelyOpen(undefined as any)).not.toThrow()
  })
})
