import { useState } from 'react'
import type { NumericQuestion } from '../../content/types.ts'
import { recordAttempt } from '../../lib/progress.ts'
import { Button } from '../ui/Button.tsx'
import { Feedback, QuestionShell } from './Shell.tsx'
import type { CardProps } from './types.ts'

export function NumericCard({ q, onResult }: CardProps<NumericQuestion>) {
  const [val, setVal] = useState('')
  const [res, setRes] = useState<boolean | null>(null)
  const check = () => {
    const x = Number(val.trim().replace(',', '.').replace(/\s/g, ''))
    if (!Number.isFinite(x) || val.trim() === '') return
    const ok = Math.abs(x - q.answer) <= (q.tolerance ?? 0) + 1e-9
    setRes(ok)
    recordAttempt(q.id, ok ? 1 : 0)
    onResult?.(ok ? 1 : 0)
  }
  return (
    <QuestionShell q={q}>
      <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (res === null) check() }}>
        <input value={val} onChange={(e) => setVal(e.target.value)} disabled={res !== null} inputMode="decimal" aria-label="Your numeric answer" placeholder="Your answer"
          className="w-40 rounded-md border border-line bg-bg px-3 py-1.5 font-mono text-sm" />
        {q.unit && <span className="text-sm text-muted">{q.unit}</span>}
        {res === null ? <Button data-submit variant="primary" type="submit" disabled={!val.trim()}>Check</Button> : <Button variant="ghost" onClick={() => { setRes(null); setVal('') }}>Try again</Button>}
      </form>
      {res !== null && (
        <Feedback ok={res}>{`Answer: **${q.answer}${q.unit ? ' ' + q.unit : ''}**${q.tolerance ? ` (tolerance ±${q.tolerance})` : ''}\n\n${q.explanation}`}</Feedback>
      )}
    </QuestionShell>
  )
}
