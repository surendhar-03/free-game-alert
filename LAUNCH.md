# Public launch

Run `node scripts/publish.mjs` from the project root on the configured PC. Choose your Vercel team and create or select **freegamealert** with Next.js at the repository root. Verify the team and project before typing PUBLISH. This uploads only the named production variables through the CLI and deploys the source allowed by .vercelignore. Keep Vercel system variables enabled for the production URL. Never commit or share .env files.

1. Open the production alias while signed out. Check /api/games and /deals. Use the stable production HTTPS origin for all remaining steps.
2. In Supabase Authentication → URL Configuration set Site URL to that origin and allow its /api/auth/callback URL. Configure custom SMTP with a verified sender for public magic links. Test using a non-team account in the same browser. Confirm the guide opens once and settings persist after signing out and back in.
3. In Supabase Vault add fga_origin (origin without trailing slash) and fga_cron (CRON_SECRET from .env.production.local). Run lib/db/schedule.sql once in the SQL editor as postgres. Check cron.job_run_details and net._http_response status codes, then verify scraper_runs. These jobs keep the feed fresh. Without them free games expire from view after two hours and sales after five. Vercel handles daily reminders and weekly digests.
4. Never rerun schema.sql on the already migrated database. Google login, Resend alerts and Telegram are optional. Only enable Google after configuring the provider. Verify browser push with your own device before advertising notifications.
