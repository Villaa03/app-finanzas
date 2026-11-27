import Button from '../../components/Button.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import MoneyText from '../../components/MoneyText.jsx'

function StatTile({ label, icon }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center gap-2 text-muted">
        <Icon name={icon} size={16} />
        <span className="text-xs">{label}</span>
      </div>
      <p className="mt-2 text-lg font-semibold">
        <MoneyText cents={0} />
      </p>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section className="rounded-card border border-accent/25 bg-gradient-to-br from-surface-2 to-surface p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Saldo disponible</span>
          <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent">
            <Icon name="wallet" size={18} />
          </span>
        </div>
        <p className="mt-3 text-4xl font-semibold tracking-tight">
          <MoneyText cents={0} />
        </p>
        <p className="mt-2 text-xs text-muted">COP · sin decimales</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Ingresos del mes" icon="trending" />
        <StatTile label="Gastos del mes" icon="chart" />
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Próximos cobros</h2>
        <EmptyState
          icon="calendar"
          title="Todo al día"
          description="Cuando registres pagos recurrentes, su próxima fecha aparecerá aquí."
        />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Últimos movimientos</h2>
        <EmptyState
          icon="list"
          title="Aún no hay movimientos"
          description="Ingresos, gastos y transferencias aparecerán en esta lista."
          action={
            <Button variant="secondary" disabled>
              Registrar movimiento
            </Button>
          }
        />
      </section>
    </div>
  )
}
