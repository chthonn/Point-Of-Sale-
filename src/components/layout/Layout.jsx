import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, ShoppingCart, Package, History, Settings, Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { useOnline } from '../../hooks/useOnline'
import { useSales } from '../../context/SalesContext'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/sales', icon: ShoppingCart, label: 'Sales' },
  { to: '/products', icon: Package, label: 'Products' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Layout() {
  const isOnline = useOnline()
  const { pendingSync, syncing, syncPendingSales } = useSales()

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Top status bar */}
      <div className={`flex items-center justify-between px-4 py-2 text-xs font-medium
        ${isOnline ? 'bg-brand-600 text-white' : 'bg-orange-500 text-white'}`}>
        <div className="flex items-center gap-1.5">
          {isOnline
            ? <><Wifi size={12} /><span>Online</span></>
            : <><WifiOff size={12} /><span>Offline Mode — Sales saved locally</span></>
          }
        </div>
        {pendingSync > 0 && (
          <button
            onClick={syncPendingSales}
            disabled={!isOnline || syncing}
            className="flex items-center gap-1 bg-white/20 px-2 py-1 rounded-lg"
          >
            <RefreshCw size={11} className={syncing ? 'animate-spin' : ''} />
            <span>{pendingSync} pending sync</span>
          </button>
        )}
      </div>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-bottom z-50">
        <div className="flex">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center gap-0.5 py-2 px-1 transition-colors
                ${isActive ? 'text-brand-600' : 'text-gray-400 hover:text-gray-600'}`
              }
            >
              <Icon size={22} />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
