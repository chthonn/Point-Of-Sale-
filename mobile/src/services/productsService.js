import { formatSupabaseError, supabase } from './supabase'

export async function fetchProducts(userId) {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('user_id', userId)
    .order('name')
  if (error) throw new Error(formatSupabaseError(error, 'Failed to load products'))
  return data || []
}

export async function createProduct(userId, productData) {
  const payload = {
    ...productData,
    user_id: userId,
    created_at: new Date().toISOString(),
  }
  const { data, error } = await supabase.from('products').insert(payload).select().single()
  if (error) throw new Error(formatSupabaseError(error, 'Failed to add product'))
  return data
}

export async function saveProduct(id, updates) {
  const { data, error } = await supabase.from('products').update(updates).eq('id', id).select().single()
  if (error) throw new Error(formatSupabaseError(error, 'Failed to update product'))
  return data
}

export async function removeProduct(id) {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw new Error(formatSupabaseError(error, 'Failed to delete product'))
}

export async function updateProductStock(productId, stock) {
  const { error } = await supabase.from('products').update({ stock }).eq('id', productId)
  if (error) throw new Error(formatSupabaseError(error, 'Failed to update product stock'))
}
