import { supabase } from '../../lib/supabaseClient.js'
import { unwrap } from '../../lib/supabaseHelpers.js'
import { monthKeyToDate } from '../../lib/dates.js'

export async function listBudgets(monthKey) {
  let query = supabase.from('budgets').select('*').order('created_at', { ascending: true })
  if (monthKey) query = query.eq('mes', monthKeyToDate(monthKey))
  return unwrap(await query)
}

export async function createBudget(values) {
  return unwrap(await supabase.from('budgets').insert(values).select().single())
}

export async function updateBudget(id, values) {
  return unwrap(await supabase.from('budgets').update(values).eq('id', id).select().single())
}

export async function deleteBudget(id) {
  return unwrap(await supabase.from('budgets').delete().eq('id', id))
}
