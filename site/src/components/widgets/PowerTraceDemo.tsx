import { useMemo, useState } from 'react'
import { Explain, Field, inputCls, Legend, Lede, TryThis, Widget } from '../ui/Widget.tsx'

type Op = 'S' | 'M'
/** Left-to-right square-and-multiply: leading 1 initialises, then S for each remaining bit, plus M when the bit is 1. */
export function opsFor(bits: string, protectedImpl: boolean): Op[] {
  const ops: Op[] = []
  for (const b of bits.slice(1)) {
    ops.push('S')
    if (b === '1' || protectedImpl) ops.push('M') // always-multiply: dummy M for 0 bits
  }
  return ops
}
function rng(seed: number) {
  return () => { seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6d2b79f5) >>> 0; return seed / 2 ** 32 }
}

const DEFAULT = '1011001101'
const randomBits = () => '1' + Array.from({ length: 9 }, () => (Math.random() < 0.5 ? '0' : '1')).join('')

export function PowerTraceDemo() {
  const [secret, setSecret] = useState(DEFAULT)
  const [prot, setProt] = useState(false)
  const [guess, setGuess] = useState('')
  const [labels, setLabels] = useState(false)
  const valid = /^1[01]{3,15}$/.test(secret)
  const ops = useMemo(() => (valid ? opsFor(secret, prot) : []), [secret, prot, valid])

  const W = 40, H = 120, PAD = 22
  const segs = useMemo(() => {
    const r = rng(parseInt(secret || '1', 2) + (prot ? 7 : 0))
    return ops.map((op, i) => {
      const amp = op === 'S' ? 0.35 : 0.75 // M draws visibly more power than S
      let d = ''
      for (let x = 0; x <= W; x++) {
        const bump = Math.sin((x / W) * Math.PI) ** 2 * amp
        const y = H - 10 - (bump + 0.04 * (r() - 0.5)) * (H - 24)
        d += `${x === 0 ? 'M' : 'L'}${PAD + i * W + x},${y.toFixed(1)} `
      }
      return { op, d }
    })
  }, [ops, secret, prot])
  const width = PAD + ops.length * W + 6

  const g = guess.replace(/\s/g, '')
  const hits = g.length === secret.length ? [...g].filter((c, i) => c === secret[i]).length : 0
  const right = g === secret
  // bit boundaries: each S opens a new bit
  const starts = ops.map((o, i) => (o === 'S' ? i : -1)).filter((i) => i >= 0)
  const set = (s: string, p: boolean, l: boolean) => { setSecret(s); setProt(p); setLabels(l); setGuess('') }

  return (
    <Widget title="Reading an exponent from a power trace (SPA)">
      <Lede>A smart card computes <span className="font-mono">x<sup>e</sup></span> by square-and-multiply, and an oscilloscope records its power draw. A square (S) is a small bump, a multiply (M) is a taller one. Read the bits of the secret exponent <span className="font-mono">e</span> straight off one trace. The traces here are simulated, not measured.</Lede>
      <TryThis items={[
        { label: 'Read the key from the trace', active: !prot && !labels && secret === DEFAULT, onClick: () => set(DEFAULT, false, false) },
        { label: 'Check my reading', active: !prot && labels, onClick: () => set(secret, false, true) },
        { label: 'Always-multiply defence', active: prot, onClick: () => set(secret, true, true) },
        { label: 'New random exponent', onClick: () => set(randomBits(), prot, labels) },
      ]} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label="Secret exponent e (binary, 4 to 16 bits, starts with 1)"><input className={inputCls} value={secret} spellCheck={false} onChange={(e) => { setSecret(e.target.value.replace(/[^01]/g, '').slice(0, 16)); setGuess('') }} /></Field>
        <label className="flex items-center gap-2 pb-1.5 text-xs font-medium text-muted"><input type="checkbox" checked={prot} onChange={(e) => setProt(e.target.checked)} /> Always-multiply (dummy M on 0 bits)</label>
      </div>
      {!valid ? <p className="mt-3 text-xs text-bad">Enter 4 to 16 bits, starting with 1.</p> : (
        <>
          <div className="mt-4 overflow-x-auto rounded-md border border-line bg-sunken p-2">
            <svg viewBox={`0 0 ${width} ${H + 34}`} role="img" aria-label="Simulated power trace of one exponentiation" className="w-full" style={{ minWidth: Math.min(width, ops.length * 24 + 40) }}>
              <line x1={PAD} x2={PAD} y1="4" y2={H - 10} className="stroke-line" />
              <line x1={PAD} x2={width - 4} y1={H - 10} y2={H - 10} className="stroke-line" />
              <text x="3" y="12" fontSize="8" className="fill-muted">P</text>
              {starts.map((s, k) => (
                <g key={s}>
                  <line x1={PAD + s * W} x2={PAD + s * W} y1="4" y2={H + 4} className="stroke-line" strokeDasharray="2 3" />
                  <text x={PAD + s * W + 3} y={H + 16} fontSize="8" className="fill-muted">bit {k + 2}</text>
                </g>
              ))}
              {segs.map((s, i) => <path key={i} d={s.d} fill="none" strokeWidth="1.5" className={s.op === 'M' ? 'stroke-accent' : 'stroke-muted'} />)}
              {labels && ops.map((op, i) => <text key={i} x={PAD + i * W + W / 2} y={H + 2} textAnchor="middle" fontSize="10" className={`font-mono ${op === 'M' ? 'fill-accent' : 'fill-muted'}`}>{op}</text>)}
              <text x={width - 4} y={H + 30} textAnchor="end" fontSize="8" className="fill-muted">time (one exponentiation) →</text>
              <text x={PAD} y={H + 30} fontSize="8" className="fill-muted">P = power draw</text>
            </svg>
          </div>
          <Legend items={[{ label: 'S = square (small bump)', swatch: 'bg-muted' }, { label: 'M = multiply (tall bump)', swatch: 'bg-accent' }, { label: 'dashed line = start of the next bit', swatch: 'border border-dashed border-muted' }]} />
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <Field label={`Your reading of e (${secret.length} bits, leading 1 included)`}><input className={`${inputCls} w-56 max-w-full`} value={guess} spellCheck={false} onChange={(e) => setGuess(e.target.value.replace(/[^01 ]/g, ''))} placeholder="1..." /></Field>
            <button type="button" className="rounded-md border border-line px-3 py-1.5 text-xs transition hover:bg-sunken" onClick={() => setLabels((l) => !l)}>{labels ? 'Hide' : 'Show'} S / M labels</button>
            {g && <span className={`pb-1.5 text-sm font-semibold tabular-nums ${right ? 'text-good' : 'text-bad'}`}>{right ? 'Matches e' : g.length === secret.length ? `${hits}/${secret.length} bits right` : `need ${secret.length} bits, have ${g.length}`}</span>}
          </div>
          {prot ? (
            <Explain tone="good" title="Every bit looks the same">
              With always-multiply each bit is S then M, whether it is 0 or 1 (the M on a 0 bit is a dummy whose result is thrown away). The trace is a repeating S M S M pattern and carries no information about e.{right && ' A correct reading here is luck, not information from the trace.'}
            </Explain>
          ) : (
            <Explain tone="bad" title="The trace spells the exponent">
              The leading 1 only initialises the result, so it has no bump. After that, each bit starts with a square. If a tall multiply follows, the bit is 1 (S M). If the next square follows at once, the bit is 0 (S alone). Each 1-bit adds a multiply, so the tall bumps mark exactly the 1-bits. One trace is enough to read all {secret.length} bits.
            </Explain>
          )}
        </>
      )}
    </Widget>
  )
}
