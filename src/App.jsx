import { lazy, Suspense } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import Loader from './components/Loader.jsx'
import AccessPage from './features/auth/AccessPage.jsx'
import AuthGuard from './features/auth/AuthGuard.jsx'
import { SessionProvider } from './features/auth/SessionContext.jsx'
import { ThemeProvider } from './features/theme/ThemeContext.jsx'

// Las pantallas se cargan bajo demanda: el bundle inicial solo trae auth y shell.
const AccountsPage = lazy(() => import('./features/accounts/AccountsPage.jsx'))
const BudgetsPage = lazy(() => import('./features/budgets/BudgetsPage.jsx'))
const CardsPage = lazy(() => import('./features/cards/CardsPage.jsx'))
const HomePage = lazy(() => import('./features/home/HomePage.jsx'))
const MorePage = lazy(() => import('./features/more/MorePage.jsx'))
const RecurringPage = lazy(() => import('./features/recurring/RecurringPage.jsx'))
const ReportsPage = lazy(() => import('./features/reports/ReportsPage.jsx'))
const TransactionsPage = lazy(() => import('./features/transactions/TransactionsPage.jsx'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
})

function ScreenFallback() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Loader label="Cargando pantalla…" />
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter>
          <SessionProvider>
            <Suspense fallback={<ScreenFallback />}>
              <Routes>
                <Route path="acceso" element={<AccessPage />} />
                <Route element={<AuthGuard />}>
                  <Route element={<AppShell />}>
                    <Route index element={<HomePage />} />
                    <Route path="movimientos" element={<TransactionsPage />} />
                    <Route path="cuentas" element={<AccountsPage />} />
                    <Route path="presupuestos" element={<BudgetsPage />} />
                    <Route path="recurrentes" element={<RecurringPage />} />
                    <Route path="tarjetas" element={<CardsPage />} />
                    <Route path="reportes" element={<ReportsPage />} />
                    <Route path="mas" element={<MorePage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </SessionProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
