import { ArrowRight, CornerDownLeft, RotateCcw, Target } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Question } from '../../content/types.ts'
import { chapterBySlug } from '../../lib/content.ts'
import { Button } from '../ui/Button.tsx'
import { QuestionCard } from './QuestionList.tsx'

/** One question at a time. Keys: 1–9 pick an option, Enter checks / continues, → skip. */
export function PracticeSession({ questions, onExit }: { questions: (Question & { chapter: string })[]; onExit: () => void }) {
  const [deck, setDeck] = useState(questions)
  const [i, setI] = useState(0)
  const [res, setRes] = useState<Record<string, number>>({})
  const box = useRef<HTMLDivElement>(null)
  const q = deck[i]
  const answered = q ? q.id in res : false
  const next = () => setI((n) => n + 1)

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as Element | null
      const typing = t instanceof Element && t.closest('textarea, input')
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const card = box.current
      if (!card) return
      if (/^[1-9]$/.test(e.key) && !typing) {
        card.querySelector<HTMLButtonElement>(`[data-choice="${Number(e.key) - 1}"]:not(:disabled)`)?.click()
      } else if (e.key === 'Enter' && !(typing && t?.tagName === 'TEXTAREA')) {
        if (answered) { e.preventDefault(); next() }
        else if (!typing) card.querySelector<HTMLButtonElement>('[data-submit]:not(:disabled)')?.click()
      } else if (e.key === 'ArrowRight' && !typing) next()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [answered])

  if (!q) {
    const vals = deck.map((x) => res[x.id])
    const score = vals.reduce<number>((a, v) => a + (v ?? 0), 0)
    const wrong = deck.filter((x) => (res[x.id] ?? 0) < 0.6)
    const byCh = new Map<string, [number, number]>()
    for (const x of deck) { const [c, n] = byCh.get(x.chapter) ?? [0, 0]; byCh.set(x.chapter, [c + (res[x.id] ?? 0), n + 1]) }
    const weak = [...byCh].map(([ch, [c, n]]) => ({ ch, acc: c / n })).sort((a, b) => a.acc - b.acc)
    const pct = Math.round((score / deck.length) * 100)
    return (
      <div className="animate-toast mx-auto max-w-2xl space-y-5 text-center">
        <p className="smallcaps text-muted">Session complete</p>
        <h2 className="font-display text-5xl tabular-nums">{Math.round(score * 10) / 10}<span className="text-2xl text-muted"> / {deck.length}</span></h2>
        <p className="text-muted">{pct} % · {wrong.length ? `${wrong.length} to revisit` : 'nothing to revisit'}</p>
        <div className="mx-auto max-w-md space-y-2 text-left">
          {weak.map((w) => (
            <Link key={w.ch} to={`/chapter/${w.ch}`} className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2 text-sm transition hover:border-accent/60">
              <span className="flex-1">{chapterBySlug(w.ch)?.title}</span>
              <span className="h-1 w-24 overflow-hidden rounded-full bg-line"><span className={`block h-full ${w.acc >= 0.6 ? 'bg-good' : 'bg-bad'}`} style={{ width: `${w.acc * 100}%` }} /></span>
              <span className="w-10 text-right tabular-nums text-muted">{Math.round(w.acc * 100)}%</span>
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {wrong.length > 0 && <Button variant="primary" onClick={() => { setDeck(wrong); setI(0); setRes({}) }}><Target size={14} /> Retry {wrong.length} missed</Button>}
          <Button onClick={() => { setI(0); setRes({}) }}><RotateCcw size={14} /> Same set again</Button>
          <Button variant="ghost" onClick={onExit}>New session</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center gap-3 text-sm text-muted">
        <span className="tabular-nums">{i + 1} / {deck.length}</span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(i / deck.length) * 100}%` }} /></div>
        <span className="hidden sm:inline">{chapterBySlug(q.chapter)?.short}</span>
        <button onClick={onExit} className="rounded-md px-2 py-1 text-xs hover:bg-sunken hover:text-fg">End</button>
      </div>
      <div ref={box} key={q.id} className="animate-toast">
        <QuestionCard q={q} onResult={(id, f) => setRes((r) => ({ ...r, [id]: f }))} />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted">
        <span className="hidden sm:inline">
          <kbd className="rounded border border-line bg-sunken px-1 font-mono">1</kbd>–<kbd className="rounded border border-line bg-sunken px-1 font-mono">4</kbd> answer ·{' '}
          <kbd className="rounded border border-line bg-sunken px-1 font-mono">Enter</kbd> check / next ·{' '}
          <kbd className="rounded border border-line bg-sunken px-1 font-mono">→</kbd> skip
        </span>
        <Button variant={answered ? 'primary' : 'ghost'} onClick={next} className="ml-auto">
          {answered ? <>Next <CornerDownLeft size={14} /></> : <>Skip <ArrowRight size={14} /></>}
        </Button>
      </div>
    </div>
  )
}
