import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { chapters } from '../../lib/content.ts'

/** Compact multi-select for chapters. Empty selection = all chapters. */
export function ChapterPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])
  const label = !value.length ? 'All chapters' : value.length === 1 ? chapters.find((c) => c.slug === value[0])?.short : `${value.length} chapters`
  const toggle = (s: string) => onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s])
  return (
    <details ref={ref} className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-sm transition hover:border-accent/50 [&::-webkit-details-marker]:hidden">
        {label} <ChevronDown size={14} className="text-muted" aria-hidden />
      </summary>
      <div className="absolute left-0 top-full z-40 mt-1.5 w-64 rounded-lg border border-line bg-surface p-1 shadow-lift">
        <button onClick={() => onChange([])} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm hover:bg-sunken">
          <span className="w-4">{!value.length && <Check size={14} className="text-accent" />}</span> All chapters
        </button>
        <div className="my-1 h-px bg-line" />
        {chapters.map((c) => (
          <button key={c.slug} onClick={() => toggle(c.slug)} aria-pressed={value.includes(c.slug)} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm hover:bg-sunken">
            <span className="w-4">{value.includes(c.slug) && <Check size={14} className="text-accent" />}</span>
            <span className="w-5 font-mono text-xs text-muted">{c.number}</span>{c.short}
          </button>
        ))}
      </div>
    </details>
  )
}
