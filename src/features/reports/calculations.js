import { currentMonthKey } from '../../lib/dates.js'
import { summarizeMonth } from '../transactions/stats.js'

const SIN_CATEGORIA = {
  id: 'sin-categoria',
  nombre: 'Sin categoría',
  icono: 'circle',
  color: '#8b9cad',
}

function groupByCategory(transactions, categories, monthKey, tipo, total) {
  const totals = new Map()
  for (const transaction of transactions) {
    if (transaction.tipo !== tipo || !transaction.fecha?.startsWith(monthKey)) continue
    const id = transaction.category_id || SIN_CATEGORIA.id
    totals.set(id, (totals.get(id) ?? 0) + transaction.monto)
  }

  return [...totals.entries()]
    .map(([id, monto]) => {
      const category = categories.find((item) => item.id === id) ?? null
      return {
        id,
        nombre: category?.nombre ?? SIN_CATEGORIA.nombre,
        icono: category?.icono ?? SIN_CATEGORIA.icono,
        color: category?.color ?? SIN_CATEGORIA.color,
        monto,
        porcentaje: total > 0 ? Math.round((monto / total) * 100) : 0,
      }
    })
    .sort((a, b) => b.monto - a.monto)
}

export function monthlyReport(
  transactions = [],
  categories = [],
  monthKey = currentMonthKey(),
) {
  const { ingresos, gastos } = summarizeMonth(transactions, monthKey)
  return {
    monthKey,
    ingresos,
    gastos,
    balance: ingresos - gastos,
    gastosCategoria: groupByCategory(transactions, categories, monthKey, 'gasto', gastos),
    ingresosCategoria: groupByCategory(transactions, categories, monthKey, 'ingreso', ingresos),
  }
}

// Serie para las barras de evolución: mismo rango de meses que el selector.
export function monthlyTrend(transactions = [], monthKeys = []) {
  return monthKeys.map((monthKey) => ({
    monthKey,
    ...summarizeMonth(transactions, monthKey),
  }))
}
