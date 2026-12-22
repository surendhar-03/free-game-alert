import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/db/supabase'
import { sendPushNotification, sendEmailNotification } from '@/lib/notifications'
import type { FreeGame, UserSettings } from '@/types'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Find games expiring within 48 hours
  const in48h = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
  const now = new Date().toISOString()

  const { data: expiringGames } = await supabaseAdmin
    .from('free_games')
    .select('*')
    .gte('free_end', now)
    .lte('free_end', in48h)

  if (!expiringGames?.length) {
    return NextResponse.json({ message: 'No expiring games' })
  }

  const { data: users } = await supabaseAdmin
    .from('user_settings')
    .select('*')
    .eq('expiry_reminders', true)

  if (!users?.length) return NextResponse.json({ message: 'No users' })

  for (const user of users as UserSettings[]) {
    const relevant = (expiringGames as FreeGame[]).filter((g) =>
      user.platforms.includes(g.platform)
    )
    if (!relevant.length) continue

    // Skip if already sent expiry reminder
    const { data: already } = await supabaseAdmin
      .from('notifications')
      .select('game_id')
      .eq('user_id', user.user_id)
      .eq('type', 'expiry_reminder')
      .in('game_id', relevant.map((g) => g.id))

    const alreadySentIds = new Set(already?.map((n) => n.game_id))
    const toNotify = relevant.filter((g) => !alreadySentIds.has(g.id))
    if (!toNotify.length) continue

    if (user.push_enabled && user.push_subscription) {
      for (const game of toNotify) {
        await sendPushNotification(user.push_subscription, {
          ...game,
          title: `⏰ Expiring soon: ${game.title}`,
        }).catch(console.error)
      }
    }

    if (user.email_enabled && user.email) {
      await sendEmailNotification(user.email, toNotify).catch(console.error)
    }

    await supabaseAdmin.from('notifications').upsert(
      toNotify.map((g) => ({
        user_id: user.user_id,
        game_id: g.id,
        type: 'expiry_reminder',
        sent_via: [
          ...(user.push_enabled ? ['push'] : []),
          ...(user.email_enabled ? ['email'] : []),
        ],
      })),
      { onConflict: 'user_id,game_id,type', ignoreDuplicates: true }
    )
  }

  return NextResponse.json({ ok: true, expiringGames: expiringGames.length })
}
