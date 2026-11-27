import Button from '../../components/Button.jsx'
import EmptyState from '../../components/EmptyState.jsx'

export default function TransactionsPage() {
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Ingresos, gastos y transferencias, organizados por cuenta y categoría.
      </p>
      <EmptyState
        icon="list"
        title="Tu historial está vacío"
        description="El registro de movimientos y sus filtros se habilitan en la siguiente fase."
        action={
          <Button variant="secondary" disabled>
            Nuevo movimiento
          </Button>
        }
      />
    </div>
  )
}
