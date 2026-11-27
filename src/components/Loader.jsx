export default function Loader({ label = 'Cargando…', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 py-10 text-sm text-muted ${className}`} role="status" aria-live="polite">
      <span className="size-5 animate-spin rounded-full border-2 border-line border-t-accent" />
      {label}
    </div>
  )
}

export function SkeletonRows({ rows = 3 }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface" />
      ))}
    </div>
  )
}
