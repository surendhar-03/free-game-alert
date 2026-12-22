# FreeGameAlert

Find limited-time PC giveaways, get an expiry reminder and keep a library of games you claimed.

[Local demo](http://127.0.0.1:3000) · [Architecture case study](docs/CASE-STUDY.md) · [Mobile screenshot](docs/mobile.png)

![FreeGameAlert desktop](docs/home.png)

![Walkthrough from feed to library](docs/demo.gif)

## Start locally

Use Node 22.15 or a newer Node 22 release, npm and the repository root. The nested starter and archive are excluded. The seeded demo stores preferences, claims and a sample notification in local storage. It sends nothing. No public deployment has been made.

```sh
npm ci
npm run demo
```

Visit the local demo link, choose Demo, finish onboarding, filter Free games, open a title, and mark it claimed. Check Library. Reset from Settings. The sample artwork comes from Steam store headers for the six named games. Their prices and store assignments are illustrative. Check redistribution rights before publication.

## Architecture

```mermaid
flowchart LR
  Browser -->|session cookies| Next[Next.js proxy and routes]
  Next --> Auth[Supabase Auth]
  Next -->|user session| DB[(Postgres with RLS)]
  Clock[Authorized scheduler] --> Worker[Server jobs]
  Worker --> Feeds[Epic and GamerPower]
  Worker -->|service role| DB
  Worker --> Reserve[Unique event reservation]
  Reserve --> Channels[Email / push / Telegram / Discord]
```

The landing page previews the feed. Search, platform filters, countdowns and the calendar export use the same offer records. Marking a game claimed records a personal note. Redemption happens externally. Settings include six Epic regions, UTC quiet hours, a weekly digest and device enrollment. The service worker caches only the offline page.

## Connected development setup

1. Create a fresh Supabase development project. Run [schema.sql](lib/db/schema.sql) once in SQL Editor. It intentionally stops on existing tables. For an existing database, back up first and prepare a separate data migration. Never run this as an in-place upgrade.
2. Copy .env.example to .env.local only if the latter does not exist. Otherwise update the existing file privately. Set NEXT_PUBLIC_DEMO=false and fill the table below. Use the same origin everywhere, including localhost versus 127.0.0.1.
3. In Supabase Auth, enable Email. Set Site URL to the app origin and add the exact origin plus /api/auth/callback to redirect URLs. Keep the magic-link confirmation URL in the template. Open links in the requesting browser. In Google Cloud create a Web OAuth client with the callback shown by Supabase (project auth endpoint ending /auth/v1/callback). Enter that client ID and secret in the Supabase Google provider and enable it.
4. Verify a sending domain in Resend, apply its DNS records, create a send-only API key and choose a From address on that domain. Generate the push pair with `npx web-push generate-vapid-keys`. Use a monitored mailto contact.
5. In Telegram use BotFather /newbot, store the bot token server-side, start the bot in a private chat and obtain the numeric chat ID from getUpdates privately. In Discord use Channel settings → Integrations → Webhooks → New webhook and copy its URL. Enter destinations only in live Settings. These values are private database fields, not encrypted at the application layer.
6. Run `npm run dev`. Verify /api/health, sign in, finish onboarding, enable push over HTTPS or localhost, and test each configured channel with your own destinations. Allow browser notifications. Confirm unread history after a scheduled run. Test deletion on a disposable account only.
7. Test RLS with two development users. Confirm one cannot select or mutate the other's settings, claims, subscriptions or alerts. Confirm anonymous reads only see the catalog and unauthenticated private requests return 401. Verify cancellation, export and unsubscribe before inviting users.

| Variable                      | Purpose                                                        |
| ----------------------------- | -------------------------------------------------------------- |
| NEXT_PUBLIC_DEMO              | true for isolated demo, false for live builds                  |
| NEXT_PUBLIC_APP_URL           | Canonical origin without final slash                           |
| NEXT_PUBLIC_SUPABASE_URL      | Project URL                                                    |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Browser publishable or anon key                                |
| SUPABASE_SERVICE_ROLE_KEY     | Server service role for workers and deletion                   |
| NEXT_PUBLIC_VAPID_PUBLIC_KEY  | Browser subscription key                                       |
| VAPID_PRIVATE_KEY             | Push signature secret                                          |
| VAPID_SUBJECT                 | Operator mailto URI                                            |
| RESEND_API_KEY                | Server delivery token                                          |
| EMAIL_FROM                    | Verified sender                                                |
| TELEGRAM_BOT_TOKEN            | Server Telegram token                                          |
| CRON_SECRET                   | Use at least 32 random bytes, for example openssl rand -hex 32 |

## Deployment and schedules

1. Push only the tracked project to your own private repository after reviewing tracked files. Import the repository in Vercel, framework Next.js, root directory dot, Node 22, default npm build. For a demo use NEXT_PUBLIC_DEMO=true, your canonical origin, and remove the crons block from the deployment copy of vercel.json. No production secrets are needed for a demo.
2. For live hosting set all variables in the intended Vercel environment, set NEXT_PUBLIC_DEMO=false, update Supabase redirect URLs and rebuild. Use separate credentials for previews. Never expose service secrets under NEXT_PUBLIC names.
3. On a plan with hourly cron support keep vercel.json. For Hobby remove its crons block before deploying and use an external scheduler such as cron-job.org. Configure HTTPS GET requests in UTC with the private header `Authorization: Bearer <CRON_SECRET>`. Never put the secret in a URL. Use only one scheduler.
4. Verify health, run check-games once, inspect scraper_runs and server logs, then run it twice to check duplicate protection. Check the deployed sign-in, device, claim and library flow before sharing the URL.

| Path                       | UTC expression | Work                                     |
| -------------------------- | -------------- | ---------------------------------------- |
| /api/cron/check-games      | 0 * * * *      | Collect offers and send announcements    |
| /api/cron/expiry-reminders | 0 9 * * *      | Send reminders inside the final 48 hours |
| /api/cron/weekly-digest    | 0 10 * * 1     | Group weekly offers per user             |

## Technical decisions

- Next.js App Router, React and strict TypeScript share contracts across routes and UI. Next 16 proxy refreshes protected sessions. Supabase SSR stores cookies and Supabase JS handles privileged jobs behind server-only imports. Zod validates payloads and startup settings.
- TanStack Query caches data and rolls back optimistic claims. Tailwind/PostCSS and local CSS handle responsive styling. The local shadcn-style button uses Radix Slot. Radix Dialog provides keyboard focus management. Lucide supplies icons, Manrope and Space Grotesk are self-hosted, next-themes handles system colors, and Sonner announces status.
- Motion animates layout, GSAP ScrollTrigger and Lenis coordinate desktop storytelling, canvas-confetti marks completion and lazy Lottie renders status art. Reduced-motion users skip large movements.
- Resend and web-push handle protocol details. Telegram and Discord use native fetch. Notifications reserve a unique user, promotion and event before dispatch. One provider failure does not cancel other sends. Reservations prevent duplicate attempts but a crash can leave an unsent entry. Inspect empty sent_via and provider logs before manual reconciliation. A reminder and weekly digest are separate opted-in events.
- Epic's unofficial promotions feed is queried for IN and selected user regions. Steam and GOG use global [GamerPower](https://www.gamerpower.com/api-read) listings, including keys with eligibility conditions. Dates without offsets are treated as UTC. Missing deadlines stay null. Listings age out after two hours without refresh. The fixtures include an empty GOG response, so positive GOG coverage remains unverified. Prime Gaming is coming soon.
- Each feed gets two ten-second attempts with a 600ms delay. Successful, empty and failed runs are logged separately. New events use promotion title, platform, region and start date. Changed titles may create new records. The daily job gives a 24–48 hour window for most offers. Quiet hours can skip scheduled events. The API limiter is in-memory per instance. Client error names and server failures use structured platform logs.
- Vitest checks parsing, dispatch, validation and timing. React Testing Library with jsdom covers accessible components. Playwright tests Chromium flows. Lighthouse measures browser quality. ESLint checks framework and type patterns, Prettier formats staged code through Husky and lint-staged. Type packages support strict checks. The Windows Rolldown binding is optional for Vitest.

## Verification

Run `./check.ps1 5` in PowerShell for an isolated typecheck, lint, unit test and production build. Or export NEXT_PUBLIC_DEMO=true and run the four npm scripts in CI. Run `npm run scan` after building. It looks for known names and literal private values in static assets and cannot prove the absence of all leaks.

For browser checks start the demo build with NEXT_PUBLIC_DEMO=true and `npm start -- -H 127.0.0.1 -p 3310`. Run `npm run e2e` in a second shell with Chrome installed. CI installs Chromium. The optional live test needs TEST_URL set to a development origin, E2E_LIVE=true and E2E_EMAIL set to an authorized mailbox. Run `npx playwright test live.spec.ts --headed` and open the emailed link in that browser within 150 seconds. Do not run the demo suite against production.

## Roadmap and limits

Add durable per-channel recovery, pagination beyond Supabase response limits, shared rate limiting, verified Telegram ownership and centralized error aggregation. Load-test worker timeouts before scaling. Improve translation coverage, audit accessibility manually and review legal text and artwork permissions before publication. Hosted CI, authenticated access, actual delivery, long-running schedules and installability on physical devices require independent verification.

### Local results

On 2026-12-22 the production demo passed strict typecheck, lint, seven unit tests and the Next build. Five Playwright scenarios passed. The live mailbox scenario was skipped. Lighthouse 12.8.2 on the local mobile landing page measured 90 performance, 100 accessibility, 100 best practices and 100 SEO in the final run. These are single-run lab results. The static scan checked 37 assets against server key names and four locally configured private values.
