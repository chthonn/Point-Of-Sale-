import { useEffect, useState } from 'react'
import { TrendingUp, Package, ShoppingCart, AlertTriangle, DollarSign, RefreshCw } from 'lucide-react'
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

export default function DashboardPage() {
  const { profile, isInGracePeriod, subscription } = useAuth()
  const { products, lowStockProducts, loading: productsLoading } = useProducts()
  const { pendingSync } = useSales()
  const [todayStats, setTodayStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)

  const businessName = profile?.business_name || 'My Shop'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  useEffect(() => {
    fetchTodayStats()
  }, [])

  async function fetchTodayStats() {
    setStatsLoading(true)
    try {
      const start = new Date(); start.setHours(0, 0, 0, 0)
      const end = new Date(); end.setHours(23, 59, 59, 999)
      const { data } = await supabase
        .from('sales')
        .select('total, profit')
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())
      if (data) {
        setTodayStats({
          revenue: data.reduce((s, r) => s + (r.total || 0), 0),
          profit: data.reduce((s, r) => s + (r.profit || 0), 0),
          count: data.length,
        })
      }
    } catch { setTodayStats({ revenue: 0, profit: 0, count: 0 }) }
    finally { setStatsLoading(false) }
  }

  const totalStock = products.reduce((s, p) => s + (p.stock || 0), 0)

  return (
    <div className="px-4 pt-4 pb-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{greeting} 👋</p>
          <h1 className="text-xl font-bold text-gray-900 truncate">{businessName}</h1>
          <p className="text-xs text-gray-400">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
        </div>
        <button onClick={fetchTodayStats} className="p-2 rounded-xl bg-gray-100 text-gray-500">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Grace period warning */}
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

      {/* Offline pending */}
      {pendingSync > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 flex gap-2">
          <RefreshCw className="text-blue-500 shrink-0 mt-0.5" size={16} />
          <p className="text-sm text-blue-700 font-medium">
            {pendingSync} sale{pendingSync > 1 ? 's' : ''} waiting to sync
          </p>
        </div>
      )}

      {/* Today's Stats */}
      <div>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Today</h2>
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={DollarSign} label="Revenue" color="green"
            value={todayStats ? formatCurrency(todayStats.revenue) : '$0.00'}
            sub={todayStats ? `${todayStats.count} sale${todayStats.count !== 1 ? 's' : ''}` : ''}
            loading={statsLoading}
          />
          <StatCard
            icon={TrendingUp} label="Profit" color="blue"
            value={todayStats ? formatCurrency(todayStats.profit) : '$0.00'}
            loading={statsLoading}
          />
        </div>
      </div>

      {/* Inventory Stats */}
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

      {/* Low stock list */}
      {lowStockProducts.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            ⚠️ Low Stock Alerts
          </h2>
          <div className="card space-y-2 p-3">
            {lowStockProducts.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between py-1">
                <span className="text-sm font-medium text-gray-800 truncate flex-1">{p.name}</span>
                <span className={`badge-yellow ml-2`}>{p.stock} left</span>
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

      {/* Plan info */}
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
