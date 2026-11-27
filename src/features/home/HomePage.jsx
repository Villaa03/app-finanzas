import { Link, useNavigate } from 'react-router-dom'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import { SkeletonRows } from '../../components/Loader.jsx'
import MoneyText from '../../components/MoneyText.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'
import { currentMonthKey, formatShortDate } from '../../lib/dates.js'
import { daysUntil } from '../../lib/schedule.js'
import { computeBalances } from '../accounts/balances.js'
import { useAccounts } from '../accounts/hooks.js'
import { summarizeBudgets } from '../budgets/calculations.js'
import { useBudgets } from '../budgets/hooks.js'
import { useRecurring } from '../recurring/hooks.js'
import { nextChargeDate } from '../recurring/schedule.js'
import { useCategories, useTransactions } from '../transactions/hooks.js'
import { summarizeMonth } from '../transactions/stats.js'

function StatTile({ label, icon, cents }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center gap-2 text-muted">
        <Icon name={icon} size={16} />
        <span className="text-xs">{label}</span>
      </div>
      <p className="mt-2 text-lg font-semibold">
        <MoneyText cents={cents} />
      </p>
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const accountsQuery = useAccounts()
  const transactionsQuery = useTransactions()
  const categoriesQuery = useCategories()
  const budgetsQuery = useBudgets()
  const recurringQuery = useRecurring()
  const accounts = accountsQuery.data ?? []
  const transactions = transactionsQuery.data ?? []
  const categories = categoriesQuery.data ?? []
  const budgetSummary = summarizeBudgets(
    budgetsQuery.data ?? [],
    transactions,
    categories,
    currentMonthKey(),
  )
  const balances = computeBalances(accounts, transactions)
  const total = [...balances.values()].reduce((sum, value) => sum + value, 0)
  const { ingresos, gastos } = summarizeMonth(transactions)
  const recent = transactions.slice(0, 4)
  const lastPaid = new Map()
  for (const transaction of transactions) {
    if (!transaction.recurring_id) continue
    const previous = lastPaid.get(transaction.recurring_id)
    if (!previous || transaction.fecha > previous) {
      lastPaid.set(transaction.recurring_id, transaction.fecha)
    }
  }
  const upcoming = (recurringQuery.data ?? [])
    .filter((item) => item.activo)
    .map((item) => ({
      ...item,
      nextDate: nextChargeDate(item, new Date(), lastPaid.get(item.id) ?? null),
    }))
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate))
    .slice(0, 3)

  const loading =
    accountsQuery.isLoading ||
    transactionsQuery.isLoading ||
    categoriesQuery.isLoading ||
    budgetsQuery.isLoading ||
    recurringQuery.isLoading
  const error =
    accountsQuery.error ??
    transactionsQuery.error ??
    categoriesQuery.error ??
    budgetsQuery.error ??
    recurringQuery.error

  return (
    <div className="space-y-6">
      <section className="rounded-card border border-accent/25 bg-gradient-to-br from-surface-2 to-surface p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Saldo disponible</span>
          <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent">
            <Icon name="wallet" size={18} />
          </span>
        </div>
        <p className="mt-3 text-4xl font-semibold tracking-tight">
          <MoneyText cents={loading ? 0 : total} />
        </p>
        <p className="mt-2 text-xs text-muted">COP · sin decimales</p>
      </section>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Resumen del mes</h2>
        <Link to="/reportes" className="text-xs text-accent">
          Ver reporte
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Ingresos del mes" icon="arrowUp" cents={ingresos} />
        <StatTile label="Gastos del mes" icon="arrowDown" cents={gastos} />
      </div>

      {budgetSummary.limite > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Presupuestos</h2>
            <Link to="/presupuestos" className="text-xs text-accent">
              Ver todos
            </Link>
          </div>
          {budgetSummary.alertas.length === 0 ? (
            <p className="rounded-card border border-line bg-surface px-4 py-3 text-sm text-muted">
              Todo dentro de tus límites este mes.
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {budgetSummary.alertas.slice(0, 3).map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-sm font-medium">
                      {item.category?.nombre ?? 'Categoría'}
                    </p>
                    <p
                      className={`shrink-0 text-xs font-semibold ${item.estado === 'excedido' ? 'text-danger' : 'text-warning'}`}
                    >
                      {item.porcentaje}%
                    </p>
                  </div>
                  <div className="mt-2">
                    <ProgressBar
                      value={item.porcentaje}
                      tone={item.estado === 'excedido' ? 'danger' : 'warning'}
                      label={`Presupuesto de ${item.category?.nombre ?? 'categoría'}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {error && <Alert title="No pudimos actualizar el resumen">{error.message}</Alert>}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Próximos cobros</h2>
          <Link to="/recurrentes" className="text-xs text-accent">
            Ver todos
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <EmptyState
            icon="calendar"
            title="Todo al día"
            description="Cuando registres pagos recurrentes, su próxima fecha aparecerá aquí."
          />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {upcoming.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                  <Icon name="repeat" size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.nombre}</p>
                  <p className="text-xs text-muted">
                    {formatShortDate(item.nextDate)} ·{' '}
                    {daysUntil(item.nextDate) === 0
                      ? 'hoy'
                      : `en ${daysUntil(item.nextDate)} días`}
                  </p>
                </div>
                <MoneyText cents={item.monto} className="text-sm font-semibold" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Últimos movimientos</h2>
          <Link to="/movimientos" className="text-xs text-accent">
            Ver todos
          </Link>
        </div>
        {loading ? (
          <SkeletonRows rows={3} />
        ) : recent.length === 0 ? (
          <EmptyState
            icon="list"
            title="Aún no hay movimientos"
            description="Ingresos, gastos y transferencias aparecerán en esta lista."
            action={
              <Button variant="secondary" onClick={() => navigate('/movimientos')}>
                Registrar movimiento
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {recent.map((transaction) => (
              <li key={transaction.id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
                  <Icon
                    name={
                      transaction.tipo === 'transferencia'
                        ? 'swap'
                        : transaction.tipo === 'ingreso'
                          ? 'arrowUp'
                          : 'arrowDown'
                    }
                    size={16}
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {transaction.nota || transaction.categoria?.nombre || 'Movimiento'}
                  </p>
                  <p className="text-xs text-muted">{formatShortDate(transaction.fecha)}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold">
                  <MoneyText
                    cents={transaction.tipo === 'gasto' ? -transaction.monto : transaction.monto}
                    signed={transaction.tipo !== 'transferencia'}
                  />
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
