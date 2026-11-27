// La DB guarda centavos (BIGINT) para evitar errores de punto flotante.
// COP se muestra sin decimales: $1.250.000
const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatMoney(cents = 0) {
  return copFormatter.format(Math.round(cents) / 100)
}

export function formatSignedMoney(cents = 0) {
  const sign = cents > 0 ? '+' : ''
  return `${sign}${formatMoney(cents)}`
}

export function parseMoneyToCents(value) {
  const pesos = Number(String(value).replace(/[^\d.-]/g, ''))
  return Number.isFinite(pesos) ? Math.round(pesos * 100) : 0
}
