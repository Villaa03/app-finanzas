export default function Select({ label, error, className = '', children, ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>}
      <select
        className={`w-full appearance-none rounded-xl border bg-bg px-3.5 py-3 text-sm text-fg outline-none transition-colors focus:ring-2 focus:ring-accent/30 ${error ? 'border-danger' : 'border-line focus:border-accent'}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  )
}
