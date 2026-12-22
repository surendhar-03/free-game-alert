import Image from 'next/image'
import { formatDistanceToNow } from 'date-fns'
import type { FreeGame } from '@/types'
import { PlatformBadge } from '@/components/ui/PlatformBadge'

export function GameCard({ game }: { game: FreeGame }) {
  const expiresIn = formatDistanceToNow(new Date(game.free_end), { addSuffix: true })
  const isExpiringSoon =
    new Date(game.free_end).getTime() - Date.now() < 48 * 60 * 60 * 1000

  return (
    <a
      href={game.store_url}
      target="_blank"
      rel="noopener noreferrer"
      className="card group flex flex-col hover:shadow-md transition-shadow"
    >
      <div className="relative h-36 bg-gray-100 overflow-hidden">
        {game.image_url ? (
          <Image
            src={game.image_url}
            alt={game.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🎮</div>
        )}
        <div className="absolute top-2 left-2">
          <PlatformBadge platform={game.platform} />
        </div>
        <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
          FREE
        </div>
      </div>

      <div className="p-3 flex flex-col gap-1 flex-1">
        <h3 className="font-medium text-gray-900 text-sm leading-snug line-clamp-2">
          {game.title}
        </h3>
        {game.original_price && (
          <p className="text-xs text-gray-400 line-through">{game.original_price}</p>
        )}
        <p className={`text-xs mt-auto pt-1 ${isExpiringSoon ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
          {isExpiringSoon ? '⚠️ ' : ''}Expires {expiresIn}
        </p>
      </div>
    </a>
  )
}
