import Icon from './Icon.jsx'

const TONES = {
  error: { style: 'border-danger/30 bg-danger/10 text-danger', icon: 'alert' },
  warning: { style: 'border-warning/30 bg-warning/10 text-warning', icon: 'bell' },
  info: { style: 'border-info/30 bg-info/10 text-info', icon: 'info' },
}

export default function Alert({ tone = 'error', title, children, action }) {
  const { style, icon } = TONES[tone] ?? TONES.error
  return (
    <div className={`flex gap-3 rounded-card border p-4 text-sm ${style}`} role="alert">
      <Icon name={icon} size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="mt-1 opacity-90">{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  )
}
