'use client'

import { useSettings } from '@/hooks/useSettings'
import { usePush } from '@/hooks/usePush'
import type { Platform } from '@/types'

// For demo: in production this comes from Supabase auth
const DEMO_USER_ID = 'demo-user-123'

const PLATFORMS: { value: Platform; label: string; emoji: string }[] = [
  { value: 'epic',  label: 'Epic Games Store',    emoji: '🎮' },
  { value: 'steam', label: 'Steam (free weekends)', emoji: '🕹️' },
  { value: 'gog',   label: 'GOG',                  emoji: '🎲' },
  { value: 'prime', label: 'Amazon Prime Gaming',  emoji: '📦' },
]

export default function SettingsPage() {
  const { settings, loading, saving, save, togglePlatform } = useSettings(DEMO_USER_ID)
  const { permission, subscribed, subscribe, unsubscribe } = usePush(DEMO_USER_ID)

  if (loading) {
    return <div className="text-gray-400 text-sm py-12 text-center">Loading settings…</div>
  }

  return (
    <div className="max-w-lg">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Settings</h1>
        <p className="text-gray-500 text-sm">Manage which platforms and notifications you receive.</p>
      </div>

      {/* Platforms */}
      <section className="mb-8">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Platforms</h2>
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {PLATFORMS.map(({ value, label, emoji }) => (
            <label key={value} className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50">
              <span className="flex items-center gap-2 text-sm text-gray-800">
                <span>{emoji}</span> {label}
              </span>
              <input
                type="checkbox"
                checked={settings.platforms?.includes(value) ?? true}
                onChange={() => togglePlatform(value)}
                className="w-4 h-4 accent-blue-600"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Notifications */}
      <section className="mb-8">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Notifications</h2>
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">

          {/* Push */}
          <div className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="text-sm text-gray-800">Browser push notifications</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {permission === 'denied' ? '⛔ Blocked in browser settings' :
                 subscribed ? '✅ Subscribed' : 'Not yet enabled'}
              </p>
            </div>
            {subscribed ? (
              <button onClick={unsubscribe} className="btn text-xs py-1 px-3">Disable</button>
            ) : (
              <button onClick={subscribe} disabled={permission === 'denied'} className="btn btn-primary text-xs py-1 px-3">
                Enable
              </button>
            )}
          </div>

          {/* Email */}
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-800">Email alerts</p>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={settings.email_enabled ?? true}
                  onChange={(e) => save({ email_enabled: e.target.checked })}
                />
                <div className="w-9 h-5 bg-gray-200 peer-checked:bg-blue-600 rounded-full transition-colors peer-checked:after:translate-x-4 after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:w-4 after:h-4 after:transition-transform" />
              </label>
            </div>
            <input
              type="email"
              placeholder="your@email.com"
              value={settings.email ?? ''}
              onChange={(e) => save({ email: e.target.value })}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Expiry reminders */}
          <label className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50">
            <div>
              <p className="text-sm text-gray-800">Expiry reminders</p>
              <p className="text-xs text-gray-400 mt-0.5">Get notified 48h before a game expires</p>
            </div>
            <input
              type="checkbox"
              checked={settings.expiry_reminders ?? true}
              onChange={(e) => save({ expiry_reminders: e.target.checked })}
              className="w-4 h-4 accent-blue-600"
            />
          </label>
        </div>
      </section>

      {saving && <p className="text-xs text-blue-500">Saving…</p>}
    </div>
  )
}
