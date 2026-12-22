// Operator-run only. Never print secret values or pass them as command-line arguments.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createInterface } from "node:readline/promises";
const cli = "reports/vercel-cli/node_modules/vercel/dist/vc.js";
function run(args, input) {
  const child = spawnSync(process.execPath, [cli, ...args], {
    stdio: input ? ["pipe", "inherit", "inherit"] : "inherit",
    input,
  });
  if (child.status !== 0) throw Error("Stopped at " + args[0]);
}
const env = Object.assign(
  {},
  ...[".env.local", ".env.production.local"].map((p) =>
    parseEnv(readFileSync(p, "utf8")),
  ),
);
const names = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
  "VAPID_PRIVATE_KEY",
  "VAPID_SUBJECT",
  "CRON_SECRET",
];
if (!names.every((k) => env[k]) || env.CRON_SECRET.length < 32)
  throw Error("Missing production configuration");
if (!existsSync(cli))
  throw Error(
    "Install with npm.cmd install --prefix reports/vercel-cli vercel@69.7.0",
  );
run(["login"]);
if (!existsSync(".vercel/project.json"))
  run(["link", "--project", "freegamealert"]);
const project = JSON.parse(readFileSync(".vercel/project.json", "utf8"));
if (project.projectName !== "freegamealert")
  throw Error("Only link the freegamealert project");
run(["project", "inspect", "freegamealert"]);
const rl = createInterface({ input: process.stdin, output: process.stdout });
const yes = await rl.question(
  "Upload Supabase, push and cron configuration to this project's production environment, replacing matching variables, then publish? Type PUBLISH to proceed. ",
);
rl.close();
if (yes !== "PUBLISH") process.exit(1);
for (const k of names)
  run(
    [
      "env",
      "add",
      k,
      "--environment",
      "production",
      "--force",
      "--yes",
      k.startsWith("NEXT_PUBLIC_") ? "--no-sensitive" : "--sensitive",
    ],
    env[k],
  );
run(["deploy", "--prod", "--yes"]);
console.log(
  "Use the production domain in Supabase Auth URL Configuration and follow LAUNCH.md.",
);
