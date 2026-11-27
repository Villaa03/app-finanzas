import EmptyState from '../../components/EmptyState.jsx'

export default function CardsPage() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 text-sm">
        {['Cupo total', 'Fecha de corte', 'Fecha de pago', 'Pago mínimo'].map((label) => (
          <div key={label} className="rounded-card border border-line bg-surface p-3 text-muted">
            {label}
          </div>
        ))}
      </div>
      <EmptyState
        icon="card"
        title="Aún no tienes tarjetas"
        description="Aquí verás el saldo del ciclo, las cuotas con interés y el pago mínimo."
      />
    </div>
  )
}
