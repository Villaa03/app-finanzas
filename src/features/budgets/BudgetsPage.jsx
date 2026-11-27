import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Input from '../../components/Input.jsx'
import { SkeletonRows } from '../../components/Loader.jsx'
import MoneyText from '../../components/MoneyText.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'
import Select from '../../components/Select.jsx'
import Sheet from '../../components/Sheet.jsx'
import {
  currentMonthKey,
  formatMonthLabel,
  monthKeyToDate,
  shiftMonthKey,
} from '../../lib/dates.js'
import { parseMoneyToCents } from '../../lib/money.js'
import { useCategories, useTransactions } from '../transactions/hooks.js'
import { summarizeBudgets } from './calculations.js'
import { useBudgetMutations, useBudgets } from './hooks.js'

const MONTHS = [-1, 0, 1, 2, 3].map((offset) => shiftMonthKey(currentMonthKey(), offset))

export default function BudgetsPage() {
  const [monthKey, setMonthKey] = useState(currentMonthKey())
  const budgetsQuery = useBudgets(monthKey)
  const transactionsQuery = useTransactions()
  const categoriesQuery = useCategories()
  const mutations = useBudgetMutations()

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ category_id: '', monto: '' })
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const budgets = budgetsQuery.data ?? []
  const transactions = transactionsQuery.data ?? []
  const categories = categoriesQuery.data ?? []
  const gastos = categories.filter((category) => category.tipo === 'gasto')
  const usedCategoryIds = new Set(budgets.map((budget) => budget.category_id))
  const availableCategories = gastos.filter(
    (category) => !usedCategoryIds.has(category.id) || category.id === editing?.category_id,
  )
  const summary = summarizeBudgets(budgets, transactions, categories, monthKey)
  const exceeded = summary.alertas.filter((item) => item.estado === 'excedido')

  const openCreate = () => {
    setEditing(null)
    setForm({ category_id: availableCategories[0]?.id ?? '', monto: '' })
    setFormError('')
    setSheetOpen(true)
  }

  const openEdit = (item) => {
    setEditing(item)
    setForm({ category_id: item.category_id, monto: String(item.monto_limite / 100) })
    setFormError('')
    setSheetOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const monto_limite = parseMoneyToCents(form.monto)
    if (!form.category_id) return setFormError('Elige una categoría de gasto.')
    if (monto_limite <= 0) return setFormError('Ingresa un límite mayor a cero.')

    setBusy(true)
    setFormError('')
    const values = { category_id: form.category_id, monto_limite, mes: monthKeyToDate(monthKey) }
    try {
      if (editing) await mutations.update.mutateAsync({ id: editing.id, values })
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

  const loading = budgetsQuery.isLoading || transactionsQuery.isLoading || categoriesQuery.isLoading
  const error = budgetsQuery.error ?? transactionsQuery.error ?? categoriesQuery.error

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Límites por categoría y mes.</p>
        <Button onClick={openCreate} disabled={availableCategories.length === 0}>
          <Icon name="plus" size={17} />
          Nuevo
        </Button>
      </div>

      <Select value={monthKey} onChange={(event) => setMonthKey(event.target.value)} aria-label="Mes del presupuesto">
        {MONTHS.map((key) => (
          <option key={key} value={key}>
            {formatMonthLabel(key)}
          </option>
        ))}
      </Select>

      {error && <Alert title="No pudimos cargar los presupuestos">{error.message}</Alert>}
      {formError && !sheetOpen && <Alert title="No pudimos guardar">{formError}</Alert>}

      {summary.alertas.length > 0 && (
        <Alert
          tone={exceeded.length > 0 ? 'error' : 'info'}
          title={exceeded.length > 0 ? 'Límite superado' : 'Cerca del límite'}
        >
          {summary.alertas
            .map((item) => `${item.category?.nombre ?? 'Categoría'} ${item.porcentaje}%`)
            .join(' · ')}
          . Revisa tus gastos de {formatMonthLabel(monthKey)}.
        </Alert>
      )}

      {loading ? (
        <SkeletonRows rows={3} />
      ) : (
        <>
          {budgets.length > 0 && (
            <section className="rounded-card border border-line bg-surface p-4">
              <p className="text-xs uppercase tracking-wide text-muted capitalize">
                {formatMonthLabel(monthKey)}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[11px] text-muted">Presupuestado</p>
                  <p className="mt-0.5 text-sm font-semibold">
                    <MoneyText cents={summary.limite} />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted">Gastado</p>
                  <p className="mt-0.5 text-sm font-semibold">
                    <MoneyText cents={summary.gastado} />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted">Disponible</p>
                  <p className="mt-0.5 text-sm font-semibold">
                    <MoneyText cents={summary.restante} />
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <ProgressBar
                  value={summary.porcentaje}
                  tone={exceeded.length > 0 ? 'danger' : 'accent'}
                  label="Presupuesto usado"
                />
                <span className="w-10 shrink-0 text-right text-xs text-muted">
                  {summary.porcentaje}%
                </span>
              </div>
            </section>
          )}

          {budgets.length === 0 ? (
            <EmptyState
              icon="chart"
              title="Sin presupuestos"
              description="Define un límite por categoría para recibir alertas antes de excederte."
              action={
                <Button onClick={openCreate} disabled={availableCategories.length === 0}>
                  Agregar presupuesto
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {summary.items.map((item) => {
                const color = item.category?.color ?? '#8b9cad'
                return (
                  <li key={item.id} className="rounded-card border border-line bg-surface p-4">
                    <div className="flex items-start gap-3">
                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-xl"
                        style={{ backgroundColor: `${color}22`, color }}
                      >
                        <Icon name={item.category?.icono ?? 'circle'} size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          {item.category?.nombre ?? 'Categoría eliminada'}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          <MoneyText cents={item.gastado} /> de{' '}
                          <MoneyText cents={item.monto_limite} />
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label="Editar presupuesto"
                          className="rounded-lg p-2 text-muted hover:text-fg"
                        >
                          <Icon name="pencil" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleting({
                              id: item.id,
                              name: item.category?.nombre ?? 'categoría',
                            })
                          }
                          aria-label="Eliminar presupuesto"
                          className="rounded-lg p-2 text-muted hover:text-danger"
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-3">
                      <ProgressBar
                        value={item.porcentaje}
                        tone={
                          item.estado === 'excedido'
                            ? 'danger'
                            : item.estado === 'alerta'
                              ? 'warning'
                              : 'accent'
                        }
                        label={`Presupuesto de ${item.category?.nombre ?? 'categoría'}`}
                      />
                      <span className="w-10 shrink-0 text-right text-xs text-muted">
                        {item.porcentaje}%
                      </span>
                    </div>
                    <p
                      className={`mt-2 text-xs ${item.estado === 'excedido' ? 'text-danger' : item.estado === 'alerta' ? 'text-warning' : 'text-muted'}`}
                    >
                      {item.estado === 'excedido'
                        ? `Excedido por ${Math.abs(item.restante / 100).toLocaleString('es-CO')} COP`
                        : `Quedan ${Math.max(0, item.restante / 100).toLocaleString('es-CO')} COP`}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <Sheet
        open={sheetOpen}
        title={editing ? 'Editar presupuesto' : 'Nuevo presupuesto'}
        onClose={() => setSheetOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Select
            label="Categoría de gasto"
            value={form.category_id}
            onChange={(event) => setForm({ ...form, category_id: event.target.value })}
            required
          >
            <option value="">Selecciona una categoría</option>
            {availableCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.nombre}
              </option>
            ))}
          </Select>
          <Input
            label={`Límite mensual (COP) · ${formatMonthLabel(monthKey)}`}
            inputMode="numeric"
            value={form.monto}
            onChange={(event) => setForm({ ...form, monto: event.target.value })}
            placeholder="0"
            required
          />
          <p className="text-xs text-muted">
            Se aplica a {formatMonthLabel(monthKey)}. Para otro mes, cambia el selector antes de crear.
          </p>
          {formError && <Alert title="Revisa el formulario">{formError}</Alert>}
          <Button type="submit" full disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`¿Eliminar presupuesto de ${deleting?.name ?? ''}?`}
        description="El límite se borra; los movimientos registrados no se tocan."
        confirmLabel="Eliminar"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
