import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { queueOfflineSale, getPendingOfflineSales, markOfflineSaleSynced } from '../lib/db'
import { useOnline } from '../hooks/useOnline'
import { useAuth } from './AuthContext'
import { useProducts } from './ProductsContext'

const SalesContext = createContext({})

function formatSupabaseError(error, fallback) {
  if (!error) return fallback
  return [error.message, error.details, error.hint].filter(Boolean).join(' - ') || fallback
}

function createReceiptNumber() {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:TZ.]/g, '')
    .slice(0, 14)
  const random = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `RCPT-${stamp}-${random}`
}

export function SalesProvider({ children }) {
  const [cart, setCart] = useState([])
  const [sales, setSales] = useState([])
  const [pendingSync, setPendingSync] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const isOnline = useOnline()
  const { user } = useAuth()
  const { deductStock } = useProducts()

  useEffect(() => {
    getPendingOfflineSales().then((pending) => setPendingSync(pending.length))
  }, [])

  useEffect(() => {
    if (isOnline && pendingSync > 0) {
      syncPendingSales()
    }
  }, [isOnline])

  async function syncPendingSales() {
    if (syncing || !user) return
    setSyncing(true)
    try {
      const pending = await getPendingOfflineSales()
      for (const sale of pending) {
        try {
          const { sale: saleData, items } = sale
          const { data: newSale, error } = await supabase
            .from('sales')
            .insert({ ...saleData, status: 'synced', user_id: user.id })
            .select().single()
          if (error) throw new Error(formatSupabaseError(error, 'Failed to sync sale'))

          const { error: itemsError } = await supabase.from('sale_items').insert(
            items.map((item) => ({ ...item, sale_id: newSale.id }))
          )
          if (itemsError) throw new Error(formatSupabaseError(itemsError, 'Failed to sync sale items'))

          await deductStock(items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })))
          await markOfflineSaleSynced(sale.local_id)
        } catch (err) {
          console.error('Failed to sync sale:', err)
        }
      }
      const stillPending = await getPendingOfflineSales()
      setPendingSync(stillPending.length)
    } finally {
      setSyncing(false)
    }
  }

  function addToCart(product, quantity = 1) {
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: Math.min(item.max_stock, item.quantity + quantity) }
            : item
        )
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        price: product.sell_price,
        buy_price: product.buy_price,
        quantity: Math.min(product.stock, quantity),
        max_stock: product.stock,
      }]
    })
  }

  function removeFromCart(productId) {
    setCart((prev) => prev.filter((item) => item.product_id !== productId))
  }

  function updateCartQuantity(productId, quantity) {
    if (quantity <= 0) {
      removeFromCart(productId)
      return
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product_id === productId
          ? { ...item, quantity: Math.min(item.max_stock, quantity) }
          : item
      )
    )
  }

  function clearCart() {
    setCart([])
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartProfit = cart.reduce(
    (sum, item) => sum + (item.price - item.buy_price) * item.quantity, 0
  )

  async function completeSale(paymentMethod = 'cash', currency = 'USD') {
    if (cart.length === 0) throw new Error('Cart is empty')

    const saleData = {
      total: cartTotal,
      profit: cartProfit,
      payment_method: paymentMethod,
      currency,
      receipt_number: createReceiptNumber(),
      created_at: new Date().toISOString(),
      user_id: user?.id,
    }

    const items = cart.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      buy_price: item.buy_price,
    }))

    if (isOnline) {
      const { data: newSale, error } = await supabase
        .from('sales')
        .insert({ ...saleData, status: 'completed' })
        .select().single()
      if (error) throw new Error(formatSupabaseError(error, 'Failed to save sale'))

      const { error: itemsError } = await supabase.from('sale_items').insert(
        items.map((item) => ({ ...item, sale_id: newSale.id }))
      )
      if (itemsError) throw new Error(formatSupabaseError(itemsError, 'Failed to save sale items'))

      await deductStock(items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })))
      setSales((prev) => [newSale, ...prev])
      clearCart()
      return { ...newSale, items, offline: false }
    }

    const queued = await queueOfflineSale({
      sale: { ...saleData, status: 'offline' },
      items,
    })
    await deductStock(items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })))
    setPendingSync((prev) => prev + 1)
    clearCart()
    return { ...queued.sale, items, offline: true, local_id: queued.local_id }
  }

  async function fetchRecentSales(limit = 50) {
    if (!user) return
    try {
      const { data, error } = await supabase
        .from('sales')
        .select('*, sale_items(*, products(name))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      if (data) setSales(data)
    } catch { /* offline, use cached */ }
  }

  async function getDailySummary(date = new Date()) {
    const start = new Date(date)
    start.setHours(0, 0, 0, 0)
    const end = new Date(date)
    end.setHours(23, 59, 59, 999)

    const { data } = await supabase
      .from('sales')
      .select('total, profit')
      .eq('user_id', user.id)
      .gte('created_at', start.toISOString())
      .lte('created_at', end.toISOString())

    if (!data) return { revenue: 0, profit: 0, count: 0 }
    return {
      revenue: data.reduce((s, r) => s + r.total, 0),
      profit: data.reduce((s, r) => s + r.profit, 0),
      count: data.length,
    }
  }

  return (
    <SalesContext.Provider value={{
      cart, sales, pendingSync, syncing,
      addToCart, removeFromCart, updateCartQuantity, clearCart,
      cartTotal, cartProfit, completeSale,
      fetchRecentSales, getDailySummary, syncPendingSales,
    }}>
      {children}
    </SalesContext.Provider>
  )
}

export const useSales = () => useContext(SalesContext)
