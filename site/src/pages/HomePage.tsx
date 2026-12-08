import { ArrowRight } from 'lucide-react'
import { ViewTransition } from 'react'
import { Link } from 'react-router-dom'
import { MasteryMap } from '../components/MasteryMap.tsx'
import { Badge } from '../components/ui/Badge.tsx'
import { Card } from '../components/ui/Card.tsx'
import { chapterBySlug, chapterProgress, chapterStats, chapters, hasContent, useAllBanks } from '../lib/content.ts'
import { isDue, streak, useProgress } from '../lib/progress.ts'

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="border-t border-line pt-3"><div className="font-display text-3xl tabular-nums">{value}</div><div className="mt-1 text-xs text-muted">{label}</div></div>
}

export default function HomePage() {
  const p = useProgress()
  const { bySlug, questions, cards } = useAllBanks()
  const answered = Object.keys(p.q).length
  const correct = Object.values(p.q).filter((s) => s.last >= 0.6).length
  const known = cards.filter((c) => (p.cards[c.id] ?? 1) >= 2).length
  const stats = chapters.map((c) => chapterStats(c.slug, bySlug[c.slug], p.q))
  const weak = stats.filter((s) => s.answered >= 3 && s.accuracy !== null).sort((a, b) => a.accuracy! - b.accuracy!).slice(0, 3).filter((s) => s.accuracy! < 0.85)
  const cont = chapterBySlug(p.lastChapter)
  const due = cards.filter((c) => isDue(p, c.id)).length
  const fresh = cards.filter((c) => !(c.id in p.cards)).length

  return (
    <div className="space-y-10">
      <section>
        <p className="smallcaps text-muted">PV079 · Masaryk University</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Applied Cryptography</h1>
        <p className="mt-3 max-w-[70ch] text-muted">Study atlas for the Masaryk University course. Read the material comfortably, then test yourself with quick checks, exam-style open questions, flashcards and a full mock exam. Reference literature: <a className="text-accent underline" href="https://cacr.uwaterloo.ca/hac/" target="_blank" rel="noreferrer">Handbook of Applied Cryptography</a>.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {cont && hasContent(cont.slug) && (
            <Link to={`/chapter/${cont.slug}`} className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:brightness-110">Continue reading: {cont.short} <ArrowRight size={16} /></Link>
          )}
          {due > 0 && (
            <Link to="/flashcards?due=1" className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-sunken">Review {due} due card{due === 1 ? '' : 's'}</Link>
          )}
        </div>
      </section>

      <section aria-labelledby="exam-h">
        <h2 id="exam-h" className="mb-3 border-b border-line pb-1 font-display text-2xl">The exam</h2>
        <Card className="p-5 text-sm">
          <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            <li><b>4–5 questions</b>, 50 points in total</li>
            <li><b>10–15 open sub-questions</b>, 55 minutes, open book</li>
            <li>Answers must be <b>short and to the point</b></li>
            <li>Practice with the <Link className="text-accent underline" to="/exam">exam simulator</Link></li>
          </ul>
          <p className="mt-3 text-muted">Question types: general principles, definitions, compare/contrast, security properties, property requirements, protocol assessment (replay, MITM), security models, calculations (security levels, entropy, attack complexity), formulas/operations (e.g. encryption/decryption in modes), practical applications.</p>
        </Card>
      </section>

      <section aria-labelledby="stats-h">
        <h2 id="stats-h" className="mb-3 border-b border-line pb-1 font-display text-2xl">Your progress</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="day study streak" value={String(streak(p))} />
          <Stat label={`questions answered (of ${questions.length})`} value={String(answered)} />
          <Stat label="accuracy" value={answered ? `${Math.round((correct / answered) * 100)}%` : '–'} />
          <Stat label={`flashcards known (of ${cards.length}) · ${due} due · ${fresh} new`} value={String(known)} />
          <Stat label="chapters read" value={`${Object.values(p.read).filter(Boolean).length} / ${chapters.length}`} />
        </div>
        {weak.length > 0 && (
          <Card className="mt-4 p-4">
            <h3 className="mb-2 smallcaps text-muted">Weak spots</h3>
            <ul className="flex flex-wrap gap-2">
              {weak.map((w) => <li key={w.slug}><Link to={`/chapter/${w.slug}`} className="text-sm text-bad underline decoration-bad/40 underline-offset-2 hover:decoration-bad">{chapterBySlug(w.slug)!.short} · {Math.round(w.accuracy! * 100)}%</Link></li>)}
            </ul>
          </Card>
        )}
      </section>

      <section aria-labelledby="mastery-h">
        <h2 id="mastery-h" className="mb-3 border-b border-line pb-1 font-display text-2xl">Mastery by question type</h2>
        <MasteryMap questions={questions} />
      </section>

      <section aria-labelledby="ch-h">
        <h2 id="ch-h" className="mb-3 border-b border-line pb-1 font-display text-2xl">Chapters</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {chapters.map((c) => {
            const prog = chapterProgress(c.slug, bySlug[c.slug], p)
            const live = hasContent(c.slug)
            return (
              <Link key={c.slug} to={`/chapter/${c.slug}`} className="group block">
                <Card className="relative flex h-full flex-col overflow-hidden p-5 transition group-hover:border-accent/60">
                  <div className="mb-2 flex items-center gap-2 text-xs"><span className="font-mono text-muted">{String(c.number).padStart(2, '0')}</span>{!live && <Badge>Coming soon</Badge>}{p.read[c.slug] && <Badge tone="good">Read</Badge>}</div>
                  <ViewTransition name={`ch-${c.slug}`}><h3 className="font-display text-lg leading-snug">{c.title}</h3></ViewTransition>
                  <p className="mt-1 flex-1 text-sm text-muted">{c.description}</p>
                  <div className="mt-4 h-0.5 overflow-hidden bg-line"><div className="h-full bg-accent transition-all" style={{ width: `${Math.round(prog * 100)}%` }} /></div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted"><span className="tabular-nums">{Math.round(prog * 100)}% done</span><span className="inline-flex items-center gap-1 text-accent">{p.lastChapter === c.slug ? 'Continue reading' : 'Open'} <ArrowRight size={12} className="transition motion-safe:group-hover:translate-x-0.5" /></span></div>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
