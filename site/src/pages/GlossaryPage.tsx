import { ArrowUpRight, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Md } from '../components/Md.tsx'
import { slugify } from '../components/mdx/index.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Card } from '../components/ui/Card.tsx'
import { ChapterPicker } from '../components/ui/ChapterPicker.tsx'
import { Empty } from '../components/ui/Empty.tsx'
import { Skeleton } from '../components/ui/Skeleton.tsx'
import { chapterBySlug, useGlossary } from '../lib/content.ts'
import type { GlossaryEntry } from '../lib/content.ts'

/** Same term defined in several chapters → one entry with every definition. */
function merge(g: GlossaryEntry[]) {
  const m = new Map<string, { term: string; defs: GlossaryEntry[] }>()
  for (const e of g) {
    const k = e.term.toLowerCase()
    m.set(k, { term: m.get(k)?.term ?? e.term, defs: [...(m.get(k)?.defs ?? []), e] })
  }
  return [...m.values()]
}
const letterOf = (t: string) => (/^[a-z]/i.test(t) ? t[0].toUpperCase() : '#')

export default function GlossaryPage() {
  const gloss = useGlossary()
  const [params] = useSearchParams()
  const [f, setF] = useState(params.get('term') ?? '')
  const [chs, setChs] = useState<string[]>([])
  const all = useMemo(() => merge(gloss), [gloss])
  const list = useMemo(() => {
    const s = f.toLowerCase()
    return all.map((t) => ({ ...t, defs: t.defs.filter((d) => !chs.length || chs.includes(d.chapter)) }))
      .filter((t) => t.defs.length && (!s || t.term.toLowerCase().includes(s) || t.defs.some((d) => d.body.toLowerCase().includes(s))))
  }, [all, f, chs])
  const letters = [...new Set(list.map((t) => letterOf(t.term)))]

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-4xl">Glossary</h1>
        <p className="mt-1 text-sm text-muted tabular-nums">{all.length} terms from the chapter definitions. Click a chapter tag to read the term in context.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={f} onChange={(e) => setF(e.target.value)} aria-label="Filter terms" placeholder="Filter terms and definitions…" type="search"
          className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm" />
        <ChapterPicker value={chs} onChange={setChs} />
      </div>
      <nav aria-label="Jump to letter" className="sticky top-[3.6rem] z-10 -mx-1 flex flex-wrap gap-0.5 rounded-md bg-bg/85 px-1 py-1.5 backdrop-blur-md">
        {letters.map((l) => (
          <button key={l} onClick={() => document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="h-7 w-7 rounded-md font-mono text-xs text-muted transition hover:bg-accent hover:text-on-accent">{l}</button>
        ))}
      </nav>
      {!gloss.length ? <Skeleton lines={10} /> : (
        <div className="space-y-3">
          {list.map((t, i) => {
            const L = letterOf(t.term)
            const first = i === 0 || letterOf(list[i - 1].term) !== L
            return (
              <div key={t.term}>
                {first && <h2 id={`letter-${L}`} className="mb-2 mt-6 scroll-mt-28 border-b border-line pb-1 font-display text-2xl">{L}</h2>}
                <Card className="p-4">
                  <h3 className="mb-1 font-display text-lg font-semibold">{t.term}</h3>
                  {t.defs.map((d, j) => (
                    <div key={d.chapter + j} className={j ? 'mt-3 border-t border-line pt-3' : ''}>
                      <Md className="max-w-none">{d.body}</Md>
                      <Link to={`/chapter/${d.chapter}?def=${slugify(t.term)}`} className="mt-2 inline-flex items-center gap-1 text-xs text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
                        Ch. {chapterBySlug(d.chapter)?.number} · {chapterBySlug(d.chapter)?.short} <ArrowUpRight size={12} />
                      </Link>
                    </div>
                  ))}
                </Card>
              </div>
            )
          })}
          {!list.length && <Empty icon={SearchX} title="No terms found" action={<Button onClick={() => { setF(''); setChs([]) }}>Clear filters</Button>}>Try a shorter word or another chapter.</Empty>}
        </div>
      )}
    </div>
  )
}
