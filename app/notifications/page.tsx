import { supabaseAdmin } from '@/lib/db/supabase'
import { formatDistanceToNow } from 'date-fns'
import { PlatformBadge } from '@/components/ui/PlatformBadge'
import type { Notification } from '@/types'

// For demo — in production use session user id
const DEMO_USER_ID = 'demo-user-123'

async function getNotifications() {
  const { data } = await supabaseAdmin
    .from('notifications')
    .select('*, game:free_games(*)')
    .eq('user_id', DEMO_USER_ID)
    .order('sent_at', { ascending: false })
    .limit(50)
  return (data ?? []) as (Notification & { game: any })[]
}

export default async function NotificationsPage() {
  const notifications = await getNotifications()

  return (
    <div className="max-w-lg">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Notifications</h1>
        <p className="text-gray-500 text-sm">Your recent game alerts.</p>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🔔</div>
          <p className="text-sm">No notifications yet. Enable alerts in Settings!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((n) => (
            <div key={n.id} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4 items-start">
              <div className="text-2xl mt-0.5">
                {n.type === 'expiry_reminder' ? '⏰' : '🎁'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-medium text-gray-900 truncate">{n.game?.title}</p>
                  {n.game && <PlatformBadge platform={n.game.platform} />}
                </div>
                <p className="text-xs text-gray-400">
                  {n.type === 'expiry_reminder' ? 'Expiry reminder' : 'New free game'} ·{' '}
                  {formatDistanceToNow(new Date(n.sent_at), { addSuffix: true })}
                </p>
                <div className="flex gap-1 mt-1.5">
                  {n.sent_via?.map((channel) => (
                    <span key={channel} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                      {channel}
                    </span>
                  ))}
                </div>
              </div>
              {n.game && (
                <a
                  href={n.game.store_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline whitespace-nowrap mt-0.5"
                >
                  Claim →
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
