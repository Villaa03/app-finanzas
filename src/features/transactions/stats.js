import { currentMonthKey } from '../../lib/dates.js'

export function summarizeMonth(transactions = [], monthKey = currentMonthKey()) {
  return transactions.reduce(
    (totals, transaction) => {
      if (!transaction.fecha?.startsWith(monthKey)) return totals
      if (transaction.tipo === 'ingreso') totals.ingresos += transaction.monto
      if (transaction.tipo === 'gasto') totals.gastos += transaction.monto
      return totals
    },
    { ingresos: 0, gastos: 0 },
  )
}
