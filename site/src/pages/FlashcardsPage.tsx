import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Flashcards } from '../components/Flashcards.tsx'
import { Skeleton } from '../components/ui/Skeleton.tsx'
import { PartyPopper } from 'lucide-react'
import { Button } from '../components/ui/Button.tsx'
import { ChapterPicker } from '../components/ui/ChapterPicker.tsx'
import { Empty } from '../components/ui/Empty.tsx'
import { useAllBanks } from '../lib/content.ts'
import { isDue, useProgress } from '../lib/progress.ts'

export default function FlashcardsPage() {
  const { cards, loading } = useAllBanks()
  const p = useProgress()
  const [params] = useSearchParams()
  const [chs, setChs] = useState<string[]>([])
  const [dueOnly, setDueOnly] = useState(params.get('due') === '1')
  // Due set is frozen while reviewing so rated cards don't vanish mid-session; recomputed on filter change.
  const deck = useMemo(() => cards.filter((c) => (!chs.length || chs.includes(c.chapter)) && (!dueOnly || isDue(p, c.id))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards, chs, dueOnly])
  const dueCount = cards.filter((c) => isDue(p, c.id)).length
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-4xl">Flashcards</h1>
      <p className="text-sm text-muted">Space flips, ← → navigate, 1 = again (back to box 1), 2 = known (next Leitner box). Due cards come first; each "known" pushes the next review further out (1, 3, 7, 16 days).</p>
      <div className="flex flex-wrap items-center gap-2">
        <ChapterPicker value={chs} onChange={setChs} />
        <button aria-pressed={dueOnly} onClick={() => setDueOnly((d) => !d)}
          className={`rounded-md border px-3 py-2 text-sm transition active:translate-y-px ${dueOnly ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface hover:bg-sunken'}`}>Due only ({dueCount})</button>
      </div>
      {loading ? <Skeleton lines={8} /> : deck.length ? <Flashcards cards={deck} autoFocus /> : (
        <Empty icon={PartyPopper} title={dueOnly ? 'All caught up' : 'No cards here'} action={dueOnly ? <Button onClick={() => setDueOnly(false)}>Review all cards</Button> : <Button onClick={() => setChs([])}>All chapters</Button>}>
          {dueOnly ? 'No cards are due right now. Come back tomorrow, or keep going with the whole deck.' : 'This selection has no flashcards.'}
        </Empty>
      )}
    </div>
  )
}
