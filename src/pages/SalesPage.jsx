import { useState } from 'react'
import { Search, Plus, Minus, Trash2, ShoppingCart, CheckCircle, Printer, MessageCircle, X, Package } from 'lucide-react'
import { useProducts } from '../context/ProductsContext'
import { useSales } from '../context/SalesContext'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../utils/currency'
import { printReceipt, shareViaWhatsApp } from '../utils/receipt'

function ProductCard({ product, onAdd }) {
  const inStock = product.stock > 0
  return (
    <button
      onClick={() => inStock && onAdd(product)}
      disabled={!inStock}
      className={`card text-left active:scale-95 transition-all duration-100 relative
        ${inStock ? 'hover:shadow-md hover:border-brand-200' : 'opacity-50 cursor-not-allowed'}`}
    >
      {!inStock && (
        <span className="absolute top-2 right-2 badge-red text-[10px]">Out</span>
      )}
      {product.stock <= 5 && product.stock > 0 && (
        <span className="absolute top-2 right-2 badge-yellow text-[10px]">{product.stock} left</span>
      )}
      <p className="font-semibold text-gray-900 text-sm leading-tight pr-8">{product.name}</p>
      <p className="text-brand-600 font-bold text-base mt-1">{formatCurrency(product.sell_price)}</p>
    </button>
  )
}

function CartItem({ item, onIncrease, onDecrease, onRemove }) {
  const atStockLimit = item.quantity >= item.max_stock

  return (
    <div className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
        <p className="text-xs text-gray-400">
          {formatCurrency(item.price)} each · {item.max_stock} in stock
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <button onClick={() => onDecrease(item.product_id)}
          className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 active:scale-90">
          <Minus size={14} />
        </button>
        <span className="w-7 text-center font-bold text-sm">{item.quantity}</span>
        <button
          onClick={() => onIncrease(item.product_id)}
          disabled={atStockLimit}
          className="w-7 h-7 rounded-lg bg-brand-100 flex items-center justify-center text-brand-600 active:scale-90 disabled:bg-gray-100 disabled:text-gray-300 disabled:active:scale-100"
        >
          <Plus size={14} />
        </button>
      </div>
      <div className="text-right min-w-[52px]">
        <p className="text-sm font-bold text-gray-900">{formatCurrency(item.price * item.quantity)}</p>
      </div>
      <button onClick={() => onRemove(item.product_id)} className="text-red-400 active:scale-90 ml-1">
        <Trash2 size={15} />
      </button>
    </div>
  )
}

function ReceiptModal({ sale, items, onClose, business }) {
  const businessName = business?.business_name || 'My Shop'
  return (
    <div className="fixed inset-0 bg-black/60 flex items-end z-[100]" onClick={onClose}>
      <div className="bg-white rounded-t-3xl w-full max-h-[85vh] overflow-y-auto p-6 pb-8"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-brand-600">
            <CheckCircle size={22} />
            <h2 className="text-lg font-bold text-gray-900">Sale Complete!</h2>
          </div>
          <button onClick={onClose} className="text-gray-400"><X size={20} /></button>
        </div>

        <div className="bg-gray-50 rounded-2xl p-4 mb-4">
          <div className="mb-3 pb-3 border-b border-gray-200 text-sm text-gray-600">
            <p className="font-semibold text-gray-900">{businessName}</p>
            {sale.receipt_number && <p>Receipt: {sale.receipt_number}</p>}
            {business?.phone && <p>Phone: {business.phone}</p>}
            {business?.address && <p>Address: {business.address}</p>}
            {business?.tax_number && <p>Tax/VAT: {business.tax_number}</p>}
          </div>
          {items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm py-1">
              <span className="text-gray-600">{item.name} x {item.quantity}</span>
              <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
            </div>
          ))}
          <div className="border-t border-gray-200 mt-2 pt-2 flex justify-between font-bold">
            <span>Total</span>
            <span className="text-brand-600 text-lg">{formatCurrency(sale.total)}</span>
          </div>
        </div>

        {sale.offline && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-4 text-sm text-orange-700">
            Saved offline. This sale will sync when you are back online.
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => printReceipt(sale, items, business)}
            className="btn-secondary flex items-center justify-center gap-2"
          >
            <Printer size={16} /> Print
          </button>
          <button
            onClick={() => shareViaWhatsApp(sale, items, business)}
            className="bg-[#25d366] text-white font-semibold px-4 py-3 rounded-xl active:scale-95 flex items-center justify-center gap-2"
          >
            <MessageCircle size={16} /> WhatsApp
          </button>
        </div>
        <button onClick={onClose} className="btn-primary w-full mt-3">
          New Sale
        </button>
      </div>
    </div>
  )
}

export default function SalesPage() {
  const { products } = useProducts()
  const { cart, addToCart, removeFromCart, updateCartQuantity, cartTotal, cartProfit, completeSale } = useSales()
  const { profile } = useAuth()
  const [search, setSearch] = useState('')
  const [showCart, setShowCart] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [lastSale, setLastSale] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('cash')

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  async function handleCompleteSale() {
    if (cart.length === 0) return
    setCompleting(true)
    try {
      const sale = await completeSale(paymentMethod, 'USD')
      const saleItems = cart.map((c) => ({ name: c.name, quantity: c.quantity, price: c.price }))
      setLastSale({ sale, items: saleItems })
      setShowCart(false)
    } catch (err) {
      alert(err.message)
    } finally {
      setCompleting(false)
    }
  }

  return (
    <div className="min-h-full flex flex-col">
      <div className="sticky top-0 z-20 bg-gray-50 px-4 pt-4 pb-3 space-y-3 border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-900">New Sale</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="flex-1 px-4 py-4">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Package size={40} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">No products found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} onAdd={addToCart} />
            ))}
          </div>
        )}
      </div>

      {cart.length > 0 && (
        <div className="sticky bottom-0 z-20 bg-gray-50 px-4 py-3 border-t border-gray-100">
          <button
            onClick={() => setShowCart(true)}
            className="btn-primary w-full py-4 flex items-center justify-between text-base"
          >
            <div className="flex items-center gap-2">
              <ShoppingCart size={20} />
              <span>{cart.length} item{cart.length > 1 ? 's' : ''}</span>
            </div>
            <span className="font-black text-lg">{formatCurrency(cartTotal)}</span>
          </button>
        </div>
      )}

      {showCart && (
        <div className="fixed inset-0 bg-black/60 flex items-end z-[100]" onClick={() => setShowCart(false)}>
          <div className="bg-white rounded-t-3xl w-full max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-bold">Cart ({cart.length})</h2>
              <button onClick={() => setShowCart(false)} className="text-gray-400"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-5">
              {cart.map((item) => (
                <CartItem
                  key={item.product_id}
                  item={item}
                  onIncrease={(id) => updateCartQuantity(id, item.quantity + 1)}
                  onDecrease={(id) => updateCartQuantity(id, item.quantity - 1)}
                  onRemove={removeFromCart}
                />
              ))}
            </div>

            <div className="p-5 pb-7 border-t border-gray-100 space-y-4 shrink-0">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {['cash', 'ecocash', 'card', 'transfer'].map((m) => (
                  <button key={m} onClick={() => setPaymentMethod(m)}
                    className={`py-3 rounded-xl text-xs font-semibold capitalize border transition-all
                      ${paymentMethod === m
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-gray-600 border-gray-200'}`}>
                    {m}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-gray-400">Total</p>
                  <p className="text-2xl font-black text-gray-900">{formatCurrency(cartTotal)}</p>
                  <p className="text-xs text-brand-600">Profit: {formatCurrency(cartProfit)}</p>
                </div>
                <button
                  onClick={handleCompleteSale}
                  disabled={completing}
                  className="btn-primary w-full sm:w-auto sm:px-8 py-4 text-base"
                >
                  {completing ? 'Processing...' : 'Complete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {lastSale && (
        <ReceiptModal
          sale={lastSale.sale}
          items={lastSale.items}
          business={profile}
          onClose={() => setLastSale(null)}
        />
      )}
    </div>
  )
}
