import Icon from './Icon.jsx'
import { useTheme } from '../features/theme/ThemeContext.jsx'

const OPTIONS = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Oscuro', icon: 'moon' },
]

export default function ThemeToggle({ compact = false, className = '' }) {
  const { theme, setTheme, toggleTheme } = useTheme()

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'}
        title={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
        className={`grid size-11 place-items-center rounded-full border border-line bg-surface-2 text-muted transition-colors hover:text-accent ${className}`}
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
      </button>
    )
  }

  return (
    <div
      className={`flex gap-1 rounded-2xl bg-surface-2 p-1 ${className}`}
      role="group"
      aria-label="Apariencia"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => setTheme(option.value)}
          aria-pressed={theme === option.value}
          className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-colors ${
            theme === option.value ? 'bg-accent text-on-accent' : 'text-muted hover:text-fg'
          }`}
        >
          <Icon name={option.icon} size={16} />
          {option.label}
        </button>
      ))}
    </div>
  )
}
