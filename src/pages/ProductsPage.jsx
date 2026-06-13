import { useState } from 'react'
import { Plus, Search, Edit2, Trash2, X, Package, AlertTriangle } from 'lucide-react'
import { useProducts } from '../context/ProductsContext'
import { formatCurrency } from '../utils/currency'

function ProductForm({ product, onSave, onClose }) {
  const [form, setForm] = useState(product || {
    name: '', buy_price: '', sell_price: '', stock: '', low_stock_alert: 5
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const buyPrice = parseFloat(form.buy_price) || 0
    const sellPrice = parseFloat(form.sell_price)
    const stock = parseInt(form.stock) || 0
    const lowStockAlert = parseInt(form.low_stock_alert) || 5

    if (!form.name || form.sell_price === '') return setError('Name and selling price are required')
    if (Number.isNaN(sellPrice) || sellPrice <= 0) return setError('Selling price must be greater than 0')
    if (buyPrice < 0) return setError('Buy price cannot be negative')
    if (stock < 0) return setError('Stock quantity cannot be negative')
    if (lowStockAlert < 0) return setError('Low stock alert cannot be negative')
    if (buyPrice > sellPrice) {
      const lossPerUnit = buyPrice - sellPrice
      const confirmed = window.confirm(
        `This product will sell at a loss of ${formatCurrency(lossPerUnit)} per unit. Do you still want to save it?`
      )
      if (!confirmed) return
    }

    setError('')
    setSaving(true)
    try {
      await onSave({
        name: form.name.trim(),
        buy_price: buyPrice,
        sell_price: sellPrice,
        stock,
        low_stock_alert: lowStockAlert,
      })
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const previewBuyPrice = parseFloat(form.buy_price) || 0
  const previewSellPrice = parseFloat(form.sell_price)
  const hasPricePreview = !Number.isNaN(previewSellPrice) && previewSellPrice > 0
  const profitPerUnit = hasPricePreview ? previewSellPrice - previewBuyPrice : null
  const margin = hasPricePreview
    ? ((profitPerUnit / previewSellPrice) * 100).toFixed(0)
    : null

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end z-[100]" onClick={onClose}>
      <div className="bg-white rounded-t-3xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">{product ? 'Edit Product' : 'Add Product'}</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 pb-8 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Product Name *</label>
            <input name="name" value={form.name} onChange={handleChange}
              placeholder="e.g. Coca Cola 500ml" className="input-field" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Buy Price ($)</label>
              <input name="buy_price" type="number" step="0.01" min="0"
                value={form.buy_price} onChange={handleChange}
                placeholder="0.00" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Sell Price ($) *</label>
              <input name="sell_price" type="number" step="0.01" min="0"
                value={form.sell_price} onChange={handleChange}
                placeholder="0.00" className="input-field" />
            </div>
          </div>

          {hasPricePreview && (
            <div className={`rounded-xl p-3 text-sm ${
              profitPerUnit > 0
                ? 'bg-brand-50 text-brand-700'
                : profitPerUnit < 0
                  ? 'bg-red-50 text-red-700'
                  : 'bg-gray-50 text-gray-700'
            }`}>
              {profitPerUnit > 0 && (
                <>
                  Profit: <strong>{formatCurrency(profitPerUnit)}</strong> per unit
                  {' '}<span className="font-medium">({margin}% margin)</span>
                </>
              )}
              {profitPerUnit === 0 && (
                <>
                  Break-even: <strong>{formatCurrency(0)}</strong> profit per unit
                </>
              )}
              {profitPerUnit < 0 && (
                <>
                  Loss: <strong>{formatCurrency(Math.abs(profitPerUnit))}</strong> per unit
                  {' '}<span className="font-medium">({Math.abs(margin)}% below sell price)</span>
                </>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Stock Quantity</label>
              <input name="stock" type="number" min="0"
                value={form.stock} onChange={handleChange}
                placeholder="0" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Low Stock Alert</label>
              <input name="low_stock_alert" type="number" min="0"
                value={form.low_stock_alert} onChange={handleChange}
                placeholder="5" className="input-field" />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full py-4 text-base">
            {saving ? 'Saving...' : product ? 'Update Product' : 'Add Product'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function ProductsPage() {
  const { products, loading, error, addProduct, updateProduct, deleteProduct } = useProducts()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [pageError, setPageError] = useState('')

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  async function handleDelete(id) {
    setPageError('')
    try {
      await deleteProduct(id)
      setConfirmDelete(null)
    } catch (err) {
      setPageError(err.message || 'Could not delete product')
    }
  }

  return (
    <div className="pb-4 space-y-4">
      <div className="sticky top-0 z-20 bg-gray-50 px-4 pt-4 pb-3 border-b border-gray-100 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Products</h1>
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-1.5 px-3 py-2">
            <Plus size={18} /> Add
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..." className="input-field pl-10" />
        </div>
      </div>

      {(error || pageError) && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
          {pageError || error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 px-4">
          {[1,2,3].map(i => (
            <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Package size={48} className="mx-auto mb-3 opacity-20" />
          <p className="font-medium">No products yet</p>
          <p className="text-sm mt-1">Tap "Add" to add your first product</p>
        </div>
      ) : (
        <div className="space-y-2 px-4">
          {filtered.map((product) => (
            <div key={product.id} className="card flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-gray-900 text-sm">{product.name}</p>
                  {product.stock === 0 && <span className="badge-red">Out of stock</span>}
                  {product.stock > 0 && product.stock <= (product.low_stock_alert || 5) && (
                    <span className="badge-yellow flex items-center gap-0.5">
                      <AlertTriangle size={10} /> {product.stock} left
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-brand-600 font-bold text-sm">{formatCurrency(product.sell_price)}</span>
                  {product.buy_price > 0 && (
                    <span className="text-xs text-gray-400">cost: {formatCurrency(product.buy_price)}</span>
                  )}
                  {product.buy_price > product.sell_price && (
                    <span className="badge-red">
                      loss {formatCurrency(product.buy_price - product.sell_price)}
                    </span>
                  )}
                  <span className="text-xs text-gray-500 ml-auto">{product.stock} units</span>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => setEditing(product)}
                  className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Edit2 size={14} />
                </button>
                <button onClick={() => setConfirmDelete(product)}
                  className="w-8 h-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Form */}
      {(showForm || editing) && (
        <ProductForm
          product={editing}
          onSave={editing ? (data) => updateProduct(editing.id, data) : addProduct}
          onClose={() => { setShowForm(false); setEditing(null) }}
        />
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold text-gray-900 text-lg mb-2">Delete Product?</h3>
            <p className="text-gray-600 text-sm mb-5">
              Remove <strong>{confirmDelete.name}</strong>? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete.id)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
