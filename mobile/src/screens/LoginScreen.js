import { Ionicons } from '@expo/vector-icons'
import NetInfo from '@react-native-community/netinfo'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Button, Card, Notice, TextField } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { colors, spacing, typography } from '../theme'

export function LoginScreen({ navigation }) {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(true)

  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false))
    })
  }, [])

  async function handleSubmit() {
    if (!email || !password) return setError('Please fill in all fields')
    setError('')
    setLoading(true)
    const { error: signInError } = await signIn(email.trim(), password)
    if (signInError) setError(signInError.message || 'Login failed. Check your details.')
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={styles.logo}>
        <View style={styles.logoBox}><Ionicons name="bag-handle" color={colors.brand} size={34} /></View>
        <Text style={styles.brand}>Zim Point Of Sale</Text>
        <Text style={styles.sub}>Point of Sale for Zimbabwe</Text>
      </View>

      <Card style={styles.card}>
        <Text style={typography.heading}>Welcome back</Text>
        {!online ? <Notice tone="warning">No internet. Connect to log in.</Notice> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <TextField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
        <View>
          <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} placeholder="Password" />
          <Pressable onPress={() => setShowPassword((value) => !value)} style={styles.eye}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} color={colors.faint} size={20} />
          </Pressable>
        </View>
        <Button onPress={handleSubmit} disabled={loading || !online}>{loading ? 'Signing in...' : 'Sign In'}</Button>
        <Text style={styles.link} onPress={() => navigation.navigate('Register')}>No account? Register here</Text>
      </Card>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.brandDark, justifyContent: 'center', padding: spacing.xl },
  logo: { alignItems: 'center', marginBottom: spacing.xxl },
  logoBox: { width: 68, height: 68, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  brand: { color: '#fff', fontSize: 28, fontWeight: '900', textAlign: 'center' },
  sub: { color: '#bbf7d0', marginTop: spacing.xs, fontWeight: '600' },
  card: { gap: spacing.md },
  link: { color: colors.brand, textAlign: 'center', fontWeight: '800', marginTop: spacing.sm },
  eye: { position: 'absolute', right: 14, bottom: 14 },
})
