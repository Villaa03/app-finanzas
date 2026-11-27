import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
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
import { useAccounts } from '../accounts/hooks.js'
import { useCards } from '../cards/hooks.js'
import { useCategories, useTransactionMutations, useTransactions } from './hooks.js'

const TIPOS = [
  { value: 'gasto', label: 'Gasto', icon: 'arrowDown' },
  { value: 'ingreso', label: 'Ingreso', icon: 'arrowUp' },
  { value: 'transferencia', label: 'Transferencia', icon: 'swap' },
]
const FILTROS = [
  { value: 'todos', label: 'Todos' },
  { value: 'ingreso', label: 'Ingresos' },
  { value: 'gasto', label: 'Gastos' },
  { value: 'transferencia', label: 'Transferencias' },
]
const EMPTY_FORM = {
  tipo: 'gasto',
  monto: '',
  fecha: todayISO(),
  account_id: '',
  card_id: '',
  metodo: 'cuenta',
  cuenta_destino_id: '',
  category_id: '',
  nota: '',
}

export default function TransactionsPage() {
  const transactionsQuery = useTransactions()
  const accountsQuery = useAccounts()
  const cardsQuery = useCards()
  const categoriesQuery = useCategories()
  const mutations = useTransactionMutations()
  const [filter, setFilter] = useState('todos')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const transactions = transactionsQuery.data ?? []
  const accounts = accountsQuery.data ?? []
  const cards = cardsQuery.data ?? []
  const categories = categoriesQuery.data ?? []
  const isTransfer = form.tipo === 'transferencia'
  const usesCard = form.tipo === 'gasto' && form.metodo === 'tarjeta'
  const availableCategories = categories.filter((category) => category.tipo === form.tipo)

  const groups = useMemo(() => {
    const byDate = new Map()
    for (const transaction of transactions) {
      if (filter !== 'todos' && transaction.tipo !== filter) continue
      if (!byDate.has(transaction.fecha)) byDate.set(transaction.fecha, [])
      byDate.get(transaction.fecha).push(transaction)
    }
    return [...byDate.entries()].map(([fecha, items]) => ({
      fecha,
      items,
      total: items.reduce((sum, item) => sum + (item.tipo === 'ingreso' ? item.monto : -item.monto), 0),
    }))
  }, [transactions, filter])

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, account_id: accounts[0]?.id ?? '', card_id: cards[0]?.id ?? '' })
    setFormError('')
    setSheetOpen(true)
  }

  const openEdit = (transaction) => {
    setEditing(transaction.id)
    setForm({
      tipo: transaction.tipo,
      monto: String(transaction.monto / 100),
      fecha: transaction.fecha,
      account_id: transaction.account_id ?? '',
      card_id: transaction.card_id ?? '',
      metodo: transaction.card_id ? 'tarjeta' : 'cuenta',
      cuenta_destino_id: transaction.cuenta_destino_id ?? '',
      category_id: transaction.category_id ?? '',
      nota: transaction.nota ?? '',
    })
    setFormError('')
    setSheetOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const monto = parseMoneyToCents(form.monto)
    if (usesCard && !form.card_id) return setFormError('Selecciona una tarjeta.')
    if (!usesCard && !form.account_id) return setFormError('Selecciona una cuenta de origen.')
    if (monto <= 0) return setFormError('Ingresa un monto mayor a cero.')
    if (isTransfer && !form.cuenta_destino_id) return setFormError('Selecciona la cuenta destino.')
    if (isTransfer && form.cuenta_destino_id === form.account_id) {
      return setFormError('La cuenta destino debe ser distinta.')
    }

    setBusy(true)
    setFormError('')
    const values = {
      tipo: form.tipo,
      monto,
      fecha: form.fecha,
      account_id: usesCard ? null : form.account_id,
      card_id: usesCard ? form.card_id : null,
      cuenta_destino_id: isTransfer ? form.cuenta_destino_id : null,
      category_id: isTransfer ? null : form.category_id || null,
      nota: form.nota.trim() || null,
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

  const handleDelete = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await mutations.remove.mutateAsync(deleting.id)
      setDeleting(null)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const loading =
    transactionsQuery.isLoading ||
    accountsQuery.isLoading ||
    cardsQuery.isLoading ||
    categoriesQuery.isLoading
  const error =
    transactionsQuery.error ?? accountsQuery.error ?? cardsQuery.error ?? categoriesQuery.error

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Tu historial, día por día.</p>
        <Button onClick={openCreate} disabled={accounts.length === 0 && cards.length === 0}>
          <Icon name="plus" size={17} />
          Nuevo
        </Button>
      </div>

      {accounts.length === 0 && cards.length === 0 && !loading && (
        <Alert tone="info" title="Primero crea una cuenta o tarjeta">
          Los movimientos necesitan un medio de pago asociado.{' '}
          <Link className="underline" to="/cuentas">
            Ir a Cuentas
          </Link>
        </Alert>
      )}
      {error && <Alert title="No pudimos cargar los datos">{error.message}</Alert>}
      {formError && !sheetOpen && !deleting && <Alert title="Error">{formError}</Alert>}

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar movimientos">
        {FILTROS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
              filter === value ? 'bg-accent text-on-accent' : 'bg-surface-2 text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonRows rows={4} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon="list"
          title={filter === 'todos' ? 'Aún no hay movimientos' : 'Sin resultados'}
          description="Registra tu primer ingreso o gasto para verlo aquí."
          action={<Button onClick={openCreate}>Nuevo movimiento</Button>}
        />
      ) : (
        groups.map((group) => (
          <section key={group.fecha}>
            <div className="mb-2 flex items-center justify-between px-1 text-xs text-muted">
              <span className="font-medium">{formatShortDate(group.fecha)}</span>
              <MoneyText cents={group.total} signed />
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {group.items.map((transaction) => {
                const color = transaction.categoria?.color ?? '#8b9cad'
                const icon = transaction.categoria?.icono ?? (transaction.tipo === 'transferencia' ? 'swap' : 'circle')
                return (
                  <li key={transaction.id} className="flex items-center gap-3 px-3 py-3">
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2"
                      style={{ color }}
                    >
                      <Icon name={icon} size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {transaction.nota || transaction.categoria?.nombre || TIPOS.find((type) => type.value === transaction.tipo)?.label}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {transaction.categoria?.nombre ??
                          TIPOS.find((type) => type.value === transaction.tipo)?.label}
                        {transaction.tipo === 'transferencia' ? ' entre cuentas' : ''}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">
                      <MoneyText
                        cents={transaction.tipo === 'gasto' ? -transaction.monto : transaction.monto}
                        signed={transaction.tipo !== 'transferencia'}
                      />
                    </p>
                    <div className="flex shrink-0 flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => openEdit(transaction)}
                        aria-label="Editar movimiento"
                        className="rounded p-1 text-muted hover:text-fg"
                      >
                        <Icon name="pencil" size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(transaction)}
                        aria-label="Eliminar movimiento"
                        className="rounded p-1 text-muted hover:text-danger"
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}

      <Sheet open={sheetOpen} title={editing ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={() => setSheetOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex gap-2 rounded-xl bg-surface-2 p-1">
            {TIPOS.map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                onClick={() =>
                  setForm({ ...form, tipo: value, category_id: '', cuenta_destino_id: '' })
                }
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-2 text-xs font-medium transition-colors ${
                  form.tipo === value ? 'bg-bg text-fg' : 'text-muted'
                }`}
              >
                <Icon name={icon} size={14} />
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Monto (COP)"
              inputMode="numeric"
              value={form.monto}
              onChange={(event) => setForm({ ...form, monto: event.target.value })}
              placeholder="0"
              required
            />
            <Input
              label="Fecha"
              type="date"
              value={form.fecha}
              onChange={(event) => setForm({ ...form, fecha: event.target.value })}
              required
            />
          </div>

          {form.tipo === 'gasto' && (
            <div className="flex gap-2 rounded-xl bg-surface-2 p-1">
              {[
                ['cuenta', 'Cuenta'],
                ['tarjeta', 'Tarjeta'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm({ ...form, metodo: value })}
                  className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${
                    form.metodo === value ? 'bg-bg text-fg' : 'text-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {usesCard ? (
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
          ) : (
            <Select
              label={isTransfer ? 'Cuenta de origen' : 'Cuenta'}
              value={form.account_id}
              onChange={(event) => setForm({ ...form, account_id: event.target.value })}
              required
            >
              <option value="">Selecciona una cuenta</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.nombre}
                </option>
              ))}
            </Select>
          )}

          {isTransfer && (
            <Select
              label="Cuenta destino"
              value={form.cuenta_destino_id}
              onChange={(event) => setForm({ ...form, cuenta_destino_id: event.target.value })}
              required
            >
              <option value="">Selecciona una cuenta</option>
              {accounts
                .filter((account) => account.id !== form.account_id)
                .map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.nombre}
                  </option>
                ))}
            </Select>
          )}

          {!isTransfer && (
            <Select
              label="Categoría (opcional)"
              value={form.category_id}
              onChange={(event) => setForm({ ...form, category_id: event.target.value })}
            >
              <option value="">Sin categoría</option>
              {availableCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nombre}
                </option>
              ))}
            </Select>
          )}

          <Input
            label="Nota (opcional)"
            value={form.nota}
            onChange={(event) => setForm({ ...form, nota: event.target.value })}
            placeholder="Ej. Almuerzo, Spotify…"
          />

          {formError && <Alert title="Revisa el formulario">{formError}</Alert>}
          <Button type="submit" full disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar movimiento'}
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="¿Eliminar este movimiento?"
        description="Se quitará de tu historial y de los saldos. No se puede deshacer."
        confirmLabel="Eliminar"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
