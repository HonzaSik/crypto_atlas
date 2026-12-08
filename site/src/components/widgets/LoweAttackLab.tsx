import { useState } from 'react'
import { Explain, Legend, Lede, Stat, Stepper, stepKeys, TryThis, Widget } from '../ui/Widget.tsx'
import { loweRun, type Party } from './loweLogic.ts'

const X: Record<Party, number> = { A: 90, M: 300, B: 510 }
const NAME: Record<Party, string> = { A: 'Alice', M: 'Mallory', B: 'Bob' }
const ROW = 56
// Message names as in the chapter: (1) A to M, (1') M to B, (2) B to A, (3) A to M, (3') M to B.
const TAGS = ['(1)', "(1')", '(2)', '(3)', "(3')"]

export function LoweAttackLab() {
  const [fix, setFix] = useState(false)
  const [n, setN] = useState(99) // start at the end of the run so the outcome is visible at once
  const run = loweRun(fix)
  const total = run.steps.length
  const k = Math.min(n, total)
  const cur = run.steps[k - 1]
  const H = 60 + total * ROW
  const done = k === total
  const go = (m: number) => setN(Math.max(1, m))
  const pick = (f: boolean) => { setFix(f); setN(1) }
  return (
    <Widget title="Needham–Schroeder public key: Lowe's attack">
      <Lede>Alice starts a run with Mallory, an ordinary participant. Mallory forwards the content to Bob while pretending to be Alice. Step through the run and watch what Mallory learns; then switch Lowe's fix on and compare message (2).</Lede>
      <TryThis items={[
        { label: 'Attack without the fix', onClick: () => pick(false), active: !fix },
        { label: "Lowe's fix on", onClick: () => pick(true), active: fix },
      ]} />
      <label className="mb-3 flex items-center gap-2 text-xs font-medium text-muted">
        <input type="checkbox" className="accent-[var(--color-accent)]" checked={fix} onChange={(e) => pick(e.target.checked)} />
        Lowe's fix: responder identity B inside message (2)
      </label>
      <div tabIndex={0} onKeyDown={stepKeys(k, total, go)} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent/40" aria-label="Lowe attack stepper; use left and right arrow keys">
        <svg viewBox={`0 0 600 ${H}`} className="w-full" role="img" aria-label="Sequence diagram of the Needham–Schroeder public-key protocol with Mallory between Alice and Bob">
          <defs>
            <marker id="lowe-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" className="fill-muted" />
            </marker>
          </defs>
          {(['A', 'M', 'B'] as Party[]).map((p) => (
            <g key={p}>
              <text x={X[p]} y="20" textAnchor="middle" className={p === 'M' ? 'fill-bad' : 'fill-fg'} fontSize="15" fontWeight="600">{NAME[p]}</text>
              <line x1={X[p]} x2={X[p]} y1="30" y2={H - 6} className="stroke-line" />
            </g>
          ))}
          {run.steps.slice(0, k).map((s, i) => {
            const y = 66 + i * ROW
            const last = i === k - 1
            if (s.from === s.to)
              return (
                <g key={i}>
                  <rect x={X.A - 70} y={y - 16} width="230" height="32" rx="6" className="fill-bad/10 stroke-bad" />
                  <text x={X.A + 45} y={y + 5} textAnchor="middle" className="fill-bad" fontSize="14" fontFamily="monospace">Alice aborts: {s.label}</text>
                </g>
              )
            const x1 = X[s.from], x2 = X[s.to]
            const relay = s.from === 'B' && s.to === 'A' // passes through Mallory unread
            const segs: [number, number, boolean][] = relay ? [[x1, X.M, false], [X.M, x2, true]] : [[x1, x2, s.from === 'M']]
            return (
              <g key={i} opacity={last ? 1 : 0.6}>
                <text x={(x1 + x2) / 2} y={y - 10} textAnchor="middle" className={s.from === 'M' ? 'fill-bad' : 'fill-fg'} fontSize="14" fontFamily="monospace">{TAGS[i]} {s.label}</text>
                {segs.map(([a, b, atk], j) => (
                  <line key={j} x1={a} x2={b + (b > a ? -2 : 2)} y1={y} y2={y} className={atk ? 'stroke-bad' : last ? 'stroke-accent' : 'stroke-muted'} strokeWidth={last ? 2.2 : 1.6} strokeDasharray={atk ? '6 4' : undefined} markerEnd={j === segs.length - 1 ? 'url(#lowe-arrow)' : undefined} />
                ))}
                {relay && <text x={X.M} y={y + 18} textAnchor="middle" className="fill-muted" fontSize="11">relayed unread</text>}
              </g>
            )
          })}
        </svg>
        <Legend items={[{ label: 'honest message', swatch: 'bg-muted' }, { label: 'sent or relayed by Mallory (dashed)', swatch: 'border-2 border-dashed border-bad' }, { label: 'latest message', swatch: 'bg-accent' }]} />
        <Stepper step={k} total={total} onStep={go} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Stat label="Mallory knows" value={cur.mallory.join(', ')} />
          <Stat label="Outcome" value={<span className={`font-sans text-sm ${done ? (run.bobFooled ? 'text-bad' : 'text-good') : 'text-muted'}`}>{!done ? 'run in progress' : run.bobFooled ? 'Bob believes he talks to Alice; Mallory knows K_A and K_B' : 'Alice aborts; Mallory does not learn K_B'}</span>} />
        </div>
        <Explain tone={done ? (run.bobFooled ? 'bad' : 'good') : 'neutral'} title={done && !run.bobFooled ? 'Alice rejects message (2)' : `Message ${TAGS[k - 1]}`}>{cur.note}</Explain>
      </div>
    </Widget>
  )
}
