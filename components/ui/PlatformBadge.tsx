import type { Platform } from '@/types'

const config: Record<Platform, { label: string; className: string }> = {
  epic:  { label: 'Epic',  className: 'bg-blue-50 text-blue-800' },
  steam: { label: 'Steam', className: 'bg-green-50 text-green-800' },
  gog:   { label: 'GOG',   className: 'bg-amber-50 text-amber-800' },
  prime: { label: 'Prime', className: 'bg-orange-50 text-orange-900' },
}

export function PlatformBadge({ platform }: { platform: Platform }) {
  const { label, className } = config[platform]
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${className}`}>
      {label}
    </span>
  )
}
