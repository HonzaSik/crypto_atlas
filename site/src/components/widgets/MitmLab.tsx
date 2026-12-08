import { useMemo, useState } from 'react'
import { Explain, Field, Lede, Legend, Stat, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { KEYS, enc, enc2, mitm } from './mitmLogic.ts'

const hex = (x: number) => x.toString(16).padStart(2, '0')
const PLAIN = [0x17, 0xc8, 0x63, 0x2a]
const clamp = (v: number) => Math.max(0, Math.min(KEYS - 1, Math.floor(v) || 0))

export function MitmLab() {
  const [k1, setK1] = useState(37)
  const [k2, setK2] = useState(12)
  const [pairsN, setPairsN] = useState(1)
  const pairs = PLAIN.slice(0, pairsN).map((p) => [p, enc2(k1, k2, p)] as [number, number])
  const r = useMemo(() => mitm(pairs), [k1, k2, pairsN])
  const [P, C] = pairs[0]
  const W = r.work.brute
  const first = r.afterEach[0]
  const n = r.candidates.length
  const trueIn = r.candidates.some(([a, b]) => a === k1 && b === k2)
  const set = (a: number, b: number, p: number) => { setK1(a); setK2(b); setPairsN(p) }

  return (
    <Widget title="Meet-in-the-middle on double encryption (toy)">
      <Lede>Toy cipher: 8-bit blocks, 6-bit keys (64 each), invertible but not secure. The secret is the key pair (K1, K2) with C = E_K2(E_K1(P)). The attacker knows only plaintext/ciphertext pairs and tries to recover both keys without trying all 64 · 64 combinations.</Lede>
      <TryThis items={[
        { label: 'One pair: false matches', onClick: () => set(37, 12, 1), active: k1 === 37 && k2 === 12 && pairsN === 1 },
        { label: 'Second known pair', onClick: () => set(37, 12, 2), active: k1 === 37 && k2 === 12 && pairsN === 2 },
        { label: 'Other secret keys', onClick: () => set(5, 60, 1), active: k1 === 5 && k2 === 60 && pairsN === 1 },
      ]} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Secret K1 (0 to 63)"><input type="number" className={inputCls} min={0} max={KEYS - 1} value={k1} onChange={(e) => setK1(clamp(+e.target.value))} /></Field>
        <Field label="Secret K2 (0 to 63)"><input type="number" className={inputCls} min={0} max={KEYS - 1} value={k2} onChange={(e) => setK2(clamp(+e.target.value))} /></Field>
        <Field label={`Known pairs (P, C) given to the attacker: ${pairsN}`}><input type="range" min={1} max={4} value={pairsN} onChange={(e) => setPairsN(+e.target.value)} /></Field>
      </div>
      <svg viewBox="0 0 560 150" className="mt-4 w-full" role="img" aria-label="P is encrypted with K1 to an unknown intermediate value X, then with K2 to C. The attacker encrypts P forward under all K1 and decrypts C backward under all K2 and looks for equal values.">
        <rect x="8" y="20" width="96" height="34" rx="6" className="fill-sunken stroke-line" /><text x="56" y="42" textAnchor="middle" fontSize="13" fontFamily="monospace" className="fill-fg">P = {hex(P)}</text>
        <rect x="456" y="20" width="96" height="34" rx="6" className="fill-sunken stroke-line" /><text x="504" y="42" textAnchor="middle" fontSize="13" fontFamily="monospace" className="fill-fg">C = {hex(C)}</text>
        <rect x="232" y="20" width="96" height="34" rx="6" className="fill-accent-soft stroke-accent" /><text x="280" y="42" textAnchor="middle" fontSize="13" fontFamily="monospace" className="fill-fg">X = ?</text>
        <line x1="104" x2="232" y1="37" y2="37" className="stroke-muted" /><text x="168" y="14" textAnchor="middle" fontSize="11" className="fill-muted">encrypt with K1</text>
        <line x1="328" x2="456" y1="37" y2="37" className="stroke-muted" /><text x="392" y="14" textAnchor="middle" fontSize="11" className="fill-muted">encrypt with K2</text>
        <path d="M56 58 V84 H232 V58" fill="none" className="stroke-accent" /><text x="144" y="102" textAnchor="middle" fontSize="11" className="fill-fg">forward: E_k(P) for all 64 k</text><text x="144" y="117" textAnchor="middle" fontSize="10" className="fill-muted">stored in a table (64 entries)</text>
        <path d="M504 58 V84 H328 V58" fill="none" className="stroke-gold" /><text x="416" y="102" textAnchor="middle" fontSize="11" className="fill-fg">backward: D_k(C) for all 64 k</text><text x="416" y="117" textAnchor="middle" fontSize="10" className="fill-muted">looked up in the table</text>
        <text x="280" y="143" textAnchor="middle" fontSize="11" className="fill-accent">equal values mean E_K1(P) = D_K2(C): a candidate (K1, K2)</text>
      </svg>
      <Legend items={[{ label: 'forward half (attacker builds table)', swatch: 'bg-accent' }, { label: 'backward half (attacker looks up)', swatch: 'bg-gold' }, { label: 'unknown middle value X', swatch: 'bg-accent-soft border border-accent' }]} />
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Brute force" value={W} sub="64 · 64 key pairs, each tried" />
        <Stat label="Meet in the middle" value={r.work.mitm} sub="64 + 64 operations, table of 64" />
        <Stat label="Candidates after pair 1" value={first} sub={`chance level about ${W} / 256 = ${W / 256}, plus the true pair`} />
        <Stat label={`Candidates after ${pairsN} pair${pairsN > 1 ? 's' : ''}`} value={n} sub={trueIn ? 'contains the true (K1, K2)' : ''} />
      </div>
      <div className="mt-4" role="img" aria-label={`Candidate key pairs remaining after each known pair: ${r.afterEach.join(', ')}`}>
        <div className="mb-1 text-xs font-medium text-muted">Candidate key pairs left after each known pair</div>
        <ul className="space-y-1">
          {r.afterEach.map((c, i) => (
            <li key={i} className="flex items-center gap-2 text-xs">
              <span className="w-14 shrink-0 text-muted">pair {i + 1}</span>
              <span className="h-3 rounded-sm bg-accent transition-all motion-reduce:transition-none" style={{ width: `${Math.max(1.5, (c / Math.max(1, first)) * 100)}%`, maxWidth: 'calc(100% - 6rem)' }} />
              <span className="font-mono tabular-nums text-fg">{c}</span>
            </li>
          ))}
        </ul>
      </div>
      <Explain tone={n === 1 ? 'bad' : 'neutral'} title={n === 1 ? `Unique key pair recovered: (K1, K2) = (${k1}, ${k2})` : `${n} candidates still fit all ${pairsN} pair${pairsN > 1 ? 's' : ''}`}>
        <ol className="list-decimal space-y-0.5 pl-5">
          <li>Forward: the attacker computes E_k(P) for the 64 values of k, with P = <span className="font-mono">{hex(P)}</span>, and stores them. The true E_K1(P) = <span className="font-mono">{hex(enc(k1, P))}</span> is in the table, but the attacker does not know which entry.</li>
          <li>Backward: for each k2 the attacker computes D_k2(C) with C = <span className="font-mono">{hex(C)}</span> and looks it up. Every equal value gives a candidate pair: {first} of them. Only 256 middle values exist, so about 4096 / 256 = 16 pairs match by chance.</li>
          {pairsN > 1 && <li>Each extra pair (P_j, C_j) keeps only candidates with E_K2(E_K1(P_j)) = C_j. After {pairsN} pairs: {n}.</li>}
        </ol>
        <p className="mt-1">Cost: {r.work.mitm} operations instead of {W}. {n === 1 ? 'One pair left, so the keys are known.' : 'Add another known pair to filter the chance matches.'} Real 2DES: 2^57 time, about 2^112 / 2^64 = 2^48 chance matches for one pair, removed by a second pair.</p>
      </Explain>
      <details className="mt-3 text-xs"><summary className="cursor-pointer text-muted">Candidate key pairs (K1, K2)</summary>
        <div className="mt-2 flex flex-wrap gap-1 font-mono tabular-nums">
          {r.candidates.slice(0, 60).map(([a, b]) => <span key={`${a}-${b}`} className={`rounded-sm px-1 ${a === k1 && b === k2 ? 'bg-accent-soft text-accent' : 'bg-sunken'}`}>({a},{b})</span>)}
          {n > 60 && <span>…</span>}
        </div>
      </details>
    </Widget>
  )
}
