import Alert from './Alert.jsx'

export default function SetupNotice() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <div className="text-center">
        <p className="text-xs uppercase tracking-wide text-muted">Finanzas personales</p>
        <h1 className="mt-1 text-2xl font-semibold">Configura Supabase para continuar</h1>
      </div>
      <Alert tone="info" title="Falta la conexión">
        Copia <code>.env.example</code> a <code>.env</code>, completa la URL y la anon key de tu
        proyecto, y reinicia el servidor. Recuerda ejecutar las migraciones en el SQL Editor.
      </Alert>
    </div>
  )
}
