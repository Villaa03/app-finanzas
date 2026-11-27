import { nextMonthlyDate, previousMonthlyDate, toLocalISO } from '../../lib/schedule.js'

// Tasa efectiva anual -> mensual equivalente.
export function monthlyRateFromAnnual(annualRate = 0) {
  return annualRate > 0 ? Math.pow(1 + annualRate, 1 / 12) - 1 : 0
}

// Cuota fija con interés compuesto. Sin interés, división simple.
export function installmentPayment(totalCents = 0, monthlyRate = 0, installments = 1) {
  if (installments <= 0) return 0
  if (monthlyRate <= 0) return Math.round(totalCents / installments)
  const factor = Math.pow(1 + monthlyRate, -installments)
  return Math.round((totalCents * monthlyRate) / (1 - factor))
}

export function paidInstallments(planId, transactions = []) {
  return transactions.filter(
    (transaction) =>
      transaction.installment_plan_id === planId && transaction.tipo === 'gasto',
  ).length
}

export function planSummary(plan, transactions = []) {
  const cuota = installmentPayment(plan.monto_total, plan.tasa_mensual, plan.num_cuotas)
  const pagadas = Math.min(paidInstallments(plan.id, transactions), plan.num_cuotas)
  const pendientes = plan.num_cuotas - pagadas
  return { cuota, pagadas, pendientes, saldo: cuota * pendientes }
}

// Saldo del ciclo = compras de tarjeta del ciclo + cuotas pendientes.
// Pago mínimo = cuotas pendientes + 5% de las compras del ciclo (tope: saldo).
export function cardSummary(card, transactions = [], plans = [], now = new Date()) {
  const cycleStart = toLocalISO(previousMonthlyDate(card.dia_corte, now))
  const cycleEnd = toLocalISO(nextMonthlyDate(card.dia_corte, now, true))
  const purchases = transactions.filter(
    (transaction) =>
      transaction.card_id === card.id &&
      transaction.tipo === 'gasto' &&
      !transaction.installment_plan_id &&
      transaction.fecha >= cycleStart &&
      transaction.fecha < cycleEnd,
  )
  const comprasCiclo = purchases.reduce((sum, transaction) => sum + transaction.monto, 0)
  const resumenes = plans
    .filter((plan) => plan.card_id === card.id)
    .map((plan) => ({ plan, ...planSummary(plan, transactions) }))
  const cuotasPendientes = resumenes.reduce((sum, item) => sum + item.saldo, 0)
  const saldo = comprasCiclo + cuotasPendientes

  return {
    cycleStart,
    cycleEnd,
    comprasCiclo,
    cuotasPendientes,
    saldo,
    pagoMinimo: Math.min(saldo, cuotasPendientes + Math.round(comprasCiclo * 0.05)),
    cupoDisponible: card.cupo_total - saldo,
    proximoCorte: toLocalISO(nextMonthlyDate(card.dia_corte, now)),
    proximoPago: toLocalISO(nextMonthlyDate(card.dia_pago, now)),
    tasaMensual: monthlyRateFromAnnual(card.tasa_ea),
    planes: resumenes,
  }
}
