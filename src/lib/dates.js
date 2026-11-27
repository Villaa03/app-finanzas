export function todayISO() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function currentMonthKey() {
  return todayISO().slice(0, 7)
}

// La columna `mes` de budgets guarda el primer día del mes como date.
export function monthKeyToDate(monthKey) {
  return `${monthKey}-01`
}

export function shiftMonthKey(monthKey, amount) {
  const [year, month] = monthKey.split('-').map(Number)
  const date = new Date(year, month - 1 + amount, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

// Meses terminando en `from` (por defecto, el actual), de más antiguo a más reciente.
export function lastMonthKeys(count = 6, from = currentMonthKey()) {
  return Array.from({ length: count }, (_, index) => shiftMonthKey(from, index - count + 1))
}

export function formatMonthLabel(monthKey) {
  if (!monthKey) return '—'
  const [year, month] = monthKey.split('-').map(Number)
  if (!year || !month) return monthKey
  return new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, 1),
  )
}

export function formatMonthShort(monthKey) {
  if (!monthKey) return '—'
  const [year, month] = monthKey.split('-').map(Number)
  if (!year || !month) return monthKey
  return new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(new Date(year, month - 1, 1))
}

export function formatShortDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(
    new Date(year, month - 1, day),
  )
}
