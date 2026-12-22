'use client'

import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { signInWithEmail } = useAuth()
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await signInWithEmail(email)
    if (error) {
      setError(error.message)
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="max-w-sm mx-auto mt-20 text-center">
        <div className="text-4xl mb-4">📬</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-2">Check your email</h1>
        <p className="text-gray-500 text-sm">
          We sent a magic link to <strong>{email}</strong>. Click it to sign in — no password needed.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-sm mx-auto mt-20">
      <div className="text-center mb-8">
        <div className="text-4xl mb-3">🎮</div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Sign in to FreeGameAlert</h1>
        <p className="text-gray-500 text-sm">Get notified when free games drop. No password required.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={loading || !email}
          className="btn btn-primary w-full justify-center py-2.5"
        >
          {loading ? 'Sending…' : 'Send magic link'}
        </button>

        <p className="text-xs text-center text-gray-400">
          We'll email you a sign-in link. No spam, unsubscribe anytime.
        </p>
      </form>
    </div>
  )
}
