import { useSyncExternalStore } from 'react'
import { toast } from './toast.ts'

const KEY = 'pv079-atlas:progress:v1'

export interface QState { attempts: number; last: number; best: number }
export interface ExamAttempt { date: number; score: number; max: number; grade: string; chapters: string[]; seconds: number }
export interface Progress {
  v: 1
  q: Record<string, QState> // fractions 0..1
  cards: Record<string, number> // Leitner box 1..5
  due?: Record<string, number> // card id -> epoch ms when next due
  lastBackup?: number
  read: Record<string, boolean>
  exams: ExamAttempt[]
  lastChapter?: string
  recent?: string[] // chapter slugs, most recent first
  days?: string[] // local YYYY-MM-DD dates with study activity, ascending
  highlights?: Highlight[]
}

export interface Highlight { id: string; slug: string; section: string; text: string; note?: string; at: number }

const empty = (): Progress => ({ v: 1, q: {}, cards: {}, read: {}, exams: [] })
const listeners = new Set<() => void>()

function load(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (p?.v === 1) return { ...empty(), ...p }
  } catch { /* corrupt storage: start fresh */ }
  return empty()
}

let state = load()

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Consecutive study days ending today (or yesterday, so the streak survives until tonight). */
export function streak(p: Progress, now = new Date()): number {
  const days = new Set(p.days ?? [])
  const d = new Date(now)
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1) }
  return n
}

const MILESTONES = [3, 5, 7, 14, 21, 30, 50, 100]
/** Mark today as a study day; celebrate streak milestones once. */
function studied(next: Progress): Progress {
  const today = dayKey()
  if (next.days?.at(-1) === today) return next
  const out = { ...next, days: [...(next.days ?? []), today].slice(-400) }
  const n = streak(out)
  if (MILESTONES.includes(n)) setTimeout(() => toast(`${n} days in a row`), 400)
  return out
}

function commit(next: Progress) {
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* quota/private mode */ }
  listeners.forEach((l) => l())
}

export const getProgress = () => state
export function useProgress(): Progress {
  return useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), getProgress)
}

export const CORRECT_AT = 0.6
export const isCorrect = (s?: QState) => !!s && s.last >= CORRECT_AT

/** Record a score (0..1). `replace` updates the last attempt instead of adding one. */
export function recordAttempt(id: string, fraction: number, replace = false) {
  const old = state.q[id]
  const f = Math.max(0, Math.min(1, fraction))
  const next: QState = { attempts: (old?.attempts ?? 0) + (replace && old ? 0 : 1), last: f, best: Math.max(old?.best ?? 0, f) }
  commit(studied({ ...state, q: { ...state.q, [id]: next } }))
}
const DAY = 86_400_000
/** Review interval per Leitner box, in days (box 1 = again today). */
export const BOX_DAYS = [0, 0, 1, 3, 7, 16]
export function setCardBox(id: string, box: number) {
  const b = Math.max(1, Math.min(5, box))
  commit(studied({ ...state, cards: { ...state.cards, [id]: b }, due: { ...state.due, [id]: Date.now() + BOX_DAYS[b] * DAY } }))
}
/** Seen cards whose review time has passed. Never-seen cards are "new", not due. Cards seen before due dates existed count as due. */
export const isDue = (p: Progress, id: string, now = Date.now()) => id in p.cards && (p.due?.[id] ?? 0) <= now

export const BACKUP_EVERY_DAYS = 7
export const backupStale = (p: Progress) =>
  (Object.keys(p.q).length > 0 || Object.keys(p.cards).length > 0) && Date.now() - (p.lastBackup ?? 0) > BACKUP_EVERY_DAYS * DAY
export function downloadProgress() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }))
  a.download = `pv079-progress-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
  commit({ ...state, lastBackup: Date.now() })
  toast('Progress backed up')
}
export function markRead(slug: string, v = true) {
  commit(v ? studied({ ...state, read: { ...state.read, [slug]: v } }) : { ...state, read: { ...state.read, [slug]: v } })
  if (v) toast('Chapter marked as read')
}
export const setLastChapter = (slug: string) => {
  if (state.recent?.[0] !== slug) commit({ ...state, lastChapter: slug, recent: [slug, ...(state.recent ?? []).filter((s) => s !== slug)].slice(0, 5) })
}
export const addExam = (e: ExamAttempt) => commit({ ...state, exams: [e, ...state.exams].slice(0, 50) })
export const resetProgress = () => commit(empty())
export const exportProgress = () => JSON.stringify(state, null, 2)
export function importProgress(text: string) {
  const p = JSON.parse(text)
  if (p?.v !== 1 || typeof p.q !== 'object') throw new Error('Not a valid progress file')
  commit({ ...empty(), ...p })
}

export function addHighlight(h: Omit<Highlight, 'id' | 'at'>): Highlight {
  const full = { ...h, id: Math.random().toString(36).slice(2, 10), at: Date.now() }
  commit(studied({ ...state, highlights: [...(state.highlights ?? []), full] }))
  return full
}
export const removeHighlight = (id: string) => commit({ ...state, highlights: (state.highlights ?? []).filter((h) => h.id !== id) })
export const setHighlightNote = (id: string, note: string) =>
  commit({ ...state, highlights: (state.highlights ?? []).map((h) => (h.id === id ? { ...h, note } : h)) })
