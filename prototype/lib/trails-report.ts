// Task 2: Walk Report data gatherer + branded HTML renderer.
// Pure: no DOM dependencies, no <script> in output, all strings HTML-escaped.
import type { Trail, Walk, RunStep, Finding, WalkJudgment } from "./trails-types"
import { resolveBranding, brandingFooterHtml, type ResolvedBranding } from "./trails-branding"
import { SCREENSHOT_WITHHELD_NOTICE } from "./data-masking"
import { groupByUserStep, parseUserSteps } from "./user-step-groups"
import { stepFailureMessage } from "./step-failure-message"

// ---------------------------------------------------------------------------
// Exported types
// ---------------------------------------------------------------------------

type ReportStep = RunStep & { screenshotUrl?: string; screenshotError?: string }

export interface WalkReportData {
  trail: Trail
  walk: Walk
  steps: ReportStep[]
  findings: Finding[]
  /** KLA-73 / JTBD 7.6: persona-voiced verdict on this walk's findings. Null when none was run. */
  judgment?: WalkJudgment | null
  projectName?: string
  /** URL where the rrweb replay segments can be fetched (auth'd or share-token'd). Present only when a replay was captured. */
  replayUrl?: string
  /** Per-project agency branding (KLAVITYKLA-223). Resolved to render-ready defaults; unbranded projects render as before. */
  branding?: ResolvedBranding
  /**
   * The test case's own numbered steps, each with the recorded actions that carry it out ("Type "x" into "First Name"").
   * `step` = index into `steps` of that action's result, or null when the run never reached it. Absent when the
   * recording has no step tags; the report then lists the run's actions as before.
   */
  userSteps?: ReportUserStep[]
}
export interface ReportUserStep { n: number; text: string | null; verdict: string | null; actions: { label: string; step: number | null }[] }

// Same wording as the AutoSims test case results (public/vendor/autosim-projects.js stepText).
function actionLabel(action: string, value: string | null, target: any, checkpoint: any): string {
  const v = String(value ?? "").replace(/\{\{cred:([^:}]+):([^}]+)\}\}/g, (_m, n, f) => `[${n}'s ${f}]`)
  const tn = target ? (target.accessibleName || target.text || target.testId || (target.inputType ? target.inputType + " field" : null) || target.role || null) : null
  const t = tn ? `"${tn}"` : "the element"
  switch (action) {
    case "navigate": return `Open ${v}`
    case "click": return `Click ${t}`
    case "type": return `Type ${v ? `"${v}" ` : ""}into ${t}`
    case "select": return `Select "${v}" in ${t}`
    case "assert": return `Check: ${checkpoint?.description || v || t}`
    case "wait": return `Wait ${v ? v + " ms" : ""}`
    case "waitForSelector": return `Wait for ${t}`
    case "hover": return `Hover ${t}`
    case "keyPress": return `Press ${v}`
    case "clearField": return `Clear ${t}`
    case "upload": return `Upload ${v} to ${t}`
    case "pauseForSecret": return `Ask for ${v || "a code"}`
    default: return `${action}${v ? " " + v : ""}`
  }
}

// ---------------------------------------------------------------------------
// Data gatherer
// ---------------------------------------------------------------------------

export async function gatherWalkReport(
  projectId: string,
  runId: string,
  opts?: { presign?: (key: string) => string; replayUrl?: string; withholdScreenshots?: boolean },
): Promise<WalkReportData | null> {
  const { getWalk, listRunSteps, listFindings, getTrail, getWalkJudgment } = await import("./trails")

  // IDOR guard: getWalk is project-scoped
  const walk = await getWalk(projectId, runId)
  if (!walk) return null

  const trail = await getTrail(projectId, walk.trailId)
  if (!trail) return null

  // A replay typed fresh parameter values: name its steps with those, not the recorded ones.
  const { db } = await import("./db")
  const { runSwapFromJson, swapValues } = await import("./test-params")
  const swapRow: any = (await db!.execute({ sql: `SELECT param_swap_json FROM trail_runs WHERE project_id=? AND id=?`, args: [projectId, runId] }).catch(() => null))?.rows[0]
  const runSwap = runSwapFromJson(swapRow?.param_swap_json)
  const rawSteps = swapValues(await listRunSteps(projectId, runId), runSwap)

  const steps: ReportStep[] = await Promise.all(rawSteps.map(async (rs) => {
    const ev = rs.evidence as Record<string, unknown> | null
    const key = ev?.screenshotKey as string | undefined
    if (key) {
      // KLAVITYKLA-363: under PII masking the image is withheld, so don't resolve it at all —
      // never fetch the bytes we're only going to throw away. maskWalkReportData enforces the
      // same thing again downstream for any caller that skips this option.
      if (opts?.withholdScreenshots) {
        return { ...rs, screenshotError: SCREENSHOT_WITHHELD_NOTICE }
      }
      const shot = await resolveReportScreenshot(key, opts)
      return { ...rs, ...shot }
    }
    return { ...rs }
  }))

  // Filter findings to this walk's runId
  const allFindings = await listFindings(projectId)
  const findings = allFindings.filter((f) => f.runId === runId)

  // KLA-73 / JTBD 7.6: the persona-voiced verdict for this walk (best-effort; null when unjudged).
  const judgment = await getWalkJudgment(projectId, runId).catch(() => null)

  // Optional project name — best-effort, not critical
  let projectName: string | undefined
  try {
    const { projectById } = await import("./db")
    const proj = await projectById(projectId)
    projectName = proj?.name ?? undefined
  } catch {
    // ignore — projectName is optional
  }

  // KLAVITYKLA-223: per-project agency branding. Best-effort — unbranded default on any miss.
  const { getProjectBranding } = await import("./trails-branding")
  const branding = await getProjectBranding(projectId).catch(() => resolveBranding(null))

  const intent = runSwap ? swapValues(trail.intent, runSwap) : trail.intent
  // The test case's numbered steps with their actions, in the script's order (actions this run never reached included).
  let userSteps: ReportUserStep[] | undefined
  try {
    const ts = await db!.execute({ sql: `SELECT id, action, action_value, target_json, checkpoint_json, user_step FROM trail_steps WHERE project_id=? AND trail_id=? ORDER BY idx`, args: [projectId, walk.trailId] })
    const pj = (j: unknown) => { try { return j ? JSON.parse(String(j)) : null } catch { return null } }
    const rows = swapValues(ts.rows.map((r: any) => ({
      id: String(r.id), userStep: r.user_step == null ? null : Number(r.user_step),
      label: actionLabel(String(r.action), r.action_value == null ? null : String(r.action_value), pj(r.target_json), pj(r.checkpoint_json)),
    })), runSwap)
    const at = new Map(steps.map((s, i) => [s.stepId, i]))
    const acts = rows.map((r) => { const i = at.get(r.id); const rs = i == null ? null : steps[i]; return { ...r, step: i ?? null, verdict: rs ? String(rs.verdict) : null, healed: !!rs?.healed } })
    const incomplete = (await (await import("./autosim-projects")).incompleteTrailIds(projectId, [walk.trailId])).has(walk.trailId)   // KD-3222
    const groups = groupByUserStep(acts, parseUserSteps(intent), { incomplete, finished: ["green", "amber", "red"].includes(String((walk as any).status)) })
    if (groups) userSteps = groups.map((g) => ({ n: g.n, text: g.text, verdict: g.verdict, actions: g.actionIdx.map((i) => ({ label: acts[i].label, step: acts[i].step })) }))
  } catch { /* best-effort: the per-action list below still renders */ }

  return { trail: { ...trail, intent: intent.replace(/\s*\(Progress tagging:[\s\S]*$/, "") }, walk, steps, findings, judgment, projectName, replayUrl: opts?.replayUrl, branding, userSteps }
}

async function resolveReportScreenshot(
  key: string,
  opts?: { presign?: (key: string) => string },
): Promise<Pick<ReportStep, "screenshotUrl" | "screenshotError">> {
  try {
    const url = opts?.presign ? opts.presign(key) : await screenshotDataUrl(key)
    if (usableScreenshotUrl(url)) return { screenshotUrl: url }
    return { screenshotError: "Screenshot could not be loaded." }
  } catch {
    return { screenshotError: "Screenshot could not be loaded." }
  }
}

async function screenshotDataUrl(key: string): Promise<string> {
  const { getObjectBytes } = await import("./s3")
  const obj = await getObjectBytes(key)
  const contentType = obj.contentType && obj.contentType.startsWith("image/") ? obj.contentType : "image/png"
  return `data:${contentType};base64,${Buffer.from(obj.bytes).toString("base64")}`
}

function usableScreenshotUrl(url: string): boolean {
  return url.startsWith("data:image/") || url.startsWith("https://")
}

// ---------------------------------------------------------------------------
// HTML escape helper — no DOM dependency
// ---------------------------------------------------------------------------

function esc(s: string | null | undefined): string {
  if (s == null) return ""
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------

/**
 * KD-3295: split a test case objective into the points it was written as. Objectives are usually numbered lines
 * ("1. Log in…\n2. Security code…"), which HTML collapsed into one paragraph. Returns [] for a single plain sentence
 * (shown as prose). Each point keeps its own marker text ("6." / "-") as `marker`, so the reader sees the numbers
 * exactly as written; an unmarked line gets a bullet. Numbered steps typed on ONE line ("1. a 2. b") are split too.
 */
export function objectivePoints(intent: string | null | undefined): { marker: string; text: string }[] {
  const raw = String(intent ?? "").replace(/\r\n?/g, "\n").trim()
  if (!raw) return []
  let lines = raw.split("\n").map((l) => l.trim()).filter(Boolean)
  if (lines.length === 1 && /^1[.)]\s/.test(lines[0])) lines = lines[0].split(/\s+(?=\d{1,2}[.)]\s)/)
  if (lines.length < 2) return []
  return lines.map((l) => {
    const m = l.match(/^(\d{1,3}[.)]|[-*\u2022])\s+(.*)$/)
    return m ? { marker: m[1] === "*" || m[1] === "-" ? "\u2022" : m[1], text: m[2] } : { marker: "\u2022", text: l }
  })
}

export function renderWalkReportHtml(
  data: WalkReportData,
  opts: { baseUrl: string; generatedAt: number; replayUrl?: string },
): string {
  const { trail, walk, steps, findings, projectName } = data
  const judgment = data.judgment ?? null
  const { baseUrl, generatedAt, replayUrl } = opts

  const base = baseUrl.replace(/\/$/, "")

  // KLAVITYKLA-223: agency branding — logo + accent skin the header, and the footer carries the
  // "Monitored by <Agency> · powered by Klavity" PLG line (or agency-only under white-label).
  // Unbranded projects fall back to Klavity's own default accent + wordmark, rendering as before.
  const branding = data.branding ?? resolveBranding(null)
  const accent = branding.accent

  // Verdict color tokens matching trails.html tokens
  const verdictColor: Record<string, string> = {
    green: "#10b981",
    amber: "#f59e0b",
    red: "#e11d48",
    skip: "#9ca3af",
    running: "#9ca3af",
  }
  const verdictBg: Record<string, string> = {
    green: "rgba(16,185,129,.14)",
    amber: "rgba(245,158,11,.16)",
    red: "rgba(225,29,72,.14)",
    skip: "rgba(156,163,175,.12)",
    running: "rgba(156,163,175,.12)",
  }
  const wVerdict = (walk.status as string) in verdictColor ? (walk.status as string) : "skip"
  const wColor = verdictColor[wVerdict] ?? "#9ca3af"
  const wBg = verdictBg[wVerdict] ?? "rgba(156,163,175,.12)"

  // Duration
  const durationMs = walk.finishedAt != null ? walk.finishedAt - walk.startedAt : null
  const durationStr = durationMs != null ? `${(durationMs / 1000).toFixed(1)}s` : "—"

  // Heal count
  const healedCount = steps.filter((s) => s.healed).length

  // Date formatting
  const startDate = new Date(walk.startedAt).toISOString().replace("T", " ").slice(0, 19) + " UTC"
  const genDate = new Date(generatedAt).toISOString().replace("T", " ").slice(0, 19) + " UTC"

  // Klavity wordmark SVG (inline, derived from favicon.svg)
  const wordmarkSvg = `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" width="32" height="32" style="border-radius:8px;display:inline-block;vertical-align:middle">
  <rect width="48" height="48" rx="11" fill="#1a1023"/>
  <g fill="white">
    <circle cx="15" cy="9" r="2"/>
    <circle cx="11" cy="16" r="2"/>
    <circle cx="10" cy="24" r="2"/>
    <circle cx="11" cy="32" r="2"/>
    <circle cx="15" cy="39" r="2"/>
    <circle cx="33" cy="9" r="2"/>
    <circle cx="37" cy="16" r="2"/>
    <circle cx="38" cy="24" r="2"/>
    <circle cx="37" cy="32" r="2"/>
    <circle cx="33" cy="39" r="2"/>
  </g>
  <g stroke="white" stroke-width="1.6" stroke-linecap="round" opacity="0.35">
    <line x1="15" y1="9" x2="33" y2="9"/>
    <line x1="11" y1="16" x2="37" y2="16"/>
    <line x1="10" y1="24" x2="38" y2="24"/>
    <line x1="11" y1="32" x2="37" y2="32"/>
    <line x1="15" y1="39" x2="33" y2="39"/>
  </g>
</svg>`

  // Step rows
  const stepRowHtml = (s: ReportStep, num: string, label?: string) => {
    const ev = s.evidence as Record<string, unknown> | null
    const sVerdict = (s.verdict as string) in verdictColor ? (s.verdict as string) : "skip"
    const sColor = verdictColor[sVerdict] ?? "#9ca3af"
    const sBg = verdictBg[sVerdict] ?? "rgba(156,163,175,.12)"

    const selector = (ev?.selector ?? ev?.toSelector ?? ev?.fromSelector ?? null) as string | null
    const rationale = (ev?.rationale ?? ev?.reason ?? null) as string | null
    const checkpoint = (ev?.checkpoint ?? null) as string | null
    const fromSel = (ev?.fromSelector ?? null) as string | null
    const toSel = (ev?.toSelector ?? null) as string | null
    const imgUrl = s.screenshotUrl ?? null
    const imgError = s.screenshotError ?? null

    let healDiff = ""
    if (s.healed && fromSel && toSel) {
      healDiff = `
      <div style="margin-top:8px;background:#f8f8fb;border-radius:6px;padding:8px 10px;font-family:monospace;font-size:11px;color:#555">
        <div><span style="color:#e11d48">- ${esc(fromSel)}</span></div>
        <div><span style="color:#10b981">+ ${esc(toSel)}</span></div>
      </div>`
    }

    // KD-3295: .kr-shot caps the height in print so a step's text + its screenshot always fit on ONE PDF page
    // (a full-page capture used to be taller than A4 and got cut across pages, away from its step text).
    const screenshotHtml = imgUrl
      ? `<div style="margin-top:10px"><img class="kr-shot" src="${esc(imgUrl)}" alt="Step ${s.idx + 1} screenshot" style="max-width:100%;border-radius:6px;border:1px solid #e5e7eb" /></div>`
      : imgError
        ? `<div style="margin-top:10px;border:1px dashed #d1d5db;border-radius:6px;padding:10px 12px;background:#f9fafb;color:#6b7280;font-size:12px">${esc(imgError)}</div>`
      : ""

    const checkpointHtml = checkpoint
      ? `<div style="margin-top:6px;font-size:12px;color:#6b7280"><strong>Checkpoint:</strong> ${esc(checkpoint)}</div>`
      : ""

    // KD-3262: a FAILED step says why, in words (the failed check and the AI's explanation, or the recorded error) - not a bare code.
    const failMsg = sVerdict === "red" ? stepFailureMessage(ev) : null
    const rationaleHtml = failMsg
      ? `<div style="margin-top:6px;font-size:12px;color:#b91c1c">${esc(failMsg)}</div>`
      : rationale
        ? `<div style="margin-top:6px;font-size:12px;color:#6b7280">${esc(rationale)}</div>`
        : ""

    return `
    <tr style="border-bottom:1px solid #f3f4f6">
      <td style="padding:12px 8px;font-family:monospace;font-size:12px;color:#9ca3af;white-space:nowrap;vertical-align:top">${esc(num)}</td>
      <td style="padding:12px 8px;vertical-align:top">
        <div style="font-family:monospace;font-size:12px;font-weight:600;color:#111">${esc(label ?? (ev?.action as string) ?? "—")}</div>
        ${selector ? `<code style="display:block;margin-top:4px;font-size:11px;color:#6366f1;background:#f0f0ff;padding:2px 5px;border-radius:4px;word-break:break-all">${esc(selector)}</code>` : ""}
        ${checkpointHtml}
        ${rationaleHtml}
        ${healDiff}
        ${screenshotHtml}
      </td>
      <td style="padding:12px 8px;white-space:nowrap;vertical-align:top">
        <span style="display:inline-block;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:12px;background:${esc(sBg)};color:${esc(sColor)}">${esc(s.tier)}</span>
      </td>
      <td style="padding:12px 8px;white-space:nowrap;vertical-align:top">
        <span style="display:inline-block;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:12px;background:${esc(sBg)};color:${esc(sColor)}">${esc(s.verdict)}</span>
        ${s.healed ? '<span style="margin-left:4px;font-size:10px;color:#f59e0b">(healed)</span>' : ""}
      </td>
    </tr>`
  }
  // The test case's own numbered steps (as the user wrote them, with this run's values), each followed by its actions.
  const pill = (v: string | null) => {
    const k = v && v in verdictColor ? v : "skip"
    return `<span style="display:inline-block;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:12px;background:${esc(verdictBg[k])};color:${esc(verdictColor[k])}">${esc(v ?? "not run")}</span>`
  }
  const userSteps = data.userSteps ?? null
  // KD-3295: each test-case step is its own <tbody class="kr-step"> so the PDF keeps the step's heading, its actions and
  // their screenshots on one page when they fit, and the heading row never sits alone at a page bottom (kr-step-head).
  const stepRows = userSteps
    ? userSteps.map((g) => `<tbody class="kr-step">
    <tr class="kr-step-head" style="background:#f9fafb;border-top:2px solid #e5e7eb">
      <td style="padding:10px 8px;font-family:monospace;font-size:12px;color:#111;font-weight:700;vertical-align:top">${g.n}</td>
      <td colspan="2" style="padding:10px 8px;font-size:13px;font-weight:600;color:#111">${esc(g.text ?? `Step ${g.n}`)}${g.actions.length ? "" : ' <span style="font-weight:400;color:#9ca3af">(no browser action needed)</span>'}</td>
      <td style="padding:10px 8px;white-space:nowrap;vertical-align:top">${pill(g.verdict)}</td>
    </tr>` + g.actions.map((a, k) => {
        const num = `${g.n}${String.fromCharCode(97 + (k % 26))}`
        if (a.step != null && steps[a.step]) return stepRowHtml(steps[a.step], num, a.label)
        return `
    <tr style="border-bottom:1px solid #f3f4f6">
      <td style="padding:12px 8px;font-family:monospace;font-size:12px;color:#9ca3af;vertical-align:top">${esc(num)}</td>
      <td colspan="2" style="padding:12px 8px;font-family:monospace;font-size:12px;color:#9ca3af">${esc(a.label)}</td>
      <td style="padding:12px 8px;white-space:nowrap;vertical-align:top">${pill(null)}</td>
    </tr>`
      }).join("") + `
  </tbody>`).join("")
    : steps.length ? `<tbody>${steps.map((s) => stepRowHtml(s, String(s.idx + 1))).join("")}</tbody>` : ""

  // Findings section
  const findingKindColor: Record<string, string> = {
    regression: "#e11d48",
    visual: "#6366f1",
    amber_heal: "#f59e0b",
  }
  const findingKindBg: Record<string, string> = {
    regression: "rgba(225,29,72,.1)",
    visual: "rgba(99,102,241,.1)",
    amber_heal: "rgba(245,158,11,.12)",
  }

  const findingsHtml = findings.length === 0
    ? '<p style="color:#9ca3af;font-size:14px;padding:16px 0">No findings for this walk.</p>'
    : findings.map((f) => {
        const fColor = findingKindColor[f.kind] ?? "#6b7280"
        const fBg = findingKindBg[f.kind] ?? "rgba(107,114,128,.1)"
        const quoteHtml = f.groundQuote
          ? `<blockquote style="margin:8px 0 0;border-left:3px solid #e5e7eb;padding:6px 10px;color:#6b7280;font-size:13px;line-height:1.5">${esc(f.groundQuote)}</blockquote>`
          : ""
        return `
      <div style="margin-bottom:12px;padding:14px 16px;background:#f9fafb;border-radius:10px;border:1px solid #f3f4f6">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
          <span style="font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:12px;background:${esc(fBg)};color:${esc(fColor)}">${esc(f.kind)}</span>
          <span style="margin-left:auto;font-family:monospace;font-size:11px;color:#9ca3af">${Math.round(f.confidence * 100)}%</span>
        </div>
        <div style="font-weight:600;font-size:14.5px;line-height:1.4;color:#111">${esc(f.title)}</div>
        ${quoteHtml}
      </div>`
      }).join("")

  // Persona Judgment — KLA-73 / JTBD 7.6. The client-voiced verdict ("your AI customer walked
  // the flow and says…") rendered above the engineer-facing step/finding detail. Verdict pills use
  // the same green/amber/rose language as the walk page. Degrades to nothing when unjudged.
  const verdictLabel: Record<string, string> = {
    valid: "valid",
    false_positive: "false positive",
    clarify: "needs clarification",
  }
  const verdictPillColor: Record<string, string> = {
    valid: "#10b981",
    false_positive: "#e11d48",
    clarify: "#f59e0b",
  }
  const verdictPillBg: Record<string, string> = {
    valid: "rgba(16,185,129,.12)",
    false_positive: "rgba(225,29,72,.10)",
    clarify: "rgba(245,158,11,.14)",
  }
  const judgmentHtml = judgment
    ? (() => {
        const pills = (judgment.verdicts || [])
          .map((v) => {
            const c = verdictPillColor[v.verdict] ?? "#6b7280"
            const bg = verdictPillBg[v.verdict] ?? "rgba(107,114,128,.1)"
            const label = verdictLabel[v.verdict] ?? v.verdict
            return `<span style="display:inline-block;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:3px 9px;border-radius:12px;background:${esc(bg)};color:${esc(c)};margin:0 6px 6px 0">${esc(label)}</span>`
          })
          .join("")
        return `
<div style="margin-bottom:24px;padding:16px 18px;background:#f5f5ff;border:1px solid #e0e0ff;border-radius:12px">
  <div style="font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:${esc(accent)};margin-bottom:8px">Persona Verdict</div>
  <div style="font-size:13px;color:#4b5563;margin-bottom:${judgment.overallNote ? "10px" : "0"}">Judged by <strong style="color:#111">${esc(judgment.personaName)}</strong></div>
  ${judgment.overallNote ? `<blockquote style="margin:0 0 10px;border-left:3px solid ${esc(accent)};padding:8px 14px;background:#fff;border-radius:0 8px 8px 0;color:#374151;font-size:14px;line-height:1.5">${esc(judgment.overallNote)}</blockquote>` : ""}
  ${pills ? `<div style="margin-top:2px">${pills}</div>` : ""}
</div>`
      })()
    : ""

  // Font face declarations — absolute URLs so Chromium can fetch them
  const fontFaces = `
@font-face {
  font-family: 'Fraunces';
  font-style: normal;
  font-weight: 300 900;
  font-display: swap;
  src: url('${base}/fonts/fraunces-300-900-normal-latin.woff2') format('woff2');
}
@font-face {
  font-family: 'Hanken Grotesk';
  font-style: normal;
  font-weight: 300 800;
  font-display: swap;
  src: url('${base}/fonts/hanken-grotesk-300-800-normal-latin.woff2') format('woff2');
}`

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Walk Report: ${esc(trail.name)} | Klavity AutoSims</title>
<style>
${fontFaces}
*{margin:0;padding:0;box-sizing:border-box}
@page{margin:14mm}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{font-family:'Hanken Grotesk',system-ui,sans-serif;color:#111;background:#fff;line-height:1.5;font-size:14px}
h1,h2,h3{font-family:'Fraunces',Georgia,serif;letter-spacing:-.02em}
code{font-family:monospace}
.page-break{page-break-before:always}
tr{page-break-inside:avoid;break-inside:avoid}
/* KD-3295: keep a step's text with its screenshot in the PDF. A whole step (heading + actions + screenshots) stays on
   one page when it fits; when it can't, the heading still never ends a page without its first action under it, and
   each action row (label + screenshot) stays whole. The screenshot height cap is what guarantees a row CAN fit:
   A4 minus the 14mm margins leaves ~269mm, so 175mm leaves room for the repeated table header, the step heading
   and the action's text above the image. */
.kr-step{page-break-inside:avoid;break-inside:avoid}
.kr-step-head{page-break-after:avoid;break-after:avoid}
@media print{.kr-shot{max-height:175mm;width:auto;height:auto;object-fit:contain}}
</style>
</head>
<body>

<!-- Cover header (agency-branded when configured) -->
<div style="padding:24px 0 20px;border-bottom:2px solid ${esc(accent)};margin-bottom:28px;display:flex;align-items:center;gap:12px">
  ${branding.logoDataUrl
    ? `<img src="${esc(branding.logoDataUrl)}" alt="${esc(branding.name || "Agency")} logo" style="height:32px;max-width:140px;border-radius:8px;display:inline-block;vertical-align:middle;object-fit:contain" />`
    : wordmarkSvg}
  <div>
    <div style="font-family:'Fraunces',Georgia,serif;font-size:20px;font-weight:600;letter-spacing:-.02em">${esc(branding.name || "Klavity")}</div>
    <div style="font-size:11px;color:#9ca3af;font-family:monospace;letter-spacing:.04em;text-transform:uppercase">AutoSims Walk Report</div>
  </div>
</div>

<!-- Trail name + verdict banner -->
<div style="margin-bottom:24px">
  <h1 style="font-size:28px;font-weight:500;line-height:1.2;margin-bottom:8px">${esc(trail.name)}</h1>
  <div style="display:inline-block;padding:8px 20px;border-radius:10px;background:${esc(wBg)};color:${esc(wColor)};font-family:monospace;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">${esc(walk.status)}</div>
</div>

<!-- Objective blockquote (KD-3295: point-wise when the objective was written as points) -->
${(() => {
  const pts = objectivePoints(trail.intent)
  const box = `margin-bottom:24px;border-left:3px solid ${esc(accent)};padding:10px 16px;background:#f5f5ff;border-radius:0 8px 8px 0;color:#374151;font-size:14px`
  if (!pts.length) return `<blockquote style="${box};font-style:italic">
  <strong>Objective:</strong> ${esc(trail.intent)}
</blockquote>`
  return `<blockquote class="kr-objective" style="${box}">
  <strong style="display:block;margin-bottom:6px">Objective:</strong>
  <table style="border-collapse:collapse;width:100%">${pts.map((p) => `
    <tr><td style="padding:2px 8px 2px 0;vertical-align:top;white-space:nowrap;font-family:monospace;font-size:12px;color:#6b7280;text-align:right">${esc(p.marker)}</td><td style="padding:2px 0;vertical-align:top;line-height:1.45">${esc(p.text)}</td></tr>`).join("")}
  </table>
</blockquote>`
})()}

<!-- Meta header (KD-3294): a bordered card of equal-width boxes, 3 per row, each box holding its label directly above
     its value (both top-aligned). The old one-cell-per-field row vertically centred every cell and sized columns by
     content, so wrapped values pushed labels out of line and "LLM Calls" itself wrapped. -->
${(() => {
  const fields: { label: string; value: string; mono?: boolean }[] = [
    ...(projectName ? [{ label: "Project", value: esc(projectName) }] : []),
    { label: "Walk ID", value: esc(walk.id), mono: true },
    { label: "Started", value: esc(startDate) },
    { label: "Duration", value: esc(durationStr) },
    { label: "LLM Calls", value: String(walk.llmCalls) },
    { label: "Healed", value: String(healedCount) },
  ]
  const PER_ROW = 3
  const rows: (typeof fields[number] | null)[][] = []
  for (let i = 0; i < fields.length; i += PER_ROW) {
    const r: (typeof fields[number] | null)[] = fields.slice(i, i + PER_ROW)
    while (r.length < PER_ROW) r.push(null)   // keep every row the same 3 equal columns
    rows.push(r)
  }
  const cell = (f: typeof fields[number] | null, ci: number, ri: number) => `<td style="width:33.33%;vertical-align:top;padding:12px 16px;${ci ? "border-left:1px solid #e5e7eb;" : ""}${ri ? "border-top:1px solid #e5e7eb;" : ""}">${f ? `<div class="kr-meta-label" style="color:#9ca3af;font-family:monospace;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;margin-bottom:4px">${f.label}</div><div class="kr-meta-value" style="font-size:13px;color:#111;font-weight:500;${f.mono ? "font-family:monospace;font-size:11.5px;overflow-wrap:anywhere;" : ""}">${f.value}</div>` : ""}</td>`
  return `<table class="kr-meta" style="width:100%;margin-bottom:28px;border-collapse:separate;border-spacing:0;border:1px solid #e5e7eb;border-radius:10px;table-layout:fixed">
${rows.map((r, ri) => `  <tr>${r.map((f, ci) => cell(f, ci, ri)).join("")}</tr>`).join("\n")}
</table>`
})()}

${replayUrl ? `
<!-- Session replay reference -->
<div style="margin-bottom:24px;padding:12px 16px;background:#f0f0ff;border-radius:10px;border:1px solid #e0e0ff;display:flex;align-items:center;gap:12px">
  <span style="font-size:18px">▶</span>
  <div>
    <div style="font-size:13px;font-weight:600;color:#4338ca;margin-bottom:2px">Session Replay available</div>
    <a href="${esc(replayUrl)}" style="font-family:monospace;font-size:11px;color:#6366f1;word-break:break-all">${esc(replayUrl)}</a>
  </div>
</div>` : ""}

<!-- Persona verdict (client-voiced) — above the engineer-facing step/finding detail -->
${judgmentHtml}

<!-- Step timeline -->
<h2 style="font-size:18px;font-weight:500;margin-bottom:14px;color:#111">Steps</h2>
<table style="width:100%;border-collapse:collapse;margin-bottom:32px">
  <thead>
    <tr style="border-bottom:2px solid #e5e7eb;background:#f9fafb">
      <th style="text-align:left;padding:8px 8px;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#9ca3af;font-weight:600">#</th>
      <th style="text-align:left;padding:8px 8px;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#9ca3af;font-weight:600">Action / Detail</th>
      <th style="text-align:left;padding:8px 8px;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#9ca3af;font-weight:600">Tier</th>
      <th style="text-align:left;padding:8px 8px;font-family:monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#9ca3af;font-weight:600">Verdict</th>
    </tr>
  </thead>
  ${stepRows || '<tbody><tr><td colspan="4" style="padding:16px;color:#9ca3af;text-align:center">No steps recorded.</td></tr></tbody>'}
</table>

<!-- Findings -->
<h2 style="font-size:18px;font-weight:500;margin-bottom:14px;color:#111">Findings</h2>
<div style="margin-bottom:32px">
  ${findingsHtml}
</div>

<!-- Footer — carries the agency + Klavity PLG backlink line (KLAVITYKLA-223) -->
<div style="border-top:1px solid #e5e7eb;padding-top:14px;margin-top:8px;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#9ca3af;font-family:monospace">
  <span>${brandingFooterHtml(branding, { signupUrl: `${base}/signup`, linkColor: accent })}</span>
  <span>Generated at ${esc(genDate)} &middot; ${esc(base)}</span>
</div>

</body>
</html>`
}
