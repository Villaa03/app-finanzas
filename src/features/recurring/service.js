import { supabase } from '../../lib/supabaseClient.js'
import { unwrap } from '../../lib/supabaseHelpers.js'

export async function listRecurring() {
  return unwrap(
    await supabase.from('recurring_payments').select('*').order('created_at', { ascending: true }),
  )
}

export async function createRecurring(values) {
  return unwrap(await supabase.from('recurring_payments').insert(values).select().single())
}

export async function updateRecurring(id, values) {
  return unwrap(
    await supabase.from('recurring_payments').update(values).eq('id', id).select().single(),
  )
}

export async function deleteRecurring(id) {
  return unwrap(await supabase.from('recurring_payments').delete().eq('id', id))
}
