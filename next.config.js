if (
  !process.env.NEXT_PUBLIC_APP_URL &&
  process.env.VERCEL_PROJECT_PRODUCTION_URL
)
  process.env.NEXT_PUBLIC_APP_URL =
    "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
const { z } = require("zod");
if (process.env.NEXT_PUBLIC_DEMO !== "true") {
  const key = z.string().min(1);
  const config = z
    .object({
      NEXT_PUBLIC_APP_URL: z.url(),
      NEXT_PUBLIC_SUPABASE_URL: z.url(),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: key,
      SUPABASE_SERVICE_ROLE_KEY: key,
      CRON_SECRET: z.string().min(32),
      NEXT_PUBLIC_VAPID_PUBLIC_KEY: key,
      VAPID_PRIVATE_KEY: key,
      VAPID_SUBJECT: key,
      ADMIN_USER_ID: z.union([z.literal(""), z.uuid()]).optional(),
      DIRECT_FEEDS: z
        .string()
        .regex(/^(?:(?:epic|steam|gog)(?:,(?:epic|steam|gog))*)?$/)
        .optional(),
    })
    .safeParse(process.env);
  if (!config.success)
    throw Error(
      "Missing/invalid configuration: " +
        config.error.issues.map((i) => i.path.join(".")).join(", ") +
        ". Set NEXT_PUBLIC_DEMO=true for isolated demo.",
    );
}
module.exports = {
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_EMAIL_ENABLED: String(
      !!process.env.EMAIL_FROM &&
        /^re_[\w-]{20,}$/.test(process.env.RESEND_API_KEY || ""),
    ),
    NEXT_PUBLIC_TELEGRAM_ENABLED: String(!!process.env.TELEGRAM_BOT_TOKEN),
  },
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: __dirname },
  experimental: { cpus: 3 },
};
