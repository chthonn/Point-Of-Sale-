import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ShoppingBag, Eye, EyeOff, Wifi, WifiOff } from 'lucide-react'
import { useOnline } from '../hooks/useOnline'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const isOnline = useOnline()

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) return setError('Please fill in all fields')
    setError('')
    setLoading(true)
    try {
      const { error } = await signIn(email, password)
      if (error) throw error
      navigate('/')
    } catch (err) {
      setError(err.message || 'Login failed. Check your details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-700 to-brand-900 flex flex-col">
      {/* Header */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-12 pb-4">
        <div className="w-full max-w-sm">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
              <ShoppingBag className="text-brand-600" size={32} />
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">Zim Point Of Sale</h1>
            <p className="text-brand-200 text-sm mt-1">Point of Sale for Zimbabwe</p>
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Welcome back</h2>

            {!isOnline && (
              <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-xl p-3 mb-4 text-orange-700 text-sm">
                <WifiOff size={16} />
                <span>No internet. Connect to log in.</span>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field"
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pr-12"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !isOnline}
                className="btn-primary w-full text-base py-4 mt-2"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-4">
              No account?{' '}
              <Link to="/register" className="text-brand-600 font-semibold">
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>

      <p className="text-center text-brand-300 text-xs py-4">
        Built for Zimbabwean businesses 🇿🇼
      </p>
    </div>
  )
}
