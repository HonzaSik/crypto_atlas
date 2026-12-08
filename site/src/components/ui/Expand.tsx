import { Maximize2, Minimize2 } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Fullscreen toggle for a block: the same element (state intact) becomes a fixed overlay. Esc closes. */
export function useExpand() {
  const [full, setFull] = useState(false)
  useEffect(() => {
    if (!full) return
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false) }
    document.documentElement.style.overflow = 'hidden'
    window.addEventListener('keydown', on)
    return () => { document.documentElement.style.overflow = ''; window.removeEventListener('keydown', on) }
  }, [full])
  return { full, setFull }
}

export const expandCls = (full: boolean) => (full ? 'fixed inset-3 z-[70] !m-0 overflow-auto sm:inset-6 lg:inset-10' : 'relative')

export function ExpandButton({ full, setFull, label }: { full: boolean; setFull: (v: boolean) => void; label: string }) {
  return (
    <button onClick={() => setFull(!full)} aria-label={full ? `Close ${label}` : `Expand ${label}`} title={full ? 'Close (Esc)' : 'Expand'}
      className="absolute right-2 top-2 z-10 rounded-md border border-line bg-surface/90 p-1.5 text-muted backdrop-blur transition hover:text-fg active:scale-[0.94]">
      {full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
    </button>
  )
}

export function Backdrop({ full, onClose }: { full: boolean; onClose: () => void }) {
  return full ? <div aria-hidden onClick={onClose} className="animate-toast fixed inset-0 z-[69] bg-black/55" /> : null
}
