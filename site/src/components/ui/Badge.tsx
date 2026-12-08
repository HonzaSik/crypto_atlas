import type { ReactNode } from 'react'

const tones = {
  neutral: 'border-line text-muted',
  accent: 'border-accent/40 text-accent',
  good: 'border-good/40 text-good',
  bad: 'border-bad/40 text-bad',
}
export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-sm border px-1.5 py-px text-xs ${tones[tone]}`}>{children}</span>
}

export function DifficultyDots({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`Difficulty ${level} of 3`} title={`Difficulty ${level}/3`}>
      {[1, 2, 3].map((i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= level ? 'bg-accent' : 'bg-line'}`} />)}
    </span>
  )
}
