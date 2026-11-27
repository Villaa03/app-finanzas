const VARIANTS = {
  primary: 'bg-accent text-on-accent shadow-sm hover:brightness-105 active:brightness-95',
  secondary: 'bg-surface-2 text-fg border border-line hover:bg-line/50',
  ghost: 'bg-transparent text-muted hover:text-fg hover:bg-surface-2',
  danger: 'bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20',
}

export default function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  full = false,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${full ? 'w-full' : ''} ${className}`}
      {...props}
    />
  )
}
