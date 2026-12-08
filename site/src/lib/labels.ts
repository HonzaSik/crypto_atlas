import type { Category } from '../content/types.ts'

export const categoryLabels: Record<Category, string> = {
  principle: 'General principle',
  definition: 'Definition',
  compare: 'Compare / contrast',
  property: 'Security property',
  protocol: 'Protocol assessment',
  model: 'Security model',
  calculation: 'Calculation',
  formula: 'Formula / operation',
  application: 'Practical application',
}
export const typeLabels = { mcq: 'Multiple choice', tf: 'True / false', numeric: 'Numeric', open: 'Open (exam)' } as const
export const categories = Object.keys(categoryLabels) as Category[]

export function gradeOf(frac: number) {
  return frac >= 0.9 ? 'A' : frac >= 0.8 ? 'B' : frac >= 0.7 ? 'C' : frac >= 0.6 ? 'D' : frac >= 0.5 ? 'E' : 'F'
}
export const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
