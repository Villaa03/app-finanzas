import { supabase } from '../../lib/supabaseClient.js'
import { unwrap } from '../../lib/supabaseHelpers.js'

export async function listCards() {
  return unwrap(await supabase.from('credit_cards').select('*').order('created_at', { ascending: true }))
}

export async function createCard(values) {
  return unwrap(await supabase.from('credit_cards').insert(values).select().single())
}

export async function updateCard(id, values) {
  return unwrap(await supabase.from('credit_cards').update(values).eq('id', id).select().single())
}

export async function deleteCard(id) {
  return unwrap(await supabase.from('credit_cards').delete().eq('id', id))
}

export async function listInstallmentPlans() {
  return unwrap(
    await supabase.from('installment_plans').select('*').order('fecha_compra', { ascending: false }),
  )
}

export async function createInstallmentPlan(values) {
  return unwrap(await supabase.from('installment_plans').insert(values).select().single())
}

export async function updateInstallmentPlan(id, values) {
  return unwrap(
    await supabase.from('installment_plans').update(values).eq('id', id).select().single(),
  )
}

export async function deleteInstallmentPlan(id) {
  return unwrap(await supabase.from('installment_plans').delete().eq('id', id))
}
