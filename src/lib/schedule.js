// Utilidades de fechas locales (sin UTC) para cobros, cortes y pagos.

export function toLocalISO(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseLocalISO(value) {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

export function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate()
}

export function clampedDate(year, monthIndex, day) {
  return new Date(year, monthIndex, Math.max(1, Math.min(day, daysInMonth(year, monthIndex))))
}

export function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount)
}

export function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

// Próxima fecha mensual para un día dado. `strict` la fuerza después de hoy.
export function nextMonthlyDate(day, from = new Date(), strict = false) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  for (let offset = 0; offset <= 1; offset += 1) {
    const candidate = clampedDate(start.getFullYear(), start.getMonth() + offset, day)
    if (strict ? candidate > start : candidate >= start) return candidate
  }
  return clampedDate(start.getFullYear(), start.getMonth() + 1, day)
}

// Última fecha mensual <= hoy (o < hoy con strict=true).
export function previousMonthlyDate(day, from = new Date(), strict = false) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const current = clampedDate(start.getFullYear(), start.getMonth(), day)
  if (strict ? current < start : current <= start) return current
  return clampedDate(start.getFullYear(), start.getMonth() - 1, day)
}

export function daysUntil(dateString, from = new Date()) {
  const target = parseLocalISO(dateString)
  if (!target) return null
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  return Math.round((target - today) / 86_400_000)
}
