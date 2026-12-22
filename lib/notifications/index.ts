import "server-only";
import { discord } from "./discord";
import { telegram } from "./telegram";
import { push } from "./push";
import { email } from "./email";
import { dispatch, type Delivery } from "./types";
import { admin } from "../db/server";
import { reserve } from "./reserve";
import { settings, channels, windowMs } from "../model";
import { current, hit, type Offer, type Target } from "../catalog";
import { sync } from "../scrapers";
export const providers = { discord, telegram, push, email };
export function active() {
  return admin()
    .from("offers")
    .select("*,game:games!inner(*)")
    .eq("is_active", true)
    .gt("last_seen_at", new Date(Date.now() - 18000000).toISOString())
    .order("sale_price");
}
export async function run(job: string) {
  const db = admin(),
    pricing = job === "price-alerts";
  const runs = job.startsWith("sync-") ? await sync(job === "sync-free") : [];
  if (job === "sync-deals") return { runs, failures: 0, sent: 0 };
  const { data: users } = await db
    .from("user_settings")
    .select("*")
    .throwOnError();
  const games = (
    (await active().throwOnError()).data as unknown as Offer[]
  ).filter((g) => current(g, Date.now()));
  const digest = job === "weekly-digest",
    expiry = job === "expiry-reminders";
  const monday = new Date();
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const type = digest
    ? "digest-" + monday.toISOString().slice(0, 10)
    : expiry
      ? "expiry_reminder"
      : pricing
        ? "price_target"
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
        .from("library_items")
        .select("game_id")
        .eq("user_id", user)
        .throwOnError();
      const batch: { id: string; g: Offer }[] = [];
      const targets: Target[] = pricing
        ? (
            await db
              .from("watchlist")
              .select("*")
              .eq("user_id", user)
              .throwOnError()
          ).data
        : [];
      for (const g of games) {
        if (
          (pricing
            ? !targets.some((t) => hit(t, g))
            : !digest && g.deal_type !== "free_claim") ||
          !prefs.platforms.includes(g.platform) ||
          claims.some((c) => c.game_id === g.game_id) ||
          batch.some(
            ({ g: b }) => b.game_id === g.game_id && b.platform === g.platform,
          ) ||
          (expiry &&
            !(g.ends_at && Date.parse(g.ends_at) <= Date.now() + windowMs))
        )
          continue;
        const id = await reserve(user, g.id, type);
        if (id) batch.push({ id, g });
      }
      if (!batch.length) continue;
      const subject = digest
        ? "Weekly game deals"
        : expiry
          ? "Ending within 48 hours"
          : pricing
            ? "Watchlist target reached"
            : "New free games";
      const text = batch
        .map(
          ({ g }) =>
            g.game.title +
            " " +
            g.currency +
            " " +
            g.sale_price +
            " — " +
            g.store_url,
        )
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
