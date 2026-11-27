import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Icon from '../../components/Icon.jsx'
import Loader from '../../components/Loader.jsx'
import { useSession } from '../auth/SessionContext.jsx'

const AVAILABLE = [
  { to: '/cuentas', icon: 'wallet', label: 'Cuentas', hint: 'Efectivo, banco y billetera' },
  {
    to: '/presupuestos',
    icon: 'chart',
    label: 'Presupuestos',
    hint: 'Límites y alertas por categoría',
  },
  { to: '/reportes', icon: 'trending', label: 'Reportes', hint: 'Análisis por categoría y mes' },
]

const UPCOMING = [{ icon: 'settings', label: 'Ajustes', hint: 'Preferencias de la app' }]

export default function MorePage() {
  const { isConfigured, loading, user, signOut } = useSession()

  return (
    <div className="space-y-6">
      <section className="rounded-card border border-line bg-surface p-4">
        <p className="text-xs uppercase tracking-wide text-muted">Sesión</p>
        {!isConfigured ? (
          <p className="mt-2 text-sm text-muted">
            Supabase sin configurar. Copia <code className="text-fg">.env.example</code> a{' '}
            <code className="text-fg">.env</code> y completa los valores.
          </p>
        ) : loading ? (
          <Loader label="Verificando sesión…" className="py-4" />
        ) : user ? (
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm">{user.email}</p>
            <Button variant="ghost" onClick={signOut} className="shrink-0">
              <Icon name="logout" size={16} />
              Salir
            </Button>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Sin sesión iniciada. Usa la pantalla de acceso para entrar con email y contraseña.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Tu dinero</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {AVAILABLE.map(({ to, icon, label, hint }) => (
            <li key={label}>
              <Link to={to} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2">
                <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent">
                  <Icon name={icon} size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="truncate text-xs text-muted">{hint}</p>
                </div>
                <Icon name="chevron" size={16} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Por venir</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {UPCOMING.map(({ icon, label, hint }) => (
            <li key={label} className="flex items-center gap-3 px-4 py-3.5">
              <span className="grid size-9 place-items-center rounded-xl bg-surface-2 text-muted">
                <Icon name={icon} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{label}</p>
                <p className="truncate text-xs text-muted">{hint}</p>
              </div>
              <span className="rounded-full bg-surface-2 px-2 py-1 text-[10px] text-muted">
                Próximamente
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex items-center gap-2 text-xs text-muted">
        <Icon name="check" size={14} className="text-accent" />
        Tema oscuro activo · moneda COP · PWA instalable
      </div>
    </div>
  )
}
