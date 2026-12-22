export type Platform = 'epic' | 'steam' | 'gog' | 'prime'

export interface FreeGame {
  id: string
  title: string
  description: string
  platform: Platform
  image_url: string
  store_url: string
  original_price: string | null
  free_start: string       // ISO date
  free_end: string         // ISO date
  created_at: string
}

export interface UserSettings {
  id: string
  user_id: string
  platforms: Platform[]
  push_enabled: boolean
  email_enabled: boolean
  expiry_reminders: boolean
  email: string | null
  push_subscription: PushSubscriptionJSON | null
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string
  user_id: string
  game_id: string
  type: 'new_game' | 'expiry_reminder'
  sent_via: ('push' | 'email')[]
  sent_at: string
  game?: FreeGame
}

export interface PushSubscriptionJSON {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
}

export interface ScraperResult {
  games: Omit<FreeGame, 'id' | 'created_at'>[]
  error?: string
}
