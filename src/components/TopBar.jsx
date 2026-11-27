import { useLocation } from 'react-router-dom'
import { useSession } from '../features/auth/SessionContext.jsx'
import Icon from './Icon.jsx'

const TITLES = {
  '/': 'Inicio',
  '/movimientos': 'Movimientos',
  '/recurrentes': 'Recurrentes',
  '/tarjetas': 'Tarjetas',
  '/mas': 'Más',
}

export default function TopBar() {
  const { pathname } = useLocation()
  const { user } = useSession()
  const initial = (user?.email?.[0] ?? 'F').toUpperCase()

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-md items-center justify-between px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-accent text-bg">
            <Icon name="trending" size={19} strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">Finanzas</p>
            <h1 className="text-base font-semibold leading-tight">{TITLES[pathname] ?? 'Finanzas'}</h1>
          </div>
        </div>
        <div className="grid size-9 place-items-center rounded-full border border-line bg-surface-2 text-sm font-semibold text-fg">
          {initial}
        </div>
      </div>
    </header>
  )
}
