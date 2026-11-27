import { supabase } from '../../lib/supabaseClient.js'
import { unwrap } from '../../lib/supabaseHelpers.js'

const SELECT = '*, categoria:categories(nombre, icono, color)'

export async function listCategories() {
  return unwrap(
    await supabase.from('categories').select('*').order('nombre', { ascending: true }),
  )
}

export async function listTransactions() {
  return unwrap(
    await supabase.from('transactions').select(SELECT).order('fecha', { ascending: false }).order('created_at', { ascending: false }),
  )
}

export async function createTransaction(values) {
  return unwrap(await supabase.from('transactions').insert(values).select(SELECT).single())
}

export async function updateTransaction(id, values) {
  return unwrap(
    await supabase.from('transactions').update(values).eq('id', id).select(SELECT).single(),
  )
}

export async function deleteTransaction(id) {
  return unwrap(await supabase.from('transactions').delete().eq('id', id))
}
