import { useState } from 'react'
import { Explain, Field, Legend, Lede, Stat, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { BLOCK, IV, extend, hex8, hmac, prefixMac, run, toBytes } from './lengthExtensionLogic.ts'

type Kind = 'key' | 'msg' | 'pad' | 'suf' | 'tail'
const kindCls: Record<Kind, string> = {
  key: 'bg-sunken text-muted',
  msg: 'bg-accent-soft text-fg',
  pad: 'border border-gold text-gold',
  suf: 'bg-accent text-on-accent',
  tail: 'border border-dashed border-muted text-muted',
}
const kindName: Record<Kind, string> = {
  key: 'secret key K (unknown to attacker)',
  msg: 'original message M',
  pad: 'glue padding of K‖M (forced, computed from |K|)',
  suf: "attacker suffix M'",
  tail: "final padding of the extended message (added by the hash)",
}
const swatch: Record<Kind, string> = { key: 'bg-sunken', msg: 'bg-accent-soft', pad: 'border border-gold', suf: 'bg-accent', tail: 'border border-dashed border-muted' }

export function LengthExtensionLab() {
  const [k, setK] = useState('k3y')
  const [m, setM] = useState('amount=10')
  const [s, setS] = useState('&amount=1000')
  const [mode, setMode] = useState<'prefix' | 'hmac'>('prefix')
  const key = toBytes(k), msg = toBytes(m), suf = toBytes(s)
  const tag = prefixMac(key, msg)
  const f = extend(tag, key.length, msg, suf)
  const serverTag = prefixMac(key, f.forgedMsg)
  const states = run(IV, [...key, ...msg, ...f.glue, ...suf], key.length + f.forgedMsg.length)
  const bytes: { v: number; kind: Kind }[] = [
    ...key.map((v) => ({ v, kind: 'key' as Kind })),
    ...msg.map((v) => ({ v, kind: 'msg' as Kind })),
    ...f.glue.map((v) => ({ v, kind: 'pad' as Kind })),
    ...suf.map((v) => ({ v, kind: 'suf' as Kind })),
  ]
  const tailPad = states.length * BLOCK - bytes.length
  for (let i = 0; i < tailPad; i++) bytes.push({ v: i === 0 ? 0x80 : i === tailPad - 1 ? (key.length + f.forgedMsg.length) & 0xff : 0, kind: 'tail' })
  const blocks = Array.from({ length: states.length }, (_, i) => bytes.slice(i * BLOCK, (i + 1) * BLOCK))
  const known = (key.length + msg.length + f.glue.length) / BLOCK // blocks covered by the known tag
  const ok = serverTag === f.forgedTag
  const hm = hmac(key, msg)
  const hmForged = extend(hm, key.length, msg, suf)
  const hmServer = hmac(key, hmForged.forgedMsg)
  const hmOk = hmServer === hmForged.forgedTag
  const isP = mode === 'prefix'
  const reset = (md: 'prefix' | 'hmac', suffix = '&amount=1000') => { setK('k3y'); setM('amount=10'); setS(suffix); setMode(md) }

  return (
    <Widget title="Length extension against H(K‖M), and why HMAC resists it">
      <Lede>The attacker sees a message M and its tag t = H(K‖M), but not K. Without K, they still extend M and produce a valid tag for the longer message. Compare the same attack on HMAC. Toy hash: 8-byte blocks, 32-bit state, invented compression F; not secure.</Lede>
      <TryThis items={[
        { label: 'Forge against H(K‖M)', onClick: () => reset('prefix'), active: isP && s === '&amount=1000' },
        { label: 'Same attack on HMAC', onClick: () => reset('hmac'), active: !isP && s === '&amount=1000' },
        { label: 'Longer suffix (more blocks)', onClick: () => reset('prefix', '&to=mallory&amount=1000000'), active: s === '&to=mallory&amount=1000000' },
      ]} />
      <div className="mb-3 flex gap-1.5" role="group" aria-label="MAC construction the server uses">
        {([['prefix', 'Server uses H(K‖M)'], ['hmac', 'Server uses HMAC']] as const).map(([id, l]) => (
          <button key={id} aria-pressed={mode === id} onClick={() => setMode(id)} className={`rounded-md border px-2.5 py-1 text-xs transition ${mode === id ? 'border-accent bg-accent-soft text-accent' : 'border-line hover:bg-sunken'}`}>{l}</button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Secret key K (attacker knows only |K|)"><input className={inputCls} maxLength={8} value={k} onChange={(e) => setK(e.target.value)} /></Field>
        <Field label="Message M"><input className={inputCls} maxLength={24} value={m} onChange={(e) => setM(e.target.value)} /></Field>
        <Field label="Attacker's suffix M'"><input className={inputCls} maxLength={24} value={s} onChange={(e) => setS(e.target.value)} /></Field>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Stat label={isP ? 'Honest tag t = H(K‖M), seen by attacker' : 'Honest tag t = HMAC(K, M), seen by attacker'} value={hex8(isP ? tag : hm)} />
        <Stat label="Forged tag, computed without K" value={hex8(isP ? f.forgedTag : hmForged.forgedTag)} sub={"start F from t, then process M' and the new padding"} />
      </div>

      {isP ? (
        <>
          <h5 className="mt-5 mb-2 font-display text-base">What the server hashes for M ‖ glue ‖ M'</h5>
          <div className="overflow-x-auto">
            <div className="flex min-w-max items-start gap-2 sm:min-w-0 sm:flex-wrap">
              {blocks.map((b, i) => (
                <div key={i} className="rounded-md border border-line p-1.5">
                  <div className="mb-1 flex items-center justify-between text-xs text-muted">
                    <span>block {i + 1}</span>
                    <span className={`ml-3 font-mono tabular-nums ${i + 1 === known ? 'text-accent' : ''}`}>h{i + 1} = {hex8(states[i])}</span>
                  </div>
                  <div className="flex gap-0.5 font-mono text-xs tabular-nums">
                    {b.map((c, j) => <span key={j} className={`rounded px-1 py-0.5 ${kindCls[c.kind]}`} title={kindName[c.kind]}>{c.v.toString(16).padStart(2, '0')}</span>)}
                  </div>
                  {i + 1 === known && <div className="mt-1 text-xs text-accent">h{known} = t: the attacker starts here</div>}
                </div>
              ))}
            </div>
          </div>
          <Legend items={(Object.keys(kindName) as Kind[]).map((kd) => ({ label: kindName[kd], swatch: swatch[kd] }))} />
        </>
      ) : (
        <p className="mt-4 text-xs text-muted">HMAC computes H((K⁺ ⊕ opad) ‖ H((K⁺ ⊕ ipad) ‖ M)). The visible tag is the outer hash. Continuing from it would require the outer block K⁺ ⊕ opad, which depends on K.</p>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className={`rounded-md border p-3 ${isP ? 'border-accent' : 'border-line'}`}>
          <div className="font-display text-base">Secret-prefix MAC H(K‖M)</div>
          <div className="mt-1 text-muted">Server recomputes H(K‖M‖glue‖M') = <span className="font-mono text-fg">{hex8(serverTag)}</span></div>
          <div className={`mt-2 font-semibold ${ok ? 'text-bad' : 'text-good'}`}>{ok ? 'Forgery accepted: tags match' : 'Forgery rejected'}</div>
        </div>
        <div className={`rounded-md border p-3 ${!isP ? 'border-accent' : 'border-line'}`}>
          <div className="font-display text-base">HMAC (same toy hash, b = 8 bytes)</div>
          <div className="mt-1 text-muted">Attacker's forged tag <span className="font-mono text-fg">{hex8(hmForged.forgedTag)}</span>; server computes <span className="font-mono text-fg">{hex8(hmServer)}</span></div>
          <div className={`mt-2 font-semibold ${hmOk ? 'text-bad' : 'text-good'}`}>{hmOk ? 'Tags match by chance in the toy 32-bit space' : 'Forgery rejected'}</div>
        </div>
      </div>

      {isP ? (
        <Explain tone={ok ? 'bad' : 'good'} title={ok ? 'The forged message passes verification.' : 'The forgery failed.'}>
          t = H(K‖M) is exactly the state h{known} after block {known}. The padding that follows K‖M ({f.glue.length} bytes) is forced: it depends only on |K‖M| = {key.length + msg.length}, so the attacker computes it from |K| alone. The attacker only chooses the suffix M'. Starting F at h{known} = {hex8(tag)} and feeding M' plus the new final padding gives {hex8(f.forgedTag)}, the same value the server gets by hashing K‖M‖glue‖M' honestly. The server accepts a message the key holder never authorised.
        </Explain>
      ) : (
        <Explain tone={hmOk ? 'bad' : 'good'} title={hmOk ? 'Chance collision in the toy space.' : 'The same trick fails against HMAC.'}>
          The attacker restarted F from the HMAC tag {hex8(hm)} and appended M'. But that tag is H(K⁺ ⊕ opad ‖ inner), the output of the outer hash, so the server's check hashes the message with ipad first, then wraps the result with opad. Extending the outer hash would give a tag for a different, unrelated input. The server computes {hex8(hmServer)}, the attacker claims {hex8(hmForged.forgedTag)}.
        </Explain>
      )}
    </Widget>
  )
}
