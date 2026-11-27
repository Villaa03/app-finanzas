import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import { SessionProvider } from './features/auth/SessionContext.jsx'
import CardsPage from './features/cards/CardsPage.jsx'
import HomePage from './features/home/HomePage.jsx'
import MorePage from './features/more/MorePage.jsx'
import RecurringPage from './features/recurring/RecurringPage.jsx'
import TransactionsPage from './features/transactions/TransactionsPage.jsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <SessionProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="movimientos" element={<TransactionsPage />} />
              <Route path="recurrentes" element={<RecurringPage />} />
              <Route path="tarjetas" element={<CardsPage />} />
              <Route path="mas" element={<MorePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </SessionProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
