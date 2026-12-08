import { ArrowLeft, ArrowRight, BookOpen, Brain, CheckCircle2, Hourglass, ListChecks, Zap } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, ViewTransition } from 'react'
import type { ComponentType } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { TermCard, useCrossRefs } from '../components/CrossRefs.tsx'
import { useHighlights } from '../components/Highlights.tsx'
import { ErrorBoundary } from '../components/ErrorBoundary.tsx'
import { Progressive, RenderDoneCtx } from '../components/mdx/Progressive.tsx'
import { Flashcards } from '../components/Flashcards.tsx'
import { QuestionList } from '../components/questions/QuestionList.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Skeleton } from '../components/ui/Skeleton.tsx'
import { Tabs } from '../components/ui/Tabs.tsx'
import type { ChapterBank } from '../content/types.ts'
import { ChapterContext } from '../lib/chapterContext.ts'
import { chapterBySlug, chapters, hasContent, loadBank, loadChapterMdx } from '../lib/content.ts'
import { markRead, setLastChapter, useProgress } from '../lib/progress.ts'

interface Toc { id: string; text: string; level: number }
/** Per-part study hints for the contents panel. diff: mean question difficulty 1–3 of the part's self-checks. */
interface PartInfo { terms: { term: string; id: string }[]; exam: number; labs: number; diff: number | null }
const PROGRESSIVE = { wrapper: Progressive }

/** "additional_materials/Key_establishment.pdf" -> "Key establishment"; "PV079_2026_L01_RNG_extended.pdf" -> "L01 RNG extended" */
const sourceName = (p: string) =>
  p.split('/').pop()!.replace(/\.pdf$/i, '').replace(/^PV079_\d{4}_/i, '').replace(/_(final|corrected)(?=_|$)/gi, '').replace(/_/g, ' ').trim()

const SCROLL_KEY = 'pv079-atlas:scroll'
const readScroll = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(SCROLL_KEY) ?? '{}') } catch { return {} } }
const saveScroll = (slug: string, y: number) => { try { localStorage.setItem(SCROLL_KEY, JSON.stringify({ ...readScroll(), [slug]: Math.round(y) })) } catch { /* ignore */ } }

function useScrollProgress(ref: React.RefObject<HTMLElement | null>, dep: unknown) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const on = () => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight * 0.6
      setV(total <= 0 ? 1 : Math.max(0, Math.min(1, -r.top / total)))
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [ref, dep])
  return v
}

// While a contents click scrolls the page, the clicked entry stays active (no flicker through every section passed).
let navLock = 0
const go = (id: string) => {
  const el = document.getElementById(id)
  if (!el) return
  navLock = Date.now() + 2000
  window.dispatchEvent(new CustomEvent('toc:go', { detail: id }))
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  // Lazy diagrams can draw (and grow the page) during the smooth scroll: re-aim once it settles, then release the lock.
  const settle = () => { if (Math.abs(el.getBoundingClientRect().top - 80) > 12) el.scrollIntoView(); navLock = 0 }
  if ('onscrollend' in window) window.addEventListener('scrollend', settle, { once: true })
  else setTimeout(settle, 900)
}

const DIFF = [
  { max: 1.6, label: 'Easy', cls: 'bg-good' },
  { max: 2.3, label: 'Medium', cls: 'bg-gold' },
  { max: 9, label: 'Hard', cls: 'bg-bad' },
]
/**
 * Sticky contents. Geometry never changes while scrolling (no expanding rows), so nothing jumps:
 * the list holds the main parts only; the current part's subsections and key terms live in a
 * separate box at the bottom of the panel.
 */
function TocNav({ toc, active, progress, info }: { toc: Toc[]; active: string; progress: number; info: Record<string, PartInfo> }) {
  const list = useRef<HTMLOListElement>(null)
  const parts: { t: Toc; n: number; subs: Toc[] }[] = []
  for (const t of toc) {
    if (t.level === 2 || !parts.length) parts.push({ t, n: parts.length + 1, subs: [] })
    else parts[parts.length - 1].subs.push(t)
  }
  const cur = parts.findIndex((p) => p.t.id === active || p.subs.some((s) => s.id === active))
  const part = parts[cur]
  // keep the current part visible inside the list, without animation
  useEffect(() => {
    const ol = list.current
    const el = ol?.children[cur] as HTMLElement | undefined
    if (!ol || !el) return
    if (el.offsetTop < ol.scrollTop || el.offsetTop + el.offsetHeight > ol.scrollTop + ol.clientHeight) ol.scrollTop = el.offsetTop - ol.clientHeight / 3
  }, [cur])
  if (!toc.length) return null
  const pi = part ? info[part.t.id] : undefined
  return (
    <nav data-chrome aria-label="Table of contents" className="sticky top-20 hidden h-[calc(100vh-7rem)] w-64 shrink-0 flex-col xl:flex">
      <div className="flex items-baseline justify-between px-2 pb-2">
        <span className="smallcaps text-muted">On this page</span>
        <span className="text-xs tabular-nums text-muted">{Math.round(progress * 100)} %</span>
      </div>
      <div className="mx-2 mb-2 h-px bg-line"><div className="h-px bg-accent" style={{ width: `${progress * 100}%` }} /></div>

      <ol ref={list} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 text-[0.84rem] leading-snug">
        {parts.map((p, i) => {
          const isCur = i === cur, passed = cur >= 0 && i < cur, m = info[p.t.id]
          const d = m?.diff != null ? DIFF.find((x) => m.diff! <= x.max)! : null
          return (
            <li key={p.t.id}>
              <button onClick={() => go(p.t.id)} aria-current={isCur ? 'location' : undefined}
                className={`grid w-full grid-cols-[1.5rem_1fr_auto] items-start gap-1 rounded-md px-1.5 py-[5px] text-left transition-colors duration-150 ${isCur ? 'bg-accent-soft text-fg' : passed ? 'text-muted hover:bg-sunken hover:text-fg' : 'text-fg/80 hover:bg-sunken hover:text-fg'}`}>
                <span className={`pt-px text-right font-mono text-[0.7rem] tabular-nums ${isCur ? 'text-accent' : 'text-muted/70'}`}>{p.n}</span>
                <span>{p.t.text}</span>
                <span className="flex h-4 items-center gap-1 pl-1" aria-hidden>
                  {m?.exam ? <span className="h-1.5 w-1.5 rotate-45 bg-gold" title="Exam question in this part" /> : null}
                  {d ? <span className={`h-1.5 w-1.5 rounded-full ${d.cls}`} title={`${d.label} (self-check difficulty ${m!.diff!.toFixed(1)} of 3)`} /> : null}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {part && (part.subs.length > 0 || (pi?.terms.length ?? 0) > 0) && (
        <div className="mt-3 max-h-[42%] shrink-0 overflow-y-auto border-t border-line px-2 pt-3 text-[0.8rem]">
          <p className="smallcaps mb-1.5 text-muted">In this part</p>
          {part.subs.length > 0 && (
            <ul className="space-y-0.5">
              {part.subs.map((s) => (
                <li key={s.id}>
                  <button onClick={() => go(s.id)} className={`w-full rounded px-1.5 py-0.5 text-left transition-colors hover:bg-sunken ${active === s.id ? 'text-accent' : 'text-muted hover:text-fg'}`}>{s.text}</button>
                </li>
              ))}
            </ul>
          )}
          {pi && pi.terms.length > 0 && (
            <p className="mt-2 px-1.5 leading-relaxed text-muted">
              <span className="text-fg/70">Key terms: </span>
              {pi.terms.map((k, j) => (
                <span key={k.id}>{j > 0 && ', '}<button onClick={() => go(k.id)} className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent">{k.term}</button></span>
              ))}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 px-2 pt-2 text-[0.68rem] text-muted">
        <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-good" />easy</span>
        <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-gold" />medium</span>
        <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-bad" />hard</span>
        <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rotate-45 bg-gold" />exam</span>
      </div>
    </nav>
  )
}

/** Below xl: a compact sticky jump menu that follows the current section. */
function TocSelect({ toc, active }: { toc: Toc[]; active: string }) {
  if (!toc.length) return null
  const ai = toc.findIndex((t) => t.id === active)
  let cur = ''
  for (let i = ai; i >= 0; i--) if (toc[i].level === 2) { cur = toc[i].id; break }
  return (
    <div data-chrome className="sticky top-[3.6rem] z-10 -mx-4 mb-4 border-b border-line bg-bg/85 px-4 py-2 backdrop-blur-md sm:-mx-8 sm:px-8 xl:hidden">
      <select aria-label="Jump to section" value={cur} onChange={(e) => go(e.target.value)}
        className="w-full max-w-[72ch] truncate rounded-lg border border-line bg-surface px-3 py-1.5 text-sm">
        {!cur && <option value="">On this page…</option>}
        {toc.filter((t) => t.level === 2).map((t) => <option key={t.id} value={t.id}>{t.text}</option>)}
      </select>
    </div>
  )
}

function PracticeSection({ slug, bank }: { slug: string; bank: ChapterBank | null }) {
  if (!bank) return null
  const quick = bank.questions.filter((q) => q.type !== 'open')
  const open = bank.questions.filter((q) => q.type === 'open')
  return (
    <section aria-labelledby="practice-h" className="mt-16 border-t border-line pt-8" id="practice">
      <h2 id="practice-h" className="mb-4 font-display text-3xl">Practice this chapter</h2>
      <Tabs tabs={[
        { id: 'quick', label: `Quick check (${quick.length})`, content: <QuestionList questions={quick} /> },
        { id: 'open', label: `Exam questions (${open.length})`, content: <QuestionList questions={open} /> },
        { id: 'cards', label: `Flashcards (${bank.flashcards.length})`, content: <Flashcards key={slug} cards={bank.flashcards} /> },
      ]} />
    </section>
  )
}

export default function ChapterPage() {
  const { slug = '' } = useParams()
  const meta = chapterBySlug(slug)
  const [params] = useSearchParams()
  const def = params.get('def')
  const p = useProgress()
  const [Content, setContent] = useState<ComponentType<{ components?: object }> | null>(null)
  const [rendered, setRendered] = useState(false)
  const [epoch, setEpoch] = useState(0) // bumps to remount the chapter DOM after a render error
  const [bank, setBank] = useState<ChapterBank | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'soon' | 'error'>('loading')
  const [toc, setToc] = useState<Toc[]>([])
  const [info, setInfo] = useState<Record<string, PartInfo>>({})
  const [active, setActive] = useState('')
  const [minutes, setMinutes] = useState(0)
  const [reviewMin, setReviewMin] = useState(0)
  const [hasCheat, setHasCheat] = useState(false)
  const [review, setReviewState] = useState(() => { try { return !!localStorage.getItem('pv079-review') } catch { return false } })
  const [recall, setRecall] = useState(false)
  const setReview = (v: boolean) => { setReviewState(v); try { localStorage.setItem('pv079-review', v ? '1' : '') } catch { /* ignore */ } }
  const article = useRef<HTMLElement>(null)
  const progress = useScrollProgress(article, Content)
  const { builds, terms } = useCrossRefs(article, rendered, slug)
  const hl = useHighlights(article, rendered, slug)
  // Memoised: scroll-progress updates must not re-render the whole MDX tree
  const body = useMemo(() => Content && <RenderDoneCtx.Provider value={setRendered}><div key={epoch} className="prose prose-chapter"><Content components={PROGRESSIVE} /></div></RenderDoneCtx.Provider>, [Content, epoch])

  useEffect(() => {
    let live = true
    setContent(null); setRendered(false); setEpoch(0); setBank(null); setToc([]); setState('loading')
    if (!meta) return
    setLastChapter(slug)
    loadBank(slug).then((b) => live && setBank(b))
    const l = hasContent(slug) ? loadChapterMdx(slug) : undefined
    if (!l) { setState('soon'); return }
    l.then((m) => { if (live) { setContent(() => m.default); setState('ready') } }).catch(() => live && setState('error'))
    return () => { live = false }
  }, [slug, meta])

  // Build TOC + reading time after the MDX has rendered.
  useEffect(() => {
    const el = article.current
    if (!Content || !rendered || !el) return
    const hs = [...el.querySelectorAll<HTMLElement>('h2[id], h3[id]')]
    setToc(hs.map((h) => ({ id: h.id, text: h.textContent?.replace(/\s+/g, ' ').trim() ?? '', level: Number(h.tagName[1]) })))
    setMinutes(Math.max(1, Math.round((el.textContent?.split(/\s+/).length ?? 0) / 200)))
    const kept = [...el.querySelectorAll('.prose-chapter > [data-keep]')].reduce((n, k) => n + (k.textContent?.split(/\s+/).length ?? 0), 0)
    setReviewMin(Math.max(1, Math.round(kept / 200)))
    setHasCheat(!!document.getElementById('exam-cheat-sheet'))
    {
      const out: Record<string, PartInfo> = {}
      let cur: PartInfo | null = null
      const sum = new Map<PartInfo, number>(), cnt = new Map<PartInfo, number>()
      for (const n of el.querySelectorAll<HTMLElement>('.prose-chapter > *')) {
        if (n.tagName === 'H2') { cur = { terms: [], exam: 0, labs: 0, diff: null }; out[n.id] = cur; continue }
        if (!cur) continue
        if (n.dataset.term) cur.terms.push({ term: n.dataset.term.replace(/\s*\(.*\)$/, ''), id: n.id })
        if (n.dataset.kind === 'exam') cur.exam++
        if (n.matches('section[data-dynamic][aria-label]')) cur.labs++
        const ids = n.dataset.ids?.split(',') ?? []
        const ds = ids.map((id) => bank?.questions.find((q) => q.id === id)?.difficulty).filter((d): d is NonNullable<typeof d> => d != null)
        for (const d of ds) { sum.set(cur, (sum.get(cur) ?? 0) + d); cnt.set(cur, (cnt.get(cur) ?? 0) + 1) }
      }
      for (const p of Object.values(out)) if (cnt.get(p)) p.diff = sum.get(p)! / cnt.get(p)!
      setInfo(out)
    }
    // Review mode: flag headings whose section has no key block, so they can be hidden
    const kids = [...el.querySelectorAll<HTMLElement>('.prose-chapter > *')]
    kids.forEach((h, i) => {
      if (h.tagName !== 'H2' && h.tagName !== 'H3') return
      let keep = false
      for (const n of kids.slice(i + 1)) {
        if (n.tagName === 'H2' || (h.tagName === 'H3' && n.tagName === 'H3')) break
        if (n.hasAttribute('data-keep')) { keep = true; break }
      }
      h.toggleAttribute('data-review-empty', !keep)
    })
    // Restore reading position. shortcut: px offset drifts if late-rendering diagrams change height; store a heading anchor if that bites.
    const target = def && document.getElementById(`def-${def}`)
    if (target) requestAnimationFrame(() => { target.scrollIntoView({ block: 'center' }); target.classList.add('animate-glow') })
    else { const y = readScroll()[slug]; if (y > 200) requestAnimationFrame(() => window.scrollTo(0, y)) }
  }, [Content, rendered, slug, def, bank])

  useEffect(() => {
    if (!Content) return
    let t = 0
    const on = () => { clearTimeout(t); t = window.setTimeout(() => saveScroll(slug, window.scrollY), 400) }
    window.addEventListener('scroll', on, { passive: true })
    return () => { clearTimeout(t); window.removeEventListener('scroll', on) }
  }, [Content, slug])

  useEffect(() => {
    if (!toc.length) return
    // Scrollspy: the active section is the last visible heading above a line 30% down the viewport.
    // Deterministic (no observer batching), so the marker never flickers between neighbours.
    let raf = 0
    const els = toc.map((t) => document.getElementById(t.id)).filter((e): e is HTMLElement => !!e)
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const line = Math.min(window.innerHeight * 0.3, 130)
        let cur = els[0]?.id ?? ''
        for (const e of els) { if (e.offsetParent === null) continue; if (e.getBoundingClientRect().top <= line) cur = e.id; else break }
        if (Date.now() > navLock) setActive(cur)
      })
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on) }
  }, [toc])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof Element && e.target.closest('input, textarea, select'))) return setRecall((v) => !v)
      if (e.key !== 'r' || e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof Element && e.target.closest('input, textarea, select'))) return
      setReviewState((v) => { try { localStorage.setItem('pv079-review', v ? '' : '1') } catch { /* ignore */ } return !v })
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  // While the chapter is still mounting in chunks, keep the contents list growing so it is usable at once.
  useEffect(() => {
    if (!Content || rendered) return
    const read = () => {
      const hs = article.current ? [...article.current.querySelectorAll<HTMLElement>('.prose-chapter > h2[id], .prose-chapter > h3[id]')] : []
      setToc((old) => (old.length === hs.length ? old : hs.map((h) => ({ id: h.id, text: h.textContent?.replace(/\s+/g, ' ').trim() ?? '', level: Number(h.tagName[1]) }))))
    }
    read()
    const t = setInterval(read, 300)
    return () => clearInterval(t)
  }, [Content, rendered])

  useEffect(() => {
    const on = (e: Event) => setActive((e as CustomEvent<string>).detail)
    window.addEventListener('toc:go', on)
    return () => window.removeEventListener('toc:go', on)
  }, [])

  // In Review mode, sections without key blocks are hidden; keep the contents in sync
  const tocShown = review ? toc.filter((t) => !document.getElementById(t.id)?.hasAttribute('data-review-empty')) : toc

  if (!meta) return <p>Unknown chapter. <Link className="text-accent" to="/">Back home</Link></p>
  const idx = chapters.findIndex((c) => c.slug === slug)
  const prev = chapters[idx - 1], next = chapters[idx + 1]
  const read = !!p.read[slug]

  return (
    <ChapterContext.Provider value={{ slug, bank }}>
      <div data-progress className="fixed left-0 right-0 top-0 z-50 h-0.5 lg:left-64" aria-hidden>
        <div className="h-full bg-gold transition-[width]" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="flex justify-center gap-12 2xl:gap-20">
        <article ref={article} className="min-w-0 max-w-[46rem] flex-1 2xl:max-w-[54rem] [&_mark.hl]:cursor-pointer [&_mark.hl]:rounded-sm [&_mark.hl]:bg-gold/25 [&_mark.hl]:text-inherit [&_mark.hl]:[box-decoration-break:clone]">
          <p className="smallcaps text-gold">Chapter {String(meta.number).padStart(2, '0')}</p>
          <ViewTransition name={`ch-${slug}`}><h1 className="mt-2 text-4xl sm:text-5xl">{meta.title}</h1></ViewTransition>
          <p className="mt-2 max-w-[72ch] text-muted">{meta.description}</p>
          {builds.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <span className="mr-1">Builds on</span>
              {builds.slice(0, 5).map((b) => (
                <Link key={b.chapter} to={`/chapter/${b.chapter}`} title={b.terms.join(', ')}
                  className="rounded-full border border-line px-2.5 py-0.5 transition hover:border-accent/50 hover:text-fg">
                  {chapterBySlug(b.chapter)?.short} <span className="tabular-nums text-gold">{b.terms.length}</span>
                </Link>
              ))}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            {minutes > 0 && <span className="inline-flex items-center gap-1 tabular-nums"><Hourglass size={13} /> {review ? `~${reviewMin} min review` : progress > 0.03 && progress < 0.97 ? `~${Math.max(1, Math.ceil(minutes * (1 - progress)))} of ${minutes} min left` : `~${minutes} min read`}</span>}
            <span title={meta.sources.join('\n')}>Sources: {meta.sources.map(sourceName).join(' · ')}</span>
          </div>
          {Content && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <div role="radiogroup" aria-label="Reading mode" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
                {([[false, 'Full text', BookOpen], [true, 'Review', Zap]] as const).map(([v, label, Icon]) => (
                  <button key={label} role="radio" aria-checked={review === v} onClick={() => setReview(v)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition ${review === v ? 'bg-accent text-on-accent' : 'text-muted hover:text-fg'}`}>
                    <Icon size={14} aria-hidden /> {label}
                  </button>
                ))}
              </div>
              <button aria-pressed={recall} onClick={() => setRecall((v) => !v)} title="Hide definitions and formulas until you click them (h)"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition active:scale-[0.97] ${recall ? 'border-gold bg-gold text-on-accent' : 'border-line bg-surface text-muted hover:text-fg'}`}>
                <Brain size={14} aria-hidden /> Recall
              </button>
              <span className="hidden text-xs text-muted md:inline">{review ? 'Definitions, key points, formulas, tables and exam traps only' : `Press r for a ~${reviewMin} min review`}</span>
              <div className="ml-auto flex gap-2">
                {hasCheat && <Button variant="ghost" onClick={() => document.getElementById('exam-cheat-sheet')?.scrollIntoView()}><ListChecks size={14} /> Cheat sheet</Button>}
                {bank && <Button variant="ghost" onClick={() => document.getElementById('practice')?.scrollIntoView()}><CheckCircle2 size={14} /> Practice</Button>}
              </div>
            </div>
          )}
          <div className="mt-6"><TocSelect toc={tocShown} active={active} /></div>
          <div className={`mt-4 ${review ? 'review-mode' : ''} ${recall ? 'recall-mode' : ''}`}>
            {state === 'loading' && <Skeleton lines={12} className="max-w-[72ch]" />}
            {state === 'soon' && (
              <div className="rounded-xl border border-dashed border-line p-10 text-center">
                <p className="text-lg font-semibold">Coming soon</p>
                <p className="mt-1 text-sm text-muted">The text for this chapter has not been written yet.</p>
              </div>
            )}
            {state === 'error' && <p className="text-bad">This chapter failed to load.</p>}
            {Content && (
              <ErrorBoundary key={epoch} label="This chapter has a rendering error" onError={() => { if (epoch < 2) { setRendered(false); setEpoch((e) => e + 1) } }}>
                {body}
              </ErrorBoundary>
            )}
          </div>
          {Content && (
            <div className="mt-10">
              <Button variant={read ? 'secondary' : 'primary'} onClick={() => markRead(slug, !read)}>
                <CheckCircle2 size={16} /> {read ? 'Marked as read (undo)' : 'Mark chapter as read'}
              </Button>
            </div>
          )}
          <PracticeSection slug={slug} bank={bank} />
          <div className="mt-12 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
            {prev ? <Link to={`/chapter/${prev.slug}`} className="rounded-xl border border-line bg-surface p-4 shadow-card transition motion-safe:hover:-translate-y-0.5 hover:shadow-lift"><span className="flex items-center gap-1 text-xs text-muted"><ArrowLeft size={13} /> Previous</span><span className="font-display text-lg">{prev.title}</span></Link> : <span />}
            {next && <Link to={`/chapter/${next.slug}`} className="rounded-xl border border-line bg-surface p-4 text-right shadow-card transition motion-safe:hover:-translate-y-0.5 hover:shadow-lift"><span className="flex items-center justify-end gap-1 text-xs text-muted">Next <ArrowRight size={13} /></span><span className="font-display text-lg">{next.title}</span></Link>}
          </div>
        </article>
        <TermCard root={article} terms={terms} />
        {hl.ui}
        <TocNav toc={tocShown} active={active} progress={progress} info={info} />
      </div>
    </ChapterContext.Provider>
  )
}
