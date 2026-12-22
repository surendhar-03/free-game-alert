import { NextResponse } from 'next/server'
import { scrapeAll } from '@/lib/scrapers'
import { supabaseAdmin } from '@/lib/db/supabase'
import { sendPushNotification, sendEmailNotification } from '@/lib/notifications'
import type { FreeGame, UserSettings } from '@/types'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function GET(req: Request) {
  // Verify this is called by Vercel Cron or an authorised request
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 1. Scrape all platforms
  const results = await scrapeAll()
  const allGames = results.flatMap((r) => r.games)

  if (!allGames.length) {
    return NextResponse.json({ message: 'No games found', errors: results.map((r) => r.error) })
  }

  // 2. Upsert into DB (ignore duplicates via unique constraint)
  const { data: inserted, error: dbError } = await supabaseAdmin
    .from('free_games')
    .upsert(allGames, { onConflict: 'title,platform,free_start', ignoreDuplicates: true })
    .select()

  if (dbError) {
    console.error('[cron] DB error:', dbError)
    return NextResponse.json({ error: dbError.message }, { status: 500 })
  }

  const newGames: FreeGame[] = inserted ?? []
  if (!newGames.length) {
    return NextResponse.json({ message: 'No new games to notify about' })
  }

  // 3. Get all users who want notifications
  const { data: users } = await supabaseAdmin
    .from('user_settings')
    .select('*')

  if (!users?.length) {
    return NextResponse.json({ message: 'No users to notify', newGames: newGames.length })
  }

  // 4. Send notifications per user based on their preferences
  for (const user of users as UserSettings[]) {
    const relevantGames = newGames.filter((g) =>
      user.platforms.includes(g.platform)
    )
    if (!relevantGames.length) continue

    if (user.push_enabled && user.push_subscription) {
      for (const game of relevantGames) {
        await sendPushNotification(user.push_subscription, game).catch(console.error)
      }
    }

    if (user.email_enabled && user.email) {
      await sendEmailNotification(user.email, relevantGames).catch(console.error)
    }

    // Log sent notifications to avoid duplicates
    await supabaseAdmin.from('notifications').upsert(
      relevantGames.map((g) => ({
        user_id: user.user_id,
        game_id: g.id,
        type: 'new_game',
        sent_via: [
          ...(user.push_enabled ? ['push'] : []),
          ...(user.email_enabled ? ['email'] : []),
        ],
      })),
      { onConflict: 'user_id,game_id,type', ignoreDuplicates: true }
    )
  }

  return NextResponse.json({ ok: true, newGames: newGames.length, notified: users.length })
}
