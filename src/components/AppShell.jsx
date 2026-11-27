import { Outlet } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'
import TopBar from './TopBar.jsx'

export default function AppShell() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-bg shadow-card">
      <TopBar />
      <main className="flex-1 px-4 pb-28 pt-5 sm:px-5">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
