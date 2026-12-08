import type { Question } from '../../content/types.ts'
import { McqCard } from './McqCard.tsx'
import { NumericCard } from './NumericCard.tsx'
import { OpenQuestionCard } from './OpenQuestionCard.tsx'
import { TrueFalseCard } from './TrueFalseCard.tsx'

export function QuestionCard({ q, onResult }: { q: Question; onResult?: (id: string, f: number) => void }) {
  const cb = onResult && ((f: number) => onResult(q.id, f))
  switch (q.type) {
    case 'mcq': return <McqCard q={q} onResult={cb} />
    case 'tf': return <TrueFalseCard q={q} onResult={cb} />
    case 'numeric': return <NumericCard q={q} onResult={cb} />
    case 'open': return <OpenQuestionCard q={q} onResult={cb} />
  }
}

export function QuestionList({ questions, onResult }: { questions: Question[]; onResult?: (id: string, f: number) => void }) {
  if (!questions.length) return <p className="text-sm text-muted">No questions.</p>
  return (
    <div className="space-y-4">
      {questions.map((q) => <QuestionCard key={q.id} q={q} onResult={onResult} />)}
    </div>
  )
}
