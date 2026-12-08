import { useState } from 'react'
import type { TrueFalseQuestion } from '../../content/types.ts'
import { recordAttempt } from '../../lib/progress.ts'
import { Button } from '../ui/Button.tsx'
import { Feedback, QuestionShell } from './Shell.tsx'
import type { CardProps } from './types.ts'

export function TrueFalseCard({ q, onResult }: CardProps<TrueFalseQuestion>) {
  const [sel, setSel] = useState<boolean | null>(null)
  const answer = (v: boolean) => {
    if (sel !== null) return
    setSel(v)
    recordAttempt(q.id, v === q.answer ? 1 : 0)
    onResult?.(v === q.answer ? 1 : 0)
  }
  return (
    <QuestionShell q={q}>
      <div className="flex gap-2">
        {[true, false].map((v) => {
          const tone = sel === null ? '' : v === q.answer ? 'border-good bg-good/10' : sel === v ? 'border-bad bg-bad/10' : 'opacity-60'
          return <Button key={String(v)} data-choice={v ? 0 : 1} className={`min-w-28 py-2 ${tone}`} disabled={sel !== null} onClick={() => answer(v)}>{v ? 'True' : 'False'}</Button>
        })}
      </div>
      {sel !== null && (
        <>
          <Feedback ok={sel === q.answer}>{q.explanation}</Feedback>
          <Button variant="ghost" className="mt-2" onClick={() => setSel(null)}>Try again</Button>
        </>
      )}
    </QuestionShell>
  )
}
