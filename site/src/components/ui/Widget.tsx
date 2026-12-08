import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Backdrop, ExpandButton, expandCls, useExpand } from './Expand.tsx'

export function Widget({ title, children }: { title: string; children: ReactNode }) {
  const { full, setFull } = useExpand()
  const inner = useRef<HTMLDivElement>(null)
  // Expanded view: keep the in-page layout (same width) and scale it up to fill the screen.
  const [fit, setFit] = useState<{ w: number; z: number } | null>(null)
  const open = (v: boolean) => {
    if (v && inner.current) {
      const r = inner.current.getBoundingClientRect()
      const z = Math.max(1, Math.min(2.2, (window.innerWidth - 200) / r.width, (window.innerHeight - 220) / r.height))
      setFit({ w: r.width, z })
    } else setFit(null)
    setFull(v)
  }
  useLayoutEffect(() => { if (!full) setFit(null) }, [full])
  return (
    <>
      <Backdrop full={full} onClose={() => open(false)} />
      <section data-dynamic className={`not-prose my-8 rounded-lg border border-line bg-surface p-4 font-sans text-sm sm:p-6 ${expandCls(full)} ${full ? 'shadow-lift sm:p-10' : ''}`} aria-label={title}>
        <ExpandButton full={full} setFull={open} label={title} />
        <h4 className={`mb-4 border-b border-line pb-2 pr-10 font-display font-semibold ${full ? 'text-2xl' : 'text-lg'}`}>{title}</h4>
        <div ref={inner} className={full ? 'mx-auto' : ''} style={full && fit ? { width: fit.w, zoom: fit.z } : undefined}>{children}</div>
      </section>
    </>
  )
}
export const inputCls = 'rounded-md border border-line bg-bg px-2.5 py-1.5 font-mono text-sm'
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="flex flex-col gap-1 text-xs font-medium text-muted">{label}{children}</label>
}
export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="rounded-md bg-sunken p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="font-mono text-base font-semibold break-all">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  )
}

/* ── Shared widget kit: every lab uses the same anatomy so students always know where to look ──
   Lede (what this shows) → TryThis (guided presets) → controls → visual (+ Legend) → Explain (what just happened). */

/** One or two sentences: what the lab shows and what to look at. Goes first. */
export function Lede({ children }: { children: ReactNode }) {
  return <p className="mb-4 max-w-[70ch] text-[0.95rem] leading-relaxed text-muted">{children}</p>
}

/** Guided presets: each sets the lab to a state that demonstrates one point. */
export function TryThis({ items }: { items: { label: string; onClick: () => void; active?: boolean }[] }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Try these">
      <span className="smallcaps mr-1 text-muted">Try</span>
      {items.map((it) => (
        <button key={it.label} onClick={it.onClick} aria-pressed={it.active}
          className={`rounded-md border px-2.5 py-1 text-xs transition ${it.active ? 'border-accent bg-accent-soft text-accent' : 'border-line text-fg hover:border-accent/50 hover:bg-sunken'}`}>
          {it.label}
        </button>
      ))}
    </div>
  )
}

/** Colour key for the visual. `swatch` is a Tailwind class string for the sample (e.g. "bg-accent" or "border-2 border-dashed border-muted"). */
export function Legend({ items }: { items: { label: string; swatch: string }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legend">
      {items.map((it) => <li key={it.label} className="inline-flex items-center gap-1.5"><span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-sm ${it.swatch}`} />{it.label}</li>)}
    </ul>
  )
}

/** Plain-language account of the current state / result. tone: neutral, good (defence holds), bad (attack works). */
export function Explain({ title, tone = 'neutral', children }: { title?: ReactNode; tone?: 'neutral' | 'good' | 'bad'; children: ReactNode }) {
  const c = tone === 'good' ? 'border-good bg-good/5' : tone === 'bad' ? 'border-bad bg-bad/5' : 'border-accent bg-accent-soft/50'
  return (
    <div role="status" aria-live="polite" className={`mt-4 rounded-md border-l-2 px-4 py-3 text-sm leading-relaxed ${c}`}>
      {title && <p className={`mb-0.5 font-semibold ${tone === 'good' ? 'text-good' : tone === 'bad' ? 'text-bad' : 'text-fg'}`}>{title}</p>}
      <div className="text-fg/90">{children}</div>
    </div>
  )
}

/** Standard step controls. ←/→ work while the lab has focus (attach `onKeyDown={stepKeys(...)}` to a focusable wrapper). */
export function Stepper({ step, total, onStep, label = 'Step' }: { step: number; total: number; onStep: (n: number) => void; label?: string }) {
  const b = 'rounded-md border border-line px-3 py-1.5 text-sm transition hover:bg-sunken disabled:opacity-40'
  return (
    <div className="mt-3 flex items-center gap-2">
      <button className={b} onClick={() => onStep(0)} disabled={step === 0} aria-label="Restart">⟲</button>
      <button className={b} onClick={() => onStep(Math.max(0, step - 1))} disabled={step === 0}>← Back</button>
      <button className={`${b} ${step < total ? 'border-accent bg-accent text-on-accent hover:bg-accent' : ''}`} onClick={() => onStep(Math.min(total, step + 1))} disabled={step >= total}>Next →</button>
      <div className="ml-2 h-1 flex-1 overflow-hidden rounded-full bg-line" aria-hidden><div className="h-full bg-accent transition-all" style={{ width: `${(step / Math.max(1, total)) * 100}%` }} /></div>
      <span className="w-20 text-right text-xs tabular-nums text-muted">{label} {step}/{total}</span>
    </div>
  )
}
export const stepKeys = (step: number, total: number, onStep: (n: number) => void) => (e: React.KeyboardEvent) => {
  if ((e.target as Element).closest('input, textarea, select')) return
  if (e.key === 'ArrowRight') { e.preventDefault(); onStep(Math.min(total, step + 1)) }
  if (e.key === 'ArrowLeft') { e.preventDefault(); onStep(Math.max(0, step - 1)) }
}
