import { useMemo, useState } from 'react'
import { Explain, Lede, Legend, TryThis, Widget } from '../ui/Widget.tsx'
import { F, makeChain, simulate, type Disclosure, type SlotResult } from './muteslaLogic.ts'

const hex = (x: number) => x.toString(16).padStart(4, '0')
const fPow = (x: number, n: number) => { for (let i = 0; i < n; i++) x = F(x); return x }
const N = 5
const OPTS: { v: Disclosure; label: string }[] = [{ v: 'normal', label: 'arrives' }, { v: 'lost', label: 'lost' }, { v: 'forged', label: 'forged by attacker' }]
const PRESETS: { label: string; s: Disclosure[] }[] = [
  { label: 'All arrive', s: ['normal', 'normal', 'normal', 'normal', 'normal'] },
  { label: 'Lose a disclosure', s: ['normal', 'normal', 'lost', 'normal', 'normal'] },
  { label: 'Forged key', s: ['normal', 'normal', 'forged', 'normal', 'normal'] },
  { label: 'Lose the last one', s: ['normal', 'normal', 'normal', 'normal', 'lost'] },
]
const K = ({ i, sup }: { i: number | string; sup?: string }) => <span className="font-mono">K<sub>{i}</sub>{sup}</span>
const node = (s: SlotResult['status']) => s === 'verified' ? 'fill-good/10 stroke-good' : s === 'verified-late' ? 'fill-good/10 stroke-good' : s === 'rejected' ? 'fill-bad/10 stroke-bad' : 'fill-sunken stroke-muted'

export function MuTeslaLab() {
  const [states, setStates] = useState<Disclosure[]>(PRESETS[1].s)
  const chain = useMemo(() => makeChain(N, 0x4d21), [])
  const { slots } = simulate(chain, states)
  const [focus, setFocus] = useState(0)
  const set = (i: number, v: Disclosure) => { setStates(states.map((s, j) => (j === i ? v : s))); setFocus(i) }
  const nextAuth = (i: number) => slots.find((s) => s.slot > i && s.status === 'verified')
  const prevAuth = (i: number) => [...slots].reverse().find((s) => s.slot < i && s.status === 'verified')?.slot ?? 0

  const result = (s: SlotResult, i: number) => {
    const st = states[i]
    if (s.status === 'verified') return <>Disclosed <K i={s.slot} /> = <span className="font-mono tabular-nums">{hex(s.disclosed!)}</span>. F applied {s.fApplications}x gives <span className="font-mono tabular-nums">{hex(fPow(s.disclosed!, s.fApplications))}</span> = <K i={s.slot - s.fApplications} />, the last authentic key. Key and message verified.</>
    if (s.status === 'verified-late') { const j = nextAuth(s.slot)!.slot; return <>{st === 'lost' ? 'Disclosure lost. ' : st === 'forged' ? 'Disclosure rejected as forged. ' : ''}Message verified late with <K i={s.slot} /> = F<sup>{j - s.slot}</sup>(<K i={j} />) = <span className="font-mono tabular-nums">{hex(chain[s.slot])}</span>.</> }
    if (s.status === 'rejected') return <>Received <span className="font-mono tabular-nums">{hex(s.disclosed!)}</span>. F<sup>{s.fApplications}</sup>(K) = <span className="font-mono tabular-nums">{hex(fPow(s.disclosed!, s.fApplications))}</span> &ne; <K i={s.slot - s.fApplications} />, the last authentic key. Disclosure rejected, message not accepted.</>
    return <>Disclosure lost. M<sub>{s.slot}</sub> stays buffered: no later authentic key exists to derive <K i={s.slot} /> from.</>
  }
  const tone = (s: SlotResult['status']) => s === 'rejected' ? 'text-bad' : s === 'buffered' ? 'text-muted' : 'text-good'
  const word = (s: SlotResult['status']) => s === 'verified' ? 'verified' : s === 'verified-late' ? 'verified late' : s === 'rejected' ? 'rejected' : 'buffered'

  const fi = Math.min(focus, N - 1)
  const fs = slots[fi]
  const anyBad = slots.some((s) => s.status === 'rejected' || s.status === 'buffered')
  const na = nextAuth(fs.slot)
  const pa = prevAuth(fs.slot)
  const explain = (() => {
    const i = fs.slot
    if (states[fi] === 'normal') return <>
      <p>Slot {i}: the sender MACed M<sub>{i}</sub> with <K i={i} /> and broadcast it. The receiver cannot check the MAC yet, so it buffers the message.</p>
      <p className="mt-1">In slot {i + 1} <K i={i} /> = <span className="font-mono tabular-nums">{hex(fs.disclosed!)}</span> is disclosed. The receiver applies F {fs.fApplications} time{fs.fApplications > 1 ? 's' : ''}: <span className="font-mono tabular-nums">{hex(fPow(fs.disclosed!, fs.fApplications))}</span> = <K i={i - fs.fApplications} />, the last authentic key{pa === 0 ? ' (the preloaded commitment K0)' : ''}. Only the chain holder can know such a pre-image, so the key is authentic and the buffered MAC is now checked.</p>
    </>
    if (states[fi] === 'lost') return <>
      <p>Slot {i}: <K i={i} /> is never received, so M<sub>{i}</sub> cannot be checked yet and stays buffered.</p>
      {na ? <p className="mt-1">In slot {na.slot + 1} <K i={na.slot} /> arrives. The receiver applies F {na.fApplications} time{na.fApplications > 1 ? 's' : ''} and reaches <K i={na.slot - na.fApplications} />, the last authentic key, so it is authentic. Applying F on the way also yields <K i={i} /> = F<sup>{na.slot - i}</sup>(<K i={na.slot} />), and M<sub>{i}</sub> is verified late. That is the loss tolerance.</p> : <p className="mt-1">No later key is disclosed, so nothing can authenticate M<sub>{i}</sub>. It stays buffered, neither accepted nor rejected.</p>}
    </>
    return <>
      <p>Slot {i}: the attacker replaces the disclosed key with X = <span className="font-mono tabular-nums">{hex(fs.disclosed!)}</span>.</p>
      <p className="mt-1">The receiver applies F {fs.slot - pa} time{fs.slot - pa > 1 ? 's' : ''} to X and gets <span className="font-mono tabular-nums">{hex(fPow(fs.disclosed!, fs.slot - pa))}</span>, but the last authentic key <K i={pa} /> is <span className="font-mono tabular-nums">{hex(chain[pa])}</span>. They differ, so the value is rejected. Forging a key that passes means inverting F.</p>
      {na ? <p className="mt-1">M<sub>{i}</sub> is not lost for good: when the authentic <K i={na.slot} /> arrives, <K i={i} /> = F<sup>{na.slot - i}</sup>(<K i={na.slot} />) is derived and the message verified late.</p> : <p className="mt-1">No later authentic key arrives, so M<sub>{i}</sub> stays unverified.</p>}
    </>
  })()

  return (
    <Widget title="µTESLA one-way key chain with delayed disclosure">
      <Lede>Toy 16-bit F and MAC, not secure. The sender MACs M_i with a secret key K_i and discloses K_i one slot later. The receiver holds only K_0 = F(K_1) and checks every disclosed key by applying F back to the last authentic key. For each slot, choose what happens to the disclosure.</Lede>
      <TryThis items={PRESETS.map((p) => ({ label: p.label, onClick: () => { setStates(p.s); setFocus(p.s.findIndex((x) => x !== 'normal') < 0 ? 0 : p.s.findIndex((x) => x !== 'normal')) }, active: p.s.every((x, i) => x === states[i]) }))} />
      <svg viewBox="0 0 520 62" className="w-full" role="img" aria-label="Key chain K5 to K0 where each key is the output of F applied to the next; colour shows the receiver's verdict for each slot">
        {Array.from({ length: N + 1 }, (_, i) => {
          const x = 4 + i * 86
          const cls = i === 0 ? 'fill-accent-soft stroke-accent' : node(slots[i - 1].status)
          return (
            <g key={i}>
              <rect x={x} y="14" width="56" height="30" rx="6" className={cls} strokeDasharray={i > 0 && slots[i - 1].status === 'verified-late' ? '3 2' : undefined} />
              <text x={x + 28} y="34" textAnchor="middle" fontSize="13" fontFamily="monospace" className="fill-fg">K{i}</text>
              {i < N && <><line x1={x + 82} x2={x + 60} y1="29" y2="29" className="stroke-muted" /><path d={`M${x + 60} 29 l6 -3.5 v7z`} className="fill-muted" /><text x={x + 71} y="22" textAnchor="middle" fontSize="10" className="fill-muted">F</text></>}
            </g>
          )
        })}
        <text x="4" y="58" fontSize="10" className="fill-muted">preloaded</text>
        <text x="516" y="58" textAnchor="end" fontSize="10" className="fill-muted">time: keys are disclosed in this order, K1 first, K5 last</text>
      </svg>
      <Legend items={[
        { label: 'K0 commitment', swatch: 'bg-accent-soft border border-accent' },
        { label: 'verified', swatch: 'bg-good/10 border border-good' },
        { label: 'verified late (dashed)', swatch: 'bg-good/10 border border-dashed border-good' },
        { label: 'buffered', swatch: 'bg-sunken border border-muted' },
        { label: 'rejected', swatch: 'bg-bad/10 border border-bad' },
      ]} />
      <ul className="mt-3 space-y-2">
        {slots.map((s, i) => (
          <li key={s.slot} className={`rounded-md border p-3 ${i === fi ? 'border-accent' : 'border-line'}`}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="text-xs"><span className="font-semibold">Slot {s.slot}</span> <span className="text-muted">M<sub>{s.slot}</sub> sent with MAC <span className="font-mono tabular-nums">{hex(s.mac)}</span> under <K i={s.slot} /></span></div>
              <div role="group" aria-label={`Disclosure of K${s.slot} in slot ${s.slot + 1}`} className="inline-flex overflow-hidden rounded-md border border-line text-xs">
                {OPTS.map((o) => (
                  <button key={o.v} aria-pressed={states[i] === o.v} onClick={() => set(i, o.v)}
                    className={`px-2.5 py-1 transition ${states[i] === o.v ? 'bg-accent text-on-accent' : 'hover:bg-sunken'}`}>{o.label}</button>
                ))}
              </div>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed"><b className={tone(s.status)}>{word(s.status)}</b> <span className="text-muted">{result(s, i)}</span></p>
          </li>
        ))}
      </ul>
      <Explain tone={states[fi] === 'normal' ? 'good' : states[fi] === 'forged' ? 'bad' : 'neutral'} title={`Walk through slot ${fs.slot}`}>
        {explain}
        {!anyBad && <p className="mt-1">Every disclosure arrived, so each key is checked with a single application of F.</p>}
        <p className="mt-1 text-xs text-muted">The chain is generated backwards from K{N}, so a disclosed key never reveals a future one. Loose time synchronisation is also required: the receiver must know M<sub>i</sub> arrived before K<sub>i</sub> was disclosed. This widget does not model time.</p>
      </Explain>
    </Widget>
  )
}
