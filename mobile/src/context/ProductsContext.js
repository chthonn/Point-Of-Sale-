import NetInfo from '@react-native-community/netinfo'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createProduct, fetchProducts as fetchRemoteProducts, removeProduct, saveProduct, updateProductStock } from '../services/productsService'
import { cacheProducts, deleteCachedProduct, getCachedProducts, updateCachedProduct } from '../storage/offlineStore'
import { useAuth } from './AuthContext'

const ProductsContext = createContext(null)

export function ProductsProvider({ children }) {
  const { user } = useAuth()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(Boolean(state.isConnected && state.isInternetReachable !== false))
    })
    return unsubscribe
  }, [])

  const fetchProducts = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      if (isOnline) {
        const remote = await fetchRemoteProducts(user.id)
        setProducts(remote)
        await cacheProducts(remote)
      } else {
        setProducts(await getCachedProducts())
      }
    } catch (err) {
      setError(err.message || 'Products loaded from offline cache')
      setProducts(await getCachedProducts())
    } finally {
      setLoading(false)
    }
  }, [isOnline, user])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  async function addProduct(productData) {
    if (!user) return null
    if (!isOnline) {
      const offlineProduct = {
        ...productData,
        id: `offline_${Date.now()}`,
        user_id: user.id,
        offline: true,
        created_at: new Date().toISOString(),
      }
      setProducts((prev) => [...prev, offlineProduct].sort((a, b) => a.name.localeCompare(b.name)))
      await updateCachedProduct(offlineProduct)
      return offlineProduct
    }
    const product = await createProduct(user.id, productData)
    setProducts((prev) => [...prev, product].sort((a, b) => a.name.localeCompare(b.name)))
    await updateCachedProduct(product)
    return product
  }

  async function updateProduct(id, updates) {
    const existing = products.find((product) => product.id === id)
    const optimistic = existing ? { ...existing, ...updates } : null
    if (optimistic) {
      setProducts((prev) => prev.map((product) => (product.id === id ? optimistic : product)))
      await updateCachedProduct(optimistic)
    }
    if (isOnline && !id.startsWith('offline_')) {
      const saved = await saveProduct(id, updates)
      setProducts((prev) => prev.map((product) => (product.id === id ? saved : product)))
      await updateCachedProduct(saved)
      return saved
    }
    return optimistic
  }

  async function deleteProduct(id) {
    if (isOnline && !id.startsWith('offline_')) {
      await removeProduct(id)
    }
    setProducts((prev) => prev.filter((product) => product.id !== id))
    await deleteCachedProduct(id)
  }

  async function deductStock(items) {
    const nextProducts = products.map((product) => {
      const item = items.find((entry) => entry.product_id === product.id)
      return item ? { ...product, stock: Math.max(0, Number(product.stock || 0) - Number(item.quantity || 0)) } : product
    })
    setProducts(nextProducts)
    await cacheProducts(nextProducts)
    if (isOnline) {
      await Promise.all(items.map((item) => {
        const product = nextProducts.find((entry) => entry.id === item.product_id)
        return product && !product.id.startsWith('offline_')
          ? updateProductStock(product.id, product.stock)
          : Promise.resolve()
      }))
    }
  }

  const lowStockProducts = products.filter((p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= Number(p.low_stock_alert || 5))
  const outOfStockProducts = products.filter((p) => Number(p.stock || 0) === 0)

  const value = useMemo(() => ({
    products,
    loading,
    error,
    isOnline,
    fetchProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    deductStock,
    lowStockProducts,
    outOfStockProducts,
  }), [products, loading, error, isOnline, fetchProducts])

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export function useProducts() {
  return useContext(ProductsContext)
}
