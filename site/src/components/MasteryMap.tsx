import { Link } from 'react-router-dom'
import type { QItem } from '../lib/content.ts'
import { chapters } from '../lib/content.ts'
import { categories, categoryLabels } from '../lib/labels.ts'
import { CORRECT_AT, useProgress } from '../lib/progress.ts'

const SHORT: Record<string, string> = {
  principle: 'Princ.', definition: 'Def.', compare: 'Comp.', property: 'Prop.', protocol: 'Proto.',
  model: 'Model', calculation: 'Calc.', formula: 'Form.', application: 'Appl.',
}

/** Chapter × exam-question-type grid: where you are strong, weak, or have not practised yet. */
export function MasteryMap({ questions }: { questions: QItem[] }) {
  const q = useProgress().q
  const cell = (ch: string, cat: string) => {
    const qs = questions.filter((x) => x.chapter === ch && x.category === cat)
    const done = qs.filter((x) => q[x.id])
    const acc = done.length ? done.reduce((a, x) => a + q[x.id].last, 0) / done.length : null
    return { total: qs.length, done: done.length, acc }
  }
  const bg = (acc: number | null) => acc === null ? undefined
    : `color-mix(in srgb, var(${acc >= CORRECT_AT ? '--c-good' : '--c-bad'}) ${Math.round(18 + Math.abs(acc - CORRECT_AT) / 0.6 * 50)}%, var(--c-surface))`
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-0.5 text-xs">
        <thead>
          <tr>
            <th />
            {categories.map((c) => <th key={c} title={categoryLabels[c]} className="px-1 pb-1 text-center font-medium text-muted">{SHORT[c]}</th>)}
          </tr>
        </thead>
        <tbody>
          {chapters.map((ch) => (
            <tr key={ch.slug}>
              <th className="whitespace-nowrap pr-3 text-left font-normal"><Link to={`/chapter/${ch.slug}`} className="text-muted hover:text-fg"><span className="mr-1.5 font-mono text-[0.7rem]">{ch.number}</span>{ch.short}</Link></th>
              {categories.map((c) => {
                const v = cell(ch.slug, c)
                return (
                  <td key={c} title={`${ch.short} · ${categoryLabels[c]}: ${v.total ? `${v.done}/${v.total} answered${v.acc !== null ? `, ${Math.round(v.acc * 100)} %` : ''}` : 'no questions'}`}
                    className={`h-7 w-14 min-w-12 rounded-sm text-center tabular-nums ${v.total ? (v.acc === null ? 'border border-dashed border-line text-muted/60' : 'text-fg') : ''}`}
                    style={{ background: bg(v.acc) }}>
                    {v.total ? (v.acc === null ? v.total : `${Math.round(v.acc * 100)}`) : ''}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">Cells show your accuracy in % per question type; dashed cells show how many questions are still unanswered. Hover for details.</p>
    </div>
  )
}
