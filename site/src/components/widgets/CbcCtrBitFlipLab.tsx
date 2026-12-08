import { useMemo, useState } from 'react'
import { Explain, Field, Legend, Lede, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { blockToStr, decryptBlocks, encryptBlocks, hex, strToBlocks } from './toyCipherLogic.ts'

const KEY = 0x0badc0de, IV = 0x2b1d
type M = 'CBC' | 'CTR'
const vis = (c: string) => (c >= ' ' && c <= '~' ? c : '·')
const pop = (x: number) => { let n = 0; for (let v = x >>> 0; v; v &= v - 1) n++; return n }
const SAMPLE_BIT = 1 << 8 // lowest bit of character 3 in a block

export function CbcCtrBitFlipLab() {
  const [mode, setMode] = useState<M>('CBC')
  const [msg, setMsg] = useState('PAY 0100 USD TO BOB.')
  const [pos, setPos] = useState(5)
  const [ch, setCh] = useState('9')
  const [sel, setSel] = useState(0)
  const [flips, setFlips] = useState<number[]>([SAMPLE_BIT])
  const text0 = (msg || ' ').slice(0, 24)
  const P = useMemo(() => strToBlocks(text0), [text0])
  const n = P.length
  const C = useMemo(() => encryptBlocks(mode, P, KEY, IV), [mode, P])
  const mask = (i: number) => flips[i] ?? 0
  const C2 = C.map((c, i) => (c ^ mask(i)) >>> 0)
  const P2 = useMemo(() => decryptBlocks(mode, C2, KEY, IV), [mode, C2.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const text = text0.padEnd(n * 4, ' ')
  const p = Math.min(pos, text.length - 1)
  const s = Math.min(sel, n - 1)
  const set = (i: number, m: number) => setFlips((f) => { const g = f.slice(0, n); while (g.length < n) g.push(0); g[i] = m >>> 0; return g })
  const forgeFlips = (m: M, at: number, c: string, t = text) => {
    const j = Math.floor(at / 4), shift = 8 * (3 - (at % 4))
    const delta = (((t.charCodeAt(at) ^ (c.charCodeAt(0) || 32)) & 0xff) << shift) >>> 0
    const target = m === 'CBC' ? j - 1 : j // CBC: delta goes into the previous ciphertext block
    return target < 0 ? null : Array.from({ length: n }, (_, i) => (i === target ? delta : 0))
  }
  const forge = () => { const f = forgeFlips(mode, p, ch); if (f) { setFlips(f); setSel(f.findIndex((x) => x)) } }
  const setup = (m: M, f: number[], at?: number, c?: string) => { setMode(m); setFlips(f); setSel(0); if (at !== undefined) setPos(at); if (c) setCh(c) }

  const flipped = C2.map((b, i) => b !== C[i])
  // a plaintext block is "garbled" if many bits differ, "flipped" if a few controlled bits differ
  const diff = P2.map((b, i) => pop(b ^ P[i]))
  const state = diff.map((d) => (d === 0 ? 'ok' : d <= 4 ? 'flip' : 'bad'))
  const cls = { ok: 'text-fg', flip: 'text-gold font-semibold', bad: 'text-bad font-semibold' } as const
  const changedC = C2.map((_, i) => i).filter((i) => flipped[i])
  const isDemo = mode === 'CBC' && changedC.length === 1

  return (
    <Widget title="Bit flipping: CBC versus CTR">
      <Lede>An attacker who changes ciphertext bits, without the key, changes what the receiver decrypts, because no integrity check exists. Pick a mode, flip bits in a ciphertext block C_i, and watch which plaintext blocks P_i change. Toy 32-bit block cipher, 4 characters per block, fixed key and IV, not secure.</Lede>
      <TryThis items={[
        { label: 'Flip one bit of C1 under CBC', onClick: () => setup('CBC', [SAMPLE_BIT]), active: mode === 'CBC' && flips.length === 1 && flips[0] === SAMPLE_BIT },
        { label: 'Same flip under CTR', onClick: () => setup('CTR', [SAMPLE_BIT]), active: mode === 'CTR' && flips.length === 1 && flips[0] === SAMPLE_BIT },
        { label: 'Forge 0100 to 0900 under CBC', onClick: () => { const m = 'PAY 0100 USD TO BOB.'; setMsg(m); setMode('CBC'); setFlips(forgeFlips('CBC', 5, '9', m.padEnd(20)) ?? []); setPos(5); setCh('9'); setSel(0) } },
        { label: 'Same forge under CTR', onClick: () => { const m = 'PAY 0100 USD TO BOB.'; setMsg(m); setMode('CTR'); setFlips(forgeFlips('CTR', 5, '9', m.padEnd(20)) ?? []); setPos(5); setCh('9'); setSel(1) } },
      ]} />

      <div className="grid gap-3 sm:grid-cols-3">
        <fieldset className="flex gap-4"><legend className="mb-1 text-xs font-medium text-muted">Mode</legend>
          {(['CBC', 'CTR'] as const).map((m) => <label key={m} className="flex items-center gap-1.5"><input type="radio" name="flip-mode" checked={mode === m} onChange={() => { setMode(m); setFlips([]) }} />{m}</label>)}
        </fieldset>
        <Field label="Message (max 24 characters)"><input className={`${inputCls} sm:col-span-2`} value={msg} maxLength={24} onChange={(e) => { setMsg(e.target.value); setFlips([]) }} /></Field>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {C2.map((c, i) => (
          <button key={i} type="button" onClick={() => setSel(i)} aria-pressed={s === i}
            className={`rounded-md border p-2 text-left transition ${s === i ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-sunken'}`}>
            <div className="text-xs text-muted">C{i + 1}{flipped[i] ? <span className="text-gold"> (edited)</span> : ''}</div>
            <div className={`font-mono text-sm tabular-nums ${flipped[i] ? 'text-gold' : ''}`}>{hex(c)}</div>
            <div className="mt-1.5 text-xs text-muted">P{i + 1}{state[i] === 'bad' ? ' (garbled)' : state[i] === 'flip' ? ' (bits flipped)' : ''}</div>
            <div className="font-mono text-sm tracking-wide">
              {[...blockToStr(P2[i])].map((x, k) => <span key={k} className={cls[x !== blockToStr(P[i])[k] ? state[i] === 'ok' ? 'ok' : state[i] : 'ok'] }>{vis(x)}</span>)}
            </div>
          </button>
        ))}
      </div>
      <Legend items={[
        { label: 'Unchanged', swatch: 'bg-fg' },
        { label: 'Edited ciphertext, or plaintext bits flipped as a result', swatch: 'bg-gold' },
        { label: 'Garbled: unrelated to the original', swatch: 'bg-bad' },
      ]} />

      <div className="mt-4 rounded-md bg-sunken p-3">
        <div className="mb-2 text-xs font-medium text-muted">Flip bits of C{s + 1} (click a bit to toggle it; byte rows are the four characters of the block). Bits shown are the edited ciphertext.</div>
        <div className="space-y-1" role="group" aria-label={`Bits of ciphertext block ${s + 1}`}>
          {[3, 2, 1, 0].map((byte) => (
            <div key={byte} className="flex items-center gap-2">
              <span className="w-24 shrink-0 text-xs text-muted">byte {3 - byte + 1} (char {s * 4 + (3 - byte) + 1})</span>
              <div className="grid flex-1 grid-cols-8 gap-px sm:max-w-sm">
                {[7, 6, 5, 4, 3, 2, 1, 0].map((b) => {
                  const bit = byte * 8 + b, on = ((mask(s) >>> bit) & 1) === 1, v = (C2[s] >>> bit) & 1
                  return <button key={bit} type="button" aria-pressed={on} aria-label={`C${s + 1} bit ${bit}`} onClick={() => set(s, mask(s) ^ (1 << bit))}
                    className={`h-6 rounded-sm border font-mono text-xs leading-none tabular-nums ${on ? 'border-gold bg-gold text-on-accent' : 'border-line bg-bg hover:bg-sunken'}`}>{v}</button>
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <Field label={`Forge: character position (0 to ${text.length - 1})`}><input type="number" className={inputCls} min={0} max={text.length - 1} value={p} onChange={(e) => setPos(Number(e.target.value))} /></Field>
          <Field label="Wanted character"><input className={inputCls} maxLength={1} value={ch} onChange={(e) => setCh(e.target.value)} /></Field>
          <div className="flex items-end gap-2 sm:col-span-2">
            <button type="button" className="rounded-md bg-accent px-3 py-1.5 text-on-accent disabled:opacity-40" disabled={mode === 'CBC' && p < 4} onClick={forge}>Forge</button>
            <button type="button" className="rounded-md border border-line bg-bg px-3 py-1.5 hover:bg-sunken" onClick={() => setFlips([])}>Reset flips</button>
          </div>
        </div>
        <p className="mt-1 text-xs text-muted">Forge computes Δ = old ⊕ wanted and XORs it into {mode === 'CBC' ? 'the previous ciphertext block (block 1 has no predecessor, here the IV is fixed)' : 'the same ciphertext block'}.</p>
      </div>

      <Explain tone={changedC.length === 0 ? 'neutral' : state.some((x) => x === 'flip') ? 'bad' : 'neutral'}
        title={changedC.length === 0 ? 'Nothing flipped yet' : `${mode}: C${changedC.map((i) => i + 1).join(', C')} edited`}>
        {changedC.length === 0 ? <>Decryption returns the original message. Flip a bit above or use a Try preset.</> : mode === 'CTR' ? (
          <>CTR decrypts as P_i = C_i ⊕ keystream_i, so flipping a bit of C_i flips exactly the same bit of P_i and nothing else. {diff.map((d, i) => d ? `P${i + 1} changed in ${d} bit${d > 1 ? 's' : ''}` : '').filter(Boolean).join('; ')}. The attacker controls the result bit for bit.</>
        ) : (
          <>{changedC.map((i) => (
            <span key={i} className="block">
              P{i + 1} is garbled because D_K(C{i + 1}') is a random-looking value unrelated to D_K(C{i + 1}).{' '}
              {i + 1 < n ? <>P{i + 2} = D_K(C{i + 2}) ⊕ C{i + 1}' differs from the original in exactly the {pop(mask(i))} flipped bit{pop(mask(i)) > 1 ? 's' : ''}: the attacker edits P{i + 2} at will, at the price of destroying P{i + 1}.</> : <>C{i + 1} is the last block, so no later plaintext block can be edited.</>}
            </span>
          ))}{isDemo && <span className="mt-1 block text-muted">Try the same flip under CTR to compare.</span>}</>
        )}
      </Explain>
    </Widget>
  )
}
