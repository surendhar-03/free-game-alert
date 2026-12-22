# FreeGameAlert

Get notified instantly when free games drop on Epic, Steam, GOG, and Amazon Prime Gaming.

## Stack
- **Next.js 14** — frontend + API routes
- **Supabase** — database + auth
- **Vercel** — hosting + cron jobs
- **Resend** — email notifications
- **Web Push API** — browser push notifications

## Project structure

```
freegamealert/
├── app/
│   ├── api/
│   │   ├── cron/
│   │   │   ├── check-games/route.ts   # Hourly scrape + notify
│   │   │   └── expiry-reminders/      # Daily expiry warnings
│   │   ├── games/route.ts             # GET /api/games
│   │   ├── notify/route.ts            # Save push subscription
│   │   └── auth/                      # Supabase auth callbacks
│   ├── games/page.tsx                 # Main game feed
│   ├── settings/page.tsx              # Notification preferences
│   └── notifications/page.tsx         # Notification history
├── components/
│   ├── ui/                            # Buttons, badges, cards
│   ├── layout/                        # Nav, header, footer
│   ├── games/                         # GameCard, GameGrid
│   └── notifications/                 # NotificationFeed
├── lib/
│   ├── scrapers/
│   │   ├── index.ts                   # scrapeAll()
│   │   ├── epic.ts                    # Epic Games Store
│   │   ├── steam.ts                   # Steam free weekends
│   │   ├── gog.ts                     # GOG giveaways
│   │   └── prime.ts                   # Amazon Prime Gaming
│   ├── notifications/
│   │   ├── push.ts                    # Web Push helper
│   │   └── email.ts                   # Resend email helper
│   └── db/
│       ├── supabase.ts                # Supabase clients
│       └── schema.sql                 # DB schema — run in Supabase
├── types/index.ts                     # Shared TypeScript types
├── hooks/                             # React hooks
├── .env.example                       # Copy to .env.local
├── vercel.json                        # Cron schedules
└── next.config.js
```

## Getting started

1. **Clone and install**
   ```bash
   git clone https://github.com/you/freegamealert
   cd freegamealert
   npm install
   ```

2. **Set up Supabase**
   - Create a project at supabase.com
   - Run `lib/db/schema.sql` in the SQL editor
   - Copy your URL and keys

3. **Generate VAPID keys** (for push notifications)
   ```bash
   npx web-push generate-vapid-keys
   ```

4. **Configure environment**
   ```bash
   cp .env.example .env.local
   # Fill in all values
   ```

5. **Run locally**
   ```bash
   npm run dev
   ```

6. **Deploy to Vercel**
   ```bash
   npx vercel --prod
   ```
   Add your env vars in the Vercel dashboard. Cron jobs activate automatically.

## Cron schedule
| Job | Schedule | Purpose |
|-----|----------|---------|
| `/api/cron/check-games` | Every hour | Scrape + notify new games |
| `/api/cron/expiry-reminders` | 9am daily | Warn before games expire |
