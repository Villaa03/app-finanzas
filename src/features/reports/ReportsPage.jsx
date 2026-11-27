import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/Alert.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import { SkeletonRows } from '../../components/Loader.jsx'
import MoneyText from '../../components/MoneyText.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'
import Select from '../../components/Select.jsx'
import {
  currentMonthKey,
  formatMonthLabel,
  formatMonthShort,
  lastMonthKeys,
} from '../../lib/dates.js'
import { formatMoney } from '../../lib/money.js'
import { summarizeBudgets } from '../budgets/calculations.js'
import { useBudgets } from '../budgets/hooks.js'
import { useCategories, useTransactions } from '../transactions/hooks.js'
import { monthlyReport, monthlyTrend } from './calculations.js'

const MONTHS = lastMonthKeys(6)

function StatTile({ label, icon, cents, signed = false }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center gap-2 text-muted">
        <Icon name={icon} size={16} />
        <span className="text-xs">{label}</span>
      </div>
      <p className="mt-2 text-lg font-semibold">
        <MoneyText cents={cents} signed={signed} />
      </p>
    </div>
  )
}

function CategoryList({ items, emptyLabel }) {
  if (items.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-muted">{emptyLabel}</p>
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {items.map((item) => (
        <li key={item.id} className="px-4 py-3">
          <div className="flex items-center gap-3">
            <span
              className="grid size-9 shrink-0 place-items-center rounded-xl"
              style={{ backgroundColor: `${item.color}22`, color: item.color }}
            >
              <Icon name={item.icono} size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item.nombre}</p>
              <p className="text-xs text-muted">{item.porcentaje}% del total</p>
            </div>
            <MoneyText cents={item.monto} className="text-sm font-semibold" />
          </div>
          <div className="mt-2">
            <ProgressBar value={item.porcentaje} label={`Participación de ${item.nombre}`} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Trend({ items }) {
  const max = Math.max(1, ...items.flatMap((item) => [item.ingresos, item.gastos]))
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="mb-4 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-accent" /> Ingresos
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-danger" /> Gastos
        </span>
      </div>
      <div className="flex h-36 items-end gap-2">
        {items.map((item) => (
          <div key={item.monthKey} className="flex h-full flex-1 flex-col items-center gap-2">
            <div className="flex h-full w-full items-end justify-center gap-1">
              <div
                className="w-2 rounded-t bg-accent"
                style={{ height: `${Math.round((item.ingresos / max) * 100)}%` }}
                title={`Ingresos: ${formatMoney(item.ingresos)}`}
              />
              <div
                className="w-2 rounded-t bg-danger"
                style={{ height: `${Math.round((item.gastos / max) * 100)}%` }}
                title={`Gastos: ${formatMoney(item.gastos)}`}
              />
            </div>
            <span className="text-[10px] uppercase text-muted">
              {formatMonthShort(item.monthKey)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ReportsPage() {
  const [monthKey, setMonthKey] = useState(currentMonthKey())
  const transactionsQuery = useTransactions()
  const categoriesQuery = useCategories()
  const budgetsQuery = useBudgets(monthKey)

  const transactions = transactionsQuery.data ?? []
  const categories = categoriesQuery.data ?? []
  const budgets = budgetsQuery.data ?? []

  const report = monthlyReport(transactions, categories, monthKey)
  const trend = monthlyTrend(transactions, MONTHS)
  const budgetsSummary = summarizeBudgets(budgets, transactions, categories, monthKey)
  const hasData = report.ingresos > 0 || report.gastos > 0

  const loading = transactionsQuery.isLoading || categoriesQuery.isLoading || budgetsQuery.isLoading
  const error = transactionsQuery.error ?? categoriesQuery.error ?? budgetsQuery.error

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Entiende en qué se va tu dinero.</p>
        <Link to="/presupuestos" className="shrink-0 text-xs text-accent">
          Presupuestos
        </Link>
      </div>

      <Select value={monthKey} onChange={(event) => setMonthKey(event.target.value)} aria-label="Mes del reporte">
        {MONTHS.map((key) => (
          <option key={key} value={key}>
            {formatMonthLabel(key)}
          </option>
        ))}
      </Select>

      {error && <Alert title="No pudimos generar el reporte">{error.message}</Alert>}

      {loading ? (
        <SkeletonRows rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Ingresos" icon="arrowUp" cents={report.ingresos} />
            <StatTile label="Gastos" icon="arrowDown" cents={report.gastos} />
            <StatTile label="Balance" icon="trending" cents={report.balance} signed />
            <div className="rounded-card border border-line bg-surface p-4">
              <div className="flex items-center gap-2 text-muted">
                <Icon name="grid" size={16} />
                <span className="text-xs">Categorías con gasto</span>
              </div>
              <p className="mt-2 text-lg font-semibold">{report.gastosCategoria.length}</p>
            </div>
          </div>

          {!hasData && (
            <EmptyState
              icon="chart"
              title="Sin datos este mes"
              description="Registra ingresos o gastos para ver el análisis por categoría."
            />
          )}

          {budgetsSummary.limite > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold">Presupuesto del mes</h2>
              <div className="rounded-card border border-line bg-surface p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-xs text-muted">Gastado</p>
                  <MoneyText cents={budgetsSummary.gastado} className="text-lg font-semibold" />
                </div>
                <p className="mt-1 text-xs text-muted">
                  Límite: <MoneyText cents={budgetsSummary.limite} />
                </p>
                <div className="mt-3">
                  <ProgressBar
                    value={budgetsSummary.porcentaje}
                    tone={
                      budgetsSummary.alertas.some((item) => item.estado === 'excedido')
                        ? 'danger'
                        : budgetsSummary.alertas.length > 0
                          ? 'warning'
                          : 'accent'
                    }
                    label="Presupuesto usado"
                  />
                </div>
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-sm font-semibold">Gastos por categoría</h2>
            <CategoryList items={report.gastosCategoria} emptyLabel="Aún no hay gastos este mes." />
          </section>

          {report.ingresosCategoria.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold">Ingresos por categoría</h2>
              <CategoryList items={report.ingresosCategoria} emptyLabel="Aún no hay ingresos este mes." />
            </section>
          )}

          <section>
            <h2 className="mb-3 text-sm font-semibold">Evolución · últimos 6 meses</h2>
            <Trend items={trend} />
          </section>
        </>
      )}
    </div>
  )
}
