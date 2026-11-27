import Icon from './Icon.jsx'

export default function EmptyState({ icon = 'info', title, description, action }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line bg-surface/50 px-6 py-10 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-surface-2 text-muted">
        <Icon name={icon} size={22} />
      </span>
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1 max-w-xs text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
