import { supabase } from '../../lib/supabaseClient.js'
import { unwrap } from '../../lib/supabaseHelpers.js'

const ERROR_MESSAGES = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'User already registered': 'Ya existe una cuenta con ese correo.',
  'Password should be at least 6 characters': 'La contraseña debe tener al menos 6 caracteres.',
  'Email not confirmed': 'Confirma tu correo antes de iniciar sesión.',
}

export function authErrorMessage(error) {
  return ERROR_MESSAGES[error?.message] ?? error?.message ?? 'No fue posible completar la acción.'
}

export async function signIn(email, password) {
  const data = unwrap(await supabase.auth.signInWithPassword({ email, password }))
  return data
}

export async function signUp({ nombre, email, password }) {
  const data = unwrap(
    await supabase.auth.signUp({
      email,
      password,
      options: { data: { nombre } },
    }),
  )
  // Sin sesión significa que Supabase pide confirmar el correo.
  return { needsConfirmation: !data.session }
}
