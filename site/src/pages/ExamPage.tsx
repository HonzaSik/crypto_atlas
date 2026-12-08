import { Pause, Play } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Md } from '../components/Md.tsx'
import { Rubric } from '../components/questions/OpenQuestionCard.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Card } from '../components/ui/Card.tsx'
import { ChapterPicker } from '../components/ui/ChapterPicker.tsx'
import type { OpenQuestion } from '../content/types.ts'
import { chapterBySlug, useAllBanks } from '../lib/content.ts'
import type { QItem } from '../lib/content.ts'
import { gradeOf, shuffle } from '../lib/labels.ts'
import { addExam, recordAttempt, useProgress } from '../lib/progress.ts'

const TOTAL = 50, DURATION = 55 * 60
type Sub = { q: OpenQuestion & { chapter: string }; pts: number }
type Exam = { chapter: string; subs: Sub[] }[]

function generate(all: QItem[], only: string[] = []): Exam {
  const byCh = new Map<string, (OpenQuestion & { chapter: string })[]>()
  for (const q of all) if (q.type === 'open' && (!only.length || only.includes(q.chapter))) byCh.set(q.chapter, [...(byCh.get(q.chapter) ?? []), q as OpenQuestion & { chapter: string }])
  const avail = shuffle([...byCh.entries()].filter(([, l]) => l.length >= 2))
  const nQ = Math.min(avail.length, Math.random() < 0.5 ? 4 : 5)
  const picked = avail.slice(0, nQ)
  // distribute ~12 sub-questions, 2..4 per question, limited by what the chapter has
  const counts = picked.map(() => 2)
  let sum = counts.reduce((a, b) => a + b, 0)
  while (sum < 12) {
    const open = counts.map((_, i) => i).filter((i) => counts[i] < Math.min(4, picked[i][1].length))
    if (!open.length) break
    counts[open[Math.floor(Math.random() * open.length)]]++
    sum++
  }
  const raw = picked.map(([, l], i) => shuffle(l).slice(0, counts[i]))
  const rawTotal = raw.flat().reduce((a, q) => a + q.points, 0) || 1
  return picked.map(([chapter], i) => ({ chapter, subs: raw[i].map((q) => ({ q, pts: (q.points * TOTAL) / rawTotal })) }))
}
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const r1 = (x: number) => Math.round(x * 10) / 10

export default function ExamPage() {
  const { questions, loading } = useAllBanks()
  const history = useProgress().exams
  const [exam, setExam] = useState<Exam | null>(null)
  const [phase, setPhase] = useState<'setup' | 'run' | 'review'>('setup')
  const [left, setLeft] = useState(DURATION)
  const [paused, setPaused] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [ticks, setTicks] = useState<Record<string, boolean[]>>({})
  const [only, setOnly] = useState<string[]>([])
  const nOpen = useMemo(() => questions.filter((q) => q.type === 'open' && (!only.length || only.includes(q.chapter))).length, [questions, only])
  const nCh = useMemo(() => new Set(questions.filter((q) => q.type === 'open' && (!only.length || only.includes(q.chapter))).map((q) => q.chapter)).size, [questions, only])

  useEffect(() => {
    if (phase !== 'run' || paused) return
    const t = setInterval(() => setLeft((l) => l - 1), 1000)
    return () => clearInterval(t)
  }, [phase, paused])
  useEffect(() => { if (phase === 'run' && left <= 0) setPhase('review') }, [left, phase])

  const subs = exam?.flatMap((e) => e.subs) ?? []
  const score = subs.reduce((a, s) => { const t = ticks[s.q.id] ?? []; return a + (s.pts * t.filter(Boolean).length) / s.q.keyPoints.length }, 0)
  const grade = gradeOf(score / TOTAL)

  const start = () => { setExam(generate(questions, only)); setAnswers({}); setTicks({}); setLeft(DURATION); setPaused(false); setPhase('run') }
  const finishGrading = () => {
    if (!exam) return
    subs.forEach((s) => { const t = ticks[s.q.id] ?? []; recordAttempt(s.q.id, t.filter(Boolean).length / s.q.keyPoints.length) })
    addExam({ date: Date.now(), score: r1(score), max: TOTAL, grade, chapters: exam.map((e) => e.chapter), seconds: DURATION - left })
    setPhase('setup'); setExam(null)
  }

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-4xl">Exam simulator</h1>
        <Card className="overflow-hidden">
          <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center">
            {([['55 min', 'time limit'], ['50 pts', 'about 12 sub-questions'], ['Open book', 'chapters allowed']] as const).map(([v, l]) => (
              <div key={v} className="px-3 py-5">
                <div className="font-display text-3xl">{v}</div>
                <div className="text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>
          <div className="space-y-5 p-6">
            <p className="text-sm text-muted">Modelled on the real exam: 4–5 questions, each from one chapter, scaled to 50 points. Write short answers, finish, then grade yourself against the model answer and rubric.</p>
            <div className="flex flex-wrap items-end gap-4">
              <div><p className="mb-1.5 text-xs font-medium text-muted">Chapters</p><ChapterPicker value={only} onChange={setOnly} /></div>
              <Button variant="primary" className="px-6 py-2.5 text-base" onClick={start} disabled={loading || nCh < 2}><Play size={16} /> Start exam</Button>
            </div>
            {!loading && nCh < 2 && <p className="text-sm text-bad">Pick at least 2 chapters with open questions ({nOpen} available in this selection).</p>}
          </div>
        </Card>
        {history.length > 1 && (
          <section aria-labelledby="trend-h">
            <h2 id="trend-h" className="mb-2 font-display text-2xl">Score trend</h2>
            <Card className="p-5">
              <svg viewBox="0 0 400 120" className="w-full" role="img" aria-label={`Scores of the last ${Math.min(history.length, 12)} attempts`}>
                {[0.5, 0.6, 0.9].map((g) => <g key={g}><line x1="0" x2="400" y1={110 - g * 100} y2={110 - g * 100} className="stroke-line" strokeDasharray="2 4" /><text x="398" y={107 - g * 100} textAnchor="end" fontSize="8" className="fill-muted">{g === 0.5 ? 'pass E' : g === 0.6 ? 'D' : 'A'}</text></g>)}
                {(() => {
                  const h = history.slice(0, 12).reverse(), n = h.length, w = 400 / n
                  return h.map((a, i) => {
                    const f = a.score / a.max
                    return <g key={a.date}><rect x={i * w + w * 0.2} width={w * 0.6} y={110 - f * 100} height={f * 100} rx="3" className={f >= 0.5 ? 'fill-accent' : 'fill-bad'} opacity="0.85" /><text x={i * w + w / 2} y={106 - f * 100} textAnchor="middle" fontSize="9" className="fill-fg">{a.grade}</text></g>
                  })
                })()}
              </svg>
            </Card>
          </section>
        )}
        {history.length > 0 && (
          <section>
            <h2 className="mb-2 font-display text-2xl">Past attempts</h2>
            <div className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-sm tabular-nums">
              <thead className="bg-sunken text-left text-xs text-muted"><tr><th className="p-2">Date</th><th className="p-2">Score</th><th className="p-2">Grade</th><th className="p-2">Time</th><th className="p-2">Chapters</th></tr></thead>
              <tbody>{history.map((h) => (
                <tr key={h.date} className="border-t border-line"><td className="p-2">{new Date(h.date).toLocaleString()}</td><td className="p-2">{h.score} / {h.max}</td><td className="p-2 font-semibold">{h.grade}</td><td className="p-2">{fmt(h.seconds)}</td><td className="p-2 text-muted">{h.chapters.map((c) => chapterBySlug(c)?.short).join(', ')}</td></tr>
              ))}</tbody>
            </table></div>
          </section>
        )}
      </div>
    )
  }

  const review = phase === 'review'
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className={`sticky top-14 z-10 flex items-center gap-3 rounded-xl border p-3 backdrop-blur ${left <= 300 && !review ? 'border-bad bg-sunken' : 'border-line bg-surface/90'}`}>
        {review ? (
          <div className="flex-1"><span className="font-display text-xl font-semibold tabular-nums">{r1(score)} / {TOTAL}</span> <span className="ml-2 rounded-sm bg-accent px-2 py-0.5 text-sm font-semibold text-on-accent">Grade {grade}</span> <span className="ml-2 text-sm text-muted">{Math.round((score / TOTAL) * 100)}% · tick the rubric items you covered</span></div>
        ) : (
          <>
            <span className="font-mono text-xl font-semibold tabular-nums" role="timer" aria-live="off">{fmt(Math.max(0, left))}</span>
            {left <= 300 && <span className="text-sm font-semibold text-bad" role="alert">Less than 5 minutes left!</span>}
            <Button className="ml-auto" onClick={() => setPaused((p) => !p)}>{paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Resume' : 'Pause'}</Button>
            <Button variant="primary" onClick={() => { if (confirm('Finish the exam and start grading?')) setPhase('review') }}>Finish</Button>
          </>
        )}
        {review && <Button variant="primary" onClick={finishGrading}>Save &amp; close</Button>}
      </div>

      {paused && !review ? <p className="rounded-xl border border-dashed border-line p-10 text-center text-muted">Paused. Questions are hidden until you resume.</p> : (
        exam?.map((e, qi) => (
          <Card key={e.chapter} className="p-5">
            <h2 className="mb-1 font-display text-xl font-semibold">Question {qi + 1} <span className="text-sm font-normal text-muted">· {chapterBySlug(e.chapter)?.title} · {r1(e.subs.reduce((a, s) => a + s.pts, 0))} pts</span></h2>
            <ol className="mt-3 space-y-6">
              {e.subs.map((s, si) => (
                <li key={s.q.id}>
                  <div className="mb-2 flex gap-2"><span className="font-semibold">{String.fromCharCode(97 + si)})</span><div className="flex-1"><Md>{s.q.prompt}</Md></div><span className="shrink-0 text-xs text-muted">{r1(s.pts)} pts</span></div>
                  <textarea rows={review ? 3 : 4} value={answers[s.q.id] ?? ''} onChange={(ev) => setAnswers((a) => ({ ...a, [s.q.id]: ev.target.value }))} readOnly={review}
                    aria-label={`Answer ${qi + 1}${String.fromCharCode(97 + si)}`} className="w-full rounded-md border border-line bg-bg p-3 text-sm" />
                  {review && (
                    <Rubric q={{ ...s.q, points: r1(s.pts) }} ticked={ticks[s.q.id] ?? s.q.keyPoints.map(() => false)}
                      onToggle={(i) => setTicks((t) => { const cur = t[s.q.id] ?? s.q.keyPoints.map(() => false); return { ...t, [s.q.id]: cur.map((x, j) => (j === i ? !x : x)) } })} />
                  )}
                </li>
              ))}
            </ol>
          </Card>
        ))
      )}
    </div>
  )
}
