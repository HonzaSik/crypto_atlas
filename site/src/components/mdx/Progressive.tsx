import { Children, createContext, startTransition, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

const FIRST = 8, STEP = 5

/** Called with true once every block of the document has been rendered. */
export const RenderDoneCtx = createContext<(v: boolean) => void>(() => {})

/**
 * MDX wrapper: renders the first blocks at once, then the rest in small chunks while the
 * browser is idle, so a long chapter never freezes the page while it mounts.
 */
export function Progressive({ children }: { children?: ReactNode }) {
  const kids = Children.toArray(children)
  const [n, setN] = useState(FIRST)
  const done = useContext(RenderDoneCtx)
  useEffect(() => {
    if (n >= kids.length) { done(true); return }
    const more = () => startTransition(() => setN((x) => x + STEP))
    // Safari < 18.? lacks requestIdleCallback
    if ('requestIdleCallback' in window) { const id = requestIdleCallback(more, { timeout: 250 }); return () => cancelIdleCallback(id) }
    const id = setTimeout(more, 16)
    return () => clearTimeout(id)
  }, [n, kids.length, done])
  return <>{kids.slice(0, n)}</>
}
