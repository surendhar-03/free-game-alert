import "server-only";
import { admin } from "../db/server";
import { epic, giveaways } from "./parse";
export async function refresh(platform: string, region = "GLOBAL") {
  const start = Date.now(),
    db = admin();
  const url =
    platform === "epic"
      ? "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=" +
        region +
        "&allowCountries=" +
        region
      : "https://www.gamerpower.com/api/giveaways?platform=" +
        platform +
        "&type=game";
  let error: string | null = null,
    count = 0;
  try {
    const get = async () => {
      const res = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw Error("HTTP " + res.status);
      return res.json();
    };
    const data = await get().catch(async () => {
      await new Promise((r) => setTimeout(r, 600));
      return get();
    });
    const games =
      platform === "epic" ? epic(data, region) : giveaways(data, platform);
    if (games.length)
      await db
        .from("free_games")
        .upsert(
          games.map((g) => ({ ...g, last_seen: new Date().toISOString() })),
          { onConflict: "title,platform,region,free_start" },
        )
        .throwOnError();
    count = games.length;
  } catch (e) {
    error = e instanceof Error ? e.message.slice(0, 180) : "Write failed";
  }
  const log = {
    platform,
    region,
    error,
    success: !error,
    duration_ms: Date.now() - start,
    game_count: count,
  };
  await db.from("scraper_runs").insert(log).throwOnError();
  return log;
}
