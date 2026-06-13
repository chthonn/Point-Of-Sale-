import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Button, Card, Screen } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { colors, spacing } from '../theme'

const PLANS = [
  { id: 'basic', name: 'Basic', price: '$5 / month', features: ['Unlimited products', 'Unlimited sales', 'Offline mode', 'Receipt sharing', 'Single device'] },
  { id: 'pro', name: 'Pro', price: '$12 / month', features: ['Everything in Basic', 'Multi-device sync', 'Advanced analytics', 'Reports export', 'Multi-cashier roles'] },
]

export function SubscriptionScreen({ navigation }) {
  const { user, subscription, refreshProfile, signOut } = useAuth()
  const [activating, setActivating] = useState(null)

  async function activate(plan) {
    setActivating(plan.id)
    const endDate = new Date()
    endDate.setMonth(endDate.getMonth() + 1)
    await supabase.from('subscriptions').upsert({
      user_id: user.id,
      plan_type: plan.id,
      status: 'active',
      start_date: new Date().toISOString(),
      end_date: endDate.toISOString(),
    })
    await supabase.from('users').update({ subscription_status: 'active', plan_type: plan.id }).eq('id', user.id)
    await refreshProfile()
    setActivating(null)
    navigation.navigate('Main')
  }

  return (
    <Screen>
      <View style={styles.logo}>
        <View style={styles.logoBox}><Ionicons name="bag-handle" color={colors.brand} size={30} /></View>
        <Text style={styles.title}>ZimPOS Plans</Text>
        <Text style={styles.sub}>Choose a plan to continue</Text>
      </View>

      {PLANS.map((plan) => (
        <Card key={plan.id} style={[styles.planCard, plan.id === 'pro' && styles.pro]}>
          <View style={styles.planHeader}>
            <View>
              <Text style={styles.planName}>{plan.name}</Text>
              <Text style={styles.price}>{plan.price}</Text>
            </View>
            {plan.id === 'pro' ? <Text style={styles.popular}>Popular</Text> : null}
          </View>
          {plan.features.map((feature) => (
            <View key={feature} style={styles.feature}>
              <Ionicons name="checkmark-circle" color={colors.brand} size={16} />
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
          <Button onPress={() => activate(plan)} disabled={!!activating} style={{ marginTop: spacing.md }}>
            {activating === plan.id ? 'Activating...' : `Get ${plan.name}`}
          </Button>
        </Card>
      ))}

      {subscription?.status === 'trial' ? <Text style={styles.trial}>Trial active until {subscription.end_date ? new Date(subscription.end_date).toLocaleDateString() : 'soon'}</Text> : null}
      <Button variant="secondary" onPress={signOut}>Sign Out</Button>
    </Screen>
  )
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center', marginBottom: spacing.xl },
  logoBox: { width: 60, height: 60, borderRadius: 16, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  title: { color: colors.text, fontSize: 26, fontWeight: '900' },
  sub: { color: colors.muted, marginTop: spacing.xs },
  planCard: { marginBottom: spacing.md, gap: spacing.sm },
  pro: { borderColor: colors.brand, backgroundColor: '#f0fdf4' },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  planName: { color: colors.text, fontSize: 22, fontWeight: '900' },
  price: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 2 },
  popular: { color: '#fff', backgroundColor: colors.brand, overflow: 'hidden', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, fontSize: 12, fontWeight: '900' },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 2 },
  featureText: { color: colors.text, fontWeight: '600' },
  trial: { textAlign: 'center', color: colors.muted, fontWeight: '700', marginVertical: spacing.lg },
})
