import { formatMoney } from '../lib/money.js'

export default function MoneyText({ cents = 0, signed = false, className = '' }) {
  const isNegative = cents < 0
  const prefix = signed && !isNegative ? '+' : ''
  return (
    <span
      className={`tabular-nums ${isNegative ? 'text-danger' : signed ? 'text-accent' : ''} ${className}`}
    >
      {prefix}
      {formatMoney(cents)}
    </span>
  )
}
