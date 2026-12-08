import { TriangleAlert } from 'lucide-react'
import { useChapterCtx } from '../../lib/chapterContext.ts'
import { QuestionList } from '../questions/QuestionList.tsx'

export function Quiz({ ids }: { ids: string[] }) {
  const { bank } = useChapterCtx()
  const found = ids.map((id) => bank?.questions.find((q) => q.id === id))
  const missing = ids.filter((_, i) => !found[i])
  return (
    <div data-dynamic data-ids={ids.join(',')} className="not-prose my-8 space-y-4 font-sans">
      <h4 className="smallcaps border-b border-line pb-1 text-muted">Self-check</h4>
      <QuestionList questions={found.filter((q) => !!q)} />
      {missing.length > 0 && (
        <p className="flex items-center gap-2 rounded-lg border border-[var(--c-warn)] bg-sunken p-2 text-xs">
          <TriangleAlert size={14} /> Unknown question id(s): {missing.join(', ')}
        </p>
      )}
    </div>
  )
}
