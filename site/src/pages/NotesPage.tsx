import { Highlighter, Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Empty } from '../components/ui/Empty.tsx'
import { chapterBySlug, chapters } from '../lib/content.ts'
import { removeHighlight, setHighlightNote, useProgress } from '../lib/progress.ts'

/** All highlights with personal notes, grouped by chapter in course order. */
export default function NotesPage() {
  const hs = useProgress().highlights ?? []
  const [params] = useSearchParams()
  const focus = params.get('hl')
  useEffect(() => {
    if (!focus) return
    const el = document.getElementById(`hl-${focus}`)
    el?.scrollIntoView({ block: 'center' })
    el?.querySelector('textarea')?.focus()
  }, [focus])

  const groups = chapters.map((c) => ({ c, items: hs.filter((h) => h.slug === c.slug) })).filter((g) => g.items.length)
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-4xl">Notes</h1>
        <p className="mt-1 text-sm text-muted">Select text in any chapter and choose Highlight. Notes are saved in this browser and included in the progress backup.</p>
      </div>
      {!groups.length && <Empty icon={Highlighter} title="No highlights yet">Select a sentence while reading a chapter, then press Highlight.</Empty>}
      {groups.map(({ c, items }) => (
        <section key={c.slug}>
          <h2 className="mb-3 flex items-baseline gap-3 border-b border-line pb-2 font-display text-2xl">
            <span className="font-mono text-sm text-gold">{String(c.number).padStart(2, '0')}</span>{c.title}
          </h2>
          <ol className="space-y-4">
            {items.map((h) => (
              <li key={h.id} id={`hl-${h.id}`} className={`group rounded-lg border-l-2 py-1 pl-4 ${focus === h.id ? 'border-gold' : 'border-line'}`}>
                <blockquote className="font-serif text-[1.02rem] leading-relaxed"><mark className="rounded-sm bg-gold/20 text-inherit [box-decoration-break:clone]">{h.text}</mark></blockquote>
                <textarea defaultValue={h.note ?? ''} onBlur={(e) => { if (e.target.value !== (h.note ?? '')) setHighlightNote(h.id, e.target.value) }}
                  rows={h.note ? 3 : 1} placeholder="Add a note…" aria-label="Note"
                  className="mt-2 w-full resize-y rounded-md border border-transparent bg-transparent px-2 py-1 text-sm text-fg placeholder:text-muted hover:border-line focus:border-line focus:bg-surface" />
                <div className="mt-1 flex gap-3 text-xs text-muted">
                  <Link className="hover:text-fg" to={`/chapter/${h.slug}`}>Open in {chapterBySlug(h.slug)?.short}</Link>
                  <span>{new Date(h.at).toLocaleDateString()}</span>
                  <button className="ml-auto inline-flex items-center gap-1 opacity-0 transition hover:text-bad focus:opacity-100 group-hover:opacity-100" onClick={() => removeHighlight(h.id)}><Trash2 size={12} /> Remove</button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
