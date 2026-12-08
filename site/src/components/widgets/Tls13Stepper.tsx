import { useState } from 'react'
import { Explain, Legend, Lede, Stepper, stepKeys, Widget } from '../ui/Widget.tsx'

type Prot = 'plain' | 'hs' | 'app'
interface S { dir: 'c' | 's'; name: string; prot: Prot; opt?: boolean; text: string; why: string }
const STEPS: S[] = [
  { dir: 'c', name: 'ClientHello', prot: 'plain', text: 'Supported versions and algorithms, a client nonce, and a DH key share (or PSK labels). The client guesses a group the server supports; if none matches the server answers HelloRetryRequest.', why: 'The client must offer its half of the key exchange immediately, so the server can finish the key in its very first reply. That is what makes TLS 1.3 a one-round-trip handshake.' },
  { dir: 's', name: 'ServerHello', prot: 'plain', text: 'Server nonce and the chosen DH key share (or selected PSK), still in clear.', why: 'This is the last message sent in the clear. Both sides now hold both DH shares, so each computes the same (EC)DHE output and derives the handshake traffic keys from it. Everything after this arrow is encrypted.' },
  { dir: 's', name: 'EncryptedExtensions', prot: 'hs', text: 'Options chosen by the server.', why: 'Extensions that are not needed to set up the keys are moved under encryption, so passive observers learn less.' },
  { dir: 's', name: 'CertificateRequest', prot: 'hs', opt: true, text: 'Only if the server wants client authentication, which is rare.', why: 'Users usually authenticate at the application layer (password, 2FA), so this message is usually absent.' },
  { dir: 's', name: 'Certificate', prot: 'hs', text: 'The server certificate chain, now hidden from passive observers.', why: 'The client needs the server’s public key to check the signature in the next message. Unlike TLS 1.2, the certificate is encrypted, so eavesdroppers do not see which site identity is used.' },
  { dir: 's', name: 'CertificateVerify', prot: 'hs', text: 'Signature over the transcript hash of all handshake messages so far, using the key in the certificate.', why: 'A DH exchange alone does not say who is on the other end. This signature authenticates the DH shares, so a man in the middle cannot substitute his own.' },
  { dir: 's', name: 'Finished', prot: 'hs', text: 'HMAC over the transcript, keyed from the server handshake traffic secret.', why: 'Key confirmation and handshake integrity: the client learns the server derived the same keys and saw the same messages, which defeats downgrade of negotiated options.' },
  { dir: 'c', name: 'Certificate + CertificateVerify', prot: 'hs', opt: true, text: 'Only if the server requested it.', why: 'The client proves its identity in the same way the server did.' },
  { dir: 'c', name: 'Finished', prot: 'hs', text: 'Client HMAC over the transcript.', why: 'Key confirmation in the other direction. After this one round trip, both sides have authenticated the handshake.' },
  { dir: 'c', name: 'Application data (both directions)', prot: 'app', text: 'Records protected with AEAD. The nonce is the write-IV combined with a 64-bit sequence number.', why: 'Traffic now uses fresh application traffic keys derived from the Master Secret, separate from the handshake keys, so the handshake keys can be forgotten.' },
]
const protCls: Record<Prot, string> = { plain: 'stroke-gold', hs: 'stroke-accent', app: 'stroke-good' }
const protTxt: Record<Prot, string> = { plain: 'text-gold', hs: 'text-accent', app: 'text-good' }
const protName: Record<Prot, string> = { plain: 'Plaintext', hs: 'Encrypted with handshake traffic keys', app: 'Encrypted with application traffic keys' }
// Who can read the message on the wire.
const reader: Record<Prot, string> = { plain: 'Anyone on the path can read it.', hs: 'Only the client and the server can read it; an eavesdropper sees ciphertext.', app: 'Only the client and the server can read it; an eavesdropper sees ciphertext.' }

export function Tls13Stepper() {
  const [i, setI] = useState(1)
  const st = STEPS[i]
  const last = STEPS.length - 1
  const go = (n: number) => setI(Math.max(0, n - 1)) // Stepper counts 1..10 here
  const RH = 38, top = 52, H = top + STEPS.length * RH - 10
  const xc = 60, xs = 460
  // Which secrets exist after this step has happened.
  const keys = [
    { name: 'Early secret', have: true, note: i === 0 ? 'zeros, or derived from a PSK' : 'already used up' },
    { name: 'Handshake traffic keys', have: i >= 1, note: i >= 1 ? (i >= 9 ? 'no longer needed' : 'in use') : 'needs the DH output' },
    { name: 'Application traffic keys', have: i >= 6, note: i >= 9 ? 'in use' : i >= 6 ? 'derived from Master Secret, not used yet' : 'not derived yet' },
  ]
  return (
    <Widget title="TLS 1.3 handshake: what is encrypted and when keys appear">
      <Lede>Each arrow is one handshake message. Step through the flow and watch two things: the arrow colour changes from plaintext to encrypted right after ServerHello, and the key panel shows which secrets exist at that moment.</Lede>
      <div tabIndex={0} onKeyDown={stepKeys(i + 1, STEPS.length, go)} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent/40" aria-label="TLS 1.3 handshake stepper; use left and right arrow keys">
        <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
          <div>
            <svg viewBox={`0 0 520 ${H}`} className="w-full" role="img" aria-label="Sequence diagram of the TLS 1.3 handshake; each arrow is coloured by its protection level">
              <defs>
                <marker id="tls-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" className="fill-muted" /></marker>
              </defs>
              <text x={xc} y="16" textAnchor="middle" fontSize="12" className="fill-fg" fontWeight="600">Client</text>
              <text x={xs} y="16" textAnchor="middle" fontSize="12" className="fill-fg" fontWeight="600">Server</text>
              <line x1={xc} x2={xc} y1="24" y2={H} className="stroke-line" strokeWidth="1" />
              <line x1={xs} x2={xs} y1="24" y2={H} className="stroke-line" strokeWidth="1" />
              {STEPS.map((s, n) => {
                const y = top + n * RH
                const a = s.dir === 'c' ? [xc, xs - 6] : [xs, xc + 6]
                const both = n === last
                return (
                  <g key={n} opacity={n > i ? 0.3 : 1} className="cursor-pointer" onClick={() => setI(n)}>
                    <rect x="2" y={y - 22} width="516" height={RH - 2} rx="6" className={n === i ? 'fill-accent-soft' : 'fill-transparent'} />
                    <text x="10" y={y + 3} fontSize="10" className="fill-muted" fontFamily="monospace">{n + 1}</text>
                    <line x1={a[0]} x2={a[1]} y1={y} y2={y} className={protCls[s.prot]} strokeWidth={n === i ? 2.6 : 2} strokeDasharray={s.opt ? '5 3' : undefined} markerEnd="url(#tls-arrow)" />
                    {both && <line x1={xs} x2={xc + 6} y1={y + 6} y2={y + 6} className={protCls[s.prot]} strokeWidth="2" markerEnd="url(#tls-arrow)" />}
                    <text x={(xc + xs) / 2} y={y - 6} textAnchor="middle" fontSize="11" fontFamily="monospace" className={n === i ? 'fill-fg' : 'fill-muted'}>{s.name}{s.opt ? ' (optional)' : ''}</text>
                    {n === 1 && <text x={xc + 8} y={y + 15} fontSize="9" className="fill-accent">handshake keys derived here</text>}
                  </g>
                )
              })}
            </svg>
            <Legend items={[{ label: 'plaintext', swatch: 'bg-gold' }, { label: 'encrypted, handshake keys', swatch: 'bg-accent' }, { label: 'encrypted, application keys', swatch: 'bg-good' }, { label: 'dashed: optional message', swatch: 'border border-dashed border-muted' }]} />
          </div>

          <div className="space-y-3">
            <div className="rounded-md border border-line p-3">
              <div className="text-xs text-muted">Step {i + 1} of {STEPS.length}</div>
              <div className="font-mono text-base">{st.name}</div>
              <div className={`text-xs font-semibold ${protTxt[st.prot]}`}>{protName[st.prot]}</div>
              <p className="mt-2 text-sm">{st.text}</p>
            </div>
            <div className="rounded-md bg-sunken p-3">
              <div className="mb-1.5 text-xs font-medium text-muted">Keys that exist after this step</div>
              <ul className="space-y-1 text-xs">
                {keys.map((k) => (
                  <li key={k.name} className="flex items-baseline justify-between gap-2">
                    <span className={k.have ? 'text-fg' : 'text-muted'}><span aria-hidden className={`mr-1.5 inline-block h-2 w-2 rounded-full ${k.have ? 'bg-accent' : 'border border-line'}`} />{k.name}</span>
                    <span className="text-right text-muted">{k.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <Stepper step={i + 1} total={STEPS.length} onStep={go} />
        <Explain tone="neutral" title="Why this message exists">
          {st.why} <span className="text-muted">Who can read it: {reader[st.prot]}</span>
        </Explain>
      </div>
    </Widget>
  )
}
