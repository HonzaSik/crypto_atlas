import { useEffect, useMemo, useRef, useState } from 'react'
import { Explain, Field, Legend, Lede, TryThis, Widget, inputCls } from '../ui/Widget.tsx'

const S = 64 // image is S x S, 1 byte per pixel; 16 pixels = one block

function logo(): Uint8Array {
  const img = new Uint8Array(S * S).fill(210)
  const disc = (cx: number, cy: number, rx: number, ry: number, v: number) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) img[y * S + x] = v
  }
  disc(32, 34, 20, 26, 40) // body
  disc(32, 40, 12, 17, 245) // belly
  disc(32, 14, 11, 10, 40) // head
  disc(27, 12, 3, 3, 255); disc(37, 12, 3, 3, 255) // eyes
  disc(27, 12, 1, 1, 0); disc(37, 12, 1, 1, 0)
  disc(32, 19, 5, 3, 140) // beak
  disc(22, 59, 7, 3, 140); disc(42, 59, 7, 3, 140) // feet
  return img
}

// Toy keyed permutation on 16 bytes: 4-round Feistel, round function = keyed xorshift/FNV mixing. Looks random, not secure.
function mix(bytes: number[], key: number, round: number): number[] {
  let h = (0x811c9dc5 ^ key ^ Math.imul(round + 1, 0x9e3779b1)) >>> 0
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0
  return bytes.map((_, i) => {
    h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0
    return (h >>> ((i % 4) * 8)) & 255
  })
}
function blockEnc(block: number[], key: number): number[] {
  let L = block.slice(0, 8), R = block.slice(8)
  for (let r = 0; r < 4; r++) {
    const f = mix(R, key, r)
    ;[L, R] = [R, L.map((x, i) => x ^ f[i])]
  }
  return [...L, ...R]
}
const hashKey = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }
const xorb = (a: number[], b: number[]) => a.map((x, i) => x ^ b[i])

type Mode = 'ECB' | 'CBC' | 'CTR'
function encrypt(img: Uint8Array, mode: Mode, key: number): Uint8Array {
  const out = new Uint8Array(img.length)
  let prev = Array.from({ length: 16 }, (_, i) => (i * 37 + 11) & 255) // fixed IV
  for (let b = 0; b < img.length / 16; b++) {
    const p = [...img.slice(b * 16, b * 16 + 16)]
    let c: number[]
    if (mode === 'ECB') c = blockEnc(p, key)
    else if (mode === 'CBC') { c = blockEnc(xorb(p, prev), key); prev = c }
    else c = xorb(p, blockEnc([...Array(12).fill(7), b >>> 24, (b >>> 16) & 255, (b >>> 8) & 255, b & 255], key))
    out.set(c, b * 16)
  }
  return out
}

const uniq = (d: Uint8Array) => { const s = new Set<string>(); for (let b = 0; b < d.length; b += 16) s.add(d.slice(b, b + 16).join(',')); return s.size }

function Pic({ data, label, note, sel, onSel }: { data: Uint8Array; label: string; note: string; sel: boolean; onSel: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const im = ctx.createImageData(S, S)
    data.forEach((v, i) => { im.data.set([v, v, v, 255], i * 4) })
    ctx.putImageData(im, 0, 0)
  }, [data])
  return (
    <button type="button" onClick={onSel} aria-pressed={sel} className={`rounded-lg border p-2 text-center transition ${sel ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-sunken'}`}>
      <canvas ref={ref} width={S} height={S} className="mx-auto w-full max-w-[200px] rounded-md border border-line" style={{ imageRendering: 'pixelated' }} role="img" aria-label={label} />
      <span className="mt-1.5 block text-sm font-semibold">{label}</span>
      <span className="block text-xs tabular-nums text-muted">{note}</span>
    </button>
  )
}

type View = 'Plaintext' | 'ECB' | 'CBC' | 'CTR'
const WHY: Record<View, string> = {
  Plaintext: 'The original 64×64 picture. Large flat areas (background, belly) are many identical 16-pixel blocks in a row.',
  ECB: 'C_i = E_K(P_i): every block is encrypted on its own, so equal plaintext blocks give equal ciphertext blocks. The pixels are scrambled, but flat areas stay flat patches, so the outline is still visible.',
  CBC: 'C_i = E_K(P_i ⊕ C_(i-1)): each block is mixed with the previous ciphertext before encryption, so equal plaintext blocks no longer give equal ciphertext. The picture looks like noise.',
  CTR: 'C_i = P_i ⊕ E_K(nonce || counter_i): the counter differs for every block, so the keystream differs and equal plaintext blocks encrypt differently. The picture looks like noise.',
}

export function ModesVisualizer() {
  const [key, setKey] = useState('secret')
  const [view, setView] = useState<View>('ECB')
  const img = useMemo(logo, [])
  const k = hashKey(key)
  const ecb = useMemo(() => encrypt(img, 'ECB', k), [img, k])
  const cbc = useMemo(() => encrypt(img, 'CBC', k), [img, k])
  const ctr = useMemo(() => encrypt(img, 'CTR', k), [img, k])
  const total = img.length / 16
  const pics: { v: View; d: Uint8Array; note: string }[] = [
    { v: 'Plaintext', d: img, note: '' }, { v: 'ECB', d: ecb, note: '' }, { v: 'CBC', d: cbc, note: '' }, { v: 'CTR', d: ctr, note: '' },
  ]
  const u = uniq(pics.find((p) => p.v === view)!.d)
  const ecbLeaks = uniq(ecb) < total / 2
  return (
    <Widget title="ECB vs CBC vs CTR on an image">
      <Lede>The same picture is encrypted four ways with the same key. Compare the ciphertext images: which mode still shows the outline? Each pixel is one byte and every 16 consecutive pixels form one block.</Lede>
      <TryThis items={[
        { label: 'See the leak in ECB', onClick: () => setView('ECB'), active: view === 'ECB' },
        { label: 'See CBC hide it', onClick: () => setView('CBC'), active: view === 'CBC' },
        { label: 'See CTR hide it', onClick: () => setView('CTR'), active: view === 'CTR' },
        { label: 'Try another key', onClick: () => setKey(key === 'secret' ? 'hunter2' : 'secret') },
      ]} />
      <Field label="Key (any text)"><input className={`${inputCls} max-w-xs`} value={key} onChange={(e) => setKey(e.target.value)} /></Field>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {pics.map((p) => <Pic key={p.v} data={p.d} label={p.v} note={`${uniq(p.d)} distinct blocks of ${total}`} sel={view === p.v} onSel={() => setView(p.v)} />)}
      </div>
      <Legend items={[{ label: 'Selected image, explained below', swatch: 'border border-accent bg-accent-soft' }]} />
      <Explain tone={view === 'ECB' ? 'bad' : view === 'Plaintext' ? 'neutral' : 'good'} title={view === 'Plaintext' ? 'Plaintext' : `${view}: ${u} distinct blocks out of ${total}`}>
        {WHY[view]} {view === 'ECB' && ecbLeaks && <>Only {u} of {total} ciphertext blocks are distinct, which is exactly the structure an observer sees. Changing the key changes the pixels, not the pattern.</>}
        {(view === 'CBC' || view === 'CTR') && <>All {u} of {total} blocks are distinct, so the repeats in the plaintext are not visible.</>}
      </Explain>
      <p className="mt-3 text-xs text-muted">Toy cipher: a 4-round Feistel over a non-cryptographic mixer, built only to look random. The IV is fixed. Do not use it for anything real.</p>
    </Widget>
  )
}
