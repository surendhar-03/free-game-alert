import webpush from 'web-push'
import type { FreeGame, PushSubscriptionJSON } from '@/types'

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export async function sendPushNotification(
  subscription: PushSubscriptionJSON,
  game: FreeGame
) {
  const payload = JSON.stringify({
    title: `Free on ${game.platform.toUpperCase()}: ${game.title}`,
    body: `Claim it before ${new Date(game.free_end).toLocaleDateString()}`,
    icon: '/icons/icon-192.png',
    url: game.store_url,
  })

  await webpush.sendNotification(subscription as any, payload)
}
