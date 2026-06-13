import NetInfo from '@react-native-community/netinfo'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { fetchSales as fetchRemoteSales, getTodayClosing, insertSaleWithItems } from '../services/salesService'
import { updateProductStock } from '../services/productsService'
import { cacheSales, getCachedSales, getPendingOfflineSales, markOfflineSaleSynced, queueOfflineSale } from '../storage/offlineStore'
import { createReceiptNumber } from '../utils/receipt'
import { useAuth } from './AuthContext'
import { useProducts } from './ProductsContext'

const SalesContext = createContext(null)

const EMPTY_CLOSING = {
  revenue: 0,
  profit: 0,
  count: 0,
  payments: { cash: 0, ecocash: 0, card: 0, transfer: 0 },
}

export function SalesProvider({ children }) {
  const { user } = useAuth()
  const { products, deductStock } = useProducts()
  const [cart, setCart] = useState([])
  const [sales, setSales] = useState([])
  const [pendingSync, setPendingSync] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    getPendingOfflineSales().then((pending) => setPendingSync(pending.length))
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(Boolean(state.isConnected && state.isInternetReachable !== false))
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (isOnline && pendingSync > 0) syncPendingSales()
  }, [isOnline, pendingSync])

  function addToCart(product, quantity = 1) {
    if (Number(product.stock || 0) <= 0) return
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id)
      if (existing) {
        return prev.map((item) => item.product_id === product.id
          ? { ...item, quantity: Math.min(item.max_stock, item.quantity + quantity) }
          : item)
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        price: Number(product.sell_price || 0),
        buy_price: Number(product.buy_price || 0),
        quantity: Math.min(Number(product.stock || 0), quantity),
        max_stock: Number(product.stock || 0),
      }]
    })
  }

  function removeFromCart(productId) {
    setCart((prev) => prev.filter((item) => item.product_id !== productId))
  }

  function updateCartQuantity(productId, quantity) {
    if (quantity <= 0) return removeFromCart(productId)
    setCart((prev) => prev.map((item) => item.product_id === productId
      ? { ...item, quantity: Math.min(item.max_stock, quantity) }
      : item))
  }

  function clearCart() {
    setCart([])
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartProfit = cart.reduce((sum, item) => sum + (item.price - item.buy_price) * item.quantity, 0)

  async function completeSale(paymentMethod = 'cash', currency = 'USD') {
    if (!user) throw new Error('You must be signed in')
    if (cart.length === 0) throw new Error('Cart is empty')

    const saleData = {
      total: cartTotal,
      profit: cartProfit,
      payment_method: paymentMethod,
      currency,
      receipt_number: createReceiptNumber(),
      created_at: new Date().toISOString(),
      user_id: user.id,
    }
    const items = cart.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      buy_price: item.buy_price,
    }))
    const receiptItems = cart.map((item) => ({ name: item.name, quantity: item.quantity, price: item.price }))

    if (isOnline) {
      const sale = await insertSaleWithItems(saleData, items, 'completed')
      await deductStock(items)
      setSales((prev) => [{ ...sale, sale_items: items }, ...prev])
      clearCart()
      return { sale: { ...sale, offline: false }, items: receiptItems }
    }

    const queued = await queueOfflineSale({ sale: { ...saleData, status: 'offline' }, items })
    await deductStock(items)
    setPendingSync((prev) => prev + 1)
    clearCart()
    return { sale: { ...queued.sale, offline: true, local_id: queued.local_id }, items: receiptItems }
  }

  async function syncPendingSales() {
    if (!user || syncing || !isOnline) return
    setSyncing(true)
    try {
      const pending = await getPendingOfflineSales()
      for (const record of pending) {
        try {
          const sale = await insertSaleWithItems({ ...record.sale, user_id: user.id }, record.items, 'synced')
          await Promise.all(record.items.map((item) => {
            const product = products.find((entry) => entry.id === item.product_id)
            return product && !product.id.startsWith('offline_')
              ? updateProductStock(product.id, Number(product.stock || 0))
              : Promise.resolve()
          }))
          await markOfflineSaleSynced(record.local_id)
          setSales((prev) => [{ ...sale, sale_items: record.items }, ...prev])
        } catch (err) {
          console.warn('Failed to sync sale', err)
        }
      }
      const remaining = await getPendingOfflineSales()
      setPendingSync(remaining.length)
    } finally {
      setSyncing(false)
    }
  }

  async function fetchSales(period = 'today') {
    if (!user) return []
    try {
      const remote = await fetchRemoteSales(user.id, period)
      setSales(remote)
      await cacheSales(remote)
      return remote
    } catch {
      const cached = await getCachedSales()
      setSales(cached)
      return cached
    }
  }

  async function getDailySummary() {
    if (!user) return EMPTY_CLOSING
    try {
      return await getTodayClosing(user.id)
    } catch {
      return EMPTY_CLOSING
    }
  }

  const value = useMemo(() => ({
    cart,
    sales,
    pendingSync,
    syncing,
    isOnline,
    cartTotal,
    cartProfit,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    completeSale,
    syncPendingSales,
    fetchSales,
    getDailySummary,
  }), [cart, sales, pendingSync, syncing, isOnline, cartTotal, cartProfit, products])

  return <SalesContext.Provider value={value}>{children}</SalesContext.Provider>
}

export function useSales() {
  return useContext(SalesContext)
}
