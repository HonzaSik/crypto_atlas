import { ChevronLeft, ChevronRight, Shuffle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Flashcard } from '../content/types.ts'
import { shuffle } from '../lib/labels.ts'
import { isDue, setCardBox, useProgress } from '../lib/progress.ts'
import { Md } from './Md.tsx'
import { Button } from './ui/Button.tsx'

/** Flip-card deck with Leitner boxes (1 = again ... 5 = mastered). Keys: space flip, arrows move, 1 again, 2 known. */
export function Flashcards({ cards, autoFocus = false }: { cards: (Flashcard & { chapter?: string })[]; autoFocus?: boolean }) {
  const p = useProgress()
  const boxes = p.cards
  const [seed, setSeed] = useState(0)
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ x0: number; dx: number } | null>(null)

  // Due cards first, then new, then the rest; lower Leitner box first within each. Frozen per seed/deck, not per rating.
  const deck = useMemo(() => {
    const now = Date.now()
    const rank = (id: string) => (isDue(p, id, now) ? 0 : id in p.cards ? 2 : 1) * 10 + (p.cards[id] ?? 1)
    return shuffle(cards).sort((a, c) => rank(a.id) - rank(c.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, seed])

  useEffect(() => { setI(0); setFlipped(false) }, [deck])
  useEffect(() => { if (autoFocus) ref.current?.focus() }, [autoFocus])

  if (!deck.length) return <p className="text-sm text-muted">No flashcards available.</p>
  const idx = Math.min(i, deck.length - 1)
  const card = deck[idx]
  const go = (d: number) => { setI((idx + d + deck.length) % deck.length); setFlipped(false) }
  const rate = (known: boolean) => { setCardBox(card.id, known ? (boxes[card.id] ?? 1) + 1 : 1); go(1) }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === ' ') { e.preventDefault(); setFlipped((f) => !f) }
    else if (e.key === 'ArrowRight') go(1)
    else if (e.key === 'ArrowLeft') go(-1)
    else if (e.key === '1') rate(false)
    else if (e.key === '2') rate(true)
  }
  const known = deck.filter((c) => (boxes[c.id] ?? 1) >= 2).length
  const due = deck.filter((c) => isDue(p, c.id)).length

  return (
    <div ref={ref} tabIndex={0} onKeyDown={onKey} aria-label="Flashcard deck. Space flips, arrows navigate, 1 again, 2 known. Swipe right for known, left for again." className="space-y-3 rounded-xl outline-offset-4">
      <div className="flex items-center justify-between text-sm text-muted">
        <span className="tabular-nums">Card {idx + 1} / {deck.length} · box {boxes[card.id] ?? 1} · {known} known · {due} due</span>
        <Button variant="ghost" onClick={() => setSeed((s) => s + 1)}><Shuffle size={14} /> Shuffle</Button>
      </div>
      <div className="flip relative h-64 cursor-grab touch-pan-y select-none sm:h-72 active:cursor-grabbing"
        style={{ transform: drag ? `translateX(${drag.dx}px) rotate(${drag.dx / 25}deg)` : undefined, transition: drag ? 'none' : 'transform .3s var(--ease-out)' }}
        onPointerDown={(e) => setDrag({ x0: e.clientX, dx: 0 })}
        onPointerMove={(e) => { if (drag) { if (Math.abs(e.clientX - drag.x0) > 4) e.currentTarget.setPointerCapture(e.pointerId); setDrag({ ...drag, dx: e.clientX - drag.x0 }) } }}
        onPointerCancel={() => setDrag(null)}
        onPointerUp={() => {
          // Swipe: right = known, left = again; a plain tap flips
          const dx = drag?.dx ?? 0
          setDrag(null)
          if (dx > 90) rate(true); else if (dx < -90) rate(false); else if (Math.abs(dx) < 5) setFlipped((f) => !f)
        }}>
        {drag && Math.abs(drag.dx) > 30 && (
          <span className={`pointer-events-none absolute top-3 z-10 rounded-md border-2 px-2 py-0.5 text-sm font-bold uppercase ${drag.dx > 0 ? 'right-3 border-good text-good' : 'left-3 border-bad text-bad'}`} style={{ opacity: Math.min(1, Math.abs(drag.dx) / 90) }}>{drag.dx > 0 ? 'Known' : 'Again'}</span>
        )}
        <div className={`flip-inner h-full w-full ${flipped ? 'flipped' : ''}`}>
          <div className="flip-face flex flex-col items-center justify-center overflow-auto rounded-xl border border-line bg-surface p-6 text-center" aria-hidden={flipped}>
            <span className="smallcaps mb-2 text-muted">Front</span>
            <Md className="text-lg font-medium">{card.front}</Md>
          </div>
          <div className="flip-face flip-back flex flex-col items-center justify-center overflow-auto rounded-xl border border-accent/40 bg-accent-soft p-6 text-center" aria-hidden={!flipped}>
            <span className="smallcaps mb-2 text-muted">Back</span>
            <Md>{card.back}</Md>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={() => go(-1)} aria-label="Previous card"><ChevronLeft size={16} /></Button>
        <Button onClick={() => setFlipped((f) => !f)}>Flip (space)</Button>
        <Button onClick={() => rate(false)}>Again (1)</Button>
        <Button variant="primary" onClick={() => rate(true)}>Known (2)</Button>
        <Button onClick={() => go(1)} aria-label="Next card"><ChevronRight size={16} /></Button>
      </div>
    </div>
  )
}
