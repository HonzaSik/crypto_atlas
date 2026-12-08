/** Shimmer placeholder lines shown while content loads. */
export function Skeleton({ lines = 6, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-3 ${className}`} role="status" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-4 animate-pulse rounded-md bg-sunken" style={{ width: `${[92, 100, 86, 97, 74, 89][i % 6]}%` }} />
      ))}
    </div>
  )
}
