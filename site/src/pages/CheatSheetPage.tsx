import { Printer } from 'lucide-react'
import { Children, isValidElement, useEffect, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { KeyPoints } from '../components/mdx/Blocks.tsx'
import { mdxComponents, textOf } from '../components/mdx/index.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Skeleton } from '../components/ui/Skeleton.tsx'
import { chapters, hasContent, loadChapterMdx } from '../lib/content.ts'

type Mdx = ComponentType<{ components?: Record<string, unknown> }>

/** MDX wrapper that keeps only the "Exam cheat sheet" section; falls back to the chapter's KeyPoints. */
function CheatOnly({ children }: { children?: ReactNode }) {
  const kids = Children.toArray(children)
  const isH2 = (n: ReactNode) => isValidElement(n) && n.type === mdxComponents.h2
  const start = kids.findIndex((n) => isH2(n) && /cheat sheet/i.test(textOf(n)))
  if (start >= 0) {
    const end = kids.findIndex((n, i) => i > start && isH2(n))
    return <>{kids.slice(start + 1, end < 0 ? undefined : end)}</>
  }
  return <>{kids.filter((n) => isValidElement(n) && n.type === KeyPoints)}</>
}
const components = { ...mdxComponents, wrapper: CheatOnly }

export default function CheatSheetPage() {
  const [mods, setMods] = useState<Record<string, Mdx>>({})
  const live = chapters.filter((c) => hasContent(c.slug))
  useEffect(() => {
    let on = true
    live.forEach((c) => loadChapterMdx(c.slug)?.then((m) => on && setMods((x) => ({ ...x, [c.slug]: m.default as Mdx }))))
    return () => { on = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="cheatsheet mx-auto max-w-4xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="smallcaps text-gold">Open-book companion</p>
          <h1 className="mt-1 text-4xl">Exam cheat sheet</h1>
          <p className="mt-1 text-sm text-muted">The cheat-sheet section of every chapter on one page. Chapters without one show their key points.</p>
        </div>
        <Button variant="primary" data-chrome onClick={() => window.print()}><Printer size={14} /> Print / save PDF</Button>
      </header>
      {live.map((c) => {
        const M = mods[c.slug]
        return (
          <section key={c.slug} className="break-inside-avoid-page rounded-xl border border-line bg-surface p-5 shadow-card print:border-0 print:p-0 print:shadow-none">
            <h2 className="mb-3 flex items-baseline gap-3 border-b border-line pb-2 font-display text-2xl">
              <span className="font-mono text-sm text-gold">{String(c.number).padStart(2, '0')}</span>
              <Link to={`/chapter/${c.slug}`} className="hover:text-accent">{c.title}</Link>
            </h2>
            {M ? <div className="prose prose-sm max-w-none"><M components={components} /></div> : <Skeleton lines={4} />}
          </section>
        )
      })}
    </div>
  )
}
