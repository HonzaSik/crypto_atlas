import type { HTMLAttributes } from 'react'

export function Card({ className = '', ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-lg border border-line bg-surface shadow-card ${className}`} {...p} />
}
