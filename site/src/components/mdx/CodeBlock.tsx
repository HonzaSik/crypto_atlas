import { Check, Copy } from 'lucide-react'
import { Children, isValidElement, useEffect, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { useDark } from '../../lib/theme.ts'
import { Backdrop, ExpandButton, expandCls, useExpand } from '../ui/Expand.tsx'

function textOf(n: ReactNode): string {
  if (typeof n === 'string' || typeof n === 'number') return String(n)
  if (Array.isArray(n)) return n.map(textOf).join('')
  if (isValidElement(n)) return textOf((n.props as { children?: ReactNode }).children)
  return ''
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button aria-label="Copy code" className="absolute right-2 top-2 rounded-md border border-line bg-surface p-1.5 text-muted opacity-0 transition hover:text-fg focus:opacity-100 group-hover:opacity-100"
      onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500) }) }}>
      {ok ? <Check size={14} /> : <Copy size={14} />}
    </button>
  )
}

let mermaidId = 0
// mermaid.render is not re-entrant: serialize all renders
let queue: Promise<unknown> = Promise.resolve()
function Mermaid({ src }: { src: string }) {
  const dark = useDark()
  const host = useRef<HTMLDivElement>(null)
  const [err, setErr] = useState<string | null>(null)
  const [near, setNear] = useState(false)
  const [drawn, setDrawn] = useState(false)
  // Render only when the diagram approaches the viewport: big chapters have dozens of them.
  useEffect(() => {
    const el = host.current
    if (!el || near) return
    const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); ob.disconnect() } }, { rootMargin: '900px 0px' })
    ob.observe(el)
    return () => ob.disconnect()
  }, [near])
  useEffect(() => {
    if (!near) return
    let live = true
    setErr(null)
    const job = queue.then(async () => {
      if (!live) return
      const { default: mermaid } = await import('mermaid')
      // Theme from the app palette (CSS vars hold hex colours) so diagrams match light/dark mode.
      const v = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(`--c-${n}`).trim()
      const [bg, surface, sunken, line, fg, muted, accent, soft] = ['bg', 'surface', 'sunken', 'line', 'fg', 'muted', 'accent', 'accent-soft'].map(v)
      mermaid.initialize({
        startOnLoad: false, theme: 'base', securityLevel: 'strict', fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
        themeVariables: {
          darkMode: dark, background: surface, fontSize: '14px',
          primaryColor: soft, primaryTextColor: fg, primaryBorderColor: accent, secondaryColor: sunken, tertiaryColor: bg,
          lineColor: muted, textColor: fg, mainBkg: soft, nodeBorder: accent, clusterBkg: bg, clusterBorder: line, edgeLabelBackground: surface,
          actorBkg: soft, actorBorder: accent, actorTextColor: fg, actorLineColor: line, signalColor: muted, signalTextColor: fg,
          labelBoxBkgColor: sunken, labelBoxBorderColor: line, labelTextColor: fg, loopTextColor: muted,
          noteBkgColor: bg, noteTextColor: muted, noteBorderColor: line, activationBkgColor: soft, activationBorderColor: accent,
        },
      })
      const { svg } = await mermaid.render(`mmd-${++mermaidId}`, src)
      if (live && host.current) { host.current.innerHTML = svg; setDrawn(true) }
    }).catch((e) => { document.getElementById(`dmmd-${mermaidId}`)?.remove(); if (live) setErr(String(e?.message ?? e)) })
    queue = job
    return () => { live = false }
  }, [src, dark, near])
  if (err) {
    return (
      <div className="not-prose my-6 rounded-xl border border-gold/50 bg-gold/10 p-3 font-sans text-xs">
        <p className="mb-2 font-semibold">Diagram failed to render: {err}</p>
        <pre className="overflow-x-auto font-mono">{src}</pre>
      </div>
    )
  }
  return <DiagramFrame host={host} drawn={drawn} />
}

/** Diagram box with an expand view: fills the screen, wheel / buttons zoom, drag pans. */
function DiagramFrame({ host, drawn }: { host: React.RefObject<HTMLDivElement | null>; drawn: boolean }) {
  const { full, setFull } = useExpand()
  const pane = useRef<HTMLDivElement>(null)
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => { if (!full) setZ({ s: 1, x: 0, y: 0 }) }, [full])
  useEffect(() => {
    const el = pane.current
    if (!el || !full) return
    // non-passive so the page does not scroll while zooming
    const wheel = (e: WheelEvent) => { e.preventDefault(); setZ((v) => ({ ...v, s: Math.min(6, Math.max(0.4, v.s * (e.deltaY < 0 ? 1.12 : 0.89))) })) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [full])
  const btn = 'rounded-md border border-line bg-surface px-2.5 py-1 text-sm text-muted transition hover:text-fg active:scale-[0.94]'
  return (
    <div data-keep className={`not-prose my-7 rounded-xl border border-line bg-surface shadow-card ${expandCls(full)} ${full ? 'flex flex-col shadow-lift' : ''}`}>
      <Backdrop full={full} onClose={() => setFull(false)} />
      {drawn && <ExpandButton full={full} setFull={setFull} label="diagram" />}
      <div ref={pane} className={`relative z-[71] overflow-auto bg-surface ${full ? 'flex-1 cursor-grab rounded-xl active:cursor-grabbing' : 'rounded-xl'}`}
        onPointerDown={(e) => { if (full) { drag.current = { x: e.clientX - z.x, y: e.clientY - z.y }; e.currentTarget.setPointerCapture(e.pointerId) } }}
        onPointerMove={(e) => { if (drag.current) setZ((v) => ({ ...v, x: e.clientX - drag.current!.x, y: e.clientY - drag.current!.y })) }}
        onPointerUp={() => { drag.current = null }}>
        <div ref={host} role="img" aria-label="Diagram" style={full ? { transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})`, transformOrigin: 'center top' } : undefined}
          className={`flex justify-center p-5 transition-opacity duration-500 [&_svg]:h-auto ${full ? '[&_svg]:!h-[70vh] [&_svg]:!w-auto [&_svg]:!max-w-full p-8' : '[&_svg]:max-w-full'} ${drawn ? 'opacity-100' : 'min-h-48 animate-pulse bg-sunken opacity-70'}`} />
      </div>
      {full && (
        <div className="relative z-[71] flex items-center justify-center gap-1.5 border-t border-line p-2">
          <button className={btn} onClick={() => setZ((v) => ({ ...v, s: Math.max(0.4, v.s / 1.25) }))} aria-label="Zoom out">−</button>
          <span className="w-14 text-center text-xs tabular-nums text-muted">{Math.round(z.s * 100)}%</span>
          <button className={btn} onClick={() => setZ((v) => ({ ...v, s: Math.min(6, v.s * 1.25) }))} aria-label="Zoom in">+</button>
          <button className={btn} onClick={() => setZ({ s: 1, x: 0, y: 0 })}>Fit</button>
          <span className="ml-3 hidden text-xs text-muted sm:inline">Scroll to zoom · drag to move · Esc to close</span>
        </div>
      )}
    </div>
  )
}

/** MDX `pre` mapping: mermaid fences become diagrams, other code gets a copy button. */
export function Pre({ children }: { children?: ReactNode }) {
  const code = Children.toArray(children)[0] as ReactElement<{ className?: string; children?: ReactNode }> | undefined
  const cls = code?.props?.className ?? ''
  const text = textOf(code?.props?.children ?? children).replace(/\n$/, '')
  if (/language-mermaid/.test(cls)) return <Mermaid src={text} />
  return (
    <div className="group not-prose relative my-5">
      <pre className="overflow-x-auto rounded-xl border border-line bg-sunken p-4 font-mono text-[0.85rem] leading-relaxed"><code className={cls}>{text}</code></pre>
      <CopyBtn text={text} />
    </div>
  )
}
