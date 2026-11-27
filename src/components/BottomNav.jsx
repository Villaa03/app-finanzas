import { NavLink } from 'react-router-dom'
import Icon from './Icon.jsx'

export const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: 'home', end: true },
  { to: '/movimientos', label: 'Movimientos', icon: 'list' },
  { to: '/recurrentes', label: 'Recurrentes', icon: 'repeat' },
  { to: '/tarjetas', label: 'Tarjetas', icon: 'card' },
  { to: '/mas', label: 'Más', icon: 'grid' },
]

export default function BottomNav() {
  return (
    <nav
      aria-label="Navegación principal"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-line bg-surface/95 backdrop-blur-xl"
    >
      <ul className="flex items-stretch justify-around px-1.5 pt-2">
        {NAV_ITEMS.map(({ to, label, icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:bg-surface-2 hover:text-fg'
                }`
              }
            >
              <Icon name={icon} size={20} />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
