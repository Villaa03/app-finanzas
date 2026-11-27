import {
  addDays,
  addMonths,
  clampedDate,
  nextMonthlyDate,
  parseLocalISO,
  toLocalISO,
} from '../../lib/schedule.js'

export const FREQUENCIES = [
  { value: 'diaria', label: 'Diaria', maxDay: 31 },
  { value: 'semanal', label: 'Semanal', maxDay: 7 },
  { value: 'quincenal', label: 'Quincenal', maxDay: 15 },
  { value: 'mensual', label: 'Mensual', maxDay: 31 },
  { value: 'anual', label: 'Anual', maxDay: 31 },
]

export const WEEKDAY_LABELS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

export function frequencyLabel(value) {
  return FREQUENCIES.find((item) => item.value === value)?.label ?? value ?? '—'
}

export function dayLabel(value, frequency) {
  if (frequency === 'semanal') {
    const index = ((Number(value) - 1) % 7 + 7) % 7
    return WEEKDAY_LABELS[index]
  }
  return `día ${value}`
}

function firstWeekdayOnOrAfter(start, weekday) {
  const jsTarget = weekday % 7 // 1=lun … 6=sáb, 0=dom
  const diff = (jsTarget - start.getDay() + 7) % 7
  return addDays(start, diff)
}

// Próxima fecha de cobro derivada de la frecuencia, el día y el último pago.
// `dia_cobro`: día del mes (mensual/anual/diaria), día de semana 1-7 (semanal)
// o día 1-15 + 15 (quincenal). En anual se usa el mes de creación.
export function nextChargeDate(recurring, from = new Date(), lastPaidDate = null) {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const lastPaid = parseLocalISO(lastPaidDate)
  const start = lastPaid ? addDays(lastPaid, 1) : today
  const day = Number(recurring.dia_cobro) || 1

  switch (recurring.frecuencia) {
    case 'diaria':
      return toLocalISO(start)
    case 'semanal': {
      const weekday = ((day - 1) % 7 + 7) % 7 + 1
      return toLocalISO(firstWeekdayOnOrAfter(start, weekday))
    }
    case 'quincenal': {
      for (let offset = 0; offset <= 1; offset += 1) {
        const base = addMonths(start, offset)
        const candidates = [
          clampedDate(base.getFullYear(), base.getMonth(), day),
          clampedDate(base.getFullYear(), base.getMonth(), day + 15),
        ]
        const found = candidates.find((candidate) => candidate >= start)
        if (found) return toLocalISO(found)
      }
      return toLocalISO(addMonths(start, 1))
    }
    case 'anual': {
      const anchor = parseLocalISO(recurring.created_at) ?? new Date(today.getFullYear(), 0, 1)
      for (let offset = 0; offset <= 1; offset += 1) {
        const year = start.getFullYear() + offset
        const candidate = clampedDate(year, anchor.getMonth(), day)
        if (candidate >= start) return toLocalISO(candidate)
      }
      return toLocalISO(clampedDate(start.getFullYear() + 1, anchor.getMonth(), day))
    }
    case 'mensual':
    default:
      return toLocalISO(nextMonthlyDate(day, start))
  }
}
