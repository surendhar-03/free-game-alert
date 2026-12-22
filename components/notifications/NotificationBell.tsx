'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/db/supabase'
import { useAuth } from '@/hooks/useAuth'

export function NotificationBell() {
  const { user } = useAuth()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!user) return

    // Count notifications from last 24h not yet seen
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('sent_at', since)
      .then(({ count }) => setUnread(count ?? 0))
  }, [user])

  if (!user || unread === 0) return null

  return (
    <Link href="/notifications" className="relative">
      <span className="text-lg">🔔</span>
      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
        {unread > 9 ? '9+' : unread}
      </span>
    </Link>
  )
}
