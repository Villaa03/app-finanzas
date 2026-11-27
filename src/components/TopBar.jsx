import { useLocation } from 'react-router-dom'
import { useSession } from '../features/auth/SessionContext.jsx'
import Icon from './Icon.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const TITLES = {
  '/': 'Inicio',
  '/movimientos': 'Movimientos',
  '/recurrentes': 'Recurrentes',
  '/tarjetas': 'Tarjetas',
  '/cuentas': 'Cuentas',
  '/presupuestos': 'Presupuestos',
  '/reportes': 'Reportes',
  '/mas': 'Más',
}

const dateLabel = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
}).format(new Date())
const greetingDate = `${dateLabel.charAt(0).toUpperCase()}${dateLabel.slice(1)}`

export default function TopBar() {
  const { pathname } = useLocation()
  const { user } = useSession()
  const initial = (user?.email?.[0] ?? 'F').toUpperCase()

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-md items-center justify-between px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-accent text-on-accent shadow-sm">
            <Icon name="trending" size={20} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] text-muted">{greetingDate}</p>
            <h1 className="truncate text-base font-semibold leading-tight">
              {TITLES[pathname] ?? 'Finanzas'}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <ThemeToggle compact />
          <div className="grid size-10 place-items-center rounded-full border border-line bg-surface text-sm font-semibold text-fg">
            {initial}
          </div>
        </div>
      </div>
    </header>
  )
}
