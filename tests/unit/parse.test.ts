import { it, expect } from "vitest";
import { epic, giveaways } from "../../lib/scrapers/parse";
import raw from "../fixtures/epic.json";
import steam from "../fixtures/steam.json";
import gog from "../fixtures/gog.json";
it("selects only active Epic promotions", () => {
  expect(epic(raw, "IN", Date.parse("2026-12-22T10:00Z"))[0].title).toBe(
    "Demonic Mahjong",
  );
  expect(epic(raw, "IN", Date.parse("2026-12-22T16:00Z"))).toHaveLength(0);
});
it("preserves unknown expiry", () =>
  expect(giveaways(steam, "steam")[0].free_end).toBeNull());
it("distinguishes empty from broken feeds", () => {
  expect(giveaways(gog, "gog")).toEqual([]);
  expect(() => giveaways({}, "gog")).toThrow();
});
it("preserves source identifiers", () =>
  expect(giveaways(steam, "steam")[0].external_id).toBe(String(steam[0].id)));
