import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/db/supabase'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const platform = searchParams.get('platform')

  let query = supabaseAdmin
    .from('free_games')
    .select('*')
    .gte('free_end', new Date().toISOString())
    .order('free_end', { ascending: true })

  if (platform && platform !== 'all') {
    query = query.eq('platform', platform)
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ games: data })
}
