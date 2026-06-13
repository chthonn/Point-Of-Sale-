import { Ionicons } from '@expo/vector-icons'
import { format } from 'date-fns'
import { useEffect, useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { Card, EmptyState, LoadingState, Screen, SegmentControl } from '../components/ui'
import { useSales } from '../context/SalesContext'
import { colors, spacing, typography } from '../theme'
import { formatCurrency } from '../utils/currency'

const PERIODS = [
  { label: 'Today', value: 'today' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
  { label: 'All', value: 'all' },
]

export function HistoryScreen() {
  const { sales, fetchSales } = useSales()
  const [period, setPeriod] = useState('today')
  const [expanded, setExpanded] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchSales(period).finally(() => setLoading(false))
  }, [period])

  const totalRevenue = sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0)
  const totalProfit = sales.reduce((sum, sale) => sum + Number(sale.profit || 0), 0)

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Text style={typography.title}>Sales History</Text>
        <View style={{ marginTop: spacing.md }}>
          <SegmentControl options={PERIODS} value={period} onChange={setPeriod} />
        </View>
      </View>

      <View style={styles.summary}>
        <Card style={styles.summaryCard}><Text style={styles.label}>Sales</Text><Text style={styles.count}>{sales.length}</Text></Card>
        <Card style={styles.summaryCard}><Text style={styles.label}>Revenue</Text><Text style={styles.money}>{formatCurrency(totalRevenue)}</Text></Card>
        <Card style={styles.summaryCard}><Text style={styles.label}>Profit</Text><Text style={[styles.money, { color: colors.info }]}>{formatCurrency(totalProfit)}</Text></Card>
      </View>

      {loading ? <LoadingState label="Loading sales..." /> : (
        <FlatList
          data={sales}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState icon={<Ionicons name="bag-outline" color={colors.faint} size={44} />} title="No sales yet" body="Sales will appear here after checkout" />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: spacing.sm }}>
              <Pressable onPress={() => setExpanded(expanded === item.id ? null : item.id)} style={styles.saleTop}>
                <View>
                  <Text style={styles.saleTitle}>{format(new Date(item.created_at), 'HH:mm')} · {formatCurrency(item.total)}</Text>
                  <Text style={styles.meta}>{format(new Date(item.created_at), 'dd MMM yyyy')} · {item.payment_method || 'cash'} {item.status === 'offline' ? '· offline' : ''}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.meta}>profit</Text>
                  <Text style={styles.profit}>{formatCurrency(item.profit)}</Text>
                </View>
              </Pressable>
              {expanded === item.id && item.sale_items ? (
                <View style={styles.items}>
                  {item.sale_items.map((entry, index) => (
                    <View key={`${entry.id || entry.product_id}-${index}`} style={styles.itemRow}>
                      <Text style={styles.meta}>{entry.products?.name || entry.name || 'Product'} x {entry.quantity}</Text>
                      <Text style={styles.itemTotal}>{formatCurrency(entry.price * entry.quantity)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </Card>
          )}
        />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.border },
  summary: { flexDirection: 'row', gap: spacing.sm, padding: spacing.lg, paddingBottom: spacing.sm },
  summaryCard: { flex: 1, padding: spacing.md, alignItems: 'center' },
  label: { color: colors.muted, fontSize: 11, fontWeight: '800' },
  count: { color: colors.text, fontSize: 22, fontWeight: '900', marginTop: 2 },
  money: { color: colors.brand, fontSize: 15, fontWeight: '900', marginTop: 4 },
  list: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xxl },
  saleTop: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  saleTitle: { color: colors.text, fontWeight: '900', fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  profit: { color: colors.info, fontWeight: '900', marginTop: 2 },
  items: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: spacing.sm },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  itemTotal: { color: colors.text, fontWeight: '800', fontSize: 12 },
})
