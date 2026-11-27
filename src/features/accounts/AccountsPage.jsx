import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Input from '../../components/Input.jsx'
import MoneyText from '../../components/MoneyText.jsx'
import Select from '../../components/Select.jsx'
import Sheet from '../../components/Sheet.jsx'
import { SkeletonRows } from '../../components/Loader.jsx'
import { parseMoneyToCents } from '../../lib/money.js'
import { computeBalances } from './balances.js'
import { useAccountMutations, useAccounts } from './hooks.js'
import { useTransactions } from '../transactions/hooks.js'

const TIPO_LABELS = { efectivo: 'Efectivo', banco: 'Banco', billetera: 'Billetera' }
const TIPO_ICONS = { efectivo: 'wallet', banco: 'bank', billetera: 'card' }
const EMPTY_FORM = { nombre: '', tipo: 'efectivo', saldo_inicial: '0' }

export default function AccountsPage() {
  const accountsQuery = useAccounts()
  const transactionsQuery = useTransactions()
  const mutations = useAccountMutations()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const accounts = accountsQuery.data ?? []
  const transactions = transactionsQuery.data ?? []
  const balances = computeBalances(accounts, transactions)
  const total = [...balances.values()].reduce((sum, value) => sum + value, 0)

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM })
    setFormError('')
    setSheetOpen(true)
  }

  const openEdit = (account) => {
    setEditing(account.id)
    setSheetOpen(true)
    setForm({
      nombre: account.nombre,
      tipo: account.tipo,
      saldo_inicial: String(account.saldo_inicial / 100),
    })
    setFormError('')
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    const values = {
      nombre: form.nombre.trim(),
      tipo: form.tipo,
      saldo_inicial: parseMoneyToCents(form.saldo_inicial),
    }
    try {
      if (editing) await mutations.update.mutateAsync({ id: editing, values })
      else await mutations.create.mutateAsync(values)
      setEditing(null)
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
    setFormError('')
    try {
      await mutations.remove.mutateAsync(deleting.id)
      setDeleting(null)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const loading = accountsQuery.isLoading || transactionsQuery.isLoading
  const error = accountsQuery.error ?? transactionsQuery.error

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted">Total en tus cuentas</p>
          <p className="text-2xl font-semibold">
            <MoneyText cents={total} />
          </p>
        </div>
        <Button onClick={openCreate}>
          <Icon name="plus" size={17} />
          Nueva
        </Button>
      </div>

      {error && <Alert title="No pudimos cargar tus cuentas">{error.message}</Alert>}
      {formError && !sheetOpen && !deleting && <Alert title="Error">{formError}</Alert>}

      {loading ? (
        <SkeletonRows rows={3} />
      ) : accounts.length === 0 ? (
        <EmptyState
          icon="wallet"
          title="Sin cuentas todavía"
          description="Agrega efectivo, un banco o una billetera para empezar."
          action={<Button onClick={openCreate}>Crear cuenta</Button>}
        />
      ) : (
        <ul className="space-y-3">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="flex items-center gap-3 rounded-card border border-line bg-surface p-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <Icon name={TIPO_ICONS[account.tipo] ?? 'wallet'} size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{account.nombre}</p>
                <p className="text-xs text-muted">{TIPO_LABELS[account.tipo] ?? account.tipo}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">
                  <MoneyText cents={balances.get(account.id) ?? 0} />
                </p>
                <div className="mt-1 flex justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(account)}
                    aria-label={`Editar ${account.nombre}`}
                    className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <Icon name="pencil" size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(account)}
                    aria-label={`Eliminar ${account.nombre}`}
                    className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={sheetOpen} title={editing ? 'Editar cuenta' : 'Nueva cuenta'} onClose={() => setSheetOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Nombre"
            value={form.nombre}
            onChange={(event) => setForm({ ...form, nombre: event.target.value })}
            placeholder="Ej. Billetera, Banco Popular"
            required
          />
          <Select
            label="Tipo"
            value={form.tipo}
            onChange={(event) => setForm({ ...form, tipo: event.target.value })}
          >
            {Object.entries(TIPO_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input
            label="Saldo inicial (COP)"
            inputMode="numeric"
            value={form.saldo_inicial}
            onChange={(event) => setForm({ ...form, saldo_inicial: event.target.value })}
            placeholder="0"
          />
          {formError && <Alert title="No pudimos guardar">{formError}</Alert>}
          <Button type="submit" full disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`¿Eliminar ${deleting?.nombre ?? ''}?`}
        description="La cuenta se borrará. Sus movimientos quedarán sin cuenta asociada."
        confirmLabel="Eliminar cuenta"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
