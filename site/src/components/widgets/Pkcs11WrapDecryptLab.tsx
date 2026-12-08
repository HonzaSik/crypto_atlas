import { useState } from 'react'
import { Explain, Legend, Lede, Stepper, TryThis, Widget, stepKeys } from '../ui/Widget.tsx'
import { run, type Attack, type Cfg } from './pkcs11Logic.ts'

const BASE: Cfg = { kWrap: true, kDecrypt: true, kEncrypt: false, kUnwrap: false, sSensitive: true, sExtractable: true, sWrapWithTrusted: false, kTrusted: false, separation: false }

export function Pkcs11WrapDecryptLab() {
  const [c, setC] = useState<Cfg>(BASE)
  const [attack, setAttack] = useState<Attack>('wrapDecrypt')
  const [shown, setShown] = useState(99)
  const out = run(c, attack), total = out.steps.length, step = Math.min(shown, total)
  const reset = (cfg: Partial<Cfg>, a: Attack = 'wrapDecrypt') => { setC({ ...BASE, ...cfg }); setAttack(a); setShown(99) }
  const flip = (k: keyof Cfg) => { setC({ ...c, [k]: !c[k] }); setShown(99) }
  const Box = ({ k, label }: { k: keyof Cfg; label: string }) => (
    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={c[k]} onChange={() => flip(k)} /><span className="font-mono">{label}</span></label>
  )
  const done = step === total

  return (
    <Widget title="PKCS#11 wrap/decrypt key extraction">
      <Lede>Set the attributes of a key K and of a sensitive target key S, then step through the attacker&apos;s calls. A key that may both wrap and decrypt turns the token into a decryption service for its own wrapped keys. Toggle the fixes to see which call is refused.</Lede>
      <TryThis items={[
        { label: 'Attack works: K can wrap and decrypt', onClick: () => reset({}), active: c.kWrap && c.kDecrypt && !c.separation && !c.sWrapWithTrusted && c.sExtractable && attack === 'wrapDecrypt' },
        { label: 'Fix: key separation', onClick: () => reset({ separation: true }), active: c.separation && attack === 'wrapDecrypt' },
        { label: 'Fix: S non-extractable', onClick: () => reset({ sExtractable: false }), active: !c.sExtractable },
        { label: 'Fix: trusted wrapping keys only', onClick: () => reset({ sWrapWithTrusted: true }), active: c.sWrapWithTrusted && !c.kTrusted },
        { label: 'Dual: encrypt + unwrap', onClick: () => reset({ kWrap: false, kDecrypt: false, kEncrypt: true, kUnwrap: true }, 'encryptUnwrap'), active: attack === 'encryptUnwrap' },
      ]} />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <fieldset className="rounded-md border border-line p-3"><legend className="px-1 text-xs font-medium text-muted">Key K (attacker may use)</legend>
          <div className="space-y-1.5"><Box k="kWrap" label="CKA_WRAP" /><Box k="kUnwrap" label="CKA_UNWRAP" /><Box k="kDecrypt" label="CKA_DECRYPT" /><Box k="kEncrypt" label="CKA_ENCRYPT" /><Box k="kTrusted" label="CKA_TRUSTED" /></div></fieldset>
        <fieldset className="rounded-md border border-line p-3"><legend className="px-1 text-xs font-medium text-muted">Target key S (wrap attack)</legend>
          <div className="space-y-1.5"><Box k="sSensitive" label="CKA_SENSITIVE" /><Box k="sExtractable" label="CKA_EXTRACTABLE" /><Box k="sWrapWithTrusted" label="CKA_WRAP_WITH_TRUSTED" /></div></fieldset>
        <fieldset className="rounded-md border border-line p-3"><legend className="px-1 text-xs font-medium text-muted">Token policy</legend>
          <div className="space-y-1.5"><Box k="separation" label="key separation" />
            <div className="flex gap-1.5 pt-1" role="group" aria-label="Attack">
              {(['wrapDecrypt', 'encryptUnwrap'] as const).map((a) => (
                <button key={a} onClick={() => { setAttack(a); setShown(99) }} aria-pressed={attack === a}
                  className={`rounded-md border px-2 py-1 text-xs ${attack === a ? 'border-accent bg-accent-soft text-accent' : 'border-line hover:bg-sunken'}`}>{a === 'wrapDecrypt' ? 'wrap + decrypt' : 'encrypt + unwrap'}</button>
              ))}
            </div></div></fieldset>
      </div>
      <div tabIndex={0} onKeyDown={stepKeys(step, total, setShown)} aria-label="Attack steps, use left and right arrow keys" className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        <ol className="space-y-2">
          {out.steps.slice(0, step).map((s, i) => (
            <li key={i} className={`grid grid-cols-1 gap-1 rounded-md border px-3 py-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-3 ${s.ok ? 'border-bad/60 bg-bad/5' : 'border-good/60 bg-good/5'}`}>
              <code className="break-words font-mono text-xs">{i + 1}. {s.call}</code>
              <span className={`text-xs ${s.ok ? 'text-bad' : 'text-good'}`}>{s.ok ? 'allowed: ' : ''}{s.result}</span>
            </li>
          ))}
          {step === 0 && <li className="text-xs text-muted">Press Next to start the attack.</li>}
        </ol>
        <Stepper step={step} total={total} onStep={setShown} label="Call" />
      </div>
      <Legend items={[{ label: 'token allows the call (attacker progresses)', swatch: 'bg-bad' }, { label: 'token refuses the call (attack stops)', swatch: 'bg-good' }]} />
      {done && <Explain tone={out.leaked ? 'bad' : 'good'} title={out.leaked ? 'Attack succeeds' : 'Attack stopped'}>
        {out.summary}{' '}
        {out.leaked && attack === 'wrapDecrypt' && 'Each call is legal on its own: S is extractable so it may be wrapped, and K may decrypt data. The token cannot tell that c is a wrapped key.'}
        {out.leaked && attack === 'encryptUnwrap' && 'The attacker chose the key value, so for example a known wrapping key can later export other keys.'}
        {!out.leaked && c.separation && ' Key separation forbids WRAP/UNWRAP together with ENCRYPT/DECRYPT on one key.'}
        {c.sWrapWithTrusted && c.kTrusted && attack === 'wrapDecrypt' && ' Note: a trusted K that also decrypts still leaks S, so trust alone is not the fix here.'}
      </Explain>}
      {!done && <Explain>Step {step} of {total}. Sensitive keys can be exported wrapped when extractable, so wrapping S is not itself an error.</Explain>}
    </Widget>
  )
}
