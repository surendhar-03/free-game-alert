import { supabase } from '@/lib/db/supabase'
import { GameGrid } from '@/components/games/GameGrid'
import type { FreeGame } from '@/types'

export const revalidate = 3600 // refresh every hour

async function getGames(): Promise<FreeGame[]> {
  const { data } = await supabase
  .from('free_games')
  .select('*')
  .order('free_end', { ascending: true })
  return data ?? []
}

export default async function HomePage() {
  const games = await getGames()

  const expiringSoon = games.filter(
    (g) => new Date(g.free_end).getTime() - Date.now() < 48 * 60 * 60 * 1000
  )

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Free games right now</h1>
        <p className="text-gray-500 text-sm">
          {games.length} game{games.length !== 1 ? 's' : ''} available across all platforms
          {expiringSoon.length > 0 && (
            <span className="ml-2 text-red-500 font-medium">
              · {expiringSoon.length} expiring within 48h
            </span>
          )}
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {(['epic', 'steam', 'gog', 'prime'] as const).map((platform) => {
          const count = games.filter((g) => g.platform === platform).length
          const labels = { epic: 'Epic', steam: 'Steam', gog: 'GOG', prime: 'Prime' }
          return (
            <div key={platform} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
              <p className="text-2xl font-semibold text-gray-900">{count}</p>
              <p className="text-xs text-gray-500 mt-0.5">{labels[platform]}</p>
            </div>
          )
        })}
      </div>

      <GameGrid games={games} />
    </div>
  )
}
