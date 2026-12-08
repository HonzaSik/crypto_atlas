import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Md } from '../Md.tsx'
import { slugify } from './index.tsx'

const inner = 'prose prose-sm max-w-none [&>:first-child]:mt-0 [&>:last-child]:mb-0'

/** Body that is blurred in the chapter's Recall mode until clicked (active recall). */
function RecallBody({ children }: { children?: ReactNode }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <div className={`${inner} recall-body transition-[filter] duration-300`} data-shown={shown || undefined}
        onClick={(e) => { if (!shown && e.currentTarget.closest('.recall-mode')) setShown(true) }}>{children}</div>
      <span className="recall-hint pointer-events-none absolute inset-0 hidden items-center justify-center text-xs font-medium text-muted">Recall it, then click to reveal</span>
    </div>
  )
}

export function Definition({ term, children }: { term: string; children?: ReactNode }) {
  return (
    <section data-keep data-term={term.replace(/[$`*]/g, '')} id={`def-${slugify(term)}`} className="not-prose my-6 scroll-mt-24 rounded-r-md border-y border-r border-l-2 border-line border-l-accent bg-accent-soft py-3 pl-4 pr-4 font-sans">
      <div className="mb-1 text-accent"><span className="kind-label">Definition</span> <span className="font-serif font-semibold text-fg">{term}</span></div>
      <RecallBody>{children}</RecallBody>
    </section>
  )
}

export function KeyPoints({ children }: { children?: ReactNode }) {
  return (
    <section data-keep className="not-prose my-6 border-y border-line py-3 font-sans">
      <div className="kind-label mb-1 [--k:var(--c-tip)]">Remember</div>
      <div className={inner}>{children}</div>
    </section>
  )
}

export function Deep({ title = 'Deep dive', children }: { title?: string; children?: ReactNode }) {
  return (
    <details className="not-prose group my-6 rounded-lg border border-line font-sans">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-muted hover:text-fg">
        <ChevronRight size={16} className="transition-transform group-open:rotate-90" aria-hidden />
        {title}
        <span className="ml-auto text-xs font-normal italic">beyond the exam</span>
      </summary>
      <div className={`${inner} border-t border-line px-4 py-3`}>{children}</div>
    </details>
  )
}

export function Formula({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <section data-keep className="not-prose my-6 rounded-lg border border-line bg-surface p-4 font-sans">
      {title && <div className="mb-1"><span className="kind-label">Formula</span> <span className="font-serif font-semibold">{title}</span></div>}
      {title ? <RecallBody>{children}</RecallBody> : <div className={inner}>{children}</div>}
    </section>
  )
}

export function Timeline({ items }: { items: { year: string; title: string; text: string }[] }) {
  return (
    <ol className="not-prose my-6 space-y-4 border-l border-line pl-5 font-sans">
      {items.map((it, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[1.62rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-accent bg-bg" />
          <div className="smallcaps text-accent">{it.year}</div>
          <div className="font-semibold">{it.title}</div>
          <Md>{it.text}</Md>
        </li>
      ))}
    </ol>
  )
}

export function Compare({ title, left, right, rows }: { title?: string; left: string; right: string; rows: [string, string, string][] }) {
  return (
    <div data-keep className="not-prose my-6 overflow-x-auto rounded-lg border border-line font-sans">
      {title && <div className="border-b border-line bg-sunken px-4 py-2 text-sm font-semibold">{title}</div>}
      <table className="w-full min-w-[32rem] border-collapse text-sm">
        <thead>
          <tr className="bg-sunken/60 text-left">
            <th className="w-1/5 px-4 py-2" />
            <th className="px-4 py-2 text-accent">{left}</th>
            <th className="px-4 py-2 text-fg">{right}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line align-top">
              <th scope="row" className="px-4 py-2 text-left font-medium text-muted"><Md inline>{r[0]}</Md></th>
              <td className="px-4 py-2"><Md>{r[1]}</Md></td>
              <td className="px-4 py-2"><Md>{r[2]}</Md></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
