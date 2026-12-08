import { Link2 } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Callout } from './Callout.tsx'
import { Pre } from './CodeBlock.tsx'
import { Compare, Deep, Definition, Formula, KeyPoints, Timeline } from './Blocks.tsx'
import { Quiz } from './Quiz.tsx'

// Every component exported from components/widgets/*.tsx is available in MDX by its name: no registration needed.
const widgetMods = import.meta.glob<Record<string, unknown>>('../widgets/*.tsx', { eager: true })
const widgets = Object.fromEntries(Object.values(widgetMods).flatMap((m) => Object.entries(m).filter(([k, v]) => /^[A-Z]/.test(k) && typeof v === 'function')))

export const slugify = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
export function textOf(n: ReactNode): string {
  if (typeof n === 'string' || typeof n === 'number') return String(n)
  if (Array.isArray(n)) return n.map(textOf).join('')
  if (n && typeof n === 'object' && 'props' in n) {
    const p = (n as { props: { className?: string; children?: ReactNode } }).props
    // KaTeX renders a hidden MathML copy; skip it so ids stay clean
    return /katex-mathml/.test(p.className ?? '') ? '' : textOf(p.children)
  }
  return ''
}
const heading = (Tag: 'h2' | 'h3') => (p: ComponentProps<'h2'>) => {
  const id = slugify(textOf(p.children))
  return (
    <Tag id={id} className="group">
      {p.children}
      {/* HashRouter owns the URL hash, so the anchor scrolls instead of changing the URL */}
      <button type="button" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}
        aria-label="Scroll to this section" className="ml-2 inline-block align-middle text-muted opacity-0 transition focus:opacity-100 group-hover:opacity-100"><Link2 size={16} /></button>
    </Tag>
  )
}

export const mdxComponents = {
  h2: heading('h2'), h3: heading('h3'), pre: Pre,
  table: (p: ComponentProps<'table'>) => <div data-keep className="my-6 overflow-x-auto rounded-lg border border-line font-sans"><table className="!my-0 w-full" {...p} /></div>,
  Callout, Definition, KeyPoints, Deep, Timeline, Compare, Quiz, Formula,
  ...widgets,
}
