// KD-3279 (BUG-12/BUG-02): split one big stylesheet into a critical part and a deferred part WITHOUT changing the cascade.
//
// The deferred part is loaded after first paint, so it ends up AFTER the critical part. A rule that used to sit before a critical
// rule can therefore lose that ordering. cascadeConflicts() finds every such pair (same specificity, shared property, selectors
// that may hit the same element); the rules involved are kept critical instead of being deferred.

export type CssAtom = { media: string[]; selector: string; body: string; fixed?: string }

function skipString(s: string, i: number): number {
  const q = s[i]
  for (i++; i < s.length; i++) {
    if (s[i] === "\\") i++
    else if (s[i] === q) return i
  }
  return s.length - 1
}

/** Index of the `}` matching the `{` at `open`. */
function matchBrace(s: string, open: number): number {
  let depth = 0
  for (let i = open; i < s.length; i++) {
    const c = s[i]
    if (c === '"' || c === "'") i = skipString(s, i)
    else if (c === "{") depth++
    else if (c === "}" && --depth === 0) return i
  }
  return s.length - 1
}

const NESTING_AT = /^@(media|supports|layer|container)\b/i

/** Flattens (minified) CSS into ordered atoms. @media/@supports are carried as `media` chains; other at-rules are `fixed`. */
export function parseCss(css: string, media: string[] = []): CssAtom[] {
  const out: CssAtom[] = []
  let i = 0
  while (i < css.length) {
    let j = i, paren = 0
    for (; j < css.length; j++) {
      const c = css[j]
      if (c === '"' || c === "'") j = skipString(css, j)
      else if (c === "(") paren++
      else if (c === ")") paren--
      else if (paren === 0 && (c === "{" || c === ";")) break
    }
    const prelude = css.slice(i, j).trim()
    if (css[j] === ";" || j >= css.length) {
      if (prelude) out.push({ media, selector: "", body: "", fixed: prelude + ";" })
      i = j + 1
      continue
    }
    const end = matchBrace(css, j)
    const inner = css.slice(j + 1, end)
    if (prelude.startsWith("@")) {
      if (NESTING_AT.test(prelude)) out.push(...parseCss(inner, [...media, prelude]))
      else out.push({ media, selector: "", body: "", fixed: `${prelude}{${inner}}` })
    } else out.push({ media, selector: prelude, body: inner })
    i = end + 1
  }
  return out
}

export function atomKey(a: CssAtom): string {
  return a.media.join(" && ") + "§" + a.selector
}

function render(atoms: CssAtom[]): string {
  let out = ""
  let k = 0
  while (k < atoms.length) {
    const chain = atoms[k].media
    let m = k
    while (m < atoms.length && atoms[m].media.join("\u0000") === chain.join("\u0000")) m++
    let block = ""
    for (let n = k; n < m; n++) block += atoms[n].fixed ?? `${atoms[n].selector}{${atoms[n].body}}`
    out += chain.reduceRight((inner, at) => `${at}{${inner}}`, block)
    k = m
  }
  return out
}

/** Critical first, deferred second; each keeps its original relative order. */
export function splitAtoms(atoms: CssAtom[], deferred: (a: CssAtom, i: number) => boolean): { critical: string; deferred: string } {
  const c: CssAtom[] = [], d: CssAtom[] = []
  atoms.forEach((a, i) => (!a.fixed && deferred(a, i) ? d : c).push(a))
  return { critical: render(c), deferred: render(d) }
}

// ── specificity ──
type Spec = [number, number, number]
function splitTop(s: string, sep: string): string[] {
  const parts: string[] = []
  let depth = 0, from = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '"' || c === "'") i = skipString(s, i)
    else if (c === "(" || c === "[") depth++
    else if (c === ")" || c === "]") depth--
    else if (c === sep && depth === 0) { parts.push(s.slice(from, i)); from = i + 1 }
  }
  parts.push(s.slice(from))
  return parts.map((p) => p.trim()).filter(Boolean)
}
const cmp = (a: Spec, b: Spec) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

export function specificity(sel: string): Spec {
  const s: Spec = [0, 0, 0]
  let rest = ""
  // functional pseudo-classes first
  const re = /:(where|is|not|has|matches|-webkit-any)\(/g
  let last = 0, m: RegExpExecArray | null
  while ((m = re.exec(sel))) {
    const open = m.index + m[0].length - 1
    let depth = 0, close = open
    for (; close < sel.length; close++) {
      if (sel[close] === "(") depth++
      else if (sel[close] === ")" && --depth === 0) break
    }
    rest += sel.slice(last, m.index)
    if (m[1] !== "where") {
      const best = splitTop(sel.slice(open + 1, close), ",").map(specificity).sort(cmp).pop() ?? [0, 0, 0]
      s[0] += best[0]; s[1] += best[1]; s[2] += best[2]
    }
    last = close + 1
    re.lastIndex = last
  }
  rest += sel.slice(last)
  rest = rest.replace(/\[[^\]]*\]/g, () => { s[1]++; return " " }).replace(/"[^"]*"|'[^']*'/g, " ")
  s[0] += (rest.match(/#[\w-]+/g) || []).length
  s[2] += (rest.match(/::[\w-]+/g) || []).length
  rest = rest.replace(/::[\w-]+(\([^)]*\))?/g, " ")
  s[1] += (rest.match(/\.[\w-]+/g) || []).length + (rest.match(/:(?!:)[\w-]+(\([^)]*\))?/g) || []).length
  const noPseudo = rest.replace(/:[\w-]+(\([^)]*\))?/g, " ").replace(/[#.][\w-]+/g, " ")
  s[2] += (noPseudo.match(/(^|[\s>+~(])[a-zA-Z][\w-]*/g) || []).length
  return s
}

/** Rightmost compound selector's tokens (classes, ids, tag) — what the element itself must be. */
function subject(sel: string): { tokens: Set<string>; tag: string } {
  const compound = (sel.split(/\s*[>+~]\s*|\s+/).filter(Boolean).pop() || "").replace(/\[[^\]]*\]|::?[\w-]+(\([^)]*\))?/g, "")
  const tokens = new Set(compound.match(/[#.][\w-]+/g) || [])
  const tag = /^[a-zA-Z][\w-]*/.exec(compound)?.[0]?.toLowerCase() || ""
  return { tokens, tag }
}

function mayShareElement(a: string, b: string): boolean {
  const x = subject(a), y = subject(b)
  if (x.tag && y.tag && x.tag !== y.tag) return false
  if (!x.tokens.size || !y.tokens.size) return true // tag-only / universal / attribute-only: could be anything
  for (const t of x.tokens) if (y.tokens.has(t)) return true
  return false
}

function propRoots(body: string): Set<string> {
  const roots = new Set<string>()
  for (const decl of splitTop(body, ";")) {
    const name = decl.slice(0, decl.indexOf(":")).trim().toLowerCase()
    if (!name) continue
    roots.add(name.startsWith("--") ? name : name.replace(/^-\w+-/, "").split("-")[0])
  }
  return roots
}

type Facts = { specs: Spec[]; sels: string[]; props: Set<string> }
function facts(a: CssAtom): Facts {
  const sels = splitTop(a.selector, ",")
  return { sels, specs: sels.map(specificity), props: propRoots(a.body) }
}

function collides(d: Facts, c: Facts): boolean {
  let shared = false
  for (const p of d.props) if (c.props.has(p)) { shared = true; break }
  if (!shared) return false
  for (let i = 0; i < d.sels.length; i++)
    for (let j = 0; j < c.sels.length; j++)
      if (cmp(d.specs[i], c.specs[j]) === 0 && mayShareElement(d.sels[i], c.sels[j])) return true
  return false
}

/**
 * Atoms to keep critical so deferring the rest cannot change which rule wins. `later` is CSS that stays critical and comes after
 * this sheet in the document (other <style> blocks). Rules are pulled back to critical until nothing deferred precedes a rule
 * it could overrule or be overruled by.
 */
export function cascadeConflicts(atoms: CssAtom[], deferred: boolean[], later: CssAtom[] = []): Set<number> {
  const f = atoms.map((a) => (a.fixed ? null : facts(a)))
  const lf = later.filter((a) => !a.fixed).map(facts)
  const pulled = new Set<number>()
  let changed = true
  while (changed) {
    changed = false
    for (let i = 0; i < atoms.length; i++) {
      if (!deferred[i] || pulled.has(i) || !f[i]) continue
      let bad = lf.some((c) => collides(f[i]!, c))
      for (let j = i + 1; j < atoms.length && !bad; j++) {
        if (f[j] && (!deferred[j] || pulled.has(j)) && collides(f[i]!, f[j]!)) bad = true
      }
      if (bad) { pulled.add(i); changed = true }
    }
  }
  return pulled
}
