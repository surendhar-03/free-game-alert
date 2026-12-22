import "server-only";
import { createHash } from "node:crypto";
import { admin } from "../db/server";
import { direct, naming, match, type Product, type Incoming } from "../catalog";
import { steam, epicFree, gog, type Adapter } from "./adapters";
async function persist(feed: Adapter, items: Incoming[], stamp: string) {
  const db = admin();
  const known: Product[] = [];
  for (let start = 0; ; start += 500) {
    const { data } = await db
      .from("games")
      .select("*")
      .order("id")
      .range(start, start + 499)
      .throwOnError();
    known.push(...data);
    if (data.length < 500) break;
  }
  const rows = [];
  for (const { game, ...offer } of items) {
    if (!direct(offer.platform, offer.store_url))
      throw Error("Unexpected destination");
    const { match_key, edition, full } = naming(game.title);
    const candidates = known.filter(
      (k) =>
        naming(k.title).match_key === match_key ||
        (game.steam_app_id && game.steam_app_id === k.steam_app_id) ||
        (game.itad_id && game.itad_id === k.itad_id),
    );
    const stable = candidates.filter((k) => match(k, game) === "stable");
    const similar = stable.length
      ? stable
      : candidates.filter((k) => match(k, game) === "title");
    const one = similar.length === 1 ? similar[0] : undefined;
    const hash = createHash("sha256")
      .update([feed.source, offer.external_id, full].join(":"))
      .digest("hex")
      .slice(0, 14);
    const slug =
      one?.slug ||
      (full.replace(/[^a-z0-9]+/g, "-").slice(0, 80) || "game") + "-" + hash;
    const record = {
      ...game,
      slug,
      match_key,
      edition,
      needs_review: !one && (!!candidates.length || edition !== "base"),
      genres: [...new Set([...(one?.genres || []), ...game.genres])],
    };
    rows.push({ game: record, offer });
  }
  await db
    .rpc("publish_snapshot", {
      feed: feed.source,
      market: feed.region,
      stamp,
      rows_json: rows,
    })
    .throwOnError();
}
async function refresh(feed: Adapter) {
  const start = Date.now(),
    stamp = new Date(start).toISOString();
  let error: string | null = null,
    count = 0;
  try {
    const fetchOne = async () => {
      const r = await fetch(feed.url, {
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) throw Error("HTTP " + r.status);
      return r.json();
    };
    const data = await fetchOne().catch(async (e) => {
      if (e.message === "HTTP 429") throw e;
      await new Promise((r) => setTimeout(r, 750));
      return fetchOne();
    });
    const items = feed.parse(data, Date.now());
    await persist(feed, items, stamp);
    count = items.length;
  } catch (e) {
    error =
      e instanceof Error ? e.message.slice(0, 160) : "Database write failed";
  }
  const log = {
    source: feed.source,
    region: feed.region,
    started_at: stamp,
    status: error ? "failed" : "success",
    duration_ms: Date.now() - start,
    offers_found: count,
    error,
  };
  await admin().from("scraper_runs").insert(log).throwOnError();
  return { ...log, success: !error };
}
export async function sync(free: boolean) {
  const feeds = free
    ? [epicFree("IN"), epicFree("US")]
    : [steam("IN"), steam("US"), gog];
  const enabled = (process.env.DIRECT_FEEDS ?? "steam,epic,gog").split(",");
  const results = [];
  // Serialize publication to resolve cross-source matches against the previous snapshot.
  for (const feed of feeds.filter((f) => enabled.includes(f.source))) {
    try {
      results.push(await refresh(feed));
    } catch {
      results.push({
        source: feed.source,
        success: false,
        error: "Run log unavailable",
      });
    }
  }
  return results;
}
