import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { Button, Card, EmptyState, Notice, Screen, Sheet, TextField } from '../components/ui'
import { useProducts } from '../context/ProductsContext'
import { colors, spacing, typography } from '../theme'
import { formatCurrency } from '../utils/currency'

const blankProduct = { name: '', buy_price: '', sell_price: '', stock: '', low_stock_alert: '5' }

function ProductForm({ product, onSave, onClose }) {
  const [form, setForm] = useState(product ? {
    name: product.name || '',
    buy_price: String(product.buy_price || ''),
    sell_price: String(product.sell_price || ''),
    stock: String(product.stock || ''),
    low_stock_alert: String(product.low_stock_alert || 5),
  } : blankProduct)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function submit() {
    const buyPrice = Number.parseFloat(form.buy_price) || 0
    const sellPrice = Number.parseFloat(form.sell_price)
    const stock = Number.parseInt(form.stock, 10) || 0
    const lowStockAlert = Number.parseInt(form.low_stock_alert, 10) || 5
    if (!form.name.trim() || Number.isNaN(sellPrice) || sellPrice <= 0) return setError('Name and selling price are required')
    if (buyPrice < 0 || stock < 0 || lowStockAlert < 0) return setError('Prices and stock cannot be negative')

    setSaving(true)
    setError('')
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
      setError(err.message || 'Could not save product')
    } finally {
      setSaving(false)
    }
  }

  const buyPrice = Number.parseFloat(form.buy_price) || 0
  const sellPrice = Number.parseFloat(form.sell_price)
  const profit = !Number.isNaN(sellPrice) && sellPrice > 0 ? sellPrice - buyPrice : null

  return (
    <Sheet visible onClose={onClose}>
      <Text style={typography.heading}>{product ? 'Edit Product' : 'Add Product'}</Text>
      {error ? <Notice tone="danger" style={{ marginTop: spacing.md }}>{error}</Notice> : null}
      <View style={styles.form}>
        <TextField label="Product Name" value={form.name} onChangeText={(v) => setField('name', v)} placeholder="e.g. Coca Cola 500ml" />
        <View style={styles.row}>
          <TextField label="Buy Price" value={form.buy_price} onChangeText={(v) => setField('buy_price', v)} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <TextField label="Sell Price" value={form.sell_price} onChangeText={(v) => setField('sell_price', v)} keyboardType="decimal-pad" style={{ flex: 1 }} />
        </View>
        {profit !== null ? <Notice tone={profit < 0 ? 'danger' : 'info'}>Profit preview: {formatCurrency(profit)} per unit</Notice> : null}
        <View style={styles.row}>
          <TextField label="Stock" value={form.stock} onChangeText={(v) => setField('stock', v)} keyboardType="number-pad" style={{ flex: 1 }} />
          <TextField label="Low Alert" value={form.low_stock_alert} onChangeText={(v) => setField('low_stock_alert', v)} keyboardType="number-pad" style={{ flex: 1 }} />
        </View>
        <Button onPress={submit} disabled={saving}>{saving ? 'Saving...' : product ? 'Update Product' : 'Add Product'}</Button>
      </View>
    </Sheet>
  )
}

export function ProductsScreen() {
  const { products, loading, error, addProduct, updateProduct, deleteProduct } = useProducts()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)

  const filtered = useMemo(() => products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())), [products, search])

  function confirmDelete(product) {
    Alert.alert('Delete Product?', `Remove ${product.name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteProduct(product.id) },
    ])
  }

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={typography.title}>Products</Text>
          <Button onPress={() => setAdding(true)} style={{ minHeight: 40 }}>Add</Button>
        </View>
        <TextField value={search} onChangeText={setSearch} placeholder="Search products..." style={{ marginTop: spacing.md }} />
        {error ? <Notice tone="danger" style={{ marginTop: spacing.md }}>{error}</Notice> : null}
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon={<Ionicons name="cube-outline" size={44} color={colors.faint} />} title={loading ? 'Loading products...' : 'No products yet'} body="Tap Add to add your first product" />}
        renderItem={({ item }) => {
          const stock = Number(item.stock || 0)
          return (
            <Card style={styles.productRow}>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.productName}>{item.name}</Text>
                  {stock === 0 ? <Text style={styles.badgeRed}>Out</Text> : stock <= Number(item.low_stock_alert || 5) ? <Text style={styles.badgeWarn}>{stock} left</Text> : null}
                </View>
                <View style={styles.metaRow}>
                  <Text style={styles.price}>{formatCurrency(item.sell_price)}</Text>
                  <Text style={styles.meta}>cost: {formatCurrency(item.buy_price)}</Text>
                  <Text style={styles.meta}>{stock} units</Text>
                </View>
              </View>
              <Pressable onPress={() => setEditing(item)} style={styles.smallButton}><Ionicons name="create-outline" size={18} color={colors.info} /></Pressable>
              <Pressable onPress={() => confirmDelete(item)} style={styles.smallButton}><Ionicons name="trash-outline" size={18} color={colors.danger} /></Pressable>
            </Card>
          )
        }}
      />
      {adding ? <ProductForm onSave={addProduct} onClose={() => setAdding(false)} /> : null}
      {editing ? <ProductForm product={editing} onSave={(data) => updateProduct(editing.id, data)} onClose={() => setEditing(null)} /> : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  productName: { color: colors.text, fontWeight: '900', fontSize: 15 },
  metaRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs, flexWrap: 'wrap' },
  price: { color: colors.brand, fontWeight: '900' },
  meta: { color: colors.muted, fontSize: 12 },
  smallButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.background },
  badgeRed: { color: colors.danger, backgroundColor: colors.dangerSoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, overflow: 'hidden', fontSize: 11, fontWeight: '900' },
  badgeWarn: { color: colors.warning, backgroundColor: colors.warningSoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, overflow: 'hidden', fontSize: 11, fontWeight: '900' },
  form: { gap: spacing.md, marginTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
})
