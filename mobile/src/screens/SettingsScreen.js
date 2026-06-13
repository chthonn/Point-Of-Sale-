import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Alert, Share, StyleSheet, Text, View } from 'react-native'
import { Button, Card, Notice, Screen, SegmentControl, TextField } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { supabase } from '../services/supabase'
import { clearAllData, exportAllData } from '../storage/offlineStore'
import { colors, spacing, typography } from '../theme'

export function SettingsScreen({ navigation }) {
  const { user, profile, subscription, signOut, refreshProfile } = useAuth()
  const { currency, setCurrency } = useSettings()
  const [form, setForm] = useState({ business_name: '', phone: '', address: '', tax_number: '' })
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setForm({
      business_name: profile?.business_name || '',
      phone: profile?.phone || '',
      address: profile?.address || '',
      tax_number: profile?.tax_number || '',
    })
  }, [profile])

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function saveBusiness() {
    if (!user) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const { error: updateError } = await supabase
        .from('users')
        .update({
          business_name: form.business_name.trim() || 'My Business',
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          tax_number: form.tax_number.trim() || null,
        })
        .eq('id', user.id)
      if (updateError) throw updateError
      await refreshProfile()
      setNotice('Business details saved.')
    } catch (err) {
      setError(err.message || 'Could not save business details')
    } finally {
      setSaving(false)
    }
  }

  async function handleExport() {
    const data = await exportAllData()
    await Share.share({ message: JSON.stringify(data, null, 2) })
  }

  function handleClear() {
    Alert.alert('Clear Local Data?', 'A backup should be exported first. Cloud data is safe, but unsynced offline sales will be removed locally.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearAllData },
    ])
  }

  async function handleSignOut() {
    await signOut()
  }

  return (
    <Screen>
      <Text style={typography.title}>Settings</Text>

      <Card style={styles.profile}>
        <View style={styles.avatar}><Ionicons name="person" color={colors.brand} size={24} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>{profile?.business_name || 'My Business'}</Text>
          <Text style={styles.meta}>{user?.email}</Text>
          <Text style={styles.plan}>{subscription?.plan_type || 'trial'} plan</Text>
        </View>
      </Card>

      <Text style={styles.section}>Receipt Details</Text>
      <Card style={styles.form}>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {notice ? <Notice tone="info">{notice}</Notice> : null}
        <TextField label="Shop Name" value={form.business_name} onChangeText={(v) => setField('business_name', v)} placeholder="My Shop" />
        <TextField label="Phone" value={form.phone} onChangeText={(v) => setField('phone', v)} placeholder="+263..." keyboardType="phone-pad" />
        <TextField label="Address" value={form.address} onChangeText={(v) => setField('address', v)} placeholder="Shop address" />
        <TextField label="Tax/VAT Number" value={form.tax_number} onChangeText={(v) => setField('tax_number', v)} placeholder="Optional" />
        <Button onPress={saveBusiness} disabled={saving}>{saving ? 'Saving...' : 'Save Receipt Details'}</Button>
      </Card>

      <Text style={styles.section}>Subscription</Text>
      <Card style={styles.form}>
        <View style={styles.detailRow}><Text style={styles.meta}>Status</Text><Text style={styles.strong}>{subscription?.status || 'active'}</Text></View>
        <Button onPress={() => navigation.navigate('Subscription')}>Manage Subscription</Button>
      </Card>

      <Text style={styles.section}>Currency</Text>
      <SegmentControl
        value={currency}
        onChange={setCurrency}
        options={[{ label: '$ USD', value: 'USD' }, { label: 'ZiG', value: 'ZIG' }]}
      />

      <Text style={styles.section}>Data</Text>
      <Card style={styles.form}>
        <Button variant="secondary" onPress={handleExport}>Export Local Backup</Button>
        <Button variant="danger" onPress={handleClear}>Clear Local Offline Data</Button>
      </Card>

      <Button variant="danger" onPress={handleSignOut} style={{ marginTop: spacing.xl }}>Sign Out</Button>
    </Screen>
  )
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  avatar: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  profileName: { color: colors.text, fontSize: 16, fontWeight: '900' },
  meta: { color: colors.muted, fontSize: 13 },
  plan: { color: colors.brand, fontSize: 12, fontWeight: '900', textTransform: 'uppercase', marginTop: 4 },
  section: { color: colors.faint, fontSize: 12, fontWeight: '900', textTransform: 'uppercase', marginTop: spacing.xl, marginBottom: spacing.sm },
  form: { gap: spacing.md },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strong: { color: colors.text, fontWeight: '900', textTransform: 'capitalize' },
})
