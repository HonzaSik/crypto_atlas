import type { CSSProperties, ReactNode } from 'react'

// Each kind is a label plus a colour variable (see index.css); no icons, the small-caps label carries the meaning.
const kinds = {
  note: { label: 'Note', c: 'note' },
  tip: { label: 'Tip', c: 'tip' },
  warning: { label: 'Warning', c: 'warn' },
  danger: { label: 'Danger', c: 'danger' },
  exam: { label: 'Exam', c: 'exam' },
  example: { label: 'Example', c: 'example' },
  history: { label: 'History', c: 'history' },
}
export type CalloutType = keyof typeof kinds

export function Callout({ type = 'note', title, children }: { type?: CalloutType; title?: string; children?: ReactNode }) {
  const k = kinds[type] ?? kinds.note
  return (
    <aside data-kind={type} data-keep={type === 'exam' || type === 'warning' || type === 'danger' ? '' : undefined}
      style={{ '--k': `var(--c-${k.c})` } as CSSProperties}
      className="not-prose my-6 rounded-r-md border-l-2 border-[var(--k)] bg-[color-mix(in_srgb,var(--k)_6%,var(--c-surface))] py-3 pl-4 pr-4 font-sans text-[0.95rem] leading-relaxed">
      <div className="kind-label mb-1 text-[1rem]">{title ?? k.label}</div>
      <div className="prose prose-sm max-w-none [&>:first-child]:mt-0 [&>:last-child]:mb-0">{children}</div>
    </aside>
  )
}
