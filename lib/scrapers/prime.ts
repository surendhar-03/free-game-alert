import type { ScraperResult } from '@/types'

// Amazon Prime Gaming — no public API, uses their offers endpoint
// Note: May require rotating user-agent or a headless browser (Puppeteer)
// for production use if they add bot protection.
export async function scrapePrime(): Promise<ScraperResult> {
  try {
    const res = await fetch(
      'https://gaming.amazon.com/home',
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
          Accept: 'text/html',
        },
        next: { revalidate: 0 },
      }
    )

    // TODO: parse the HTML response with cheerio to extract game cards
    // This is a placeholder — the actual selectors depend on Amazon's DOM
    // Consider using a third-party API like https://www.primegamingapi.com
    // or a service like ScrapingBee for reliable scraping.

    const text = await res.text()
    console.log('[prime] page length:', text.length)

    return { games: [], error: 'Prime scraper not yet implemented — needs HTML parsing' }
  } catch (err: any) {
    return { games: [], error: err.message }
  }
}
