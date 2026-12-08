import { Highlighter, NotebookPen, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { addHighlight, removeHighlight, useProgress } from '../lib/progress.ts'

// KaTeX keeps a hidden MathML copy of every formula; never count it, or offsets drift.
// Never touch React-managed dynamic regions (labs, quizzes): splitting their text nodes breaks React updates.
const SKIP = '.katex-mathml, button, .recall-hint, [data-dynamic], input, textarea, select'

/** Text nodes of a chapter section (from its h2 up to the next h2), in document order. */
function sectionNodes(prose: HTMLElement, section: string): Text[] {
  const out: Text[] = []
  let inside = section === ''
  for (const b of prose.children) {
    if (b.tagName === 'H2') { if (inside && section) break; inside = b.id === section; continue }
    if (!inside) continue
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) })
    while (w.nextNode()) out.push(w.currentNode as Text)
  }
  return out
}

/** Wrap [start, end) of the concatenated text of `nodes` in <mark> elements (one per text node touched). */
function wrap(nodes: Text[], start: number, end: number, id: string) {
  let pos = 0
  const segs: [Text, number, number][] = []
  for (const n of nodes) {
    const a = pos, b = pos + n.data.length
    if (b > start && a < end) segs.push([n, Math.max(0, start - a), Math.min(n.data.length, end - a)])
    pos = b
  }
  for (const [n, from, to] of segs) {
    if (to <= from) continue
    const r = document.createRange()
    r.setStart(n, from); r.setEnd(n, to)
    const m = document.createElement('mark')
    m.className = 'hl'
    m.dataset.hl = id
    r.surroundContents(m)
  }
}

const sectionOf = (prose: HTMLElement, node: Node) => {
  let el: Element | null = node.nodeType === 1 ? (node as Element) : node.parentElement
  while (el && el.parentElement !== prose) el = el.parentElement
  let sec = ''
  for (const b of prose.children) { if (b.tagName === 'H2') sec = b.id; if (b === el) break }
  return sec
}

/** Select text in a chapter to highlight it; highlights persist (and are part of the progress backup). */
export function useHighlights(root: RefObject<HTMLElement | null>, ready: boolean, slug: string) {
  const all = useProgress().highlights
  const mine = (all ?? []).filter((h) => h.slug === slug)
  const [pick, setPick] = useState<{ x: number; y: number } | null>(null)
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const key = mine.map((h) => h.id).join()

  // (re)apply stored highlights once the chapter has fully rendered
  useEffect(() => {
    const prose = root.current?.querySelector<HTMLElement>('.prose-chapter')
    if (!prose || !ready) return
    prose.querySelectorAll('mark.hl').forEach((m) => {
      if (mine.some((h) => h.id === (m as HTMLElement).dataset.hl)) return
      m.replaceWith(...m.childNodes) // removed highlight
    })
    for (const h of mine) {
      if (prose.querySelector(`mark[data-hl="${h.id}"]`)) continue
      const nodes = sectionNodes(prose, h.section)
      const at = nodes.map((n) => n.data).join('').indexOf(h.text)
      if (at >= 0) wrap(nodes, at, at + h.text.length, h.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, ready, key])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const up = () => setTimeout(() => {
      const sel = getSelection()
      const prose = el.querySelector<HTMLElement>('.prose-chapter')
      if (!sel || sel.isCollapsed || !prose || !prose.contains(sel.anchorNode) || !prose.contains(sel.focusNode)) return setPick(null)
      const inDyn = (n: Node | null) => !!(n && (n.nodeType === 1 ? (n as Element) : n.parentElement)?.closest(SKIP))
      if (inDyn(sel.anchorNode) || inDyn(sel.focusNode)) return setPick(null)
      const r = sel.getRangeAt(0).getBoundingClientRect()
      if (sel.toString().trim().length < 3) return setPick(null)
      setPick({ x: r.left + r.width / 2, y: r.top })
    }, 10)
    const click = (e: MouseEvent) => {
      const m = (e.target as Element).closest?.('mark.hl') as HTMLElement | null
      if (!m) return setMenu(null)
      const r = m.getBoundingClientRect()
      setMenu({ id: m.dataset.hl!, x: r.left + r.width / 2, y: r.top })
    }
    const away = () => { setPick(null); setMenu(null) }
    el.addEventListener('mouseup', up)
    el.addEventListener('click', click)
    window.addEventListener('scroll', away, { passive: true })
    return () => { el.removeEventListener('mouseup', up); el.removeEventListener('click', click); window.removeEventListener('scroll', away) }
  }, [root])

  const save = () => {
    const prose = root.current?.querySelector<HTMLElement>('.prose-chapter')
    const sel = getSelection()
    if (!prose || !sel || sel.isCollapsed) return
    const range = sel.getRangeAt(0)
    const section = sectionOf(prose, range.startContainer)
    if (sectionOf(prose, range.endContainer) !== section) { setPick(null); return } // one section at a time
    const nodes = sectionNodes(prose, section)
    // offsets of the selection inside the section's concatenated text
    let pos = 0, start = -1, end = -1
    for (const n of nodes) {
      if (n === range.startContainer) start = pos + range.startOffset
      if (n === range.endContainer) end = pos + range.endOffset
      if (start < 0 && range.intersectsNode(n) && n !== range.startContainer) start = pos
      if (range.intersectsNode(n) && n !== range.endContainer) end = pos + n.data.length
      pos += n.data.length
    }
    if (start < 0 || end <= start) return setPick(null)
    const text = nodes.map((n) => n.data).join('').slice(start, end)
    if (!text.trim()) return setPick(null)
    addHighlight({ slug, section, text })
    sel.removeAllRanges()
    setPick(null)
  }

  const pop = 'animate-toast fixed z-50 flex -translate-x-1/2 -translate-y-[calc(100%+8px)] items-center gap-1 rounded-lg border border-line bg-surface p-1 text-sm shadow-lift'
  const btn = 'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 hover:bg-sunken'
  const ui = (
    <>
      {pick && (
        <div className={pop} style={{ left: pick.x, top: pick.y }} onMouseDown={(e) => e.preventDefault()}>
          <button className={btn} onClick={save}><Highlighter size={14} /> Highlight</button>
        </div>
      )}
      {menu && (
        <div className={pop} style={{ left: menu.x, top: menu.y }}>
          <Link className={btn} to={`/notes?hl=${menu.id}`}><NotebookPen size={14} /> Add note</Link>
          <button className={`${btn} text-bad`} onClick={() => { removeHighlight(menu.id); setMenu(null) }}><Trash2 size={14} /> Remove</button>
        </div>
      )}
    </>
  )
  return { ui, count: mine.length }
}
