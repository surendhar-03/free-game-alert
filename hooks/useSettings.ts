'use client'

import { useState, useEffect } from 'react'
import type { UserSettings, Platform } from '@/types'

const DEFAULT_SETTINGS: Partial<UserSettings> = {
  platforms: ['epic', 'steam', 'gog', 'prime'],
  push_enabled: true,
  email_enabled: true,
  expiry_reminders: true,
  email: '',
}

export function useSettings(userId: string | null) {
  const [settings, setSettings] = useState<Partial<UserSettings>>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!userId) { setLoading(false); return }
    fetch(`/api/notify?user_id=${userId}`)
      .then((r) => r.json())
      .then(({ settings: s }) => {
        if (s) setSettings(s)
      })
      .finally(() => setLoading(false))
  }, [userId])

  async function save(patch: Partial<UserSettings>) {
    if (!userId) return
    const updated = { ...settings, ...patch }
    setSettings(updated)
    setSaving(true)
    await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, ...updated }),
    })
    setSaving(false)
  }

  function togglePlatform(platform: Platform) {
    const current = settings.platforms ?? []
    const next = current.includes(platform)
      ? current.filter((p) => p !== platform)
      : [...current, platform]
    save({ platforms: next })
  }

  return { settings, loading, saving, save, togglePlatform }
}
