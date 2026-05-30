import { useState } from 'react'
import { CheckCircle, ShoppingBag, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'

const PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: '$5 / month',
    priceUSD: 5,
    color: 'border-blue-400 bg-blue-50',
    btn: 'bg-blue-600 text-white',
    features: [
      'Unlimited products',
      'Unlimited sales',
      'Offline mode',
      'Receipt printing',
      'WhatsApp sharing',
      'Single device',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$12 / month',
    priceUSD: 12,
    popular: true,
    color: 'border-brand-500 bg-brand-50',
    btn: 'bg-brand-600 text-white',
    features: [
      'Everything in Basic',
      'Multi-device sync',
      'Advanced analytics',
      'Sales reports export',
      'Priority support',
      'Multi-cashier roles',
    ],
  },
]

export default function SubscriptionPage() {
  const { user, subscription, signOut, refreshProfile } = useAuth()
  const [activating, setActivating] = useState(null)
  const navigate = useNavigate()

  async function handleActivate(plan) {
    setActivating(plan.id)
    // In production: integrate with Paynow, EcoCash, or Stripe
    // Here we simulate activation for demo purposes
    try {
      const endDate = new Date()
      endDate.setMonth(endDate.getMonth() + 1)

      await supabase.from('subscriptions').upsert({
        user_id: user.id,
        plan_type: plan.id,
        status: 'active',
        start_date: new Date().toISOString(),
        end_date: endDate.toISOString(),
      })

      await supabase.from('users').update({
        subscription_status: 'active',
        plan_type: plan.id,
      }).eq('id', user.id)

      await refreshProfile()
      navigate('/')
    } catch (err) {
      alert('Activation failed: ' + err.message)
    } finally {
      setActivating(null)
    }
  }

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const isExpired = subscription && subscription.status !== 'trial' &&
    new Date(subscription.end_date) < new Date()

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-700 to-brand-900 px-4 py-8">
      <div className="max-w-sm mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white rounded-2xl shadow-lg mb-3">
            <ShoppingBag className="text-brand-600" size={28} />
          </div>
          <h1 className="text-2xl font-black text-white">ZimPOS Plans</h1>
          {isExpired ? (
            <p className="text-brand-200 text-sm mt-1">Your subscription has expired. Renew to continue.</p>
          ) : (
            <p className="text-brand-200 text-sm mt-1">Choose a plan to get started</p>
          )}
        </div>

        {/* Plans */}
        {PLANS.map((plan) => (
          <div key={plan.id}
            className={`bg-white rounded-3xl p-5 shadow-xl border-2 relative ${plan.color}`}>
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-brand-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                  Most Popular
                </span>
              </div>
            )}
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-black text-gray-900">{plan.name}</h2>
                <p className="text-2xl font-bold text-gray-900">{plan.price}</p>
              </div>
            </div>
            <ul className="space-y-2 mb-4">
              {plan.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                  <CheckCircle size={15} className="text-brand-500 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => handleActivate(plan)}
              disabled={!!activating}
              className={`w-full py-3.5 rounded-xl font-bold text-base transition-all active:scale-95 ${plan.btn}
                disabled:opacity-60`}
            >
              {activating === plan.id ? 'Activating...' : `Get ${plan.name}`}
            </button>
          </div>
        ))}

        {/* Trial info */}
        {subscription?.status === 'trial' && (
          <div className="bg-white/10 rounded-2xl p-4 text-white text-sm text-center">
            <p className="font-semibold">You're on a free trial</p>
            <p className="text-brand-200 text-xs mt-1">
              Trial ends {subscription.end_date
                ? new Date(subscription.end_date).toLocaleDateString()
                : 'soon'}
            </p>
          </div>
        )}

        <button onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 py-3 text-brand-200 text-sm">
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </div>
  )
}
