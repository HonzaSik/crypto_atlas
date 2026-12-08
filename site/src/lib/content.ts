import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { chapters } from '../content/chapters.ts'
import type { ChapterBank, ChapterMeta, Flashcard, Question } from '../content/types.ts'
import { mentionsIn } from './xref.ts'

// Only slugs present in the registry are used; stray folders are ignored.
const mdxLoaders = import.meta.glob('../content/chapters/*/index.mdx')
const bankLoaders = import.meta.glob('../content/chapters/*/questions.ts')
const rawLoaders = import.meta.glob('../content/chapters/*/index.mdx', { query: '?raw', import: 'default' })

const slugOf = (path: string) => path.split('/').slice(-2)[0]
const byslug = <T,>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [slugOf(k), v]))
const mdx = byslug(mdxLoaders)
const banks = byslug(bankLoaders)
const raws = byslug(rawLoaders)

export { chapters }
export const chapterBySlug = (slug?: string): ChapterMeta | undefined => chapters.find((c) => c.slug === slug)
export const hasContent = (slug: string) => slug in mdx
export const loadChapterMdx = (slug: string) => mdx[slug]?.() as Promise<{ default: ComponentType }> | undefined

/** Chapter slug from an id like "hash-mac-03" (longest matching registry slug). */
export function chapterOfId(id: string): string | undefined {
  return [...chapters].sort((a, b) => b.slug.length - a.slug.length).find((c) => id.startsWith(c.slug + '-'))?.slug
}

export type QItem = Question & { chapter: string }
export type CardItem = Flashcard & { chapter: string }

const bankCache = new Map<string, Promise<ChapterBank | null>>()
export function loadBank(slug: string): Promise<ChapterBank | null> {
  if (!bankCache.has(slug)) {
    const l = banks[slug]
    bankCache.set(slug, l ? l().then((m) => ((m as { default: ChapterBank }).default ?? null)).catch(() => null) : Promise.resolve(null))
  }
  return bankCache.get(slug)!
}

export interface AllBanks { loading: boolean; questions: QItem[]; cards: CardItem[]; bySlug: Record<string, ChapterBank> }
let allCache: Promise<AllBanks> | null = null
export function loadAll(): Promise<AllBanks> {
  allCache ??= Promise.all(chapters.map(async (c) => [c.slug, await loadBank(c.slug)] as const)).then((es) => {
    const bySlug: Record<string, ChapterBank> = {}
    const questions: QItem[] = []
    const cards: CardItem[] = []
    for (const [slug, b] of es) {
      if (!b) continue
      bySlug[slug] = b
      questions.push(...b.questions.map((q) => ({ ...q, chapter: slug })))
      cards.push(...b.flashcards.map((f) => ({ ...f, chapter: slug })))
    }
    return { loading: false, questions, cards, bySlug }
  })
  return allCache
}
const none: AllBanks = { loading: true, questions: [], cards: [], bySlug: {} }
export function useAllBanks(): AllBanks {
  const [s, set] = useState(none)
  useEffect(() => { let on = true; loadAll().then((a) => on && set(a)); return () => { on = false } }, [])
  return s
}

export interface GlossaryEntry { term: string; body: string; chapter: string; mentions?: string[] }
let gloss: Promise<GlossaryEntry[]> | null = null
export function loadGlossary(): Promise<GlossaryEntry[]> {
  const sources: Record<string, string> = {}
  gloss ??= Promise.all(
    chapters.filter((c) => raws[c.slug]).map(async (c) => {
      const src = (await raws[c.slug]()) as string
      sources[c.slug] = src
      const out: GlossaryEntry[] = []
      for (const m of src.matchAll(/<Definition\s+term=(?:"([^"]+)"|'([^']+)')\s*>([\s\S]*?)<\/Definition>/g)) {
        out.push({ term: m[1] ?? m[2], body: m[3].trim(), chapter: c.slug })
      }
      return out
    }),
  ).then((x) => x.flat().sort((a, b) => a.term.localeCompare(b.term)).map((e) => ({ ...e, mentions: mentionsIn(e.term, sources) })))
  return gloss
}
export function useGlossary(): GlossaryEntry[] {
  const [g, set] = useState<GlossaryEntry[]>([])
  useEffect(() => { let on = true; loadGlossary().then((a) => on && set(a)); return () => { on = false } }, [])
  return g
}

export function chapterStats(slug: string, bank: ChapterBank | undefined, q: Record<string, { last: number }>) {
  const qs = bank?.questions ?? []
  const answered = qs.filter((x) => q[x.id]).length
  const correct = qs.filter((x) => q[x.id] && q[x.id].last >= 0.6).length
  return { total: qs.length, answered, correct, accuracy: answered ? correct / answered : null, slug }
}

/** 0..1: 30% for marking the chapter read, 70% for answered questions. */
export function chapterProgress(slug: string, bank: ChapterBank | undefined, p: { q: Record<string, { last: number }>; read: Record<string, boolean> }) {
  const s = chapterStats(slug, bank, p.q)
  return (p.read[slug] ? 0.3 : 0) + 0.7 * (s.total ? s.answered / s.total : 0)
}
