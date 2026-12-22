import "server-only";
import { discord } from "./discord";
import { telegram } from "./telegram";
import { push } from "./push";
import { email } from "./email";
import { dispatch, type Delivery } from "./types";
import { admin } from "../db/server";
import { reserve } from "./reserve";
import {
  regions as allowed,
  settings,
  channels,
  windowMs,
  type Game,
} from "../model";
import { refresh } from "../scrapers";
export const providers = { discord, telegram, push, email };
export function active() {
  const now = new Date().toISOString();
  return admin()
    .from("free_games")
    .select("*")
    .gte("last_seen", new Date(Date.now() - 7200000).toISOString())
    .lte("free_start", now)
    .or("free_end.is.null,free_end.gt." + now)
    .order("free_end");
}
export async function run(job: string) {
  const db = admin(),
    { data: users } = await db.from("user_settings").select("*").throwOnError();
  const regions = new Set([
    "IN",
    ...users
      .map((u) => u.region as string)
      .filter((s) => allowed.safeParse(s).success),
  ]);
  const runs =
    job === "check-games"
      ? await Promise.all([
          refresh("steam"),
          refresh("gog"),
          ...Array.from(regions, (r) => refresh("epic", r)),
        ])
      : [];
  const { data: games } = await active().throwOnError();
  const digest = job === "weekly-digest",
    expiry = job === "expiry-reminders";
  const monday = new Date();
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const type = digest
    ? "digest-" + monday.toISOString().slice(0, 10)
    : expiry
      ? "expiry_reminder"
      : "new_game";
  let failures = 0,
    sent = 0;
  for (const row of users) {
    try {
      const { user_id: user, ...raw } = row,
        prefs = settings.parse(raw);
      const { quiet_start: a, quiet_end: b } = prefs,
        h = new Date().getUTCHours();
      if (
        (a > b ? h >= a || h < b : h >= a && h < b) ||
        (digest && !prefs.digest_enabled) ||
        (expiry && !prefs.expiry_reminders)
      )
        continue;
      const enabled = channels.options.filter(
        (c) =>
          ({
            push: prefs.push_enabled,
            email: prefs.email_enabled,
            discord: !!prefs.discord_webhook_url,
            telegram: !!prefs.telegram_chat_id,
          })[c],
      );
      if (!enabled.length) continue;
      const { data: claims } = await db
        .from("claimed_games")
        .select("game_id")
        .eq("user_id", user)
        .throwOnError();
      const batch: { id: string; g: Game }[] = [];
      for (const g of games) {
        if (
          !["GLOBAL", prefs.region].includes(g.region) ||
          !prefs.platforms.includes(g.platform) ||
          claims.some((c) => c.game_id === g.id) ||
          (expiry &&
            !(g.free_end && Date.parse(g.free_end) <= Date.now() + windowMs))
        )
          continue;
        const id = await reserve(user, g.id, type);
        if (id) batch.push({ id, g });
      }
      if (!batch.length) continue;
      const subject = digest
        ? "Weekly free games"
        : expiry
          ? "Ending within 48 hours"
          : "New free games";
      const text = batch
        .map(({ g }) => g.title + " — " + g.store_url)
        .join("\n");
      const tasks: Record<string, () => Promise<void>> = {};
      for (const c of enabled)
        tasks[c] = async () => {
          const address =
            c === "email"
              ? (await db.auth.admin.getUserById(user)).data.user?.email
              : undefined;
          const deliver: Delivery = providers[c];
          await deliver({ user, prefs, subject, text, email: address });
        };
      const sent_via = await dispatch(tasks);
      failures += enabled.length - sent_via.length;
      sent += sent_via.length;
      await db
        .from("notifications")
        .update({ sent_via })
        .in(
          "id",
          batch.map((x) => x.id),
        )
        .throwOnError();
    } catch {
      failures++;
    }
  }
  console.info(JSON.stringify({ job, sent, failures, runs }));
  return { sent, failures, runs };
}
