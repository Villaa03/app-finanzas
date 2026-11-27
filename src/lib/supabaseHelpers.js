// Convierte respuestas de Supabase en datos o excepciones para React Query.
export function unwrap({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}
