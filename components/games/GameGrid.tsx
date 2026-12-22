'use client'

import { useState } from 'react'
import { GameCard } from './GameCard'
import type { FreeGame, Platform } from '@/types'

const PLATFORMS: { value: Platform | 'all'; label: string }[] = [
  { value: 'all',   label: 'All' },
  { value: 'epic',  label: 'Epic' },
  { value: 'steam', label: 'Steam' },
  { value: 'gog',   label: 'GOG' },
  { value: 'prime', label: 'Prime' },
]

export function GameGrid({ games }: { games: FreeGame[] }) {
  const [filter, setFilter] = useState<Platform | 'all'>('all')

  const filtered = filter === 'all' ? games : games.filter((g) => g.platform === filter)

  return (
    <div>
      <div className="flex gap-2 mb-6 flex-wrap">
        {PLATFORMS.map((p) => {
          const count = p.value === 'all' ? games.length : games.filter((g) => g.platform === p.value).length
          return (
            <button
              key={p.value}
              onClick={() => setFilter(p.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
                filter === p.value
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
            >
              {p.label}
              <span className={`ml-1.5 text-xs ${filter === p.value ? 'text-gray-300' : 'text-gray-400'}`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🎮</div>
          <p className="text-sm">No free games right now on {filter}. Check back soon!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  )
}
