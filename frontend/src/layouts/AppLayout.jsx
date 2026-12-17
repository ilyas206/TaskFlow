import { Outlet } from 'react-router-dom'
import NotificationBell from '../components/NotificationBell'
// import QuickSearch from '../components/QuickSearch'
import Sidebar from '../components/Sidebar'

// The shared frame for authenticated pages: sidebar on desktop, compact navigation on mobile
export default function AppLayout() {
  return (
    <div className="min-h-screen bg-surface lg:flex lg:gap-6 lg:p-6">
      <Sidebar />
      {/* <QuickSearch /> */}
      <main className="min-w-0 flex-1 px-4 pb-28 pt-20 lg:px-0 lg:pb-0 lg:pt-0">
        <Outlet />
      </main>
      <NotificationBell />
    </div>
  )
}