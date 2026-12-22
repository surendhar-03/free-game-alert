# FreeGameAlert v2

Compare PC game sales, find free-to-keep offers and set price targets. All checkouts happen directly at the store.

[Local demo](http://127.0.0.1:3000) · [Architecture case study](docs/CASE-STUDY.md) · [Mobile screenshot](docs/mobile.png)

![FreeGameAlert desktop](docs/home.png)

![Walkthrough from feed to library](docs/demo.gif)

## Start locally

Use Node 22.15 or a newer Node 22 release, npm and the repository root. The nested starter and archive are excluded. The seeded demo uses local storage for preferences, watch targets and alert history, plus seven-day cookies for the most recent visit and library. It sends nothing. No public deployment has been made.

```sh
npm ci
npm run demo
```

Choose Demo, finish onboarding, open Deals → Steam → Discounts, and compare Baldur’s Gate 3. Watch it at $40 or follow Get deal, then confirm or dismiss the visit. Library entries are marked by you. Use Reset demo in Settings to start over. The US/USD samples use Steam and Epic store artwork. No promotion is implied. Confirm image rights before publishing.

[Comparison](docs/detail.png) · [Library](docs/library.png) · [Feed](docs/feed.png)

## Architecture

```mermaid
flowchart LR
  Browser -->|session cookies| Next[Next.js proxy and routes]
  Next --> Auth[Supabase Auth]
  Next -->|user session| DB[(Postgres with RLS)]
  Clock[Authorized scheduler] --> Worker[Server jobs]
  Worker --> Feeds[Cleared direct store feeds]
  Worker -->|service role| DB
  Worker --> Reserve[Unique event reservation]
  Reserve --> Channels[Email / push / Telegram / Discord]
```

The feed supports platform, price, discount, genre, text, expiry and sorting filters. Each game ranks offers within one region and currency. A watch target can require price, percentage or both. Weekly digests and UTC quiet hours are optional. The service worker caches only the offline page and bypasses store redirects.

## Connected development setup

1. Create a fresh Supabase development project. Run [schema.sql](lib/db/schema.sql) once in SQL Editor. The file also contains a transition from the exact v1 baseline at 8a1beeb. Back up and test on a disposable clone first. That transition archives old run and notification tables, preserves settings and devices, and restricts access to legacy offers and claims. Historical claims lack trusted clicks, so they are not imported.
2. Copy .env.example to .env.local only if the latter does not exist. Otherwise update the existing file privately. Set NEXT_PUBLIC_DEMO=false and fill the table below. Use the same origin everywhere, including localhost versus 127.0.0.1.
3. In Supabase Auth, enable Email. Set Site URL to the app origin and add the exact origin plus /api/auth/callback to redirect URLs. Keep the magic-link confirmation URL in the template. Open links in the requesting browser. In Google Cloud create a Web OAuth client with the callback shown by Supabase (project auth endpoint ending /auth/v1/callback). Enter that client ID and secret in the Supabase Google provider and enable it.
4. Verify a sending domain in Resend, apply its DNS records, create a send-only API key and choose a From address on that domain. Generate the push pair with `npx web-push generate-vapid-keys`. Use a monitored mailto contact.
5. In Telegram use BotFather /newbot, store the bot token server-side, start the bot in a private chat and obtain the numeric chat ID from getUpdates privately. In Discord use Channel settings → Integrations → Webhooks → New webhook and copy its URL. Enter destinations only in live Settings. These values are private database fields, not encrypted at the application layer.
6. Run `npm run dev`. Verify /api/health, sign in, finish onboarding, enable push over HTTPS or localhost, and test each configured channel with your own destinations. Allow browser notifications. Confirm unread history after a scheduled run. Test deletion on a disposable account only.
7. Test RLS with two development users. Confirm one cannot select or mutate the other's settings, claims, subscriptions or alerts. Confirm anonymous reads only see the catalog and unauthenticated private requests return 401. Verify cancellation, export and unsubscribe before inviting users.

| Variable                      | Purpose                                                                                                     |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------- |
| NEXT_PUBLIC_DEMO              | true for isolated demo, false for live builds                                                               |
| NEXT_PUBLIC_APP_URL           | Canonical origin without final slash                                                                        |
| NEXT_PUBLIC_SUPABASE_URL      | Project URL                                                                                                 |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Browser publishable or anon key                                                                             |
| SUPABASE_SERVICE_ROLE_KEY     | Server service role for workers and deletion                                                                |
| NEXT_PUBLIC_VAPID_PUBLIC_KEY  | Browser subscription key                                                                                    |
| VAPID_PRIVATE_KEY             | Push signature secret                                                                                       |
| VAPID_SUBJECT                 | Operator mailto URI                                                                                         |
| RESEND_API_KEY                | Server delivery token                                                                                       |
| EMAIL_FROM                    | Verified sender                                                                                             |
| TELEGRAM_BOT_TOKEN            | Server Telegram token                                                                                       |
| CRON_SECRET                   | Use at least 32 random bytes, for example openssl rand -hex 32                                              |
| DIRECT_FEEDS                  | Optional comma-separated cleared sources, empty by default                                                  |
| ADMIN_USER_ID                 | Optional authenticated user's UUID for /admin. Server checks this before reading logs with the service role |
| ITAD_API_KEY                  | Reserved for future endpoint verification only, no active integration                                       |

## Deployment and schedules

1. Push only the tracked project to your own private repository after reviewing tracked files. Import the repository in Vercel, framework Next.js, root directory dot, Node 22, default npm build. For a demo use NEXT_PUBLIC_DEMO=true, your canonical origin, and use vercel.demo.json as vercel.json in a separate deployment branch. No production secrets are needed for a demo.
2. For live hosting set all variables in the intended Vercel environment, set NEXT_PUBLIC_DEMO=false, update Supabase redirect URLs and rebuild. Use separate credentials for previews. Never expose service secrets under NEXT_PUBLIC names.
3. On a plan with hourly cron support keep vercel.json. For Hobby remove its crons block before deploying and use an external scheduler such as cron-job.org. Configure HTTPS GET requests in UTC with the private header `Authorization: Bearer <CRON_SECRET>`. Never put the secret in a URL. Use only one scheduler.
4. Verify health, run sync-free and sync-deals, inspect scraper_runs and server logs, then run it twice to check duplicate protection. Check the deployed sign-in, device, claim and library flow before sharing the URL.

| Path                       | UTC expression | Work                                     |
| -------------------------- | -------------- | ---------------------------------------- |
| /api/cron/sync-free        | 0 * * * *      | Refresh Epic and send free announcements |
| /api/cron/sync-deals       | 10 */4 * * *   | Refresh Steam and GOG                    |
| /api/cron/price-alerts     | 30 */4 * * *   | Check watch targets                      |
| /api/cron/expiry-reminders | 0 9 * * *      | Send reminders inside the final 48 hours |
| /api/cron/weekly-digest    | 0 10 * * 1     | Group weekly offers per user             |

## Technical decisions

- Next.js App Router, React and strict TypeScript share contracts across routes and UI. Next 16 proxy refreshes protected sessions. Supabase SSR stores cookies and Supabase JS handles privileged jobs behind server-only imports. Zod validates payloads and startup settings.
- TanStack Query caches data and refreshes after confirmed writes. Tailwind/PostCSS and local CSS handle responsive styling. The local shadcn-style button uses Radix Slot. Lucide supplies icons, Manrope and Space Grotesk are self-hosted, next-themes handles system colors, and Sonner announces status.
- Motion animates layout, GSAP ScrollTrigger and Lenis coordinate desktop storytelling, canvas-confetti marks completion and lazy Lottie renders status art. Reduced-motion users skip large movements.
- Resend and web-push handle protocol details. Telegram and Discord use native fetch. Notifications reserve a unique user, promotion and event before dispatch. One provider failure does not cancel other sends. Reservations prevent duplicate attempts but a crash can leave an unsent entry. Inspect empty sent_via and provider logs before manual reconciliation. A reminder and weekly digest are separate opted-in events.
- A game owns multiple offers. Stable Steam or ITAD IDs take precedence, then exact normalized base titles when a shared ID is missing. Edition and DLC markers are checked separately. Review flagged games before merging. Identically named releases lacking IDs may collide. Unique source, external ID and region keys make ingestion repeatable.
- The server accepts only stored HTTPS product paths on known domains. It snapshots the listed price before an HTTP 302. A one-use trusted click and an explicit confirmation are required. The estimate can differ from checkout taxes or coupons. Anonymous visits do not create live library entries.
- PGlite runs SQL tests locally with simulated Supabase roles. Production RLS and provider behavior still need live checks.
- Provider calls have ten-second timeouts, one retry after 750ms except for rate limiting, separate logs, and atomic retirement of missing listings. Stale offers are hidden after two hours for Epic or five for Steam and GOG. Observed lows cover only this deployment. The limiter is per process. Structured error names go to application logs.

## Feed clearance and coverage

Leave DIRECT_FEEDS empty until permission, rate limits and artwork usage are confirmed. Enable only approved names, for example steam,gog,epic. Each source has a saved real fixture in tests/fixtures. Feed URLs are in lib/scrapers/adapters.ts. Review scraper_runs in /admin. No rows are fetched for disabled feeds.

| Source                                             | Coverage and limitations                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Steam                                              | Featured paid specials, IN/INR and US/USD. Zero-priced games excluded.                                                                                                                                                                                                                                                                                                      |
| GOG                                                | First US/USD discounts page, games only. Missing deadlines stay unknown.                                                                                                                                                                                                                                                                                                    |
| Epic                                               | Active timed free offers for IN and US. A zero original price is unknown for savings.                                                                                                                                                                                                                                                                                       |
| [GamerPower](https://www.gamerpower.com/api-read)  | Saved responses only. Credit [GamerPower](https://www.gamerpower.com/) and respect 10 requests per second. Intermediary links excluded.                                                                                                                                                                                                                                     |
| [CheapShark](https://apidocs.cheapshark.com/)      | Stores and sample deals were inspected. Mandatory provider redirects conflict with direct-only navigation. No polling or publication.                                                                                                                                                                                                                                       |
| [IsThereAnyDeal](https://docs.isthereanydeal.com/) | Unverified. Sign in, verify email, register an app, review price-comparison permissions and request necessary approvals. Put the key in private .env.local as ITAD_API_KEY. Before enabling, test the deals cut filter at 100, prices, overview, lows and country filters. Remove credentials from fixtures. Reject intermediary links and do not rewrite attribution URLs. |
| Prime Gaming                                       | Coming soon, no verified direct source.                                                                                                                                                                                                                                                                                                                                     |

Watch targets are tied to their original market. A target fires once per user and offer, even if the price drops again. A daily expiry check can deliver inside the final 48 hours. Quiet hours can skip scheduled events.

- Vitest checks parsing, dispatch, validation and timing. React Testing Library with jsdom covers accessible components. Playwright tests Chromium flows. Lighthouse measures browser quality. ESLint checks framework and type patterns, Prettier formats staged code through Husky and lint-staged. Type packages support strict checks. Matching Windows and Linux Rolldown bindings support the Vitest runner locally and on GitHub Actions.

## Verification

Run `./check.ps1 6` in PowerShell for an isolated typecheck, lint, unit test and production build. Or export NEXT_PUBLIC_DEMO=true and run the four npm scripts in CI. Run `npm run scan` after building. It looks for known names and literal private values in static assets and cannot prove the absence of all leaks.

For browser checks start the demo build with NEXT_PUBLIC_DEMO=true and `npm start -- -H 127.0.0.1 -p 3310`. Run `npm run e2e` in a second shell with Chrome installed. CI installs Chromium. The optional live test needs TEST_URL set to a development origin, E2E_LIVE=true and E2E_EMAIL set to an authorized mailbox. Run `npx playwright test live.spec.ts --headed` and open the emailed link in that browser within 150 seconds. Do not run the demo suite against production.

## Roadmap and limits

Add durable per-channel recovery, pagination beyond Supabase response limits, shared rate limiting, verified Telegram ownership and centralized error aggregation. Load-test worker timeouts before scaling. Improve translation coverage, audit accessibility manually and review legal text and artwork permissions before publication. Hosted CI, authenticated access, actual delivery, long-running schedules and installability on physical devices require independent verification.

### Local results

The v2 production demo passed typecheck, ESLint, 15 unit and database tests and a Next.js production build. Six Playwright scenarios passed. The live mailbox test was skipped. Lighthouse 12.8.2 measured 91 performance, 100 accessibility, 100 best practices and 100 SEO on the local mobile home page. Lab scores can vary. The static scan found no matching key names or configured private values in 35 assets.
