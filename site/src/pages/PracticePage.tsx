import { Play, SearchX, Shuffle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Mistakes } from '../components/Mistakes.tsx'
import { PracticeSession } from '../components/questions/PracticeSession.tsx'
import { QuestionList } from '../components/questions/QuestionList.tsx'
import { Button } from '../components/ui/Button.tsx'
import { ChapterPicker } from '../components/ui/ChapterPicker.tsx'
import { Empty } from '../components/ui/Empty.tsx'
import { Skeleton } from '../components/ui/Skeleton.tsx'
import type { Category, Question } from '../content/types.ts'
import { useAllBanks } from '../lib/content.ts'
import { categories, categoryLabels, shuffle, typeLabels } from '../lib/labels.ts'
import { getProgress, isCorrect } from '../lib/progress.ts'

const sel = 'rounded-md border border-line bg-surface px-3 py-2 text-sm'
const seg = (on: boolean) => `rounded-md px-3 py-1.5 text-sm transition ${on ? 'bg-accent text-on-accent' : 'text-muted hover:text-fg'}`
type Q = Question & { chapter: string }

function SessionSetup({ questions, onStart }: { questions: Q[]; onStart: (q: Q[]) => void }) {
  const [chs, setChs] = useState<string[]>([])
  const [kind, setKind] = useState<'quick' | 'open' | 'all'>('quick')
  const [size, setSize] = useState(10)
  const [focus, setFocus] = useState<'weak' | 'random'>('weak')
  const pool = questions.filter((q) => (!chs.length || chs.includes(q.chapter)) && (kind === 'all' || (kind === 'open') === (q.type === 'open')))
  const start = () => {
    const st = getProgress().q
    // weak first: never answered or last answer wrong, then the rest; random within each group
    const r = shuffle(pool)
    const order = focus === 'weak' ? [...r.filter((q) => !isCorrect(st[q.id])), ...r.filter((q) => isCorrect(st[q.id]))] : r
    onStart(order.slice(0, size))
  }
  return (
    <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
      <h2 className="font-display text-2xl">Start a focused session</h2>
      <p className="mt-1 text-sm text-muted">One question at a time, answered with the keyboard. Weak and unanswered questions come first.</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div><p className="mb-1.5 smallcaps text-muted">Chapters</p><ChapterPicker value={chs} onChange={setChs} /></div>
        <div><p className="mb-1.5 smallcaps text-muted">Questions</p>
          <div className="inline-flex rounded-md border border-line p-0.5">
            {([['quick', 'Quick check'], ['open', 'Exam (open)'], ['all', 'Both']] as const).map(([v, l]) => <button key={v} className={seg(kind === v)} onClick={() => setKind(v)}>{l}</button>)}
          </div>
        </div>
        <div><p className="mb-1.5 smallcaps text-muted">Length</p>
          <div className="inline-flex rounded-md border border-line p-0.5">
            {[5, 10, 20, 40].map((n) => <button key={n} className={`${seg(size === n)} tabular-nums`} onClick={() => setSize(n)}>{n}</button>)}
          </div>
        </div>
        <div><p className="mb-1.5 smallcaps text-muted">Order</p>
          <div className="inline-flex rounded-md border border-line p-0.5">
            <button className={seg(focus === 'weak')} onClick={() => setFocus('weak')}>Weak first</button>
            <button className={seg(focus === 'random')} onClick={() => setFocus('random')}>Random</button>
          </div>
        </div>
      </div>
      <div className="mt-7 flex items-center gap-3">
        <Button variant="primary" className="px-5 py-2.5 text-base" disabled={!pool.length} onClick={start}><Play size={16} /> Start {Math.min(size, pool.length)} questions</Button>
        <span className="text-xs text-muted tabular-nums">{pool.length} available</span>
      </div>
    </div>
  )
}

function Browse({ questions }: { questions: Q[] }) {
  const [params] = useSearchParams()
  const only = params.get('q')
  const [chs, setChs] = useState<string[]>([])
  const [type, setType] = useState('')
  const [cat, setCat] = useState('')
  const [diff, setDiff] = useState('')
  const [wrongOnly, setWrongOnly] = useState(false)
  const [seed, setSeed] = useState(0)
  const [limit, setLimit] = useState(20)
  const list = useMemo<Question[]>(() => {
    // Snapshot progress here on purpose: answering must not make a question vanish from the list.
    const st = getProgress().q
    let l = questions.filter((q) =>
      (!only || q.id === only) && (!chs.length || chs.includes(q.chapter)) && (!type || q.type === type) &&
      (!cat || q.category === cat) && (!diff || q.difficulty === Number(diff)) && (!wrongOnly || !isCorrect(st[q.id])))
    if (seed) l = shuffle(l)
    return l
  }, [questions, only, chs, type, cat, diff, wrongOnly, seed])
  const reset = () => { setChs([]); setType(''); setCat(''); setDiff(''); setWrongOnly(false) }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <ChapterPicker value={chs} onChange={setChs} />
        <select aria-label="Type" className={sel} value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{Object.entries(typeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select aria-label="Category" className={sel} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{categories.map((c: Category) => <option key={c} value={c}>{categoryLabels[c]}</option>)}</select>
        <select aria-label="Difficulty" className={sel} value={diff} onChange={(e) => setDiff(e.target.value)}><option value="">Any difficulty</option><option value="1">Easy</option><option value="2">Medium</option><option value="3">Hard</option></select>
        <label className="flex items-center gap-1.5 px-1 text-sm"><input type="checkbox" checked={wrongOnly} onChange={(e) => setWrongOnly(e.target.checked)} /> Wrong / unanswered</label>
        <Button variant="ghost" className="ml-auto" onClick={() => setSeed((s) => s + 1)}><Shuffle size={14} /> Shuffle</Button>
      </div>
      <p className="text-sm text-muted tabular-nums">{list.length} of {questions.length} questions{only && ' (single question from search)'}</p>
      <QuestionList questions={list.slice(0, limit)} />
      {list.length > limit && <Button onClick={() => setLimit((l) => l + 20)}>Show more ({list.length - limit} left)</Button>}
      {!list.length && <Empty icon={SearchX} title={wrongOnly ? 'Nothing left to fix' : 'No questions match'} action={<Button onClick={reset}>Clear filters</Button>}>
        {wrongOnly ? 'Every question matching these filters is answered correctly.' : 'Try fewer filters.'}
      </Empty>}
    </div>
  )
}

export default function PracticePage() {
  const { questions, loading } = useAllBanks()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<'session' | 'browse' | 'mistakes'>(params.get('q') ? 'browse' : 'session')
  const [run, setRun] = useState<Q[] | null>(null)

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl">Practice</h1>
          <p className="mt-1 text-sm text-muted">Quick checks and exam-style questions from all chapters.</p>
        </div>
        {!run && (
          <div role="tablist" className="inline-flex rounded-md border border-line bg-surface p-0.5">
            <button role="tab" aria-selected={mode === 'session'} className={seg(mode === 'session')} onClick={() => setMode('session')}>Session</button>
            <button role="tab" aria-selected={mode === 'browse'} className={seg(mode === 'browse')} onClick={() => setMode('browse')}>Browse all</button>
            <button role="tab" aria-selected={mode === 'mistakes'} className={seg(mode === 'mistakes')} onClick={() => setMode('mistakes')}>Mistakes</button>
          </div>
        )}
      </header>
      {loading ? <Skeleton lines={8} /> : run ? <PracticeSession questions={run} onExit={() => setRun(null)} />
        : mode === 'session' ? <SessionSetup questions={questions} onStart={setRun} /> : mode === 'mistakes' ? <Mistakes questions={questions} onStart={setRun} /> : <Browse questions={questions} />}
    </div>
  )
}
