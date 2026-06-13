import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native'
import { Button, Card, Notice, TextField } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { colors, spacing, typography } from '../theme'

export function RegisterScreen({ navigation }) {
  const { signUp } = useAuth()
  const [form, setForm] = useState({ businessName: '', email: '', password: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit() {
    if (!form.businessName || !form.email || !form.password) return setError('Fill in all fields')
    if (form.password !== form.confirmPassword) return setError('Passwords do not match')
    if (form.password.length < 6) return setError('Password must be at least 6 characters')
    setError('')
    setLoading(true)
    const { error: signUpError } = await signUp(form.email.trim(), form.password, form.businessName.trim())
    if (signUpError) setError(signUpError.message || 'Registration failed')
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={styles.logo}>
        <View style={styles.logoBox}><Ionicons name="bag-handle" color={colors.brand} size={30} /></View>
        <Text style={styles.brand}>Create Account</Text>
        <Text style={styles.sub}>14-day free trial, no card needed</Text>
      </View>
      <Card style={styles.card}>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <TextField label="Business Name" value={form.businessName} onChangeText={(v) => setField('businessName', v)} placeholder="e.g. Tafara Grocery" />
        <TextField label="Email" value={form.email} onChangeText={(v) => setField('email', v)} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
        <TextField label="Password" value={form.password} onChangeText={(v) => setField('password', v)} secureTextEntry placeholder="Min 6 characters" />
        <TextField label="Confirm Password" value={form.confirmPassword} onChangeText={(v) => setField('confirmPassword', v)} secureTextEntry placeholder="Repeat password" />
        <Button onPress={handleSubmit} disabled={loading}>{loading ? 'Creating account...' : 'Start Free Trial'}</Button>
        <Text style={styles.link} onPress={() => navigation.navigate('Login')}>Have an account? Sign in</Text>
      </Card>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.brandDark, justifyContent: 'center', padding: spacing.xl },
  logo: { alignItems: 'center', marginBottom: spacing.xl },
  logoBox: { width: 60, height: 60, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  brand: { color: '#fff', fontSize: 26, fontWeight: '900' },
  sub: { color: '#bbf7d0', marginTop: spacing.xs, fontWeight: '600' },
  card: { gap: spacing.md },
  link: { color: colors.brand, textAlign: 'center', fontWeight: '800', marginTop: spacing.sm },
})
