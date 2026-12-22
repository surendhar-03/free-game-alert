import type { ScraperResult } from '@/types'

// GOG — uses their public catalog API filtered to free/giveaway
export async function scrapeGog(): Promise<ScraperResult> {
  try {
    const res = await fetch(
      'https://catalog.gog.com/v1/catalog?limit=10&price=between:0,0&order=desc:trending',
      { next: { revalidate: 0 } }
    )
    const data = await res.json()
    const products: any[] = data?.products ?? []

    const games = products.map((p) => ({
      title: p.title,
      description: p.description ?? '',
      platform: 'gog' as const,
      image_url: p.coverHorizontal ?? '',
      store_url: `https://www.gog.com${p.storeLink}`,
      original_price: p.price?.base ?? null,
      free_start: new Date().toISOString(),
      free_end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    }))

    return { games }
  } catch (err: any) {
    return { games: [], error: err.message }
  }
}
