// La DB guarda centavos (BIGINT) para evitar errores de punto flotante.
// COP se muestra sin decimales: $1.250.000
// Intl con `style: currency` inserta un espacio después de `$` en algunos
// navegadores; se arma el prefijo a mano para garantizar "$1.250.000".
const numberFormatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

export function formatMoney(cents = 0) {
  return `$${numberFormatter.format(Math.round(cents) / 100)}`
}

export function formatSignedMoney(cents = 0) {
  const sign = cents > 0 ? '+' : ''
  return `${sign}${formatMoney(cents)}`
}

// Acepta "1250000", "1.250.000" y "1,250,000" como pesos COP.
export function parseMoneyToCents(value) {
  const digits = String(value).replace(/[^\d-]/g, '')
  const pesos = Number(digits)
  return Number.isFinite(pesos) ? Math.round(pesos * 100) : 0
}
