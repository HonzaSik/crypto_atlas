import { useRef, useState } from 'react'
import type { OpenQuestion } from '../../content/types.ts'
import { recordAttempt } from '../../lib/progress.ts'
import { Md } from '../Md.tsx'
import { Button } from '../ui/Button.tsx'
import { QuestionShell } from './Shell.tsx'
import type { CardProps } from './types.ts'

/** Self-grading rubric: shared with the exam simulator. */
export function Rubric({ q, ticked, onToggle }: { q: OpenQuestion; ticked: boolean[]; onToggle: (i: number) => void }) {
  const n = ticked.filter(Boolean).length
  const pts = (q.points * n) / q.keyPoints.length
  return (
    <div className="mt-4 space-y-3">
      <div className="rounded-md border border-line bg-sunken p-3">
        <p className="mb-1 smallcaps text-muted">Model answer</p>
        <Md>{q.modelAnswer}</Md>
      </div>
      <fieldset>
        <legend className="mb-1 smallcaps text-muted">Rubric: tick what you covered</legend>
        {q.keyPoints.map((k, i) => (
          <label key={i} className="flex cursor-pointer items-start gap-2 rounded px-1 py-1 text-sm hover:bg-sunken">
            <input type="checkbox" className="mt-1 accent-[var(--c-accent)]" checked={ticked[i] ?? false} onChange={() => onToggle(i)} />
            <Md inline>{k}</Md>
          </label>
        ))}
      </fieldset>
      <p className="text-sm font-semibold">Score: {Math.round(pts * 100) / 100} / {q.points}</p>
    </div>
  )
}

export function OpenQuestionCard({ q, onResult }: CardProps<OpenQuestion>) {
  const [text, setText] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [ticked, setTicked] = useState<boolean[]>(() => q.keyPoints.map(() => false))
  const recorded = useRef(false)

  const toggle = (i: number) => {
    const next = ticked.map((t, j) => (j === i ? !t : t))
    setTicked(next)
    const f = next.filter(Boolean).length / q.keyPoints.length
    recordAttempt(q.id, f, recorded.current)
    recorded.current = true
    onResult?.(f)
  }
  return (
    <QuestionShell q={q} points={q.points}>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} aria-label="Your answer" placeholder="Write your answer here (short and to the point)..."
        className="w-full rounded-md border border-line bg-bg p-3 text-sm" />
      {!revealed ? (
        <Button data-submit variant="primary" className="mt-2" onClick={() => setRevealed(true)}>Reveal model answer</Button>
      ) : (
        <Rubric q={q} ticked={ticked} onToggle={toggle} />
      )}
    </QuestionShell>
  )
}
