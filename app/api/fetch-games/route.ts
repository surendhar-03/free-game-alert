import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// 🔥 REAL Epic Games free games fetch
async function fetchFreeGames() {
  const res = await fetch(
    'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions'
  )

  const json = await res.json()

  const games = json.data.Catalog.searchStore.elements

  
  return games
  .map((game: any) => {
    const now = new Date()

    // 🔹 Try current promotions
    let promo =
      game.promotions?.promotionalOffers?.[0]?.promotionalOffers?.[0]

    // 🔹 If not found, try upcoming
   // Only skip if promo exists AND clearly expired
if (promo) {
  const end = new Date(promo.endDate)

  if (now > end) return null
}

    // 🔹 If still no promo, check if price is 0
    const isFreeNow = game.price?.totalPrice?.discountPrice === 0

    // ❌ Skip if not free at all
    if (!promo && !isFreeNow) return null

    let endDate = promo?.endDate || new Date(Date.now() + 2 * 86400000).toISOString()

    // 🔹 Optional: strict check only if promo exists
    if (promo) {
      const start = new Date(promo.startDate)
      const end = new Date(promo.endDate)

      if (now < start || now > end) return null
    }

    return {
      title: game.title,
      platform: 'epic',
      image: game.keyImages?.[0]?.url || '',
      original_price: `₹${game.price.totalPrice.originalPrice / 100}`,
      free_end: endDate,
    }
  })
  .filter(Boolean)
}

// 🚀 API route
export async function GET() {
  try {
    const games = await fetchFreeGames()

    let addedCount = 0

    for (const game of games) {
      // check if already exists
      const { data: existing } = await supabase
        .from('free_games')
        .select('id')
        .eq('title', game.title)
        .maybeSingle()

      // insert only if new
      if (!existing) {
        await supabase.from('free_games').insert([game])
        addedCount++
      }
    }

    return NextResponse.json({
      success: true,
      added: addedCount,
      totalFetched: games.length,
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json(
      { error: 'Failed to fetch games' },
      { status: 500 }
    )
  }
}