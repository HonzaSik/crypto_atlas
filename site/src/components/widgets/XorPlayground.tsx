import { useState } from 'react'
import { Explain, Field, inputCls, Legend, Lede, TryThis, Widget } from '../ui/Widget.tsx'

const enc = new TextEncoder()
const hex = (b: number[]) => b.map((x) => x.toString(16).padStart(2, '0')).join(' ')
const bin = (b: number[]) => b.map((x) => x.toString(2).padStart(8, '0')).join(' ')
const printable = (b: number[]) => b.map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '·')).join('')
const xor = (a: number[], k: number[]) => a.map((x, i) => x ^ k[i % k.length])

function Row({ label, bytes, text, bits, seen }: { label: string; bytes: number[]; text?: boolean; bits: boolean; seen?: boolean }) {
  return (
    <div className={`grid grid-cols-[7rem_1fr] items-start gap-2 border-t border-line py-1.5 pl-2 ${seen ? 'border-l-2 border-l-accent' : 'border-l-2 border-l-transparent'}`}>
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="font-mono text-xs break-all">
        <div>{bits ? bin(bytes) : hex(bytes)}</div>
        {text && <div className="text-muted">&quot;{printable(bytes)}&quot;</div>}
      </div>
    </div>
  )
}

export function XorPlayground() {
  const [m1, setM1] = useState('ATTACK AT DAWN')
  const [m2, setM2] = useState('RETREAT AT TEN')
  const [key, setKey] = useState('k3y5tr34m!x9Q')
  const [reuse, setReuse] = useState(true)
  const [bits, setBits] = useState(false)
  const [key2, setKey2] = useState('0pQ8vZ1mL7c#Wa')

  const b1 = [...enc.encode(m1)], b2 = [...enc.encode(m2)]
  const k1 = [...enc.encode(key || '\0')], k2 = reuse ? k1 : [...enc.encode(key2 || '\0')]
  const c1 = xor(b1, k1), c2 = xor(b2, k2)
  const n = Math.min(c1.length, c2.length)
  const cc = c1.slice(0, n).map((x, i) => x ^ c2[i])
  const mm = b1.slice(0, n).map((x, i) => x ^ b2[i])
  const rec = cc.map((x, i) => x ^ b1[i])
  const same = cc.every((x, i) => x === mm[i])
  const set = (r: boolean, a = 'ATTACK AT DAWN', b = 'RETREAT AT TEN') => { setReuse(r); setM1(a); setM2(b) }

  return (
    <Widget title="XOR and keystream reuse">
      <Lede>A stream cipher encrypts by XOR with a keystream K. Encrypt two messages with the same K and compare the rows c₁ ⊕ c₂ and m₁ ⊕ m₂: if they are equal, the key has cancelled out.</Lede>
      <TryThis items={[
        { label: 'Same keystream twice', onClick: () => set(true), active: reuse && m1 === 'ATTACK AT DAWN' && m2 === 'RETREAT AT TEN' },
        { label: 'Fresh keystream per message', onClick: () => set(false), active: !reuse && m1 === 'ATTACK AT DAWN' && m2 === 'RETREAT AT TEN' },
        { label: 'Identical messages', onClick: () => set(true, 'SAME MESSAGE!', 'SAME MESSAGE!'), active: reuse && m1 === m2 },
      ]} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Message m₁ (plaintext)"><input className={inputCls} value={m1} onChange={(e) => setM1(e.target.value)} /></Field>
        <Field label="Message m₂ (plaintext)"><input className={inputCls} value={m2} onChange={(e) => setM2(e.target.value)} /></Field>
        <Field label="Keystream K (text, repeated if shorter than the message)"><input className={inputCls} value={key} onChange={(e) => setKey(e.target.value)} /></Field>
        {!reuse && <Field label="Second keystream K′ (text)"><input className={inputCls} value={key2} onChange={(e) => setKey2(e.target.value)} /></Field>}
      </div>
      <div className="my-3 flex flex-wrap gap-4 text-xs">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={reuse} onChange={(e) => setReuse(e.target.checked)} /> Reuse the same keystream for both messages</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={bits} onChange={(e) => setBits(e.target.checked)} /> Show binary instead of hex</label>
      </div>
      <Row label="m₁" bytes={b1} text bits={bits} />
      <Row label="m₂" bytes={b2} text bits={bits} />
      <Row label="K" bytes={k1} bits={bits} />
      <Row label="c₁ = m₁ ⊕ K" bytes={c1} bits={bits} seen />
      <Row label={reuse ? 'c₂ = m₂ ⊕ K' : 'c₂ = m₂ ⊕ K′'} bytes={c2} bits={bits} seen />
      <Row label="c₁ ⊕ c₂" bytes={cc} bits={bits} seen />
      <Row label="m₁ ⊕ m₂" bytes={mm} text bits={bits} />
      <Row label="(c₁ ⊕ c₂) ⊕ m₁" bytes={rec} text bits={bits} seen />
      <Legend items={[{ label: 'Eavesdropper sees or computes this (no key needed, except m₁ in the last row)', swatch: 'bg-accent' }, { label: 'Secret or comparison row', swatch: 'bg-line' }]} />
      <Explain tone={same ? 'bad' : 'good'} title={same ? 'The keystream cancels' : 'Nothing cancels'}>
        {same
          ? <>Both ciphertexts used the same K, so c₁ ⊕ c₂ = (m₁ ⊕ K) ⊕ (m₂ ⊕ K) = m₁ ⊕ m₂. An eavesdropper learns the XOR of the plaintexts without the key. If the attacker also knows or guesses m₁, the last row gives m₂ = &quot;{printable(rec)}&quot;; otherwise crib dragging recovers both.</>
          : <>The two keystreams differ, so c₁ ⊕ c₂ = (m₁ ⊕ m₂) ⊕ (K ⊕ K′): the plaintext XOR is still masked by K ⊕ K′ and the rows c₁ ⊕ c₂ and m₁ ⊕ m₂ differ. The last row is noise.</>}
      </Explain>
    </Widget>
  )
}
