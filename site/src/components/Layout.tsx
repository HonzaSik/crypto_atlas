import { BookOpen, Check, Clock, FileText, NotebookPen, Download, Home, Keyboard, Layers, ListChecks, Maximize2, Menu, Minimize2, Moon, Settings, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState, ViewTransition } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { chapterProgress, chapters, hasContent, useAllBanks } from '../lib/content.ts'
import { backupStale, downloadProgress, useProgress } from '../lib/progress.ts'
import { isDark, setTheme, useDark } from '../lib/theme.ts'
import { useToasts } from '../lib/toast.ts'
import { SearchBox } from './Search.tsx'
import { ProgressRing } from './ui/ProgressRing.tsx'

const link = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-accent-soft text-accent shadow-[inset_2px_0_0_var(--c-accent)]' : 'text-muted hover:bg-sunken hover:text-fg'}`

function Sidebar({ onNav }: { onNav: () => void }) {
  const p = useProgress()
  const { bySlug } = useAllBanks()
  const top = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/practice', label: 'Practice', icon: ListChecks },
    { to: '/flashcards', label: 'Flashcards', icon: Layers },
    { to: '/exam', label: 'Exam simulator', icon: Clock },
    { to: '/glossary', label: 'Glossary', icon: BookOpen },
    { to: '/cheatsheet', label: 'Cheat sheet', icon: FileText },
    { to: '/notes', label: 'Notes', icon: NotebookPen },
    { to: '/settings', label: 'Settings & about', icon: Settings },
  ]
  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <NavLink to="/" onClick={onNav} className="px-2 leading-tight">
        <span className="block smallcaps text-muted">PV079</span>
        <span className="font-display text-xl">Crypto Atlas</span>
      </NavLink>
      <div className="space-y-0.5">
        {top.map((t) => <NavLink key={t.to} to={t.to} end={t.end} className={link} onClick={onNav}><t.icon size={16} aria-hidden />{t.label}</NavLink>)}
      </div>
      <div>
        <h2 className="mb-1 px-3 smallcaps text-muted">Chapters</h2>
        <div className="space-y-0.5">
          {chapters.map((c) => {
            const prog = chapterProgress(c.slug, bySlug[c.slug], p)
            return (
              <NavLink key={c.slug} to={`/chapter/${c.slug}`} className={link} onClick={onNav} title={c.title}>
                <span className="w-5 text-right font-mono text-xs opacity-70">{c.number}</span>
                <span className={`flex-1 truncate ${hasContent(c.slug) ? '' : 'opacity-60'}`}>{c.short}</span>
                {p.read[c.slug] ? <Check size={14} className="text-good" aria-label="read" /> : null}
                <ProgressRing value={prog} size={18} stroke={2.5} label={`${c.short} progress ${Math.round(prog * 100)}%`} />
              </NavLink>
            )
          })}
        </div>
      </div>
    </nav>
  )
}

const SHORTCUTS: [string, string][] = [
  ['/ or Ctrl K', 'Search (↑ ↓ to pick, Enter to open)'],
  ['n / p', 'Next / previous chapter'],
  ['r', 'Chapter: toggle Review mode (key blocks only)'],
  ['h', 'Chapter: Recall mode (hide definitions until clicked)'],
  ['f', 'Focus mode (hide sidebar and contents)'],
  ['t', 'Toggle dark theme'],
  ['b', 'Back up progress (download JSON)'],
  ['Space', 'Flip flashcard (deck focused)'],
  ['1 / 2', 'Flashcard: again / known'],
  ['← / →', 'Previous / next flashcard'],
  ['?', 'This help'],
  ['Esc', 'Close help, leave focus mode'],
]

function setFocusMode(on: boolean) {
  document.documentElement.classList.toggle('focus-mode', on)
  try { localStorage.setItem('pv079-focus', on ? '1' : '') } catch { /* ignore */ }
}

export function Layout() {
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(() => { try { return !!localStorage.getItem('pv079-focus') } catch { return false } })
  const dark = useDark()
  const p = useProgress()
  const loc = useLocation()
  const nav = useNavigate()
  const help = useRef<HTMLDialogElement>(null)
  useEffect(() => { setOpen(false) }, [loc.pathname])
  useEffect(() => { setFocusMode(focus) }, [focus])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target
      const search = () => { e.preventDefault(); document.querySelector<HTMLInputElement>('input[type=search]')?.focus() }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') return search()
      if (e.ctrlKey || e.metaKey || e.altKey || (t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]'))) return
      const slug = loc.pathname.match(/^\/chapter\/([^/]+)/)?.[1]
      const i = chapters.findIndex((c) => c.slug === slug)
      const k = e.key
      if (k === '/') search()
      else if (k === '?') { const d = help.current; if (d?.open) d.close(); else d?.showModal() }
      else if (k === 'f') setFocus((f) => !f)
      else if (k === 't') setTheme(!isDark())
      else if (k === 'b') downloadProgress()
      else if (k === 'Escape' && focus) setFocus(false)
      else if ((k === 'n' || k === 'p') && i >= 0) {
        const c = chapters[i + (k === 'n' ? 1 : -1)]
        if (c) nav(`/chapter/${c.slug}`)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [loc.pathname, nav, focus])

  const stale = backupStale(p)
  const iconBtn = 'relative rounded-md p-2 text-muted transition hover:bg-sunken hover:text-fg active:scale-[0.94]'
  const toasts = useToasts()
  return (
    <div className="min-h-screen">
      <aside data-chrome className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
        <Sidebar onNav={() => {}} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-surface shadow-lift">
            <button className="absolute right-2 top-2 rounded-md p-2 text-muted hover:bg-sunken" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button>
            <Sidebar onNav={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div data-shell className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-1 border-b border-line bg-bg/80 px-4 py-2.5 backdrop-blur-md">
          <button className="mr-2 rounded-md p-2 text-muted hover:bg-sunken lg:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} /></button>
          <SearchBox />
          <div className="ml-auto flex items-center gap-1">
            <button className={iconBtn} onClick={downloadProgress}
              aria-label={stale ? 'Back up progress (backup is over a week old)' : 'Back up progress'}
              title={p.lastBackup ? `Back up progress · last ${new Date(p.lastBackup).toLocaleDateString()} (b)` : 'Back up progress (b)'}>
              <Download size={18} />
              {stale && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold" aria-hidden />}
            </button>
            <button className={iconBtn} aria-pressed={focus} aria-label="Focus mode" title="Focus mode (f)" onClick={() => setFocus((f) => !f)}>
              {focus ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            <button className={`${iconBtn} hidden sm:block`} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={() => help.current?.showModal()}><Keyboard size={18} /></button>
            <button className={iconBtn} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title="Theme (t)" onClick={() => setTheme(!dark)}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 2xl:max-w-7xl pb-28 pt-10 sm:px-8 lg:pb-10">
          <ViewTransition><Outlet /></ViewTransition>
        </main>
      </div>
      <nav data-chrome aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        {([['/', 'Home', Home], ['/practice', 'Practice', ListChecks], ['/flashcards', 'Cards', Layers], ['/exam', 'Exam', Clock]] as const).map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] transition active:scale-[0.94] ${isActive ? 'text-accent' : 'text-muted'}`}>
            <Icon size={20} aria-hidden />{label}
          </NavLink>
        ))}
        <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] text-muted transition active:scale-[0.94]"><Menu size={20} aria-hidden />Chapters</button>
      </nav>
      <dialog ref={help} aria-labelledby="kb-h" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        className="m-auto w-[min(28rem,92vw)] rounded-xl border border-line bg-surface p-0 text-fg shadow-lift backdrop:bg-black/40">
        <div className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="kb-h" className="font-display text-xl">Keyboard shortcuts</h2>
            <button className="rounded-md p-1.5 text-muted hover:bg-sunken" aria-label="Close" onClick={() => help.current?.close()}><X size={16} /></button>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {SHORTCUTS.map(([k, d]) => [
              <dt key={k + 'k'}><kbd className="rounded border border-line bg-sunken px-1.5 py-0.5 font-mono text-xs">{k}</kbd></dt>,
              <dd key={k + 'd'} className="text-muted">{d}</dd>,
            ])}
          </dl>
        </div>
      </dialog>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] lg:bottom-6 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} className="animate-toast rounded-lg border border-line bg-surface px-4 py-2.5 text-sm shadow-lift">
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  )
}
