import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Icon from '../../components/Icon.jsx'
import Input from '../../components/Input.jsx'
import SetupNotice from '../../components/SetupNotice.jsx'
import { authErrorMessage } from './service.js'
import { useSession } from './SessionContext.jsx'

export default function AccessPage() {
  const { user, isConfigured, signIn, signUp } = useSession()
  const [mode, setMode] = useState('login')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  if (!isConfigured) return <SetupNotice />
  if (user) return <Navigate to="/" replace />

  const isSignup = mode === 'signup'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (isSignup) {
        const result = await signUp({ nombre: nombre.trim(), email, password })
        if (result.needsConfirmation) {
          setNotice('Revisa tu correo para confirmar la cuenta y vuelve a entrar.')
        }
      } else {
        await signIn(email, password)
      }
    } catch (caught) {
      setError(authErrorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <div className="mb-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent text-on-accent">
          <Icon name="trending" size={26} strokeWidth={2.2} />
        </span>
        <h1 className="mt-4 text-2xl font-semibold">Finanzas personales</h1>
        <p className="mt-1 text-sm text-muted">Claridad sobre tu dinero, en tu bolsillo.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-card border border-line bg-surface p-5">
        <div className="flex gap-2 rounded-xl bg-surface-2 p-1">
          {[
            ['login', 'Entrar'],
            ['signup', 'Crear cuenta'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setMode(value)
                setError('')
                setNotice('')
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${mode === value ? 'bg-bg text-fg shadow-sm' : 'text-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {isSignup && (
          <Input
            label="Nombre"
            autoComplete="name"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Tu nombre"
            required
          />
        )}
        <Input
          label="Correo"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="tucorreo@ejemplo.com"
          required
        />
        <Input
          label="Contraseña"
          type="password"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mínimo 6 caracteres"
          minLength={6}
          required
        />

        {error && <Alert title="No pudimos continuar">{error}</Alert>}
        {notice && <Alert tone="info" title="Revisa tu correo">{notice}</Alert>}

        <Button type="submit" full disabled={busy}>
          {busy ? 'Un momento…' : isSignup ? 'Crear cuenta' : 'Entrar'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-muted">
        Tus datos están protegidos con Row Level Security.
      </p>
    </div>
  )
}
