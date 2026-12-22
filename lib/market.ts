import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { admin, server } from "./db/server";
import { demo, platforms, regions, settings } from "./model";
import { samples } from "./demo";
import { current, type Offer } from "./catalog";
import { active } from "./notifications";
const json = Response.json.bind(Response);
const denied = (status: number) => new Response(null, { status });
const target = z
  .strictObject({
    game_id: z.uuid(),
    target_price: z.number().min(0).max(1e7).nullable(),
    min_discount: z.int().min(1).max(100).nullable(),
    platforms: z.array(platforms).min(1).max(3),
    currency: settings.shape.currency,
    region: regions,
  })
  .refine((x) => x.target_price !== null || x.min_discount !== null);
const confirm = z.strictObject({ id: z.uuid(), dismiss: z.boolean() });
const options = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 604800,
};
export async function market(req: Request, path: string) {
  const get = req.method === "GET",
    post = req.method === "POST",
    del = req.method === "DELETE",
    q = new URL(req.url).searchParams;
  const jar = await cookies();
  const body = async () => {
    if (!req.headers.get("content-type")?.includes("application/json"))
      throw new SyntaxError();
    return req.json();
  };
  if (
    get &&
    (path === "deals" || path === "games" || /^games\/[^/]+$/.test(path))
  ) {
    const region = regions.parse(q.get("region") || (demo ? "US" : "IN")),
      currency = settings.shape.currency.parse(
        q.get("currency") || (region === "US" ? "USD" : "INR"),
      );
    const platform = q.has("platform")
      ? platforms.parse(q.get("platform"))
      : null;
    const slug = path.includes("/")
      ? z
          .string()
          .regex(/^[a-z0-9-]{1,110}$/)
          .parse(path.slice(6))
      : null;
    const raw = demo
      ? samples
      : ((
          await active()
            .eq("region", region)
            .eq("currency", currency)
            .throwOnError()
        ).data as unknown as Offer[]);
    const offers = raw.filter(
      (o) =>
        current(o, Date.now()) &&
        o.region === region &&
        o.currency === currency &&
        (!platform || o.platform === platform) &&
        (!slug || o.game.slug === slug),
    );
    if (!slug) return json(offers);
    const game =
      offers[0]?.game ||
      (demo
        ? samples.find((s) => s.game.slug === slug)?.game
        : (
            await admin()
              .from("games")
              .select("*")
              .eq("slug", slug)
              .maybeSingle()
              .throwOnError()
          ).data);
    if (!game) return denied(404);
    const lows = demo
      ? []
      : (
          await admin()
            .from("price_lows")
            .select("*")
            .match({ game_id: game.id, region, currency })
            .throwOnError()
        ).data;
    return json({ game, offers, lows });
  }
  if (get && path.startsWith("go/")) {
    if (q.size) return denied(400);
    const id = z.uuid().parse(path.slice(3));
    const o: Offer = demo
      ? samples.find((s) => s.id === id)
      : (
          await admin()
            .from("offers")
            .select("*")
            .eq("id", id)
            .maybeSingle()
            .throwOnError()
        ).data;
    if (!o || !current(o, Date.now())) return denied(410);
    if (
      req.headers.get("sec-fetch-site") === "cross-site" ||
      req.headers.get("purpose") === "prefetch"
    )
      return denied(403);
    const event = crypto.randomUUID();
    if (demo) jar.set("demo-click", event + "." + id, options);
    else {
      const {
        data: { user },
      } = await (await server()).auth.getUser();
      const session =
        z.uuid().safeParse(jar.get("fga-session")?.value).data ||
        crypto.randomUUID();
      jar.set("fga-session", session, options);
      await admin()
        .from("click_events")
        .insert({
          id: event,
          offer_id: id,
          user_id: user?.id ?? null,
          session_id: session,
          logged_redirect: true,
          sale_price: o.sale_price,
          normal_price: o.normal_price,
          currency: o.currency,
        })
        .throwOnError();
    }
    return new Response(null, {
      status: 302,
      headers: {
        Location: o.store_url,
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  }
  if (demo && del && path === "reset") {
    jar.delete("demo-click");
    jar.delete("demo-library");
    return json({ ok: true });
  }
  if (!/^(library(\/[^/]+)?|pending|watchlist|admin)$/.test(path)) return null;
  if (demo) {
    if (path === "admin") return denied(403);
    const [event, id] = (jar.get("demo-click")?.value || "").split(".");
    const o = samples.find((s) => s.id === id);
    const owned = (jar.get("demo-library")?.value || "")
      .split(".")
      .filter(Boolean);
    if (get && path === "pending")
      return json(
        o
          ? {
              id: event,
              offer: o,
              sale_price: o.sale_price,
              currency: o.currency,
            }
          : null,
      );
    if (path === "library" && post) {
      const input = confirm.parse(await body());
      if (!o || input.id !== event) return denied(409);
      if (!input.dismiss)
        jar.set(
          "demo-library",
          [...new Set([...owned, id])].join("."),
          options,
        );
      jar.delete("demo-click");
      return json({ ok: true });
    }
    if (path === "library" && get)
      return json(
        samples
          .filter((o) => owned.includes(o.id))
          .map((o) => ({
            ...o,
            price_paid: o.sale_price,
            acquisition: o.sale_price ? "bought_via_site" : "claimed_free",
          })),
      );
    if (del && path.startsWith("library/")) {
      const item = z.uuid().parse(path.slice(8));
      jar.set(
        "demo-library",
        owned.filter((k) => k !== item).join("."),
        options,
      );
      return json({ ok: true });
    }
    return denied(405);
  }
  const db = await server(),
    {
      data: { user },
    } = await db.auth.getUser();
  if (!user) return denied(401);
  const user_id = user.id;
  if (path === "admin" && get) {
    if (user_id !== process.env.ADMIN_USER_ID) return denied(403);
    return json(
      (
        await admin()
          .from("scraper_runs")
          .select("*")
          .order("started_at", { ascending: false })
          .limit(60)
          .throwOnError()
      ).data,
    );
  }
  if (path === "pending" && get)
    return json(
      (
        await admin()
          .from("click_events")
          .select("id,sale_price,currency,offer:offers(platform,game:games(*))")
          .match({ user_id, logged_redirect: true })
          .is("consumed_at", null)
          .order("clicked_at", { ascending: false })
          .limit(1)
          .maybeSingle()
          .throwOnError()
      ).data,
    );
  if (path === "library" && get)
    return json(
      (
        await db
          .from("library_items")
          .select("*,game:games(*)")
          .eq("user_id", user_id)
          .throwOnError()
      ).data,
    );
  if (path === "library" && post) {
    const { id, dismiss } = confirm.parse(await body());
    const { data } = await admin()
      .rpc("confirm_click", { owner_id: user_id, event_id: id, dismiss })
      .throwOnError();
    if (!data) return denied(409);
  } else if (del && path.startsWith("library/"))
    await db
      .from("library_items")
      .delete()
      .match({ user_id, id: z.uuid().parse(path.slice(8)) })
      .throwOnError();
  else if (path === "watchlist") {
    const table = db.from("watchlist");
    if (get)
      return json(
        (
          await table
            .select("*,game:games(*)")
            .eq("user_id", user_id)
            .throwOnError()
        ).data,
      );
    if (post)
      await table
        .upsert(
          { ...target.parse(await body()), user_id },
          { onConflict: "user_id,game_id" },
        )
        .throwOnError();
    else if (del)
      await table
        .delete()
        .match({
          user_id,
          ...z.strictObject({ game_id: z.uuid() }).parse(await body()),
        })
        .throwOnError();
    else return denied(405);
  } else return denied(405);
  return json({ ok: true });
}
