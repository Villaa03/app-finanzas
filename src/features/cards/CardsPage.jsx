import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Input from '../../components/Input.jsx'
import { SkeletonRows } from '../../components/Loader.jsx'
import MoneyText from '../../components/MoneyText.jsx'
import Select from '../../components/Select.jsx'
import Sheet from '../../components/Sheet.jsx'
import { formatShortDate, todayISO } from '../../lib/dates.js'
import { parseMoneyToCents } from '../../lib/money.js'
import { daysUntil } from '../../lib/schedule.js'
import { useTransactionMutations, useTransactions } from '../transactions/hooks.js'
import { cardSummary, planSummary } from './calculations.js'
import { useCardMutations, useCards, useInstallmentMutations, useInstallmentPlans } from './hooks.js'

const EMPTY_CARD = { nombre: '', cupo_total: '0', dia_corte: '5', dia_pago: '15', tasa_ea: '0' }
const EMPTY_PLAN = {
  card_id: '',
  descripcion: '',
  monto_total: '0',
  num_cuotas: '12',
  tasa_mensual: '0',
  fecha_compra: todayISO(),
}

function Metric({ label, cents }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-0.5 text-sm font-semibold">
        <MoneyText cents={cents} />
      </p>
    </div>
  )
}

export default function CardsPage() {
  const [tab, setTab] = useState('tarjetas')
  const cardsQuery = useCards()
  const plansQuery = useInstallmentPlans()
  const transactionsQuery = useTransactions()
  const cardMutations = useCardMutations()
  const planMutations = useInstallmentMutations()
  const checkout = useTransactionMutations()

  const cards = cardsQuery.data ?? []
  const plans = plansQuery.data ?? []
  const transactions = transactionsQuery.data ?? []

  const [sheet, setSheet] = useState(null) // 'card' | 'plan'
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_CARD)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const summaryByCard = (card) => cardSummary(card, transactions, plans)
  const cardName = (id) => cards.find((card) => card.id === id)?.nombre ?? 'Tarjeta'

  const openCardCreate = () => {
    setSheet('card')
    setEditing(null)
    setForm({ ...EMPTY_CARD })
    setFormError('')
    setNotice('')
  }

  const openCardEdit = (card) => {
    setSheet('card')
    setEditing(card.id)
    setForm({
      nombre: card.nombre,
      cupo_total: String(card.cupo_total / 100),
      dia_corte: String(card.dia_corte),
      dia_pago: String(card.dia_pago),
      tasa_ea: String(Number(card.tasa_ea) * 100),
    })
    setFormError('')
    setNotice('')
  }

  const openPlanCreate = () => {
    setSheet('plan')
    setEditing(null)
    setForm({ ...EMPTY_PLAN, card_id: cards[0]?.id ?? '' })
    setFormError('')
    setNotice('')
  }

  const openPlanEdit = (plan) => {
    setSheet('plan')
    setEditing(plan.id)
    setForm({
      card_id: plan.card_id,
      descripcion: plan.descripcion,
      monto_total: String(plan.monto_total / 100),
      num_cuotas: String(plan.num_cuotas),
      tasa_mensual: String(Number(plan.tasa_mensual) * 100),
      fecha_compra: plan.fecha_compra,
    })
    setFormError('')
    setNotice('')
  }

  const handleSaveCard = async (event) => {
    event.preventDefault()
    const cupo = parseMoneyToCents(form.cupo_total)
    const diaCorte = Number(form.dia_corte)
    const diaPago = Number(form.dia_pago)
    if (!form.nombre.trim()) return setFormError('Escribe un nombre.')
    if (cupo <= 0) return setFormError('El cupo debe ser mayor a cero.')
    if (diaCorte < 1 || diaCorte > 31 || diaPago < 1 || diaPago > 31) {
      return setFormError('Los días deben estar entre 1 y 31.')
    }

    setBusy(true)
    setFormError('')
    const values = {
      nombre: form.nombre.trim(),
      cupo_total: cupo,
      dia_corte: diaCorte,
      dia_pago: diaPago,
      tasa_ea: Math.max(0, Number(form.tasa_ea) || 0) / 100,
    }
    try {
      if (editing) await cardMutations.update.mutateAsync({ id: editing, values })
      else await cardMutations.create.mutateAsync(values)
      setSheet(null)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const handleSavePlan = async (event) => {
    event.preventDefault()
    const monto = parseMoneyToCents(form.monto_total)
    const cuotas = Number(form.num_cuotas)
    if (!form.card_id) return setFormError('Selecciona una tarjeta.')
    if (!form.descripcion.trim()) return setFormError('Escribe una descripción.')
    if (monto <= 0) return setFormError('El monto debe ser mayor a cero.')
    if (!Number.isInteger(cuotas) || cuotas < 1 || cuotas > 360) {
      return setFormError('Las cuotas deben estar entre 1 y 360.')
    }

    setBusy(true)
    setFormError('')
    const values = {
      card_id: form.card_id,
      descripcion: form.descripcion.trim(),
      monto_total: monto,
      num_cuotas: cuotas,
      tasa_mensual: Math.max(0, Number(form.tasa_mensual) || 0) / 100,
      fecha_compra: form.fecha_compra,
    }
    try {
      if (editing) await planMutations.update.mutateAsync({ id: editing, values })
      else await planMutations.create.mutateAsync(values)
      setSheet(null)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const handlePayInstallment = async (plan) => {
    const { cuota, pagadas, pendientes } = planSummary(plan, transactions)
    if (pendientes <= 0) return
    setBusy(true)
    setNotice('')
    try {
      await checkout.create.mutateAsync({
        tipo: 'gasto',
        monto: cuota,
        fecha: todayISO(),
        account_id: null,
        card_id: plan.card_id,
        cuenta_destino_id: null,
        category_id: null,
        nota: `Cuota ${pagadas + 1}/${plan.num_cuotas}: ${plan.descripcion}`,
        recurring_id: null,
        installment_plan_id: plan.id,
      })
      setNotice(`Cuota de ${plan.descripcion} registrada.`)
    } catch (error) {
      setNotice(error.message)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      if (deleting.kind === 'card') await cardMutations.remove.mutateAsync(deleting.id)
      else await planMutations.remove.mutateAsync(deleting.id)
      setDeleting(null)
    } catch (error) {
      setNotice(error.message)
    } finally {
      setBusy(false)
    }
  }

  const loading = cardsQuery.isLoading || plansQuery.isLoading || transactionsQuery.isLoading
  const error = cardsQuery.error ?? plansQuery.error ?? transactionsQuery.error

  return (
    <div className="space-y-5">
      <div className="flex gap-2 rounded-xl bg-surface-2 p-1">
        {[
          ['tarjetas', 'Tarjetas'],
          ['cuotas', 'Cuotas'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
              tab === value ? 'bg-bg text-fg' : 'text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <Alert title="No pudimos cargar los datos">{error.message}</Alert>}
      {notice && !sheet && <Alert tone="info">{notice}</Alert>}

      {loading ? (
        <SkeletonRows rows={3} />
      ) : tab === 'tarjetas' ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted">Cupo, corte y pago de tus tarjetas.</p>
            <Button onClick={openCardCreate}>
              <Icon name="plus" size={17} />
              Nueva
            </Button>
          </div>
          {cards.length === 0 ? (
            <EmptyState
              icon="card"
              title="Aún no tienes tarjetas"
              description="Registra una para ver saldo del ciclo y pago mínimo."
              action={<Button onClick={openCardCreate}>Agregar tarjeta</Button>}
            />
          ) : (
            <ul className="space-y-3">
              {cards.map((card) => {
                const summary = summaryByCard(card)
                const usedPercent = Math.min(
                  100,
                  Math.max(0, Math.round((summary.saldo / card.cupo_total) * 100)),
                )
                return (
                  <li key={card.id} className="rounded-card border border-line bg-surface p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                        <Icon name="card" size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{card.nombre}</p>
                        <p className="text-xs text-muted">
                          Corte {card.dia_corte} · Pago {card.dia_pago} · EA{' '}
                          {(Number(card.tasa_ea) * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => openCardEdit(card)}
                          aria-label="Editar tarjeta"
                          className="rounded-lg p-2 text-muted hover:text-fg"
                        >
                          <Icon name="pencil" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting({ kind: 'card', id: card.id, name: card.nombre })}
                          aria-label="Eliminar tarjeta"
                          className="rounded-lg p-2 text-muted hover:text-danger"
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${usedPercent}%` }} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <Metric label="Saldo del ciclo" cents={summary.saldo} />
                      <Metric label="Pago mínimo" cents={summary.pagoMinimo} />
                      <Metric label="Cupo disponible" cents={summary.cupoDisponible} />
                      <Metric label="Cuotas pendientes" cents={summary.cuotasPendientes} />
                    </div>

                    <div className="mt-4 flex gap-4 border-t border-line pt-3 text-xs text-muted">
                      <span>
                        Corte: {formatShortDate(summary.proximoCorte)} ·{' '}
                        {daysUntil(summary.proximoCorte)} d
                      </span>
                      <span>
                        Pago: {formatShortDate(summary.proximoPago)} · {daysUntil(summary.proximoPago)} d
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted">Compras a cuotas con interés.</p>
            <Button onClick={openPlanCreate} disabled={cards.length === 0}>
              <Icon name="plus" size={17} />
              Nueva
            </Button>
          </div>
          {cards.length === 0 && (
            <Alert tone="info" title="Primero crea una tarjeta">
              Las cuotas se asocian a una tarjeta de crédito.
            </Alert>
          )}
          {plans.length === 0 ? (
            <EmptyState
              icon="repeat"
              title="Sin compras a cuotas"
              description="Registra una compra para ver la cuota mensual y las cuotas pendientes."
              action={<Button onClick={openPlanCreate}>Agregar cuota</Button>}
            />
          ) : (
            <ul className="space-y-3">
              {plans.map((plan) => {
                const summary = planSummary(plan, transactions)
                return (
                  <li key={plan.id} className="rounded-card border border-line bg-surface p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">
                        <Icon name="repeat" size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{plan.descripcion}</p>
                        <p className="text-xs text-muted">
                          {cardName(plan.card_id)} · {formatShortDate(plan.fecha_compra)}
                        </p>
                      </div>
                      <p className="shrink-0 font-semibold">
                        <MoneyText cents={summary.cuota} />
                        <span className="block text-center text-[10px] font-normal text-muted">/ mes</span>
                      </p>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
                      <div>
                        <p className="text-muted">Pagadas</p>
                        <p className="font-medium">
                          {summary.pagadas}/{plan.num_cuotas}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted">Interés</p>
                        <p className="font-medium">{(Number(plan.tasa_mensual) * 100).toFixed(2)}% m</p>
                      </div>
                      <div>
                        <p className="text-muted">Saldo</p>
                        <p className="font-medium">
                          <MoneyText cents={summary.saldo} />
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button
                        variant="secondary"
                        className="flex-1"
                        onClick={() => handlePayInstallment(plan)}
                        disabled={busy || summary.pendientes === 0}
                      >
                        {summary.pendientes === 0 ? 'Pagado' : 'Pagar cuota'}
                      </Button>
                      <button
                        type="button"
                        onClick={() => openPlanEdit(plan)}
                        aria-label="Editar cuota"
                        className="rounded-xl border border-line p-3 text-muted hover:text-fg"
                      >
                        <Icon name="pencil" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting({ kind: 'plan', id: plan.id, name: plan.descripcion })}
                        aria-label="Eliminar cuota"
                        className="rounded-xl border border-line p-3 text-muted hover:text-danger"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <Sheet
        open={sheet === 'card'}
        title={editing ? 'Editar tarjeta' : 'Nueva tarjeta'}
        onClose={() => setSheet(null)}
      >
        <form onSubmit={handleSaveCard} className="space-y-4">
          <Input
            label="Nombre"
            value={form.nombre}
            onChange={(event) => setForm({ ...form, nombre: event.target.value })}
            placeholder="Ej. Tarjeta de crédito"
            required
          />
          <Input
            label="Cupo total (COP)"
            inputMode="numeric"
            value={form.cupo_total}
            onChange={(event) => setForm({ ...form, cupo_total: event.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Día de corte"
              type="number"
              min="1"
              max="31"
              value={form.dia_corte}
              onChange={(event) => setForm({ ...form, dia_corte: event.target.value })}
              required
            />
            <Input
              label="Día de pago"
              type="number"
              min="1"
              max="31"
              value={form.dia_pago}
              onChange={(event) => setForm({ ...form, dia_pago: event.target.value })}
              required
            />
          </div>
          <Input
            label="Tasa EA (%)"
            inputMode="decimal"
            value={form.tasa_ea}
            onChange={(event) => setForm({ ...form, tasa_ea: event.target.value })}
            placeholder="Ej. 24"
          />
          {formError && <Alert title="Revisa el formulario">{formError}</Alert>}
          <Button type="submit" full disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar tarjeta'}
          </Button>
        </form>
      </Sheet>

      <Sheet
        open={sheet === 'plan'}
        title={editing ? 'Editar compra a cuotas' : 'Nueva compra a cuotas'}
        onClose={() => setSheet(null)}
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <Select
            label="Tarjeta"
            value={form.card_id}
            onChange={(event) => setForm({ ...form, card_id: event.target.value })}
            required
          >
            <option value="">Selecciona una tarjeta</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.nombre}
              </option>
            ))}
          </Select>
          <Input
            label="Descripción"
            value={form.descripcion}
            onChange={(event) => setForm({ ...form, descripcion: event.target.value })}
            placeholder="Ej. Laptop"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Monto total (COP)"
              inputMode="numeric"
              value={form.monto_total}
              onChange={(event) => setForm({ ...form, monto_total: event.target.value })}
              required
            />
            <Input
              label="Número de cuotas"
              type="number"
              min="1"
              max="360"
              value={form.num_cuotas}
              onChange={(event) => setForm({ ...form, num_cuotas: event.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Tasa mensual (%)"
              inputMode="decimal"
              value={form.tasa_mensual}
              onChange={(event) => setForm({ ...form, tasa_mensual: event.target.value })}
              placeholder="Ej. 2"
            />
            <Input
              label="Fecha de compra"
              type="date"
              value={form.fecha_compra}
              onChange={(event) => setForm({ ...form, fecha_compra: event.target.value })}
              required
            />
          </div>
          {formError && <Alert title="Revisa el formulario">{formError}</Alert>}
          <Button type="submit" full disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar compra'}
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`¿Eliminar ${deleting?.name ?? ''}?`}
        description="La eliminación no se puede deshacer. Los movimientos ya registrados no se tocan."
        confirmLabel="Eliminar"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
