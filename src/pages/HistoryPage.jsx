import { useEffect, useState } from 'react'
import { Calendar, TrendingUp, DollarSign, ShoppingBag, ChevronDown } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../utils/currency'
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns'

const PERIODS = [
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
  { label: 'All Time', value: 'all' },
]

function getDateRange(period) {
  const now = new Date()
  switch (period) {
    case 'today': return { start: startOfDay(now), end: endOfDay(now) }
    case 'week': return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
    case 'month': return { start: startOfMonth(now), end: endOfMonth(now) }
    default: return { start: new Date('2020-01-01'), end: new Date('2099-12-31') }
  }
}

export default function HistoryPage() {
  const { user } = useAuth()
  const [period, setPeriod] = useState('today')
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedSale, setExpandedSale] = useState(null)

  useEffect(() => {
    fetchSales()
  }, [period])

  async function fetchSales() {
    if (!user) return
    setLoading(true)
    const { start, end } = getDateRange(period)
    try {
      const { data } = await supabase
        .from('sales')
        .select('*, sale_items(*, products(name))')
        .eq('user_id', user.id)
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())
        .order('created_at', { ascending: false })
      setSales(data || [])
    } catch { setSales([]) }
    finally { setLoading(false) }
  }

  const totalRevenue = sales.reduce((s, r) => s + (r.total || 0), 0)
  const totalProfit = sales.reduce((s, r) => s + (r.profit || 0), 0)

  return (
    <div className="pb-4 space-y-4">
      <div className="sticky top-0 z-20 bg-gray-50 px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-gray-900">Sales History</h1>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {PERIODS.map(({ label, value }) => (
            <button key={value} onClick={() => setPeriod(value)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-sm font-medium transition-all
                ${period === value ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-2 px-4">
        <div className="card text-center p-3">
          <p className="text-xs text-gray-400">Sales</p>
          <p className="text-xl font-bold text-gray-900">{sales.length}</p>
        </div>
        <div className="card text-center p-3">
          <p className="text-xs text-gray-400">Revenue</p>
          <p className="text-lg font-bold text-brand-600">{formatCurrency(totalRevenue)}</p>
        </div>
        <div className="card text-center p-3">
          <p className="text-xs text-gray-400">Profit</p>
          <p className="text-lg font-bold text-blue-600">{formatCurrency(totalProfit)}</p>
        </div>
      </div>

      {/* Sales list */}
      {loading ? (
        <div className="space-y-2 px-4">
          {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : sales.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <ShoppingBag size={48} className="mx-auto mb-3 opacity-20" />
          <p className="font-medium">No sales yet</p>
          <p className="text-sm">Sales will appear here after completion</p>
        </div>
      ) : (
        <div className="space-y-2 px-4">
          {sales.map((sale) => (
            <div key={sale.id} className="card">
              <button
                onClick={() => setExpandedSale(expandedSale === sale.id ? null : sale.id)}
                className="w-full flex items-center justify-between"
              >
                <div className="text-left">
                  <p className="font-semibold text-gray-900">
                    {format(new Date(sale.created_at), 'HH:mm')} —{' '}
                    <span className="text-brand-600">{formatCurrency(sale.total)}</span>
                  </p>
                  <p className="text-xs text-gray-400">
                    {format(new Date(sale.created_at), 'dd MMM yyyy')} · {sale.payment_method || 'cash'}
                    {sale.status === 'offline' && <span className="ml-1 badge-yellow">offline</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">profit: {formatCurrency(sale.profit || 0)}</span>
                  <ChevronDown
                    size={16}
                    className={`text-gray-400 transition-transform ${expandedSale === sale.id ? 'rotate-180' : ''}`}
                  />
                </div>
              </button>

              {expandedSale === sale.id && sale.sale_items && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  {sale.sale_items.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm py-0.5 text-gray-600">
                      <span>{item.products?.name || 'Product'} × {item.quantity}</span>
                      <span>{formatCurrency(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
