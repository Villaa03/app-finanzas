import { Navigate, Outlet } from 'react-router-dom'
import Loader from '../../components/Loader.jsx'
import SetupNotice from '../../components/SetupNotice.jsx'
import { useSession } from './SessionContext.jsx'

export default function AuthGuard() {
  const { user, loading, isConfigured } = useSession()

  if (!isConfigured) return <SetupNotice />

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loader label="Preparando tu espacio…" />
      </div>
    )
  }

  if (!user) return <Navigate to="/acceso" replace />

  return <Outlet />
}
