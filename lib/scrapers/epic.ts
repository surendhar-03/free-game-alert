import type { ScraperResult } from '@/types'

const EPIC_FREE_GAMES_URL =
  'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US'

export async function scrapeEpic(): Promise<ScraperResult> {
  try {
    const res = await fetch(EPIC_FREE_GAMES_URL, { next: { revalidate: 0 } })
    const data = await res.json()

    const elements: any[] =
      data?.data?.Catalog?.searchStore?.elements ?? []

    const games = elements
      .filter((el) => {
        const promos = el.promotions?.promotionalOffers?.[0]?.promotionalOffers
        return promos?.some((p: any) => p.discountSetting?.discountPercentage === 0)
      })
      .map((el) => {
        const promo =
          el.promotions.promotionalOffers[0].promotionalOffers[0]
        const slug = el.catalogNs?.mappings?.[0]?.pageSlug ?? el.urlSlug

        return {
          title: el.title,
          description: el.description ?? '',
          platform: 'epic' as const,
          image_url:
            el.keyImages?.find((img: any) => img.type === 'Thumbnail')?.url ??
            el.keyImages?.[0]?.url ?? '',
          store_url: `https://store.epicgames.com/en-US/p/${slug}`,
          original_price: el.price?.totalPrice?.fmtPrice?.originalPrice ?? null,
          free_start: promo.startDate,
          free_end: promo.endDate,
        }
      })

    return { games }
  } catch (err: any) {
    return { games: [], error: err.message }
  }
}
