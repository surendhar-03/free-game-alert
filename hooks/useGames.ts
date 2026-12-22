'use client'

import { useState, useEffect, useCallback } from 'react'
import type { FreeGame, Platform } from '@/types'

export function useGames(platform?: Platform | 'all') {
  const [games, setGames] = useState<FreeGame[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetch_ = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = platform && platform !== 'all' ? `?platform=${platform}` : ''
      const res = await fetch(`/api/games${params}`)
      if (!res.ok) throw new Error('Failed to fetch games')
      const data = await res.json()
      setGames(data.games ?? [])
      setLastUpdated(new Date())
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [platform])

  useEffect(() => { fetch_() }, [fetch_])

  return { games, loading, error, refresh: fetch_, lastUpdated }
}
