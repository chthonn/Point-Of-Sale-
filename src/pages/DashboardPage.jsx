import { useEffect, useState } from 'react'
import { TrendingUp, Package, ShoppingCart, AlertTriangle, DollarSign, RefreshCw, Wallet } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useProducts } from '../context/ProductsContext'
import { useSales } from '../context/SalesContext'
import { supabase } from '../lib/supabase'
import { formatCurrency } from '../utils/currency'
import { format } from 'date-fns'

function StatCard({ icon: Icon, label, value, sub, color = 'green', loading }) {
  const colors = {
    green: 'bg-brand-50 text-brand-600',
    blue: 'bg-blue-50 text-blue-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
  }
  return (
    <div className="card flex items-start gap-3">
      <div className={`rounded-xl p-2.5 ${colors[color]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        {loading
          ? <div className="h-6 w-20 bg-gray-100 rounded animate-pulse mt-1" />
          : <p className="text-xl font-bold text-gray-900 leading-tight">{value}</p>
        }
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

const EMPTY_CLOSING = {
  revenue: 0,
  profit: 0,
  count: 0,
  payments: {
    cash: 0,
    ecocash: 0,
    card: 0,
    transfer: 0,
  },
}

export default function DashboardPage() {
  const { user, profile, isInGracePeriod, subscription } = useAuth()
  const { products, lowStockProducts, loading: productsLoading } = useProducts()
  const { pendingSync, syncing, syncPendingSales } = useSales()
  const [closingReport, setClosingReport] = useState(EMPTY_CLOSING)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')

  const businessName = profile?.business_name || 'My Shop'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  useEffect(() => {
    fetchTodayStats()
  }, [user?.id])

  async function fetchTodayStats() {
    if (!user) return
    setStatsLoading(true)
    setStatsError('')
    try {
      const start = new Date(); start.setHours(0, 0, 0, 0)
      const end = new Date(); end.setHours(23, 59, 59, 999)
      const { data, error } = await supabase
        .from('sales')
        .select('total, profit, payment_method')
        .eq('user_id', user.id)
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())

      if (error) throw error

      const next = data.reduce((report, sale) => {
        const method = sale.payment_method || 'cash'
        report.revenue += sale.total || 0
        report.profit += sale.profit || 0
        report.count += 1
        report.payments[method] = (report.payments[method] || 0) + (sale.total || 0)
        return report
      }, {
        revenue: 0,
        profit: 0,
        count: 0,
        payments: { cash: 0, ecocash: 0, card: 0, transfer: 0 },
      })

      setClosingReport(next)
    } catch (err) {
      setClosingReport(EMPTY_CLOSING)
      setStatsError(err.message || 'Could not load daily closing report')
    } finally {
      setStatsLoading(false)
    }
  }

  const totalStock = products.reduce((s, p) => s + (p.stock || 0), 0)

  return (
    <div className="px-4 pt-4 pb-4 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{greeting}</p>
          <h1 className="text-xl font-bold text-gray-900 truncate">{businessName}</h1>
          <p className="text-xs text-gray-400">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
        </div>
        <button onClick={fetchTodayStats} className="p-2 rounded-xl bg-gray-100 text-gray-500">
          <RefreshCw size={16} />
        </button>
      </div>

      {statsError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-3 text-sm text-red-700">
          {statsError}
        </div>
      )}

      {isInGracePeriod() && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3 flex gap-2">
          <AlertTriangle className="text-orange-500 shrink-0 mt-0.5" size={16} />
          <div>
            <p className="text-sm font-semibold text-orange-800">Subscription Expired</p>
            <p className="text-xs text-orange-600">
              You're in a 3-day grace period. Renew to avoid service interruption.
            </p>
          </div>
        </div>
      )}

      <div className={`rounded-2xl p-3 flex gap-2 border ${pendingSync > 0 ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200'}`}>
        <RefreshCw className={`${pendingSync > 0 ? 'text-blue-500' : 'text-brand-500'} shrink-0 mt-0.5`} size={16} />
        <div className="flex-1">
          <p className={`text-sm font-semibold ${pendingSync > 0 ? 'text-blue-800' : 'text-brand-800'}`}>
            {pendingSync > 0
              ? `${pendingSync} offline sale${pendingSync > 1 ? 's' : ''} waiting to sync`
              : 'All offline sales are synced'}
          </p>
          <p className={`text-xs ${pendingSync > 0 ? 'text-blue-600' : 'text-brand-600'}`}>
            {pendingSync > 0
              ? 'They will upload automatically when the connection is stable.'
              : 'New offline sales will appear here until they are uploaded.'}
          </p>
        </div>
        {pendingSync > 0 && (
          <button
            onClick={syncPendingSales}
            disabled={syncing}
            className="shrink-0 text-xs font-semibold text-blue-700 disabled:opacity-60"
          >
            {syncing ? 'Syncing' : 'Sync now'}
          </button>
        )}
      </div>

      <div>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Daily Closing</h2>
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={DollarSign} label="Revenue" color="green"
            value={formatCurrency(closingReport.revenue)}
            sub={`${closingReport.count} sale${closingReport.count !== 1 ? 's' : ''}`}
            loading={statsLoading}
          />
          <StatCard
            icon={TrendingUp} label="Profit" color="blue"
            value={formatCurrency(closingReport.profit)}
            loading={statsLoading}
          />
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <Wallet size={18} className="text-brand-600" />
          <h2 className="text-sm font-bold text-gray-900">Payment Totals</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(closingReport.payments).map(([method, total]) => (
            <div key={method} className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs text-gray-400 capitalize">{method}</p>
              <p className="font-bold text-gray-900">{formatCurrency(total)}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Inventory</h2>
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={Package} label="Products" color="blue"
            value={products.length}
            sub={`${totalStock} units total`}
            loading={productsLoading}
          />
          <StatCard
            icon={AlertTriangle} label="Low Stock" color="yellow"
            value={lowStockProducts.length}
            sub="items need restock"
            loading={productsLoading}
          />
        </div>
      </div>

      {lowStockProducts.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Low Stock List
          </h2>
          <div className="card space-y-2 p-3">
            {lowStockProducts.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between py-1">
                <span className="text-sm font-medium text-gray-800 truncate flex-1">{p.name}</span>
                <span className="badge-yellow ml-2">{p.stock} left</span>
              </div>
            ))}
            {lowStockProducts.length > 5 && (
              <p className="text-xs text-gray-400 text-center pt-1">
                +{lowStockProducts.length - 5} more items
              </p>
            )}
          </div>
        </div>
      )}

      <div className="card bg-brand-50 border-brand-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-brand-600 font-semibold uppercase">Current Plan</p>
            <p className="font-bold text-brand-800 capitalize">{subscription?.plan_type || 'Trial'}</p>
          </div>
          <div className="text-right">
            <span className="badge-green">{subscription?.status || 'active'}</span>
            {subscription?.end_date && (
              <p className="text-xs text-gray-400 mt-0.5">
                Expires {format(new Date(subscription.end_date), 'dd MMM yyyy')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
