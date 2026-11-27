const TONES = {
  accent: 'bg-accent',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

export default function ProgressBar({ value = 0, tone = 'accent', label }) {
  const width = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div
      className="h-1.5 overflow-hidden rounded-full bg-surface-2"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(width)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`h-full rounded-full ${TONES[tone] ?? TONES.accent}`} style={{ width: `${width}%` }} />
    </div>
  )
}
