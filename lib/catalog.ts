import type { stores } from "./core";
export type Shop = keyof typeof stores;
export type Identity = {
  title: string;
  steam_app_id?: number | null;
  itad_id?: string | null;
};
export type Product = Identity & {
  id: string;
  slug: string;
  image_url: string;
  genres: string[];
  needs_review?: boolean;
};
export type Offer = {
  id: string;
  game_id: string;
  platform: Shop;
  source: string;
  external_id: string;
  deal_type: "free_claim" | "discount";
  sale_price: number;
  normal_price: number | null;
  currency: string;
  region: string;
  discount_percent: number;
  store_url: string;
  starts_at: string | null;
  ends_at: string | null;
  last_seen_at: string;
  is_active: boolean;
  game: Product;
};
export type Incoming = Omit<
  Offer,
  "id" | "game_id" | "last_seen_at" | "is_active" | "game"
> & { game: Identity & { image_url: string; genres: string[] } };
export type Target = {
  game_id: string;
  platforms: Shop[];
  region: string;
  currency: string;
  target_price: number | null;
  min_discount: number | null;
};
export type Watch = Target & { game: Product };
export type Item = {
  id: string;
  game: Product;
  platform: Shop;
  price_paid: number;
  normal_price: number | null;
  currency: string;
  acquisition: string;
};
export type Pending = {
  id: string;
  sale_price: number;
  currency: string;
  offer: { platform: Shop; game: Product };
};
export type Low = {
  shop: Shop;
  currency: string;
  region: string;
  lowest_price: number;
  recorded_at: string;
};
export function direct(platform: string, value: string) {
  return platform === "steam"
    ? /^https:\/\/store\.steampowered\.com\/app\/\d+\/?$/.test(value)
    : platform === "gog"
      ? /^https:\/\/www\.gog\.com\/(?:en\/)?game\/[a-z0-9_-]+$/.test(value)
      : platform === "epic" &&
        /^https:\/\/store\.epicgames\.com\/en-US\/p\/[\w-]+$/.test(value);
}
export function current(o: Offer, now: number) {
  const ttl = o.source === "steam" || o.source === "gog" ? 5 : 2;
  return (
    o.is_active &&
    direct(o.platform, o.store_url) &&
    (!o.starts_at || Date.parse(o.starts_at) <= now) &&
    (!o.ends_at || Date.parse(o.ends_at) > now) &&
    (o.source === "demo" || Date.parse(o.last_seen_at) > now - ttl * 3600000)
  );
}
export function compare(
  offers: Offer[],
  game: string,
  region: string,
  currency: string,
) {
  return offers
    .filter(
      (o) =>
        o.game_id === game && o.region === region && o.currency === currency,
    )
    .sort((a, b) => a.sale_price - b.sale_price);
}
export function hit(t: Target, o: Offer) {
  return (
    t.game_id === o.game_id &&
    t.region === o.region &&
    t.currency === o.currency &&
    t.platforms.includes(o.platform) &&
    (t.target_price === null || o.sale_price <= t.target_price) &&
    (t.min_discount === null || o.discount_percent >= t.min_discount)
  );
}
export function naming(title: string) {
  const full = title
    .toLowerCase()
    .replace(/[®™]/g, "")
    .normalize("NFKC")
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  const variant =
    full.match(
      /\b(deluxe|goty|game of the year|complete|special|definitive|remaster(?:ed)?|ultimate|gold|dlc|expansion|bundle|season pass|soundtrack|edition|pack|collection|enhanced)\b.*$/,
    )?.[0] || "";
  return {
    full,
    match_key: variant ? full.slice(0, -variant.length).trim() : full,
    edition: variant || "base",
  };
}
export function match(a: Identity, b: Identity) {
  const x = naming(a.title),
    y = naming(b.title);
  const same = !!(
    (a.steam_app_id && a.steam_app_id === b.steam_app_id) ||
    (a.itad_id && a.itad_id === b.itad_id)
  );
  const conflict =
    (a.steam_app_id && b.steam_app_id && a.steam_app_id !== b.steam_app_id) ||
    (a.itad_id && b.itad_id && a.itad_id !== b.itad_id);
  if (conflict || x.edition !== y.edition) return "review";
  if (same) return x.full === y.full ? "stable" : "review";
  if (x.full !== y.full || x.edition !== "base" || !x.full || x.full.length < 4)
    return "review";
  if ((a.steam_app_id || a.itad_id) && (b.steam_app_id || b.itad_id))
    return "review";
  return "title";
}
