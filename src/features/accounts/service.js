import { supabase } from '../../lib/supabaseClient.js'
import { unwrap } from '../../lib/supabaseHelpers.js'

export async function listAccounts() {
  return unwrap(await supabase.from('accounts').select('*').order('created_at', { ascending: true }))
}

export async function createAccount(values) {
  return unwrap(await supabase.from('accounts').insert(values).select().single())
}

export async function updateAccount(id, values) {
  return unwrap(await supabase.from('accounts').update(values).eq('id', id).select().single())
}

export async function deleteAccount(id) {
  return unwrap(await supabase.from('accounts').delete().eq('id', id))
}
