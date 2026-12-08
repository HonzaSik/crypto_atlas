import { useState } from 'react'
import type { McqQuestion } from '../../content/types.ts'
import { recordAttempt } from '../../lib/progress.ts'
import { Md } from '../Md.tsx'
import { Button } from '../ui/Button.tsx'
import { Feedback, QuestionShell } from './Shell.tsx'
import type { CardProps } from './types.ts'

export function McqCard({ q, onResult }: CardProps<McqQuestion>) {
  const multi = Array.isArray(q.answer)
  const correct = new Set(Array.isArray(q.answer) ? q.answer : [q.answer])
  const [sel, setSel] = useState<number[]>([])
  const [done, setDone] = useState(false)

  const finish = (s: number[]) => {
    const ok = s.length === correct.size && s.every((i) => correct.has(i))
    setDone(true)
    recordAttempt(q.id, ok ? 1 : 0)
    onResult?.(ok ? 1 : 0)
  }
  const pick = (i: number) => {
    if (done) return
    if (multi) setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
    else { setSel([i]); finish([i]) }
  }
  const ok = done && sel.length === correct.size && sel.every((i) => correct.has(i))

  return (
    <QuestionShell q={q}>
      {multi && <p className="mb-2 text-xs text-muted">Select all that apply.</p>}
      <div role={multi ? 'group' : 'radiogroup'} className="space-y-2">
        {q.options.map((o, i) => {
          const chosen = sel.includes(i)
          const tone = done ? (correct.has(i) ? 'border-good bg-good/10' : chosen ? 'border-bad bg-bad/10' : 'border-line opacity-70') : chosen ? 'border-accent bg-accent-soft' : 'border-line hover:bg-sunken'
          return (
            <button key={i} data-choice={i} role={multi ? 'checkbox' : 'radio'} aria-checked={chosen} disabled={done} onClick={() => pick(i)}
              className={`flex w-full items-start gap-3 rounded-md border px-3.5 py-2.5 text-left text-[0.95rem] transition ${tone}`}>
              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-xs font-semibold ${multi ? 'rounded' : 'rounded-full'} ${chosen ? 'border-accent bg-accent text-on-accent' : 'border-line'}`}>{String.fromCharCode(65 + i)}</span>
              <Md inline>{o}</Md>
            </button>
          )
        })}
      </div>
      {multi && !done && <Button data-submit variant="primary" className="mt-3" disabled={!sel.length} onClick={() => finish(sel)}>Check answer</Button>}
      {done && (
        <>
          <Feedback ok={ok}>{q.explanation}</Feedback>
          <Button variant="ghost" className="mt-2" onClick={() => { setSel([]); setDone(false) }}>Try again</Button>
        </>
      )}
    </QuestionShell>
  )
}
