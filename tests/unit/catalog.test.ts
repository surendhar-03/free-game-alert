import { it, expect } from "vitest";
import { match, direct } from "../../lib/catalog";
import {
  steam,
  gog,
  epicFree,
  rejectedFeeds,
  activeStores,
} from "../../lib/scrapers/adapters";
import { readFileSync } from "node:fs";
const fixture = (k: string) =>
  JSON.parse(readFileSync("tests/fixtures/" + k + ".json", "utf8"));
const now = Date.parse("2026-12-22T10:00Z");
it("rejects variants, DLC, conflicts and ambiguous matches", () => {
  for (const suffix of [
    " Deluxe",
    " Complete",
    " GOTY",
    ": Soundtrack",
    " DLC",
    " – Season Pass",
    " Remastered",
  ])
    expect(
      match(
        { title: "Hades", steam_app_id: 1 },
        { title: "Hades" + suffix, steam_app_id: 1 },
      ),
    ).toBe("review");
  expect(
    match(
      { title: "Prey", steam_app_id: 1 },
      { title: "Prey", steam_app_id: 2 },
    ),
  ).toBe("review");
  expect(
    match({ title: "Baldur’s Gate 3" }, { title: "BALDUR'S GATE 3" }),
  ).toBe("title");
  expect(
    match(
      { title: "Hades", itad_id: "abc" },
      { title: "Hades", itad_id: "abc" },
    ),
  ).toBe("stable");
});
it("normalizes verified direct-only offers", () => {
  expect(steam("IN").parse(fixture("steamIN"), now)[0].currency).toBe("INR");
  expect(steam("US").parse(fixture("steamSales"), now)[0].sale_price).toBe(
    38.99,
  );
  expect(gog.parse(fixture("gogSales"), now)[0]).toMatchObject({
    sale_price: 38.99,
    ends_at: null,
  });
  expect(epicFree("US").parse(fixture("epicSales"), now)[0].sale_price).toBe(0);
  expect(epicFree("IN").parse(fixture("epic2"), now)[0].currency).toBe("INR");
});
it("does not publish intermediary links", () => {
  expect(rejectedFeeds.gamerpower(fixture("gp"))).toEqual([]);
  expect(rejectedFeeds.cheapshark(fixture("deals"))).toEqual([]);
  expect(activeStores(fixture("stores"))).toContain("GOG");
  for (const u of [
    "https://store.steampowered.com.evil/app/1",
    "https://store.steampowered.com/app/1?url=x",
    "https://www.cheapshark.com/redirect?id=1",
  ])
    expect(direct("steam", u)).toBe(false);
});

import { compare, current, hit } from "../../lib/catalog";
import { samples } from "../../lib/demo";
it("sorts only the same game in the same region and currency", () => {
  const offer = samples[1];
  const rows = compare(
    [...samples, { ...offer, region: "IN" }, { ...offer, currency: "INR" }],
    offer.game_id,
    "US",
    "USD",
  );
  expect(rows.map((r) => r.sale_price)).toEqual([38.99, 44.99]);
  expect(
    hit(
      {
        game_id: offer.game_id,
        region: "US",
        currency: "USD",
        target_price: 40,
        min_discount: 30,
        platforms: ["gog"],
      },
      offer,
    ),
  ).toBe(true);
  expect(
    hit(
      {
        game_id: offer.game_id,
        region: "US",
        currency: "INR",
        target_price: 40,
        min_discount: 30,
        platforms: ["gog"],
      },
      offer,
    ),
  ).toBe(false);
});
it("expires missing snapshots and real deadlines", () => {
  const o = {
    ...samples[1],
    source: "gog",
    last_seen_at: new Date(now).toISOString(),
  };
  expect(current(o, now)).toBe(true);
  expect(current(o, now + 5 * 3600000)).toBe(false);
  expect(current({ ...o, ends_at: o.last_seen_at }, now)).toBe(false);
  expect(current({ ...o, is_active: false }, now)).toBe(false);
});
