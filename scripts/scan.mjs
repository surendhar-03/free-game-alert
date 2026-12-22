import { readdirSync, readFileSync, existsSync } from "node:fs";
import { parseEnv } from "node:util";
const env = existsSync(".env.local")
  ? parseEnv(readFileSync(".env.local", "utf8"))
  : process.env;
if (existsSync(".env.production.local"))
  Object.assign(env, parseEnv(readFileSync(".env.production.local", "utf8")));
const keys = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "VAPID_PRIVATE_KEY",
  "RESEND_API_KEY",
  "CRON_SECRET",
  "TELEGRAM_BOT_TOKEN",
  "ITAD_API_KEY",
  "ADMIN_USER_ID",
];
const files = readdirSync(".next/static", { recursive: true }).filter((s) =>
  /\.(js|map|css)$/.test(s),
);
if (!files.length) throw Error("No build");
for (const f of files) {
  const s = readFileSync(".next/static/" + f, "utf8");
  for (const k of keys)
    if (s.includes(k) || (env[k] && s.includes(env[k])))
      throw Error(k + " leaked in " + f);
}
console.log(
  "Scanned",
  files.length,
  "client assets. No matches for server key names or",
  keys.filter((k) => env[k]).length,
  "configured private values.",
);
