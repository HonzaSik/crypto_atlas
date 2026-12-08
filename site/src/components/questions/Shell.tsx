import { Check, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Question } from '../../content/types.ts'
import { categoryLabels, typeLabels } from '../../lib/labels.ts'
import { isCorrect, useProgress } from '../../lib/progress.ts'
import { Md } from '../Md.tsx'
import { Badge, DifficultyDots } from '../ui/Badge.tsx'
import { Card } from '../ui/Card.tsx'

export function QuestionShell({ q, points, children }: { q: Question; points?: number; children: ReactNode }) {
  const st = useProgress().q[q.id]
  return (
    <Card className="p-4 sm:p-5" data-qid={q.id}>
      <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <Badge tone="accent">{categoryLabels[q.category]}</Badge>
        <Badge>{typeLabels[q.type]}</Badge>
        <DifficultyDots level={q.difficulty} />
        {points != null && <Badge>{points} pts</Badge>}
        {st && (
          <span className={`ml-auto inline-flex items-center gap-1 text-xs ${isCorrect(st) ? 'text-good' : 'text-bad'}`} title={`${st.attempts} attempt(s), last ${Math.round(st.last * 100)}%`}>
            {isCorrect(st) ? <Check size={14} /> : <X size={14} />} {Math.round(st.last * 100)}%
          </span>
        )}
      </div>
      <Md className="mb-4 text-[1.02rem] font-medium leading-relaxed">{q.prompt}</Md>
      {children}
    </Card>
  )
}

export function Feedback({ ok, children }: { ok: boolean; children: string }) {
  return (
    <div role="status" className={`mt-4 rounded-md border p-3 text-sm ${ok ? 'animate-glow border-good/50 bg-good/[0.07]' : 'border-bad/50 bg-bad/[0.07]'}`}>
      <p className={`mb-1 font-semibold ${ok ? 'text-good' : 'text-bad'}`}>{ok ? 'Correct' : 'Not quite'}</p>
      <Md>{children}</Md>
    </div>
  )
}
