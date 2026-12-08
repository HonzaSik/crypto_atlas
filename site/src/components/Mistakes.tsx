import { CircleCheck, Play } from 'lucide-react'
import { useMemo } from 'react'
import type { QItem } from '../lib/content.ts'
import { chapters } from '../lib/content.ts'
import { getProgress, isCorrect } from '../lib/progress.ts'
import { QuestionList } from './questions/QuestionList.tsx'
import { Button } from './ui/Button.tsx'
import { Empty } from './ui/Empty.tsx'

/** Questions answered wrong last time, grouped by chapter; retry them as a focused session. */
export function Mistakes({ questions, onStart }: { questions: QItem[]; onStart: (q: QItem[]) => void }) {
  // snapshot: retrying in the list must not make a card vanish mid-answer
  const wrong = useMemo(() => { const st = getProgress().q; return questions.filter((x) => st[x.id] && !isCorrect(st[x.id])) }, [questions])
  if (!wrong.length) return <Empty icon={CircleCheck} title="No open mistakes">Every question you have answered is currently correct. Wrong answers will collect here.</Empty>
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted tabular-nums">{wrong.length} question{wrong.length === 1 ? '' : 's'} answered wrong last time.</p>
        <Button variant="primary" onClick={() => onStart(wrong)}><Play size={14} /> Retry all as a session</Button>
      </div>
      {chapters.map((c) => {
        const list = wrong.filter((x) => x.chapter === c.slug)
        return list.length ? (
          <section key={c.slug}>
            <h2 className="mb-3 flex items-baseline gap-3 font-display text-xl"><span className="font-mono text-sm text-gold">{String(c.number).padStart(2, '0')}</span>{c.title}<span className="text-sm text-muted tabular-nums">{list.length}</span></h2>
            <QuestionList questions={list} />
          </section>
        ) : null
      })}
    </div>
  )
}
