import { market } from "./market";
import "server-only";
import { z } from "zod";
import { admin, server } from "./db/server";
import { demo, channels, settings, defaults } from "./model";
import { device, endpoint } from "./notifications/push";
import { token } from "./notifications/email";
import { providers, run } from "./notifications";
const buckets = new Map<string, number>();
let minute = 0;
const json = Response.json.bind(Response);
const fail = (status: number) => json({ error: status }, { status });
const ical = (date: string) =>
  new Date(date).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
export async function api(req: Request) {
  const { pathname, searchParams: q, origin } = new URL(req.url);
  const path = pathname.startsWith("/go/")
      ? pathname.slice(1)
      : pathname.slice(5),
    method = req.method,
    get = method === "GET",
    post = method === "POST",
    del = method === "DELETE",
    patch = method === "PATCH";
  try {
    if (
      !get &&
      req.headers.has("origin") &&
      req.headers.get("origin") !==
        (demo
          ? new URL(origin).protocol + "//" + req.headers.get("host")
          : new URL(process.env.NEXT_PUBLIC_APP_URL!).origin)
    )
      return fail(403);
    const now = Math.floor(Date.now() / 60000);
    if (minute !== now) {
      minute = now;
      buckets.clear();
    }
    const key =
      (req.headers.get("x-vercel-forwarded-for") || "local") +
      (path === "test" ? "test" : "");
    const count = (buckets.get(key) || 0) + 1;
    if (count > (path === "test" ? 6 : 100) || buckets.size > 10000)
      return fail(429);
    buckets.set(key, count);
    if (post && path === "errors") {
      const { name } = z
        .strictObject({ name: z.string().regex(/^[\w-]{1,60}$/) })
        .parse(await req.json());
      console.error(JSON.stringify({ source: "client", name }));
      return json({ ok: true });
    }
    const answer = await market(req, path);
    if (answer) return answer;
    if (demo)
      return get && path === "health" ? json({ mode: "demo" }) : fail(401);
    if (get && path.startsWith("cron/")) {
      if (
        !process.env.CRON_SECRET ||
        req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
      )
        return fail(401);
      const result = await run(
        z
          .enum([
            "sync-free",
            "sync-deals",
            "price-alerts",
            "expiry-reminders",
            "weekly-digest",
          ])
          .parse(path.slice(5)),
      );
      return json(result, {
        status:
          result.failures || result.runs.some((r) => !r.success) ? 502 : 200,
      });
    }
    if (path === "unsubscribe" && (get || post)) {
      const id = z.uuid().parse(q.get("id"));
      if (q.get("token") !== token(id)) return fail(403);
      if (get)
        return new Response(
          '<form method="post"><button>Unsubscribe from all FreeGameAlert emails</button></form>',
          {
            headers: {
              "Content-Type": "text/html",
              "Referrer-Policy": "no-referrer",
            },
          },
        );
      await admin()
        .from("user_settings")
        .update({ email_enabled: false })
        .eq("user_id", id)
        .throwOnError();
      return new Response("Email alerts disabled.");
    }
    if (get && path === "health") {
      await admin().from("offers").select("id").limit(1).throwOnError();
      return json({ ok: true });
    }
    if (get && /^calendar\/[^/]+\.ics$/.test(path)) {
      const id = z.uuid().parse(path.slice(9, -4));
      const { data: g } = await admin()
        .from("offers")
        .select("*,game:games(title)")
        .eq("id", id)
        .maybeSingle()
        .throwOnError();
      if (!g?.ends_at) return fail(404);
      const title = String(g.game?.title).replace(/[\r\n,;\\]/g, " ");
      return new Response(
        [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//FreeGameAlert//EN",
          "BEGIN:VEVENT",
          "UID:" + id + "@freegamealert",
          "DTSTAMP:" + ical(new Date().toISOString()),
          "DTSTART:" + ical(g.ends_at),
          "SUMMARY:Offer ends - " + title,
          "URL:" + g.store_url,
          "END:VEVENT",
          "END:VCALENDAR",
          "",
        ].join("\r\n"),
        {
          headers: {
            "Content-Type": "text/calendar",
            "Content-Disposition": 'attachment; filename="offer.ics"',
          },
        },
      );
    }
    const db = await server();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) return fail(401);
    const user_id = user.id;
    if (post && path === "onboarding") {
      await admin()
        .from("profiles")
        .upsert(
          { user_id, onboarded_at: new Date().toISOString() },
          { onConflict: "user_id" },
        )
        .throwOnError();
      return json({ ok: true });
    }
    const body = async () => {
      if (!req.headers.get("content-type")?.includes("application/json"))
        throw new SyntaxError();
      return req.json();
    };
    const read = async (table: string, columns = "*") =>
      (
        await db
          .from(table)
          .select(columns)
          .eq("user_id", user_id)
          .throwOnError()
      ).data;
    const preferences = async () => {
      const { data } = await db
        .from("user_settings")
        .select(Object.keys(defaults).join(","))
        .eq("user_id", user_id)
        .maybeSingle()
        .throwOnError();
      return settings.parse(data ?? defaults);
    };
    if (path === "settings" || path === "notify") {
      if (patch || (post && path === "notify")) {
        const values = settings.partial().parse(await body());
        await db
          .from("user_settings")
          .upsert({ ...values, user_id }, { onConflict: "user_id" })
          .throwOnError();
      } else if (!get) return fail(405);
      return json(await preferences());
    }
    if (get && path === "notifications") {
      const rows = (
        await db
          .from("notifications")
          .select("*,offer:offers(game:games(*))")
          .eq("user_id", user_id)
          .order("sent_at", { ascending: false })
          .throwOnError()
      ).data;
      return json(
        rows.map((n) => ({ ...n, game: n.offer.game, is_read: !!n.read_at })),
      );
    }
    if (patch && path === "notifications") {
      const { id } = z.strictObject({ id: z.uuid() }).parse(await body());
      await db
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", user_id)
        .eq("id", id)
        .throwOnError();
    } else if (path === "push/subscribe" && (post || del)) {
      const raw = await body();
      if (post)
        await db
          .from("push_subscriptions")
          .upsert({ ...device.parse(raw), user_id })
          .throwOnError();
      else
        await db
          .from("push_subscriptions")
          .delete()
          .match({ user_id, endpoint: endpoint.parse(raw?.endpoint) })
          .throwOnError();
    } else if (post && path === "test") {
      const { channel } = z
        .strictObject({ channel: channels })
        .parse(await body());
      await providers[channel]({
        user: user_id,
        email: user.email,
        prefs: await preferences(),
        subject: "FreeGameAlert test",
        text: "Your test alert arrived.",
      });
    } else if (get && path === "export") {
      return new Response(
        JSON.stringify({
          email: user.email,
          settings: await preferences(),
          profile: await read("profiles"),
          library: await read("library_items"),
          watchlist: await read("watchlist"),
          clicks: (
            await admin()
              .from("click_events")
              .select("*")
              .eq("user_id", user_id)
              .throwOnError()
          ).data,
          history: await read("notifications"),
          devices: await read("push_subscriptions"),
        }),
        {
          headers: {
            "Content-Type": "application/json",
            "Content-Disposition": 'attachment; filename="account.json"',
            "Cache-Control": "no-store",
          },
        },
      );
    } else if (path === "account" && del) {
      const { error } = await admin().auth.admin.deleteUser(user_id);
      if (error) throw error;
      await db.auth.signOut();
    } else return fail(404);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError) return fail(400);
    console.error(
      JSON.stringify({
        path,
        method,
        name: e instanceof Error ? e.name : "DatabaseError",
      }),
    );
    return fail(500);
  }
}
