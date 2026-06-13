import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { cacheProducts, getCachedProducts, updateCachedProduct, deleteCachedProduct } from '../lib/db'
import { useOnline } from '../hooks/useOnline'
import { useAuth } from './AuthContext'

const ProductsContext = createContext({})

function formatSupabaseError(error, fallback) {
  if (!error) return fallback
  return [error.message, error.details, error.hint].filter(Boolean).join(' - ') || fallback
}

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const isOnline = useOnline()
  const { user } = useAuth()

  const fetchProducts = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      if (isOnline) {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('user_id', user.id)
          .order('name')
        if (error) throw new Error(formatSupabaseError(error, 'Failed to load products'))
        if (data) {
          setProducts(data)
          await cacheProducts(data)
        }
      } else {
        const cached = await getCachedProducts()
        setProducts(cached)
      }
    } catch {
      const cached = await getCachedProducts()
      setProducts(cached)
    } finally {
      setLoading(false)
    }
  }, [isOnline, user])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  useEffect(() => {
    if (!user || !isOnline) return
    const channel = supabase
      .channel('products-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'products',
        filter: `user_id=eq.${user.id}`,
      }, fetchProducts)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [user, isOnline, fetchProducts])

  async function addProduct(productData) {
    const newProduct = {
      ...productData,
      user_id: user.id,
      created_at: new Date().toISOString(),
    }
    if (isOnline) {
      const { data, error } = await supabase.from('products').insert(newProduct).select().single()
      if (error) throw new Error(formatSupabaseError(error, 'Failed to add product'))
      setProducts((prev) => [...prev, data])
      await updateCachedProduct(data)
      return data
    }

    const tempId = `offline_${Date.now()}`
    const offlineProduct = { ...newProduct, id: tempId, offline: true }
    setProducts((prev) => [...prev, offlineProduct])
    await updateCachedProduct(offlineProduct)
    return offlineProduct
  }

  async function updateProduct(id, updates) {
    if (isOnline) {
      const { data, error } = await supabase
        .from('products').update(updates).eq('id', id).select().single()
      if (error) throw new Error(formatSupabaseError(error, 'Failed to update product'))
      setProducts((prev) => prev.map((p) => (p.id === id ? data : p)))
      await updateCachedProduct(data)
      return data
    }

    setProducts((prev) => prev.map((p) => p.id === id ? { ...p, ...updates } : p))
    const updated = products.find((p) => p.id === id)
    if (updated) await updateCachedProduct({ ...updated, ...updates })
  }

  async function deleteProduct(id) {
    if (isOnline) {
      const { error } = await supabase.from('products').delete().eq('id', id)
      if (error) throw new Error(formatSupabaseError(error, 'Failed to delete product'))
    }
    setProducts((prev) => prev.filter((p) => p.id !== id))
    await deleteCachedProduct(id)
  }

  async function deductStock(items) {
    const updates = items.map(({ product_id, quantity }) => {
      const product = products.find((p) => p.id === product_id)
      return { id: product_id, stock: Math.max(0, (product?.stock || 0) - quantity) }
    })
    if (isOnline) {
      await Promise.all(
        updates.map(async ({ id, stock }) => {
          const { error } = await supabase.from('products').update({ stock }).eq('id', id)
          if (error) throw new Error(formatSupabaseError(error, 'Failed to update product stock'))
        })
      )
    }
    const newProducts = products.map((p) => {
      const upd = updates.find((u) => u.id === p.id)
      return upd ? { ...p, stock: upd.stock } : p
    })
    setProducts(newProducts)
    await cacheProducts(newProducts)
  }

  const lowStockProducts = products.filter((p) => p.stock <= (p.low_stock_alert || 5) && p.stock > 0)
  const outOfStockProducts = products.filter((p) => p.stock === 0)

  return (
    <ProductsContext.Provider value={{
      products, loading, fetchProducts, addProduct,
      updateProduct, deleteProduct, deductStock,
      lowStockProducts, outOfStockProducts,
    }}>
      {children}
    </ProductsContext.Provider>
  )
}

export const useProducts = () => useContext(ProductsContext)
