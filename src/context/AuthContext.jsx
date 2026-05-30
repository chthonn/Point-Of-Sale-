import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { saveSetting, getSetting } from '../lib/db'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [subscription, setSubscription] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else {
        setProfile(null)
        setSubscription(null)
        setLoading(false)
      }
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    try {
      const { data: profileData } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      const { data: subData } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .order('end_date', { ascending: false })
        .limit(1)
        .single()

      setProfile(profileData)
      setSubscription(subData)

      // Cache for offline
      await saveSetting('profile', profileData)
      await saveSetting('subscription', subData)
    } catch {
      // Fall back to cached data when offline
      const cachedProfile = await getSetting('profile')
      const cachedSub = await getSetting('subscription')
      setProfile(cachedProfile)
      setSubscription(cachedSub)
    } finally {
      setLoading(false)
    }
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    return { data, error }
  }

  async function signUp(email, password, businessName) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { business_name: businessName } }
    })
    return { data, error }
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

  const value = {
    user,
    profile,
    subscription,
    loading,
    signIn,
    signUp,
    signOut,
    isSubscriptionActive,
    isInGracePeriod,
    refreshProfile: () => user && fetchProfile(user.id),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
