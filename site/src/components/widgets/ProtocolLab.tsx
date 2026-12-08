import { Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Explain, Legend, Lede, Stepper, stepKeys, TryThis, Widget } from '../ui/Widget.tsx'

type Fresh = 'none' | 'ts' | 'nonce'
type Attack = 'replay' | 'replayWindow' | 'clock' | 'reflect' | 'archive' | 'predict'
type Who = 'A' | 'M' | 'B'
interface Step { from: Who; to: Who; msg: string; note: string; tone?: 'bad' | 'good' }
interface Opts { fresh: Fresh; id: boolean; cache: boolean; authClock: boolean; bits: number; goodRng: boolean }
export interface Outcome { steps: Step[]; success: boolean; why: string; fix: string }

const ATTACKS: Record<Attack, { label: string; for: Fresh[] }> = {
  replay: { label: 'Replay an old message later', for: ['none', 'ts', 'nonce'] },
  replayWindow: { label: 'Replay inside the time window', for: ['ts'] },
  clock: { label: 'Manipulate B’s clock, then replay', for: ['ts'] },
  reflect: { label: 'Reflection (send it back to its author)', for: ['none', 'ts', 'nonce'] },
  archive: { label: 'Archive pairs until r_B repeats', for: ['nonce'] },
  predict: { label: 'Predict B’s next challenge', for: ['nonce'] },
}

/** Pure attack model for ISO/IEC 9798-2-style one-way symmetric authentication of A to B. */
export function simulate(o: Opts, attack: Attack): Outcome {
  const tag = (x: string, who = 'B') => (o.id ? `E_K(${x}${x ? ', ' : ''}"${who}")` : `E_K(${x || 'A'})`)
  const pass = (why: string, fix: string, steps: Step[]): Outcome => ({ steps, success: true, why, fix })
  const fail = (why: string, steps: Step[]): Outcome => ({ steps, success: false, why, fix: '' })

  if (o.fresh === 'none') {
    const m = tag('')
    if (attack === 'replay') return pass('Nothing in the message changes between runs, so any recording is valid forever.', 'Add freshness: a timestamp t_A or a random challenge r_B.', [
      { from: 'A', to: 'B', msg: m, note: 'Honest run. Mallory records the ciphertext.' },
      { from: 'M', to: 'B', msg: m, note: 'Days later Mallory replays the same bytes.', tone: 'bad' },
      { from: 'B', to: 'B', msg: 'accept "A"', note: 'B decrypts, everything checks out.', tone: 'bad' },
    ])
  }
  if (o.fresh === 'ts') {
    const m = tag('t_A')
    if (attack === 'replay') return fail('t_A is now far outside B’s acceptance window.', [
      { from: 'A', to: 'B', msg: m, note: 'Honest run at time t_A. Mallory records it.' },
      { from: 'M', to: 'B', msg: m, note: 'An hour later Mallory replays it.' },
      { from: 'B', to: 'B', msg: 'reject', note: '|now − t_A| > window.', tone: 'good' },
    ])
    if (attack === 'replayWindow') {
      const s: Step[] = [
        { from: 'A', to: 'B', msg: m, note: 'Honest run. Mallory records it.' },
        { from: 'M', to: 'B', msg: m, note: 'Mallory replays it within milliseconds, t_A is still inside the window.', tone: 'bad' },
      ]
      return o.cache
        ? fail('B keeps every timestamp accepted in the current window and sees t_A a second time.', [...s, { from: 'B', to: 'B', msg: 'reject (duplicate t_A)', note: 'Cache of accepted timestamps.', tone: 'good' }])
        : pass('The timestamp is still valid and B does not remember accepting it.', 'B stores all timestamps accepted within the window and rejects duplicates; keep the window small.', [...s, { from: 'B', to: 'B', msg: 'accept "A"', note: 'Second login as A.', tone: 'bad' }])
    }
    if (attack === 'clock') {
      const s: Step[] = [
        { from: 'A', to: 'B', msg: m, note: 'Honest run at t_A. Mallory records it.' },
        { from: 'M', to: 'B', msg: 'time := t_A', note: 'Later, Mallory spoofs the time-synchronisation service.', tone: 'bad' },
        { from: 'M', to: 'B', msg: m, note: 'Replay of the old message.' },
      ]
      return o.authClock
        ? fail('B only trusts an authenticated time source, so the spoofed time update is ignored.', [...s.slice(0, 1), { ...s[1], note: 'Spoofed time update has no valid signature/MAC.' }, s[2], { from: 'B', to: 'B', msg: 'reject', note: 'Real clock: t_A is stale.', tone: 'good' }])
        : pass('B believes it is t_A again, so the stale timestamp looks fresh. (The duplicate cache has long expired.)', 'Use an authenticated, secure time source; or switch to random challenges, which need no clock.', [...s, { from: 'B', to: 'B', msg: 'accept "A"', note: 'Timestamp looks fresh.', tone: 'bad' }])
    }
  }
  if (o.fresh === 'nonce') {
    const m = (r: string) => tag(r)
    if (attack === 'replay') return fail('B’s new challenge r_B′ differs from the recorded r_B, so the old response does not match.', [
      { from: 'B', to: 'A', msg: 'r_B', note: 'Honest run.' },
      { from: 'A', to: 'B', msg: m('r_B'), note: 'Mallory records the pair.' },
      { from: 'B', to: 'M', msg: 'r_B′', note: 'Mallory starts a run as "A"; B picks a fresh challenge.' },
      { from: 'M', to: 'B', msg: m('r_B'), note: 'Only the old response is available.' },
      { from: 'B', to: 'B', msg: 'reject', note: 'Decrypts to r_B ≠ r_B′.', tone: 'good' },
    ])
    if (attack === 'archive') {
      const s: Step[] = [
        { from: 'B', to: 'A', msg: 'r_B, r_B′, …', note: `Mallory records ≈ 2^${o.bits / 2} honest pairs [r_B, response].` },
        { from: 'B', to: 'M', msg: 'r_B*', note: `Mallory opens ≈ 2^${o.bits / 2} runs as "A" until a challenge is already in the archive (birthday bound).` },
      ]
      return o.bits <= 32
        ? pass(`With ${o.bits}-bit challenges a repeat is expected after only ≈ 2^${o.bits / 2} = ${Math.round(2 ** (o.bits / 2)).toLocaleString()} runs.`, 'Long, unpredictable challenges (e.g. 128 bits) make a repeat negligible.', [...s, { from: 'M', to: 'B', msg: m('r_B*'), note: 'Answer straight from the archive.', tone: 'bad' }, { from: 'B', to: 'B', msg: 'accept "A"', note: '', tone: 'bad' }])
        : fail(`≈ 2^${o.bits / 2} recorded runs would be needed: infeasible.`, [...s, { from: 'B', to: 'B', msg: 'no repeat ever', note: 'The attack never gets a usable pair.', tone: 'good' }])
    }
    if (attack === 'predict') {
      if (o.goodRng) return fail('B’s challenges are unpredictable, so Mallory cannot obtain the right answer in advance.', [
        { from: 'M', to: 'A', msg: 'r_guess', note: 'Mallory (posing as B) asks A to answer a guessed challenge.' },
        { from: 'A', to: 'M', msg: m('r_guess'), note: '' },
        { from: 'B', to: 'M', msg: 'r_B', note: 'B’s real challenge is different.' },
        { from: 'B', to: 'B', msg: 'reject', note: '', tone: 'good' },
      ])
      return pass('Mallory predicts B’s next r_B and gets A to answer it in advance. The identifier "B" does not help: A really is answering a challenge "from B".', 'Use a cryptographically secure, unpredictable RNG for challenges.', [
        { from: 'M', to: 'A', msg: 'r_next', note: 'Mallory, posing as B, sends the predicted challenge.', tone: 'bad' },
        { from: 'A', to: 'M', msg: m('r_next'), note: 'A answers honestly.' },
        { from: 'B', to: 'M', msg: 'r_next', note: 'B issues exactly the predicted challenge.' },
        { from: 'M', to: 'B', msg: m('r_next'), note: 'Pre-computed answer.', tone: 'bad' },
        { from: 'B', to: 'B', msg: 'accept "A"', note: '', tone: 'bad' },
      ])
    }
    if (attack === 'reflect') {
      const s: Step[] = [
        { from: 'B', to: 'M', msg: 'r_B', note: 'Run 1: B challenges "A" (really Mallory).' },
        { from: 'M', to: 'B', msg: 'r_B', note: 'Run 2: Mallory, as A, sends B’s own challenge back to B.', tone: 'bad' },
        { from: 'B', to: 'M', msg: o.id ? 'E_K(r_B, "A")' : 'E_K(r_B)', note: 'B answers in run 2, naming the verifier it answers to.' },
        { from: 'M', to: 'B', msg: o.id ? 'E_K(r_B, "A")' : 'E_K(r_B)', note: 'Mallory reflects that answer into run 1.' },
      ]
      return o.id
        ? fail('B expects E_K(r_B, "B") in run 1 but receives E_K(r_B, "A"): the identifier binds the direction.', [...s, { from: 'B', to: 'B', msg: 'reject', note: 'Wrong identifier inside.', tone: 'good' }])
        : pass('B answered its own challenge. Without an identity inside the encryption both directions look identical.', 'Put the intended verifier’s identity inside the protection, use K_AB ≠ K_BA, or refuse challenges equal to your own outstanding one.', [...s, { from: 'B', to: 'B', msg: 'accept "A"', note: 'Run 1 completes.', tone: 'bad' }])
    }
  }
  // reflection for one-pass variants (none / ts): send A's own message back to A, claiming to be B
  const m = o.fresh === 'ts' ? tag('t_A') : tag('')
  const s: Step[] = [
    { from: 'A', to: 'B', msg: m, note: 'A authenticates to B; Mallory intercepts.' },
    { from: 'M', to: 'A', msg: m, note: 'Mallory sends it straight back to A, claiming to be B.', tone: 'bad' },
  ]
  return o.id
    ? fail('A expects its own name inside messages addressed to it ("A"), but this one says "B".', [...s, { from: 'A', to: 'A', msg: 'reject', note: '', tone: 'good' }])
    : pass('A and B share K and the message names no recipient, so A accepts its own message as coming from B.', 'Put the recipient’s identifier inside the encryption.', [...s, { from: 'A', to: 'A', msg: 'accept "B"', note: '', tone: 'bad' }])
}

const LANES: Who[] = ['A', 'M', 'B']
const NAME: Record<Who, string> = { A: 'Alice', M: 'Mallory', B: 'Bob' }
const pill = (on: boolean) => `rounded-md border px-3 py-1.5 text-sm transition active:scale-[0.97] ${on ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-muted hover:text-fg'}`
const D: Opts = { fresh: 'nonce', id: false, cache: false, authClock: false, bits: 128, goodRng: true }
const PRESETS: { label: string; o: Partial<Opts>; attack: Attack }[] = [
  { label: 'Reflection without identifier', o: { fresh: 'nonce', id: false }, attack: 'reflect' },
  { label: 'Reflection with identifier', o: { fresh: 'nonce', id: true }, attack: 'reflect' },
  { label: 'Replay with no freshness', o: { fresh: 'none' }, attack: 'replay' },
  { label: 'Timestamp replay inside window', o: { fresh: 'ts' }, attack: 'replayWindow' },
  { label: 'Predictable challenge', o: { fresh: 'nonce', goodRng: false }, attack: 'predict' },
]
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function ProtocolLab({ initial = 'nonce' }: { initial?: Fresh }) {
  const [o, setO] = useState<Opts>({ ...D, fresh: initial })
  const [attack, setAttack] = useState<Attack>('reflect')
  const [shown, setShown] = useState(0)
  const [playing, setPlaying] = useState(false)
  const valid = ATTACKS[attack].for.includes(o.fresh) ? attack : 'replay'
  const out = simulate(o, valid)
  const total = out.steps.length
  const done = shown >= total

  useEffect(() => { if (reduced()) { setShown(999); setPlaying(false) } else { setShown(0); setPlaying(true) } }, [o, valid])
  useEffect(() => {
    if (!playing || done) { if (done) setPlaying(false); return }
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 150 : 900)
    return () => clearTimeout(t)
  }, [playing, shown, done])

  const set = (p: Partial<Opts>) => setO((x) => ({ ...x, ...p }))
  const step = (n: number) => { setPlaying(false); setShown(Math.max(0, Math.min(total, n))) }
  const x = (w: Who) => ({ A: 12, M: 50, B: 88 })[w]
  const proto = o.fresh === 'none' ? (o.id ? 'A → B: E_K("B")' : 'A → B: E_K(A)')
    : o.fresh === 'ts' ? `A → B: E_K(t_A${o.id ? ', "B"' : ''})`
    : `B → A: r_B;  A → B: E_K(r_B${o.id ? ', "B"' : ''})`
  const cur = out.steps[Math.min(shown, total) - 1]
  const sel = (t: { o: Partial<Opts>; attack: Attack }) => { setO({ ...D, ...t.o }); setAttack(t.attack) }

  return (
    <Widget title="Protocol attack lab">
      <Lede>Alice proves to Bob that she knows the shared key K by sending E_K(...). Choose how the message is made fresh and which protections exist, then pick an attack for Mallory. The diagram replays what each party sees and Bob’s final decision.</Lede>
      <TryThis items={PRESETS.map((t) => ({ label: t.label, onClick: () => sel(t), active: o.fresh === (t.o.fresh ?? 'nonce') && valid === t.attack && o.id === (t.o.id ?? false) && o.goodRng === (t.o.goodRng ?? true) && o.cache === false }))} />
      <div className="space-y-4" tabIndex={0} onKeyDown={stepKeys(shown, total, step)} aria-label="Protocol attack lab; left and right arrow keys step through messages">
        <div className="grid gap-4 sm:grid-cols-[auto_auto_1fr]">
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">1 · Freshness</p>
            <div className="flex flex-col gap-1">
              {([['none', 'None'], ['ts', 'Timestamp t_A'], ['nonce', 'Challenge r_B']] as const).map(([v, l]) =>
                <button key={v} className={pill(o.fresh === v)} aria-pressed={o.fresh === v} onClick={() => set({ fresh: v })}>{l}</button>)}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">2 · Protections</p>
            <div className="flex flex-col gap-1.5 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[var(--color-accent)]" checked={o.id} onChange={(e) => set({ id: e.target.checked })} /> Identifier inside the encryption</label>
              {o.fresh === 'ts' && <>
                <label className="flex items-center gap-2"><input type="checkbox" className="accent-[var(--color-accent)]" checked={o.cache} onChange={(e) => set({ cache: e.target.checked })} /> B caches accepted timestamps</label>
                <label className="flex items-center gap-2"><input type="checkbox" className="accent-[var(--color-accent)]" checked={o.authClock} onChange={(e) => set({ authClock: e.target.checked })} /> Authenticated time source</label>
              </>}
              {o.fresh === 'nonce' && <>
                <label className="flex items-center gap-2"><input type="checkbox" className="accent-[var(--color-accent)]" checked={o.goodRng} onChange={(e) => set({ goodRng: e.target.checked })} /> Unpredictable RNG</label>
                <label className="flex items-center gap-2">Challenge length
                  <select className="rounded-md border border-line bg-bg px-1.5 py-0.5 font-mono text-xs" value={o.bits} onChange={(e) => set({ bits: Number(e.target.value) })}>
                    {[16, 32, 64, 128].map((b) => <option key={b} value={b}>{b} bits</option>)}
                  </select>
                </label>
              </>}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">3 · Mallory tries</p>
            <div className="flex flex-col gap-1">
              {(Object.keys(ATTACKS) as Attack[]).filter((a) => ATTACKS[a].for.includes(o.fresh)).map((a) =>
                <button key={a} className={`${pill(valid === a)} text-left`} aria-pressed={valid === a} onClick={() => setAttack(a)}>{ATTACKS[a].label}</button>)}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 rounded-md bg-sunken px-2.5 py-1.5 font-mono text-xs"><span className="text-muted">Honest protocol: </span>{proto}</p>
          <div className="rounded-md border border-line bg-bg p-3">
            <div className="mb-2 grid grid-cols-3 text-center text-xs font-semibold">
              {LANES.map((w) => <span key={w} className={w === 'M' ? 'text-bad' : 'text-accent'}>{NAME[w]}</span>)}
            </div>
            <ol className="relative min-h-48 space-y-2">
              <div aria-hidden className="pointer-events-none absolute inset-0">
                {LANES.map((w) => <div key={w} className="absolute inset-y-0 w-px bg-line" style={{ left: `${x(w)}%` }} />)}
              </div>
              {out.steps.slice(0, shown).map((s, i) => {
                const self = s.from === s.to
                const l = Math.min(x(s.from), x(s.to)), r = Math.max(x(s.from), x(s.to))
                const atk = s.from === 'M'
                const col = s.tone === 'bad' ? 'text-bad' : s.tone === 'good' ? 'text-good' : atk ? 'text-bad' : 'text-fg'
                const current = i === shown - 1
                return (
                  <li key={i} className={`relative ${current ? '' : 'opacity-70'}`}>
                    {self ? (
                      <div className="relative h-6"><span className={`absolute -translate-x-1/2 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-xs ${s.tone === 'bad' ? 'border-bad/50 bg-bad/10 text-bad' : 'border-good/50 bg-good/10 text-good'}`} style={{ left: `${x(s.from)}%` }}>{i + 1} · Bob decides: {s.msg}</span></div>
                    ) : (
                      <div className="relative h-7">
                        <span className={`absolute top-0 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] sm:text-xs ${col}`} style={{ left: `${(l + r) / 2}%` }}>{i + 1} · {s.msg}</span>
                        <svg className={`absolute bottom-0 h-2.5 overflow-visible ${col}`} style={{ left: `${l}%`, width: `${r - l}%` }} viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
                          <line x1="0" y1="5" x2="100" y2="5" stroke="currentColor" strokeWidth={current ? 2 : 1.5} vectorEffect="non-scaling-stroke" strokeDasharray={atk ? '4 3' : undefined} />
                        </svg>
                        <span className={`absolute bottom-[-3px] text-[10px] ${col}`} style={x(s.to) > x(s.from) ? { left: `calc(${r}% - 6px)` } : { left: `calc(${l}% - 2px)` }} aria-hidden>{x(s.to) > x(s.from) ? '▶' : '◀'}</span>
                      </div>
                    )}
                    {s.note && current && <p className="mt-0.5 text-center text-[0.7rem] text-muted">{s.note}</p>}
                  </li>
                )
              })}
            </ol>
          </div>
          <Legend items={[{ label: 'honest message', swatch: 'bg-fg' }, { label: 'sent by Mallory (dashed)', swatch: 'border-2 border-dashed border-bad' }, { label: 'Mallory gains something', swatch: 'bg-bad' }, { label: 'Bob or Alice rejects', swatch: 'bg-good' }]} />
          <div className="mt-2 flex items-center gap-2">
            <button className={pill(false)} onClick={() => (done ? (setShown(0), setPlaying(true)) : setPlaying((p) => !p))} aria-label={done ? 'Replay' : playing ? 'Pause' : 'Play'}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
            <div className="flex-1"><Stepper step={Math.min(shown, total)} total={total} onStep={step} /></div>
          </div>
        </div>
      </div>
      {!done ? (
        <Explain title={cur ? `Message ${shown}` : 'Starting'}>{cur ? (cur.note || cur.msg) : 'Press play or Next to see the first message.'}</Explain>
      ) : (
        <Explain tone={out.success ? 'bad' : 'good'} title={out.success ? 'Attack succeeds' : 'Attack fails'}>
          {out.why}{out.success && <> <b>Fix:</b> {out.fix}</>}
        </Explain>
      )}
    </Widget>
  )
}
