import { currentMonthKey } from '../../lib/dates.js'

// Avisamos desde el 80% del límite; el exceso siempre tiene prioridad.
export const ALERT_THRESHOLD = 0.8

export function budgetStatus(spent = 0, limit = 0) {
  if (limit <= 0) return 'ok'
  if (spent > limit) return 'excedido'
  if (spent / limit >= ALERT_THRESHOLD) return 'alerta'
  return 'ok'
}

// Los presupuestos solo consideran gastos con categoría del mes indicado.
// Ingresos, transferencias y movimientos sin categoría no consumen el límite.
export function summarizeBudgets(
  budgets = [],
  transactions = [],
  categories = [],
  monthKey = currentMonthKey(),
) {
  const gastosPorCategoria = new Map()
  for (const transaction of transactions) {
    if (transaction.tipo !== 'gasto') continue
    if (!transaction.fecha?.startsWith(monthKey) || !transaction.category_id) continue
    gastosPorCategoria.set(
      transaction.category_id,
      (gastosPorCategoria.get(transaction.category_id) ?? 0) + transaction.monto,
    )
  }

  const items = budgets
    .filter((budget) => budget.mes?.startsWith(monthKey))
    .map((budget) => {
      const gastado = gastosPorCategoria.get(budget.category_id) ?? 0
      const porcentaje =
        budget.monto_limite > 0 ? Math.round((gastado / budget.monto_limite) * 100) : 0
      return {
        ...budget,
        category: categories.find((category) => category.id === budget.category_id) ?? null,
        gastado,
        restante: budget.monto_limite - gastado,
        porcentaje,
        estado: budgetStatus(gastado, budget.monto_limite),
      }
    })
    .sort((a, b) => b.porcentaje - a.porcentaje)

  const limite = items.reduce((sum, item) => sum + item.monto_limite, 0)
  const gastado = items.reduce((sum, item) => sum + item.gastado, 0)

  return {
    items,
    limite,
    gastado,
    restante: limite - gastado,
    porcentaje: limite > 0 ? Math.round((gastado / limite) * 100) : 0,
    alertas: items.filter((item) => item.estado !== 'ok'),
  }
}
