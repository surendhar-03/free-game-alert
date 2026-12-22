import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/db/supabase'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const body = await req.json()
  const { user_id, subscription, email, platforms, push_enabled, email_enabled, expiry_reminders } = body

  if (!user_id) {
    return NextResponse.json({ error: 'user_id required' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('user_settings')
    .upsert({
      user_id,
      push_subscription: subscription ?? null,
      email: email ?? null,
      platforms: platforms ?? ['epic', 'steam', 'gog', 'prime'],
      push_enabled: push_enabled ?? true,
      email_enabled: email_enabled ?? true,
      expiry_reminders: expiry_reminders ?? true,
    }, { onConflict: 'user_id' })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const user_id = searchParams.get('user_id')

  if (!user_id) {
    return NextResponse.json({ error: 'user_id required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('user_settings')
    .select('*')
    .eq('user_id', user_id)
    .single()

  if (error) {
    return NextResponse.json({ settings: null })
  }

  return NextResponse.json({ settings: data })
}
