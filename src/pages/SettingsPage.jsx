import { useState } from 'react'
import { LogOut, User, Building, Globe, Bell, Shield, ChevronRight, Moon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { setCurrency, getCurrency, CURRENCIES } from '../utils/currency'
import { clearAllData } from '../lib/db'
import { format } from 'date-fns'

export default function SettingsPage() {
  const { user, profile, subscription, signOut } = useAuth()
  const navigate = useNavigate()
  const [currency, setLocalCurrency] = useState(getCurrency())
  const [darkMode, setDarkMode] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  function handleCurrencyChange(code) {
    setLocalCurrency(code)
    setCurrency(code)
  }

  async function handleSignOut() {
    setLoggingOut(true)
    await signOut()
    navigate('/login')
  }

  async function handleClearData() {
    await clearAllData()
    setConfirmClear(false)
    alert('Local data cleared. Reload the app.')
  }

  const planColor = {
    trial: 'text-orange-600 bg-orange-50',
    basic: 'text-blue-600 bg-blue-50',
    pro: 'text-purple-600 bg-purple-50',
  }[subscription?.plan_type || 'trial'] || 'text-gray-600 bg-gray-50'

  return (
    <div className="px-4 pt-4 pb-4 space-y-5">
      <h1 className="text-xl font-bold text-gray-900">Settings</h1>

      {/* Profile */}
      <div className="card flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-brand-100 flex items-center justify-center shrink-0">
          <User className="text-brand-600" size={22} />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-gray-900 truncate">{profile?.business_name || 'My Business'}</p>
          <p className="text-sm text-gray-500 truncate">{user?.email}</p>
          <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold ${planColor}`}>
            {subscription?.plan_type?.toUpperCase() || 'TRIAL'} Plan
          </span>
        </div>
      </div>

      {/* Subscription */}
      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Subscription</h2>
        <div className="card space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-700">Status</span>
            <span className={`badge-${subscription?.status === 'active' || subscription?.status === 'trial' ? 'green' : 'red'}`}>
              {subscription?.status || 'N/A'}
            </span>
          </div>
          {subscription?.end_date && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-700">Expires</span>
              <span className="text-sm font-medium text-gray-900">
                {format(new Date(subscription.end_date), 'dd MMM yyyy')}
              </span>
            </div>
          )}
          <button
            onClick={() => navigate('/subscription')}
            className="btn-primary w-full py-3 text-sm"
          >
            Manage Subscription
          </button>
        </div>
      </section>

      {/* Currency */}
      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Currency</h2>
        <div className="card">
          <p className="text-sm text-gray-700 mb-3">Select display currency</p>
          <div className="flex gap-2">
            {Object.values(CURRENCIES).map(({ code, symbol, name }) => (
              <button
                key={code}
                onClick={() => handleCurrencyChange(code)}
                className={`flex-1 py-3 rounded-xl border font-semibold text-sm transition-all
                  ${currency === code
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-gray-600 border-gray-200'}`}
              >
                {symbol} {code}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Danger zone */}
      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Data</h2>
        <div className="card space-y-3">
          <button onClick={() => setConfirmClear(true)}
            className="w-full text-left flex items-center justify-between py-1">
            <span className="text-sm text-red-600 font-medium">Clear local offline data</span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        </div>
      </section>

      {/* Sign out */}
      <button
        onClick={handleSignOut}
        disabled={loggingOut}
        className="w-full flex items-center justify-center gap-2 py-4 border border-red-200 text-red-600 rounded-xl font-semibold bg-red-50 active:scale-95 transition-all"
      >
        <LogOut size={18} />
        {loggingOut ? 'Signing out...' : 'Sign Out'}
      </button>

      {/* Clear data confirm */}
      {confirmClear && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold text-gray-900 text-lg mb-2">Clear Local Data?</h3>
            <p className="text-gray-600 text-sm mb-5">
              This will remove all locally cached data. Cloud data is safe. Unsynced offline sales will be lost.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmClear(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleClearData} className="btn-danger flex-1">Clear</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
