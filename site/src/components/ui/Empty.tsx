import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Empty / finished state with an optional next step. `icon` is accepted for API stability but not drawn. */
export function Empty({ title, children, action }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-line px-6 py-12 text-center">
      <p className="font-display text-2xl">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
    </div>
  )
}
