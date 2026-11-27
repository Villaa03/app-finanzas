import EmptyState from '../../components/EmptyState.jsx'

export default function RecurringPage() {
  return (
    <div className="space-y-5">
      <div className="rounded-card border border-line bg-surface p-4 text-sm text-muted">
        <p className="font-medium text-fg">Pagos programados</p>
        <p className="mt-1">
          La próxima fecha de cobro se calcula desde la frecuencia y el día de cobro.
        </p>
      </div>
      <EmptyState
        icon="repeat"
        title="Sin pagos recurrentes"
        description="Suscripciones como Spotify o Netflix tendrán aquí su recordatorio."
      />
    </div>
  )
}
