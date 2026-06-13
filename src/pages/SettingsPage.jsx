import { useEffect, useState } from 'react'
import { LogOut, User, ChevronRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { setCurrency, getCurrency, CURRENCIES } from '../utils/currency'
import { clearAllData, exportAllData } from '../lib/db'
import { supabase } from '../lib/supabase'
import { format } from 'date-fns'

export default function SettingsPage() {
  const { user, profile, subscription, signOut, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [currency, setLocalCurrency] = useState(getCurrency())
  const [confirmClear, setConfirmClear] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [businessForm, setBusinessForm] = useState({
    business_name: profile?.business_name || '',
    phone: profile?.phone || '',
    address: profile?.address || '',
    tax_number: profile?.tax_number || '',
  })
  const [savingBusiness, setSavingBusiness] = useState(false)
  const [businessError, setBusinessError] = useState('')
  const [businessNotice, setBusinessNotice] = useState('')

  useEffect(() => {
    setBusinessForm({
      business_name: profile?.business_name || '',
      phone: profile?.phone || '',
      address: profile?.address || '',
      tax_number: profile?.tax_number || '',
    })
  }, [profile])

  function handleCurrencyChange(code) {
    setLocalCurrency(code)
    setCurrency(code)
  }

  function handleBusinessChange(e) {
    setBusinessForm({ ...businessForm, [e.target.name]: e.target.value })
  }

  async function handleSignOut() {
    setLoggingOut(true)
    await signOut()
    navigate('/login')
  }

  function downloadBackup(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `zimpos-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function handleExportBackup() {
    const data = await exportAllData()
    downloadBackup(data)
  }

  async function handleClearData() {
    await handleExportBackup()
    await clearAllData()
    setConfirmClear(false)
    alert('Backup exported. Local data cleared. Reload the app.')
  }

  async function handleBusinessSave(e) {
    e.preventDefault()
    if (!user) return
    setSavingBusiness(true)
    setBusinessError('')
    setBusinessNotice('')
    try {
      const { error } = await supabase
        .from('users')
        .update({
          business_name: businessForm.business_name.trim() || 'My Business',
          phone: businessForm.phone.trim() || null,
          address: businessForm.address.trim() || null,
          tax_number: businessForm.tax_number.trim() || null,
        })
        .eq('id', user.id)
      if (error) throw error
      await refreshProfile()
      setBusinessNotice('Business details saved.')
    } catch (err) {
      setBusinessError(err.message || 'Could not save business details')
    } finally {
      setSavingBusiness(false)
    }
  }

  const planColor = {
    trial: 'text-orange-600 bg-orange-50',
    basic: 'text-blue-600 bg-blue-50',
    pro: 'text-purple-600 bg-purple-50',
  }[subscription?.plan_type || 'trial'] || 'text-gray-600 bg-gray-50'

  return (
    <div className="px-4 pt-4 pb-4 space-y-5">
      <h1 className="text-xl font-bold text-gray-900">Settings</h1>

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

      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Receipt Details</h2>
        <form onSubmit={handleBusinessSave} className="card space-y-3">
          {businessError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
              {businessError}
            </div>
          )}
          {businessNotice && (
            <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-3 text-sm">
              {businessNotice}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Shop Name</label>
            <input
              name="business_name"
              value={businessForm.business_name}
              onChange={handleBusinessChange}
              placeholder="My Shop"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone</label>
            <input
              name="phone"
              value={businessForm.phone}
              onChange={handleBusinessChange}
              placeholder="+263..."
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Address</label>
            <input
              name="address"
              value={businessForm.address}
              onChange={handleBusinessChange}
              placeholder="Shop address"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Tax/VAT Number</label>
            <input
              name="tax_number"
              value={businessForm.tax_number}
              onChange={handleBusinessChange}
              placeholder="Optional"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={savingBusiness} className="btn-primary w-full py-3 text-sm">
            {savingBusiness ? 'Saving...' : 'Save Receipt Details'}
          </button>
        </form>
      </section>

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

      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Currency</h2>
        <div className="card">
          <p className="text-sm text-gray-700 mb-3">Select display currency</p>
          <div className="flex gap-2">
            {Object.values(CURRENCIES).map(({ code, symbol }) => (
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

      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Data</h2>
        <div className="card space-y-4">
          <button onClick={handleExportBackup}
            className="w-full text-left flex items-center justify-between py-1">
            <span className="text-sm text-gray-700 font-medium">Export local backup</span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
          <button onClick={() => setConfirmClear(true)}
            className="w-full text-left flex items-center justify-between py-1">
            <span className="text-sm text-red-600 font-medium">Clear local offline data</span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        </div>
      </section>

      <button
        onClick={handleSignOut}
        disabled={loggingOut}
        className="w-full flex items-center justify-center gap-2 py-4 border border-red-200 text-red-600 rounded-xl font-semibold bg-red-50 active:scale-95 transition-all"
      >
        <LogOut size={18} />
        {loggingOut ? 'Signing out...' : 'Sign Out'}
      </button>

      {confirmClear && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold text-gray-900 text-lg mb-2">Clear Local Data?</h3>
            <p className="text-gray-600 text-sm mb-5">
              A backup file will download first. Cloud data is safe, but unsynced offline sales will be removed locally.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmClear(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleClearData} className="btn-danger flex-1">Backup & Clear</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
