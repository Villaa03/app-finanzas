export default function Input({ label, error, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>}
      <input
        className={`w-full rounded-2xl border bg-surface px-4 py-3 text-base text-fg outline-none transition-colors placeholder:text-muted/60 focus:ring-2 focus:ring-accent/25 ${error ? 'border-danger' : 'border-line focus:border-accent'}`}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  )
}
