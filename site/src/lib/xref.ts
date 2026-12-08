import type { GlossaryEntry } from './content.ts'

/** Words a term is recognised by in running text: the head ("AEAD") and a long parenthetical form. */
export function aliasesOf(term: string): string[] {
  const clean = term.replace(/[$`*]/g, '').trim()
  const m = clean.match(/^(.*?)\s*\((.+)\)\s*$/)
  const out = m ? [m[1], m[2]] : [clean]
  // too short or too generic to link safely
  return out.map((s) => s.trim()).filter((s) => s.length >= 3 && !/^(the|key|tag|nonce|state|round|block)$/i.test(s) && !/[,;:]/.test(s))
}
const isAcronym = (s: string) => /^[A-Z0-9][A-Z0-9-]+$/.test(s)
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export interface XTerm { key: string; term: string; defs: GlossaryEntry[] }
export interface TermIndex { re: RegExp; byAlias: Map<string, XTerm>; acronyms: Set<string> }

/** One combined regex over every alias (longest first, so "HMAC" wins over "MAC"). */
export function buildIndex(gloss: GlossaryEntry[]): TermIndex | null {
  const byAlias = new Map<string, XTerm>()
  const terms = new Map<string, XTerm>()
  const acronyms = new Set<string>()
  for (const g of gloss) {
    const key = g.term.toLowerCase()
    const t = terms.get(key) ?? { key, term: g.term, defs: [] }
    t.defs.push(g)
    terms.set(key, t)
    for (const a of aliasesOf(g.term)) {
      byAlias.set(a.toLowerCase(), t)
      if (isAcronym(a)) acronyms.add(a)
    }
  }
  if (!byAlias.size) return null
  const alts = [...byAlias.keys()].sort((a, b) => b.length - a.length).map(esc)
  return { re: new RegExp(`(?<![\\p{L}\\p{N}-])(${alts.join('|')})(?![\\p{L}\\p{N}-])`, 'giu'), byAlias, acronyms }
}

/** Acronyms must match case-exactly ("IV" but not "iv"); other aliases case-insensitively. */
export function lookup(ix: TermIndex, hit: string): XTerm | undefined {
  const t = ix.byAlias.get(hit.toLowerCase())
  if (!t) return undefined
  const alias = [...aliasesOf(t.term)].find((a) => a.toLowerCase() === hit.toLowerCase())
  return alias && isAcronym(alias) && alias !== hit ? undefined : t
}

/** Chapters whose raw text mentions any alias of the term. */
export function mentionsIn(term: string, sources: Record<string, string>): string[] {
  const res = aliasesOf(term).map((a) => new RegExp(`(?<![\\p{L}\\p{N}-])${esc(a)}(?![\\p{L}\\p{N}-])`, isAcronym(a) ? 'u' : 'iu'))
  return Object.entries(sources).filter(([, src]) => res.some((r) => r.test(src))).map(([slug]) => slug)
}
