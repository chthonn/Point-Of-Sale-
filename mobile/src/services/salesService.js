import { endOfDay, endOfMonth, endOfWeek, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { formatSupabaseError, supabase } from './supabase'

export function getDateRange(period) {
  const now = new Date()
  if (period === 'today') return { start: startOfDay(now), end: endOfDay(now) }
  if (period === 'week') return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
  if (period === 'month') return { start: startOfMonth(now), end: endOfMonth(now) }
  return { start: new Date('2020-01-01'), end: new Date('2099-12-31') }
}

export async function insertSaleWithItems(saleData, items, status = 'completed') {
  const { data: sale, error } = await supabase
    .from('sales')
    .insert({ ...saleData, status })
    .select()
    .single()
  if (error) throw new Error(formatSupabaseError(error, 'Failed to save sale'))

  const { error: itemsError } = await supabase.from('sale_items').insert(
    items.map((item) => ({ ...item, sale_id: sale.id }))
  )
  if (itemsError) throw new Error(formatSupabaseError(itemsError, 'Failed to save sale items'))
  return sale
}

export async function fetchSales(userId, period = 'today') {
  const { start, end } = getDateRange(period)
  const { data, error } = await supabase
    .from('sales')
    .select('*, sale_items(*, products(name))')
    .eq('user_id', userId)
    .gte('created_at', start.toISOString())
    .lte('created_at', end.toISOString())
    .order('created_at', { ascending: false })
  if (error) throw new Error(formatSupabaseError(error, 'Failed to load sales'))
  return data || []
}

export async function getTodayClosing(userId) {
  const { start, end } = getDateRange('today')
  const { data, error } = await supabase
    .from('sales')
    .select('total, profit, payment_method')
    .eq('user_id', userId)
    .gte('created_at', start.toISOString())
    .lte('created_at', end.toISOString())
  if (error) throw new Error(formatSupabaseError(error, 'Could not load daily closing report'))

  return (data || []).reduce((report, sale) => {
    const method = sale.payment_method || 'cash'
    report.revenue += Number(sale.total || 0)
    report.profit += Number(sale.profit || 0)
    report.count += 1
    report.payments[method] = (report.payments[method] || 0) + Number(sale.total || 0)
    return report
  }, {
    revenue: 0,
    profit: 0,
    count: 0,
    payments: { cash: 0, ecocash: 0, card: 0, transfer: 0 },
  })
}
