import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { chapterBySlug, useGlossary } from '../lib/content.ts'
import { buildIndex, lookup } from '../lib/xref.ts'
import type { XTerm } from '../lib/xref.ts'
import { Md } from './Md.tsx'
import { slugify } from './mdx/index.tsx'

const SKIP = 'code, pre, .katex, a, .xref, mark, button, h1, h2, h3, h4'

/**
 * Links the first mention of each glossary term per section (outside its own definition's section)
 * and reports which other chapters this one leans on. Runs once on the rendered DOM.
 */
export function useCrossRefs(root: RefObject<HTMLElement | null>, ready: boolean, slug: string) {
  const gloss = useGlossary()
  const [builds, setBuilds] = useState<{ chapter: string; terms: string[] }[]>([])
  const [terms, setTerms] = useState<Map<string, XTerm>>(new Map())
  useEffect(() => {
    const prose = root.current?.querySelector<HTMLElement>('.prose-chapter')
    const ix = gloss.length ? buildIndex(gloss) : null
    if (!prose || !ready || !ix || prose.dataset.xref === '1') return
    prose.dataset.xref = '1'
    const found = new Map<string, XTerm>()
    // section (h2 id) of each definition box in this chapter
    let sec = ''
    const defSec = new Map<string, string>()
    for (const b of prose.children) { if (b.tagName === 'H2') sec = b.id; else if (b.id.startsWith('def-')) defSec.set(b.id, sec) }
    sec = ''
    let seen = new Set<string>()
    for (const block of [...prose.children]) {
      if (block.tagName === 'H2') { sec = block.id; seen = new Set(); continue }
      if (!/^(P|UL|OL|BLOCKQUOTE)$/.test(block.tagName)) continue
      const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) })
      const nodes: Text[] = []
      while (walk.nextNode()) nodes.push(walk.currentNode as Text)
      for (const node of nodes) {
        const wraps: [number, number, XTerm][] = []
        for (const m of node.data.matchAll(ix.re)) {
          const t = lookup(ix, m[0])
          if (!t || seen.has(t.key)) continue
          if (defSec.get(`def-${slugify(t.term)}`) === sec) continue // defined right here
          seen.add(t.key)
          wraps.push([m.index!, m[0].length, t])
          found.set(t.key, t)
        }
        // wrap from the end so earlier offsets in the same text node stay valid
        for (const [at, len, t] of wraps.reverse()) {
          const r = document.createRange()
          r.setStart(node, at); r.setEnd(node, at + len)
          const span = document.createElement('span')
          span.className = 'xref'
          span.dataset.term = t.key
          span.tabIndex = 0
          r.surroundContents(span)
        }
      }
    }
    const by = new Map<string, Set<string>>()
    for (const t of found.values()) for (const d of t.defs) if (d.chapter !== slug) by.set(d.chapter, (by.get(d.chapter) ?? new Set()).add(t.term.replace(/\s*\(.*\)$/, '')))
    setTerms(found)
    setBuilds([...by].map(([chapter, s]) => ({ chapter, terms: [...s] })).sort((a, b) => b.terms.length - a.terms.length))
  }, [root, ready, gloss, slug])
  return { builds, terms }
}

/** Floating definition card for hovered / tapped cross-links. */
export function TermCard({ root, terms }: { root: RefObject<HTMLElement | null>; terms: Map<string, XTerm> }) {
  const [card, setCard] = useState<{ t: XTerm; x: number; y: number; up: boolean } | null>(null)
  const hide = useRef(0)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const show = (target: Element) => {
      const t = terms.get((target as HTMLElement).dataset.term ?? '')
      if (!t) return
      clearTimeout(hide.current)
      const r = target.getBoundingClientRect()
      const up = r.bottom > window.innerHeight * 0.6
      setCard({ t, x: Math.min(Math.max(12, r.left), window.innerWidth - 372), y: up ? r.top - 8 : r.bottom + 8, up })
    }
    const over = (e: Event) => { const x = (e.target as Element).closest?.('.xref'); if (x) show(x) }
    const out = (e: Event) => { if ((e.target as Element).closest?.('.xref')) hide.current = window.setTimeout(() => setCard(null), 220) }
    el.addEventListener('mouseover', over)
    el.addEventListener('mouseout', out)
    el.addEventListener('focusin', over)
    el.addEventListener('focusout', out)
    const away = () => setCard(null)
    window.addEventListener('scroll', away, { passive: true })
    return () => { el.removeEventListener('mouseover', over); el.removeEventListener('mouseout', out); el.removeEventListener('focusin', over); el.removeEventListener('focusout', out); window.removeEventListener('scroll', away) }
  }, [root, terms])
  if (!card) return null
  const d = card.t.defs
  return (
    <div role="tooltip" onMouseEnter={() => clearTimeout(hide.current)} onMouseLeave={() => setCard(null)}
      className="animate-toast fixed z-50 w-[22rem] max-w-[calc(100vw-24px)] rounded-xl border border-line bg-surface p-4 text-sm shadow-lift"
      style={{ left: card.x, top: card.y, transform: card.up ? 'translateY(-100%)' : undefined }}>
      <p className="mb-1 font-display text-base">{card.t.term}</p>
      <div className="line-clamp-6 text-[0.85rem] leading-relaxed text-fg/90"><Md className="max-w-none">{d[0].body}</Md></div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {d.map((x) => (
          <Link key={x.chapter} to={`/chapter/${x.chapter}?def=${slugify(card.t.term)}`} onClick={() => setCard(null)}
            className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs text-accent">
            Ch. {chapterBySlug(x.chapter)?.number} · {chapterBySlug(x.chapter)?.short} <ArrowUpRight size={11} />
          </Link>
        ))}
      </div>
    </div>
  )
}
