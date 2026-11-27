import Icon from './Icon.jsx'

export default function Alert({ tone = 'error', title, children, action }) {
  const styles =
    tone === 'error'
      ? 'border-danger/30 bg-danger/10 text-danger'
      : 'border-info/30 bg-info/10 text-info'
  return (
    <div className={`rounded-card border p-4 text-sm ${styles}`} role="alert">
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className="mt-1 opacity-90">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
