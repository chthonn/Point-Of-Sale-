import { Ionicons } from '@expo/vector-icons'
import { format } from 'date-fns'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Card, Notice, Screen } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useProducts } from '../context/ProductsContext'
import { useSales } from '../context/SalesContext'
import { colors, spacing, typography } from '../theme'
import { formatCurrency } from '../utils/currency'

function Stat({ icon, label, value, sub, tone = colors.brand }) {
  return (
    <Card style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: `${tone}18` }]}><Ionicons name={icon} color={tone} size={20} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>
    </Card>
  )
}

export function DashboardScreen() {
  const { profile, subscription } = useAuth()
  const { products, lowStockProducts, loading } = useProducts()
  const { pendingSync, syncing, syncPendingSales, getDailySummary } = useSales()
  const [closing, setClosing] = useState({ revenue: 0, profit: 0, count: 0, payments: { cash: 0, ecocash: 0, card: 0, transfer: 0 } })

  async function refresh() {
    setClosing(await getDailySummary())
  }

  useEffect(() => {
    refresh()
  }, [])

  const totalStock = products.reduce((sum, product) => sum + Number(product.stock || 0), 0)
  const businessName = profile?.business_name || 'My Shop'

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good day</Text>
          <Text style={typography.title}>{businessName}</Text>
          <Text style={styles.sub}>{format(new Date(), 'EEEE, dd MMMM yyyy')}</Text>
        </View>
        <Pressable onPress={refresh} style={styles.refresh}><Ionicons name="refresh" color={colors.muted} size={18} /></Pressable>
      </View>

      <Notice tone={pendingSync > 0 ? 'info' : 'info'}>
        {pendingSync > 0
          ? `${pendingSync} offline sale${pendingSync > 1 ? 's' : ''} waiting to sync. ${syncing ? 'Syncing now...' : 'Tap sync from status when online.'}`
          : 'All offline sales are synced.'}
      </Notice>

      {pendingSync > 0 ? <Pressable onPress={syncPendingSales}><Text style={styles.sync}>Sync now</Text></Pressable> : null}

      <Text style={styles.section}>Daily Closing</Text>
      <View style={styles.grid}>
        <Stat icon="cash-outline" label="Revenue" value={formatCurrency(closing.revenue)} sub={`${closing.count} sale${closing.count === 1 ? '' : 's'}`} />
        <Stat icon="trending-up-outline" label="Profit" value={formatCurrency(closing.profit)} tone={colors.info} />
      </View>

      <Card>
        <Text style={styles.cardTitle}>Payment Totals</Text>
        <View style={styles.payments}>
          {Object.entries(closing.payments).map(([method, total]) => (
            <View key={method} style={styles.paymentBox}>
              <Text style={styles.label}>{method}</Text>
              <Text style={styles.paymentValue}>{formatCurrency(total)}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Text style={styles.section}>Inventory</Text>
      <View style={styles.grid}>
        <Stat icon="cube-outline" label="Products" value={loading ? '...' : products.length} sub={`${totalStock} units total`} tone={colors.info} />
        <Stat icon="warning-outline" label="Low Stock" value={lowStockProducts.length} sub="items need restock" tone={colors.warning} />
      </View>

      {lowStockProducts.length > 0 ? (
        <Card>
          <Text style={styles.cardTitle}>Low Stock List</Text>
          {lowStockProducts.slice(0, 5).map((product) => (
            <View key={product.id} style={styles.lowRow}>
              <Text style={styles.lowName}>{product.name}</Text>
              <Text style={styles.badge}>{product.stock} left</Text>
            </View>
          ))}
        </Card>
      ) : null}

      <Card style={styles.plan}>
        <Text style={styles.label}>Current Plan</Text>
        <Text style={styles.planText}>{subscription?.plan_type || 'Trial'} · {subscription?.status || 'active'}</Text>
      </Card>
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg },
  greeting: { color: colors.muted, fontWeight: '600' },
  sub: { color: colors.faint, fontSize: 12, marginTop: 2 },
  refresh: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#eef0f2', alignItems: 'center', justifyContent: 'center' },
  sync: { color: colors.info, fontWeight: '800', marginVertical: spacing.sm },
  section: { color: colors.faint, fontSize: 12, fontWeight: '900', textTransform: 'uppercase', marginTop: spacing.lg, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1, flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  statIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  value: { color: colors.text, fontSize: 20, fontWeight: '900', marginTop: 2 },
  cardTitle: { ...typography.heading, fontSize: 15, marginBottom: spacing.md },
  payments: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  paymentBox: { width: '48%', backgroundColor: colors.background, borderRadius: 12, padding: spacing.md },
  paymentValue: { color: colors.text, fontWeight: '900', marginTop: 2 },
  lowRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  lowName: { color: colors.text, fontWeight: '700', flex: 1 },
  badge: { color: '#92400e', backgroundColor: colors.warningSoft, overflow: 'hidden', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, fontSize: 12, fontWeight: '800' },
  plan: { backgroundColor: colors.brandSoft },
  planText: { color: colors.brandDark, fontWeight: '900', textTransform: 'capitalize', marginTop: 2 },
})
