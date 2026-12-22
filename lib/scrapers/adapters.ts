import { z } from "zod";
import { direct, type Incoming } from "../catalog";
import { epic, giveaways } from "./parse";
export type Adapter = {
  source: string;
  region: string;
  url: string;
  parse: (input: unknown, now: number) => Incoming[];
};
const text = z.string().min(1);
const steamData = z.object({
  specials: z.object({
    items: z.array(
      z.object({
        type: z.number(),
        id: z.int(),
        name: text,
        discounted: z.boolean(),
        discount_percent: z.number(),
        original_price: z.number().nullish(),
        final_price: z.number().nullish(),
        currency: text,
        header_image: text,
        discount_expiration: z.number().nullish(),
      }),
    ),
  }),
});
const money = z.object({
  currency: text,
  amount: z
    .string()
    .regex(/^\d+(\.\d+)?$/)
    .transform(Number),
});
const gogData = z.object({
  products: z.array(
    z.object({
      id: text,
      productType: text,
      title: text,
      storeLink: text,
      coverHorizontal: text,
      genres: z.array(z.object({ name: text })),
      price: z.object({ baseMoney: money, finalMoney: money }).nullish(),
    }),
  ),
});
export const steam = (region: string): Adapter => ({
  source: "steam",
  region,
  url:
    "https://store.steampowered.com/api/featuredcategories?cc=" +
    region +
    "&l=english",
  parse: (data, now) =>
    steamData.parse(data).specials.items.flatMap((x) => {
      const end = x.discount_expiration ? x.discount_expiration * 1000 : null;
      if (
        x.type !== 0 ||
        !x.discounted ||
        !x.original_price ||
        !x.final_price ||
        x.final_price >= x.original_price ||
        x.discount_percent < 1 ||
        (end && end <= now) ||
        x.currency !== (region === "IN" ? "INR" : "USD")
      )
        return [];
      return [
        {
          platform: "steam",
          source: "steam",
          external_id: String(x.id),
          region,
          currency: x.currency,
          game: {
            steam_app_id: x.id,
            title: x.name,
            image_url: x.header_image,
            genres: [],
          },
          sale_price: x.final_price / 100,
          normal_price: x.original_price / 100,
          deal_type: "discount",
          discount_percent: x.discount_percent,
          starts_at: null,
          ends_at: end ? new Date(end).toISOString() : null,
          store_url: "https://store.steampowered.com/app/" + x.id,
        },
      ];
    }),
});
export const gog: Adapter = {
  source: "gog",
  region: "US",
  url: "https://catalog.gog.com/v1/catalog?limit=48&discounted=eq:true&countryCode=US&currencyCode=USD&locale=en-US",
  parse: (data) =>
    gogData.parse(data).products.flatMap((x) => {
      if (x.productType !== "game" || !x.price || !direct("gog", x.storeLink))
        return [];
      const { baseMoney: b, finalMoney: f } = x.price;
      if (
        f.currency !== "USD" ||
        b.currency !== f.currency ||
        f.amount <= 0 ||
        f.amount >= b.amount
      )
        return [];
      return [
        {
          platform: "gog",
          source: "gog",
          external_id: x.id,
          region: "US",
          currency: f.currency,
          game: {
            title: x.title,
            image_url: x.coverHorizontal,
            genres: x.genres.map((g) => g.name),
          },
          sale_price: f.amount,
          normal_price: b.amount,
          deal_type: "discount",
          discount_percent: Math.max(
            1,
            Math.round(100 * (1 - f.amount / b.amount)),
          ),
          starts_at: null,
          ends_at: null,
          store_url: x.storeLink,
        },
      ];
    }),
};
export const epicFree = (region: string): Adapter => ({
  source: "epic",
  region,
  url:
    "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=" +
    region +
    "&allowCountries=" +
    region,
  parse: (data, now) =>
    epic(data, region, now)
      .filter((g) => direct("epic", g.store_url))
      .map((g) => ({
        game: { title: g.title, image_url: g.image_url, genres: [] },
        region,
        platform: "epic",
        source: "epic",
        external_id: g.external_id,
        currency: g.currency,
        sale_price: 0,
        normal_price: g.original_price,
        deal_type: "free_claim",
        discount_percent: 100,
        starts_at: g.free_start,
        ends_at: g.free_end,
        store_url: g.store_url,
      })),
});
// Diagnostic only. Intermediary redirects are outside the direct-store policy.
export const rejectedFeeds = {
  gamerpower: (data: unknown) =>
    giveaways(data, "epic").filter((g) => direct("epic", g.store_url)),
  cheapshark: (data: unknown) =>
    z
      .array(z.object({ dealID: text, storeID: text, salePrice: text }))
      .parse(data)
      .filter(() => false),
};
export const activeStores = (data: unknown) =>
  z
    .array(z.object({ storeName: text, isActive: z.number() }))
    .parse(data)
    .filter((s) => s.isActive === 1)
    .map((s) => s.storeName);
