import type { ScraperResult } from '@/types'

// Steam free weekends — uses the Steam storefront search API
export async function scrapeSteam(): Promise<ScraperResult> {
  try {
    const res = await fetch(
      'https://store.steampowered.com/search/results?maxprice=free&specials=1&json=1',
      { next: { revalidate: 0 } }
    )
    const data = await res.json()
    const items: any[] = data?.items ?? []

    const games = items.slice(0, 10).map((item) => ({
      title: item.name,
      description: '',
      platform: 'steam' as const,
      image_url: item.logo ?? '',
      store_url: `https://store.steampowered.com/app/${item.id}`,
      original_price: null,
      free_start: new Date().toISOString(),
      free_end: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    }))

    return { games }
  } catch (err: any) {
    return { games: [], error: err.message }
  }
}
