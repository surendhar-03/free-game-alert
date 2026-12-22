import { it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
it("applies migrations, restricts owner access, rejects forged clicks and deduplicates alerts", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role service_role bypassrls;create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;grant usage on schema auth to authenticated,anon;`,
    );
    await db.exec(readFileSync("lib/db/schema.sql", "utf8"));
    const u = crypto.randomUUID(),
      v = crypto.randomUUID(),
      id = crypto.randomUUID(),
      c = crypto.randomUUID();
    await db.exec(
      `insert into auth.users values('${u}'),('${v}');insert into user_settings(user_id) values('${u}'),('${v}');insert into profiles(user_id) select id from auth.users;set test.uid='${u}';set role authenticated;`,
    );
    expect((await db.query("select * from user_settings")).rows).toHaveLength(
      1,
    );
    expect((await db.query("select user_id from profiles")).rows).toEqual([
      { user_id: u },
    ]);
    await db.exec("reset role");
    const rows = [
      {
        game: {
          title: "Fixture",
          slug: "fixture",
          edition: "base",
          match_key: "fixture",
        },
        offer: {
          platform: "steam",
          external_id: id,
          deal_type: "discount",
          sale_price: 10,
          normal_price: 20,
          currency: "USD",
          discount_percent: 50,
          store_url: "https://store.steampowered.com/app/1",
        },
      },
    ];
    const publish = (items: unknown[]) =>
      db.query("select publish_snapshot('steam','US',now(),$1::jsonb)", [
        JSON.stringify(items),
      ]);
    await publish(rows);
    await publish(rows);
    expect((await db.query("select * from offers")).rows).toHaveLength(1);
    await db.exec(
      `insert into click_events(id,user_id,offer_id,session_id,sale_price) select '${c}','${u}',id,gen_random_uuid(),10 from offers;`,
    );
    const confirm = async () =>
      (
        await db.query<{ ok: boolean }>(
          "select confirm_click($1,$2,false) as ok",
          [u, c],
        )
      ).rows[0].ok;
    expect(await confirm()).toBe(false);
    await db.exec("update click_events set logged_redirect=true");
    expect(await confirm()).toBe(true);
    expect(await confirm()).toBe(false);
    const reserve = () =>
      db.exec(
        `insert into notifications(user_id,offer_id,type) select '${u}',id,'price_target' from offers on conflict do nothing`,
      );
    await reserve();
    await reserve();
    expect((await db.query("select * from notifications")).rows).toHaveLength(
      1,
    );
    await publish([]);
    expect(
      (await db.query("select * from offers where is_active")).rows,
    ).toHaveLength(0);
    expect((await db.query("select * from library_items")).rows).toHaveLength(
      1,
    );
  } finally {
    await db.close();
  }
}, 60000);

it("preserves v1 preferences without treating old claims as confirmed", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select null::uuid$$;",
    );
    await db.exec(readFileSync("tests/fixtures/v1.sql", "utf8"));
    await db.exec(
      "insert into auth.users values(gen_random_uuid());insert into user_settings(user_id,region) select id,'US' from auth.users;insert into free_games(title,platform,region,store_url,free_start) values('Old','steam','US','https://store.steampowered.com/app/1',now());insert into claimed_games(user_id,game_id) select u.id,g.id from auth.users u cross join free_games g",
    );
    await db.exec(readFileSync("lib/db/schema.sql", "utf8"));
    expect((await db.query("select currency from user_settings")).rows).toEqual(
      [{ currency: "USD" }],
    );
    expect((await db.query("select * from claimed_games")).rows).toHaveLength(
      1,
    );
    expect((await db.query("select * from library_items")).rows).toHaveLength(
      0,
    );
  } finally {
    await db.close();
  }
}, 60000);
