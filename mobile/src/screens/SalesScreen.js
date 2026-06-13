import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { Button, Card, EmptyState, Notice, Screen, SegmentControl, Sheet, TextField } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useProducts } from '../context/ProductsContext'
import { useSales } from '../context/SalesContext'
import { useSettings } from '../context/SettingsContext'
import { colors, spacing, typography } from '../theme'
import { formatCurrency } from '../utils/currency'
import { shareReceipt } from '../utils/receipt'

const PAYMENT_OPTIONS = [
  { label: 'Cash', value: 'cash' },
  { label: 'EcoCash', value: 'ecocash' },
  { label: 'Card', value: 'card' },
  { label: 'Transfer', value: 'transfer' },
]

function ProductTile({ product, onPress }) {
  const stock = Number(product.stock || 0)
  const disabled = stock <= 0
  return (
    <Pressable onPress={() => onPress(product)} disabled={disabled} style={({ pressed }) => [styles.tile, disabled && styles.disabledTile, pressed && styles.pressed]}>
      <View style={{ minHeight: 44 }}>
        <Text numberOfLines={2} style={styles.productName}>{product.name}</Text>
        {disabled ? <Text style={styles.out}>Out</Text> : stock <= Number(product.low_stock_alert || 5) ? <Text style={styles.low}>{stock} left</Text> : null}
      </View>
      <Text style={styles.price}>{formatCurrency(product.sell_price)}</Text>
    </Pressable>
  )
}

export function SalesScreen() {
  const { profile } = useAuth()
  const { currency } = useSettings()
  const { products } = useProducts()
  const { cart, addToCart, removeFromCart, updateCartQuantity, cartTotal, cartProfit, completeSale } = useSales()
  const [search, setSearch] = useState('')
  const [showCart, setShowCart] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [completing, setCompleting] = useState(false)
  const [error, setError] = useState('')
  const [lastSale, setLastSale] = useState(null)

  const filtered = useMemo(() => products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())), [products, search])

  async function handleComplete() {
    setCompleting(true)
    setError('')
    try {
      const result = await completeSale(paymentMethod, currency)
      setLastSale(result)
      setShowCart(false)
    } catch (err) {
      setError(err.message || 'Could not complete sale')
    } finally {
      setCompleting(false)
    }
  }

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Text style={typography.title}>New Sale</Text>
        <TextField value={search} onChangeText={setSearch} placeholder="Search products..." style={{ marginTop: spacing.md }} />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={{ gap: spacing.sm }}
        ListEmptyComponent={<EmptyState icon={<Ionicons name="cube-outline" color={colors.faint} size={42} />} title="No products found" />}
        renderItem={({ item }) => <ProductTile product={item} onPress={addToCart} />}
      />

      {cart.length > 0 ? (
        <View style={styles.cartBar}>
          <Button onPress={() => setShowCart(true)} style={styles.cartButton}>
            {cart.length} item{cart.length > 1 ? 's' : ''} · {formatCurrency(cartTotal)}
          </Button>
        </View>
      ) : null}

      <Sheet visible={showCart} onClose={() => setShowCart(false)}>
        <Text style={typography.heading}>Cart ({cart.length})</Text>
        {error ? <Notice tone="danger" style={{ marginTop: spacing.md }}>{error}</Notice> : null}
        <View style={styles.cartItems}>
          {cart.map((item) => (
            <View key={item.product_id} style={styles.cartRow}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.cartName}>{item.name}</Text>
                <Text style={styles.cartMeta}>{formatCurrency(item.price)} each · {item.max_stock} in stock</Text>
              </View>
              <View style={styles.qty}>
                <Pressable onPress={() => updateCartQuantity(item.product_id, item.quantity - 1)}><Ionicons name="remove-circle" color={colors.muted} size={28} /></Pressable>
                <Text style={styles.qtyText}>{item.quantity}</Text>
                <Pressable onPress={() => updateCartQuantity(item.product_id, item.quantity + 1)}><Ionicons name="add-circle" color={colors.brand} size={28} /></Pressable>
              </View>
              <Pressable onPress={() => removeFromCart(item.product_id)}><Ionicons name="trash-outline" color={colors.danger} size={20} /></Pressable>
            </View>
          ))}
        </View>
        <SegmentControl options={PAYMENT_OPTIONS} value={paymentMethod} onChange={setPaymentMethod} />
        <View style={styles.totalRow}>
          <View>
            <Text style={styles.cartMeta}>Total</Text>
            <Text style={styles.total}>{formatCurrency(cartTotal)}</Text>
            <Text style={styles.profit}>Profit: {formatCurrency(cartProfit)}</Text>
          </View>
          <Button onPress={handleComplete} disabled={completing} style={{ minWidth: 128 }}>{completing ? 'Saving...' : 'Complete'}</Button>
        </View>
      </Sheet>

      <Sheet visible={!!lastSale} onClose={() => setLastSale(null)}>
        <Text style={typography.heading}>Sale Complete</Text>
        {lastSale?.sale?.offline ? <Notice tone="warning" style={{ marginTop: spacing.md }}>Saved offline. This sale will sync when internet returns.</Notice> : null}
        <Card style={{ marginTop: spacing.md }}>
          <Text style={styles.receiptTitle}>{profile?.business_name || 'My Shop'}</Text>
          <Text style={styles.cartMeta}>{lastSale?.sale?.receipt_number}</Text>
          {lastSale?.items?.map((item, index) => (
            <View key={`${item.name}-${index}`} style={styles.receiptRow}>
              <Text style={styles.cartMeta}>{item.name} x {item.quantity}</Text>
              <Text style={styles.cartName}>{formatCurrency(item.price * item.quantity)}</Text>
            </View>
          ))}
          <View style={styles.receiptRow}>
            <Text style={styles.receiptTitle}>Total</Text>
            <Text style={styles.total}>{formatCurrency(lastSale?.sale?.total)}</Text>
          </View>
        </Card>
        <Button onPress={() => shareReceipt(lastSale.sale, lastSale.items, profile)} style={{ marginTop: spacing.md }}>Share Receipt</Button>
        <Button onPress={() => setLastSale(null)} variant="secondary" style={{ marginTop: spacing.sm }}>New Sale</Button>
      </Sheet>
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.background },
  list: { padding: spacing.lg, paddingBottom: 96, gap: spacing.sm },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: '#edf0f3', padding: spacing.md, marginBottom: spacing.sm, minHeight: 112, justifyContent: 'space-between' },
  pressed: { transform: [{ scale: 0.98 }] },
  disabledTile: { opacity: 0.45 },
  productName: { color: colors.text, fontWeight: '800', fontSize: 14, lineHeight: 18 },
  price: { color: colors.brand, fontWeight: '900', fontSize: 17 },
  out: { color: colors.danger, fontWeight: '900', marginTop: 4, fontSize: 11 },
  low: { color: colors.warning, fontWeight: '900', marginTop: 4, fontSize: 11 },
  cartBar: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border },
  cartButton: { minHeight: 56 },
  cartItems: { marginTop: spacing.md, marginBottom: spacing.md },
  cartRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  cartName: { color: colors.text, fontWeight: '800' },
  cartMeta: { color: colors.muted, fontSize: 12 },
  qty: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  qtyText: { width: 24, textAlign: 'center', fontWeight: '900', color: colors.text },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.lg, marginTop: spacing.lg },
  total: { color: colors.text, fontSize: 24, fontWeight: '900' },
  profit: { color: colors.brand, fontSize: 12, fontWeight: '800' },
  receiptTitle: { color: colors.text, fontWeight: '900' },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
})
