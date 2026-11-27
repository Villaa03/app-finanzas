import { useMemo, useState } from 'react'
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
import { daysUntil as daysUntilDate } from '../../lib/schedule.js'
import { parseMoneyToCents } from '../../lib/money.js'
import { useAccounts } from '../accounts/hooks.js'
import { useCards } from '../cards/hooks.js'
import { useCategories, useTransactionMutations, useTransactions } from '../transactions/hooks.js'
import { useRecurring, useRecurringMutations } from './hooks.js'
import { dayLabel, FREQUENCIES, frequencyLabel, nextChargeDate } from './schedule.js'

const EMPTY_FORM = {
  nombre: '',
  monto: '',
  frecuencia: 'mensual',
  dia_cobro: '5',
  category_id: '',
  account_id: '',
  card_id: '',
  activo: true,
}

export default function RecurringPage() {
  const recurringQuery = useRecurring()
  const transactionsQuery = useTransactions()
  const accountsQuery = useAccounts()
  const cardsQuery = useCards()
  const categoriesQuery = useCategories()
  const mutations = useRecurringMutations()
  const checkout = useTransactionMutations()

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const recurring = recurringQuery.data ?? []
  const transactions = transactionsQuery.data ?? []
  const accounts = accountsQuery.data ?? []
  const cards = cardsQuery.data ?? []
  const categories = categoriesQuery.data ?? []

  const lastPaidByRecurring = useMemo(() => {
    const map = new Map()
    for (const transaction of transactions) {
      if (!transaction.recurring_id) continue
      const previous = map.get(transaction.recurring_id)
      if (!previous || transaction.fecha > previous) map.set(transaction.recurring_id, transaction.fecha)
    }
    return map
  }, [transactions])

  const upcoming = useMemo(
    () =>
      recurring
        .map((item) => ({
          ...item,
          nextDate: nextChargeDate(item, new Date(), lastPaidByRecurring.get(item.id) ?? null),
        }))
        .sort((a, b) => a.nextDate.localeCompare(b.nextDate)),
    [recurring, lastPaidByRecurring],
  )

  const maxDay =
    FREQUENCIES.find((item) => item.value === form.frecuencia)?.maxDay ?? 31
  const dayOptions = Array.from({ length: maxDay }, (_, index) => index + 1)
  const accountName = (id) => accounts.find((account) => account.id === id)?.nombre
  const cardName = (id) => cards.find((card) => card.id === id)?.nombre

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, account_id: accounts[0]?.id ?? '' })
    setFormError('')
    setNotice('')
    setSheetOpen(true)
  }

  const openEdit = (item) => {
    setEditing(item.id)
    setForm({
      nombre: item.nombre,
      monto: String(item.monto / 100),
      frecuencia: item.frecuencia,
      dia_cobro: String(item.dia_cobro),
      category_id: item.category_id ?? '',
      account_id: item.account_id ?? '',
      card_id: item.card_id ?? '',
      activo: item.activo,
    })
    setFormError('')
    setNotice('')
    setSheetOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const monto = parseMoneyToCents(form.monto)
    if (!form.nombre.trim()) return setFormError('Escribe un nombre.')
    if (monto <= 0) return setFormError('Ingresa un monto mayor a cero.')
    if (!form.account_id && !form.card_id) {
      return setFormError('Elige una cuenta o una tarjeta para el cobro.')
    }
    if (form.account_id && form.card_id) {
      return setFormError('Elige solo una cuenta o una tarjeta.')
    }

    setBusy(true)
    setFormError('')
    const values = {
      nombre: form.nombre.trim(),
      monto,
      frecuencia: form.frecuencia,
      dia_cobro: Number(form.dia_cobro),
      category_id: form.category_id || null,
      account_id: form.account_id || null,
      card_id: form.card_id || null,
      activo: form.activo,
    }
    try {
      if (editing) await mutations.update.mutateAsync({ id: editing, values })
      else await mutations.create.mutateAsync(values)
      setSheetOpen(false)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const handleToggle = async (item) => {
    try {
      await mutations.update.mutateAsync({ id: item.id, values: { activo: !item.activo } })
    } catch (error) {
      setNotice(error.message)
    }
  }

  const handlePay = async (item) => {
    setBusy(true)
    setNotice('')
    try {
      await checkout.create.mutateAsync({
        tipo: 'gasto',
        monto: item.monto,
        fecha: todayISO(),
        account_id: item.account_id || null,
        card_id: item.card_id || null,
        cuenta_destino_id: null,
        category_id: item.category_id || null,
        nota: `Pago recurrente: ${item.nombre}`,
        recurring_id: item.id,
        installment_plan_id: null,
      })
      setNotice(`Pago de ${item.nombre} registrado.`)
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
      await mutations.remove.mutateAsync(deleting.id)
      setDeleting(null)
    } catch (error) {
      setNotice(error.message)
    } finally {
      setBusy(false)
    }
  }

  const loading =
    recurringQuery.isLoading ||
    transactionsQuery.isLoading ||
    accountsQuery.isLoading ||
    cardsQuery.isLoading ||
    categoriesQuery.isLoading
  const error =
    recurringQuery.error ?? transactionsQuery.error ?? accountsQuery.error ?? cardsQuery.error

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Suscripciones y cobros programados.</p>
        <Button onClick={openCreate}>
          <Icon name="plus" size={17} />
          Nuevo
        </Button>
      </div>

      {error && <Alert title="No pudimos cargar los pagos">{error.message}</Alert>}
      {notice && !sheetOpen && <Alert tone="info">{notice}</Alert>}

      {loading ? (
        <SkeletonRows rows={3} />
      ) : upcoming.length === 0 ? (
        <EmptyState
          icon="repeat"
          title="Sin pagos recurrentes"
          description="Suscripciones como Spotify o Netflix tendrán aquí su próxima fecha de cobro."
          action={<Button onClick={openCreate}>Agregar pago</Button>}
        />
      ) : (
        <ul className="space-y-3">
          {upcoming.map((item) => {
            const remaining = daysUntilDate(item.nextDate)
            return (
              <li key={item.id} className="rounded-card border border-line bg-surface p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                    <Icon name="repeat" size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{item.nombre}</p>
                    <p className="text-xs text-muted">
                      {frequencyLabel(item.frecuencia)} · {dayLabel(item.dia_cobro, item.frecuencia)}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {accountName(item.account_id) ?? cardName(item.card_id) ?? 'Sin medio'}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold">
                    <MoneyText cents={item.monto} />
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <div className="text-xs">
                    <p className="text-muted">Próximo cobro</p>
                    <p className="font-medium text-fg">
                      {formatShortDate(item.nextDate)} ·{' '}
                      {remaining === 0 ? 'hoy' : `en ${remaining} día${remaining === 1 ? '' : 's'}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      aria-label={item.activo ? 'Pausar pago' : 'Activar pago'}
                      title={item.activo ? 'Pausar' : 'Activar'}
                      className={`rounded-lg p-2 ${item.activo ? 'text-accent' : 'text-muted'}`}
                    >
                      <Icon name={item.activo ? 'check' : 'x'} size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePay(item)}
                      disabled={busy}
                      aria-label={`Registrar pago de ${item.nombre}`}
                      title="Registrar pago"
                      className="rounded-lg bg-accent-soft p-2 text-accent disabled:opacity-50"
                    >
                      <Icon name="plus" size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label="Editar pago recurrente"
                      className="rounded-lg p-2 text-muted hover:text-fg"
                    >
                      <Icon name="pencil" size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(item)}
                      aria-label="Eliminar pago recurrente"
                      className="rounded-lg p-2 text-muted hover:text-danger"
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Sheet open={sheetOpen} title={editing ? 'Editar pago recurrente' : 'Nuevo pago recurrente'} onClose={() => setSheetOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Nombre"
            value={form.nombre}
            onChange={(event) => setForm({ ...form, nombre: event.target.value })}
            placeholder="Ej. Spotify"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Monto (COP)"
              inputMode="numeric"
              value={form.monto}
              onChange={(event) => setForm({ ...form, monto: event.target.value })}
              placeholder="0"
              required
            />
            <Select
              label="Frecuencia"
              value={form.frecuencia}
              onChange={(event) =>
                setForm({ ...form, frecuencia: event.target.value, dia_cobro: '1' })
              }
            >
              {FREQUENCIES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <Select
            label={
              form.frecuencia === 'semanal'
                ? 'Día de la semana'
                : form.frecuencia === 'quincenal'
                  ? 'Primer día del mes (1-15)'
                  : 'Día de cobro'
            }
            value={form.dia_cobro}
            onChange={(event) => setForm({ ...form, dia_cobro: event.target.value })}
          >
            {dayOptions.map((day) => (
              <option key={day} value={day}>
                {form.frecuencia === 'semanal' ? dayLabel(day, 'semanal') : day}
              </option>
            ))}
          </Select>
          <Select
            label="Cuenta de cargo (opcional)"
            value={form.account_id}
            onChange={(event) => setForm({ ...form, account_id: event.target.value, card_id: '' })}
          >
            <option value="">Ninguna</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.nombre}
              </option>
            ))}
          </Select>
          <Select
            label="Tarjeta de cargo (opcional)"
            value={form.card_id}
            onChange={(event) => setForm({ ...form, card_id: event.target.value, account_id: '' })}
          >
            <option value="">Ninguna</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.nombre}
              </option>
            ))}
          </Select>
          <Select
            label="Categoría (opcional)"
            value={form.category_id}
            onChange={(event) => setForm({ ...form, category_id: event.target.value })}
          >
            <option value="">Sin categoría</option>
            {categories
              .filter((category) => category.tipo === 'gasto')
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nombre}
                </option>
              ))}
          </Select>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              className="size-4 accent-accent"
              checked={form.activo}
              onChange={(event) => setForm({ ...form, activo: event.target.checked })}
            />
            Cobro activo
          </label>
          {formError && <Alert title="Revisa el formulario">{formError}</Alert>}
          <Button type="submit" full disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`¿Eliminar ${deleting?.nombre ?? ''}?`}
        description="El pago recurrente se borrará. Los movimientos ya registrados no se tocan."
        confirmLabel="Eliminar"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
