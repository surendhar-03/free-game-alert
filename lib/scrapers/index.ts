// Scraper registry — each platform has its own file in this folder
// Called by /api/cron/check-games every hour

export { scrapeEpic } from './epic'
export { scrapeSteam } from './steam'
export { scrapeGog } from './gog'
export { scrapePrime } from './prime'

import { scrapeEpic } from './epic'
import { scrapeSteam } from './steam'
import { scrapeGog } from './gog'
import { scrapePrime } from './prime'
import type { ScraperResult } from '@/types'

export async function scrapeAll(): Promise<ScraperResult[]> {
  const results = await Promise.allSettled([
    scrapeEpic(),
    scrapeSteam(),
    scrapeGog(),
    scrapePrime(),
  ])

  return results.map((r) =>
    r.status === 'fulfilled'
      ? r.value
      : { games: [], error: r.reason?.message ?? 'Unknown error' }
  )
}
