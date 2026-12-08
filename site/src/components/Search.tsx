import { Search as SearchIcon } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { chapterBySlug, chapters, useAllBanks, useGlossary } from '../lib/content.ts'
import { useProgress } from '../lib/progress.ts'

interface Hit { kind: string; label: string; to: string }

export function SearchBox() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const recent = useProgress().recent
  const all = useAllBanks()
  const gloss = useGlossary()
  const nav = useNavigate()
  const ref = useRef<HTMLInputElement>(null)

  const hits = useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase()
    if (!s) return (recent ?? []).flatMap((slug) => { const c = chapterBySlug(slug); return c ? [{ kind: 'Recent', label: c.title, to: `/chapter/${c.slug}` }] : [] })
    if (s.length < 2) return []
    const out: Hit[] = []
    for (const c of chapters) if ((c.title + ' ' + c.description).toLowerCase().includes(s)) out.push({ kind: 'Chapter', label: c.title, to: `/chapter/${c.slug}` })
    for (const g of gloss) if (g.term.toLowerCase().includes(s)) out.push({ kind: 'Glossary', label: g.term, to: `/glossary?term=${encodeURIComponent(g.term)}` })
    for (const x of all.questions) if (x.prompt.toLowerCase().includes(s)) out.push({ kind: 'Question', label: x.prompt.replace(/\s+/g, ' ').slice(0, 90), to: `/practice?q=${x.id}` })
    return out.slice(0, 12)
  }, [q, all.questions, gloss, recent])

  const go = (h: Hit) => { nav(h.to); setQ(''); setOpen(false); ref.current?.blur() }
  const sel = Math.min(active, Math.max(0, hits.length - 1))
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); setOpen(true)
      setActive((sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length))
    }
    else if (e.key === 'Enter' && hits[sel]) go(hits[sel])
    else if (e.key === 'Escape') { setOpen(false); ref.current?.blur() }
  }
  const showList = open && (q.trim().length >= 2 || (!q.trim() && hits.length > 0))
  return (
    <div className="relative w-full max-w-md" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <SearchIcon size={16} className="pointer-events-none absolute left-3 top-2.5 text-muted" aria-hidden />
      <input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true) }} onFocus={() => setOpen(true)}
        onKeyDown={onKey} role="combobox" aria-expanded={showList} aria-controls="search-list" aria-activedescendant={showList && hits[sel] ? `sr-${sel}` : undefined}
        type="search" aria-label="Search chapters, glossary and questions" placeholder="Search chapters, terms, questions…"
        className="w-full rounded-md border border-line bg-surface py-2 pl-9 pr-16 text-sm transition focus:border-accent/50" />
      <kbd aria-hidden className="pointer-events-none absolute right-2.5 top-2 hidden rounded border border-line bg-sunken px-1.5 font-mono text-[0.7rem] text-muted sm:block">Ctrl K</kbd>
      {showList && (
        <ul id="search-list" role="listbox" className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-96 overflow-auto rounded-lg border border-line bg-surface p-1 shadow-lift">
          {hits.length === 0 && <li className="px-3 py-2 text-sm text-muted">No results</li>}
          {hits.map((h, i) => (
            <li key={i} id={`sr-${i}`} role="option" aria-selected={i === sel}>
              <button tabIndex={-1} onClick={() => go(h)} onMouseMove={() => setActive(i)} className={`flex w-full items-baseline gap-2 rounded-md px-3 py-2 text-left text-sm ${i === sel ? 'bg-sunken' : ''}`}>
                <span className="smallcaps w-16 shrink-0 text-accent">{h.kind}</span>
                <span className="truncate">{h.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
