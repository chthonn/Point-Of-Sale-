import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ShoppingBag } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', password: '', businessName: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { signUp } = useAuth()
  const navigate = useNavigate()

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.email || !form.password || !form.businessName) return setError('Fill in all fields')
    if (form.password !== form.confirmPassword) return setError('Passwords do not match')
    if (form.password.length < 6) return setError('Password must be at least 6 characters')
    setError('')
    setLoading(true)
    try {
      const { data, error: signUpError } = await signUp(form.email, form.password, form.businessName)
      if (signUpError) throw signUpError

      // Create user profile and free trial subscription
      if (data.user) {
        await supabase.from('users').insert({
          id: data.user.id,
          email: form.email,
          business_name: form.businessName,
          subscription_status: 'trial',
          plan_type: 'trial',
          role: 'admin',
        })

        const trialEnd = new Date()
        trialEnd.setDate(trialEnd.getDate() + 14) // 14-day trial
        await supabase.from('subscriptions').insert({
          user_id: data.user.id,
          plan_type: 'trial',
          status: 'trial',
          start_date: new Date().toISOString(),
          end_date: trialEnd.toISOString(),
        })
      }
      navigate('/')
    } catch (err) {
      setError(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-700 to-brand-900 flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-white rounded-2xl shadow-lg mb-3">
              <ShoppingBag className="text-brand-600" size={28} />
            </div>
            <h1 className="text-2xl font-black text-white">Create Account</h1>
            <p className="text-brand-200 text-sm">14-day free trial, no card needed</p>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-2xl">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Business Name</label>
                <input
                  name="businessName"
                  value={form.businessName}
                  onChange={handleChange}
                  placeholder="e.g. Tafara Grocery"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Min 6 characters"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm Password</label>
                <input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-4 text-base mt-2">
                {loading ? 'Creating account...' : 'Start Free Trial'}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-4">
              Have an account?{' '}
              <Link to="/login" className="text-brand-600 font-semibold">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
