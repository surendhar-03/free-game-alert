import { z } from "zod";
const str = z.string();
const promo = z.object({
  startDate: z.iso.datetime(),
  endDate: z.iso.datetime(),
  discountSetting: z.object({ discountPercentage: z.number() }),
});
const item = z.object({
  id: str.min(1),
  title: str,
  description: str.nullish(),
  productSlug: str.nullish(),
  urlSlug: str,
  catalogNs: z
    .object({ mappings: z.array(z.object({ pageSlug: str })).nullish() })
    .optional(),
  keyImages: z.array(
    z.object({ type: str, url: z.url({ protocol: /^https$/ }) }),
  ),
  price: z.object({
    totalPrice: z.object({
      discountPrice: z.number(),
      originalPrice: z.number(),
      currencyCode: str,
      currencyInfo: z.object({ decimals: z.number() }),
    }),
  }),
  promotions: z
    .object({
      promotionalOffers: z.array(
        z.object({ promotionalOffers: z.array(promo) }),
      ),
    })
    .nullish(),
});
export function epic(input: unknown, region: string, now = Date.now()) {
  const raw = z
    .object({
      data: z.object({
        Catalog: z.object({
          searchStore: z.object({ elements: z.array(item) }),
        }),
      }),
    })
    .parse(input);
  return raw.data.Catalog.searchStore.elements.flatMap((e) => {
    const p = e.promotions?.promotionalOffers
      .flatMap((g) => g.promotionalOffers)
      .find(
        (p) =>
          !p.discountSetting.discountPercentage &&
          Date.parse(p.startDate) <= now &&
          now < Date.parse(p.endDate),
      );
    const price = e.price.totalPrice;
    if (!p || price.discountPrice !== 0) return [];
    return [
      {
        region,
        external_id: e.id,
        title: e.title,
        description: e.description || "",
        platform: "epic",
        image_url:
          e.keyImages.find((x) => x.type === "OfferImageWide")?.url ||
          e.keyImages[0]?.url ||
          "",
        store_url:
          "https://store.epicgames.com/en-US/p/" +
          (e.catalogNs?.mappings?.[0]?.pageSlug || e.productSlug || e.urlSlug),
        original_price:
          price.originalPrice / 10 ** price.currencyInfo.decimals || null,
        currency: price.currencyCode,
        free_start: p.startDate,
        free_end: p.endDate,
      },
    ];
  });
}
export function giveaways(input: unknown, platform: string, now = Date.now()) {
  if (
    z
      .object({
        status: z.literal(0),
        status_message: str.regex(/no active giveaways/i),
      })
      .safeParse(input).success
  )
    return [];
  return z
    .array(
      z.object({
        title: str,
        type: str,
        id: z.int(),
        status: str,
        platforms: str,
        image: z.url({ protocol: /^https$/ }),
        description: str,
        open_giveaway_url: str.regex(/^https:\/\/www\.gamerpower\.com\/open\//),
        worth: str,
        published_date: str,
        end_date: str,
      }),
    )
    .parse(input)
    .flatMap((g) => {
      const end =
        g.end_date === "N/A"
          ? null
          : new Date(g.end_date.replace(" ", "T") + "Z").toISOString();
      if (
        g.type !== "Game" ||
        g.status !== "Active" ||
        !g.platforms.toLowerCase().includes(platform) ||
        (end && Date.parse(end) <= now)
      )
        return [];
      return [
        {
          platform,
          region: "GLOBAL",
          external_id: String(g.id),
          title: g.title,
          image_url: g.image,
          description: g.description,
          store_url: g.open_giveaway_url,
          original_price: g.worth.startsWith("$")
            ? Number(g.worth.slice(1)) || null
            : null,
          currency: "USD",
          free_start: new Date(
            g.published_date.replace(" ", "T") + "Z",
          ).toISOString(),
          free_end: end,
        },
      ];
    });
}
