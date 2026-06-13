import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../services/supabase'
import { getSetting, saveSetting } from '../storage/settingsStore'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [subscription, setSubscription] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null)
      if (session?.user) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
      if (session?.user) fetchProfile(session.user.id)
      else {
        setProfile(null)
        setSubscription(null)
        setLoading(false)
      }
    })

    return () => data.subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()
      if (profileError) throw profileError

      const { data: subData } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .order('end_date', { ascending: false })
        .limit(1)
        .maybeSingle()

      setProfile(profileData)
      setSubscription(subData)
      await saveSetting('profile', profileData)
      await saveSetting('subscription', subData)
    } catch {
      setProfile(await getSetting('profile'))
      setSubscription(await getSetting('subscription'))
    } finally {
      setLoading(false)
    }
  }

  async function signIn(email, password) {
    return supabase.auth.signInWithPassword({ email, password })
  }

  async function signUp(email, password, businessName) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { business_name: businessName } },
    })
    if (error) return { data, error }

    if (data.user) {
      const trialEnd = new Date()
      trialEnd.setDate(trialEnd.getDate() + 14)
      await supabase.from('users').insert({
        id: data.user.id,
        email,
        business_name: businessName,
        subscription_status: 'trial',
        plan_type: 'trial',
        role: 'admin',
      })
      await supabase.from('subscriptions').insert({
        user_id: data.user.id,
        plan_type: 'trial',
        status: 'trial',
        start_date: new Date().toISOString(),
        end_date: trialEnd.toISOString(),
      })
    }
    return { data, error: null }
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  function isSubscriptionActive() {
    if (!subscription) return false
    if (subscription.status === 'trial') return true
    if (subscription.status === 'active') {
      return new Date(subscription.end_date) > new Date()
    }
    // Grace period: 3 days after expiry
    const graceEnd = new Date(subscription.end_date)
    graceEnd.setDate(graceEnd.getDate() + 3)
    return graceEnd > new Date()
  }

  function isInGracePeriod() {
    if (!subscription || subscription.status !== 'active') return false
    const now = new Date()
    const end = new Date(subscription.end_date)
    const grace = new Date(subscription.end_date)
    grace.setDate(grace.getDate() + 3)
    return now > end && now <= grace
  }

  const value = useMemo(() => ({
    user,
    profile,
    subscription,
    loading,
    signIn,
    signUp,
    signOut,
    refreshProfile: () => user && fetchProfile(user.id),
    isSubscriptionActive,
    isInGracePeriod,
  }), [user, profile, subscription, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
