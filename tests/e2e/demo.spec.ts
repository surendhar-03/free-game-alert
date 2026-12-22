import { test, expect } from "@playwright/test";
test("reviewer sign-in and onboarding", async ({ page }) => {
  await page.goto("/login");
  await page.getByText("Enter demo").click();
  await page.getByLabel("Steam").uncheck();
  await page.getByText("Continue").click();
  await page.getByLabel("Weekly digest").check();
  await page.getByText("Continue").click();
  await page.getByText("Finish").click();
  await page.waitForURL("**/deals");
  await page.goto("/settings");
  await expect(page.getByLabel("Weekly digest")).toBeChecked();
  await expect(page.getByLabel("Steam")).not.toBeChecked();
  await expect(page.getByLabel("Region")).toHaveCount(0);
  await page.getByLabel("Steam").check();
  await page.getByText("Save settings").click();
  await expect(page.getByText("Preferences saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Steam")).toBeChecked();
  await page.goto("/");
  await expect(page.getByText("How it works")).toHaveCount(0);
});
test.describe("store visit", () => {
  test("store comparison, watch, trusted redirect and confirmed purchase", async ({
    playwright,
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await page.getByText("Hollow Knight", { exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "docs/home.png" });
    await page.getByText("View all deals").click();
    await page.getByRole("link", { name: "Steam", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Steam deals" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Discounts" }).click();
    await expect(page.getByText("Hollow Knight", { exact: true })).toHaveCount(
      0,
    );
    await page.screenshot({ path: "docs/feed.png" });
    await page.getByText("Baldur's Gate 3", { exact: true }).click();
    await expect(page.getByText("Compare offers")).toBeVisible();
    await expect(page.locator("tbody tr").first()).toContainText("GOG");
    await expect(page.getByText(/below the next/)).toContainText("$6.00");
    await page.getByLabel(/Target \(USD/).fill("40");
    await page.getByText("Add to watchlist").click();
    await expect(page.getByText("Watchlist updated")).toBeVisible();
    await page.screenshot({ path: "docs/detail.png" });
    await context.route("https://www.gog.com/**", (route) =>
      route.fulfill({
        status: 200,
        body: "Store navigation isolated for tests",
      }),
    );
    const link = page.getByRole("link", { name: "Get deal on GOG" });
    const href = await link.getAttribute("href");
    const isolated = await playwright.request.newContext({
      baseURL: new URL(page.url()).origin,
    });
    const response = await isolated.get(href!, { maxRedirects: 0 });
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe(
      "https://www.gog.com/en/game/baldurs_gate_iii",
    );
    await isolated.dispose();
    const popup = context.waitForEvent("page");
    await link.click();
    const store = await popup;
    await expect(store).toHaveURL(
      "https://www.gog.com/en/game/baldurs_gate_iii",
    );
    await store.close();
    const pending = await (await page.request.get("/api/pending")).json();
    expect(pending.sale_price).toBe(38.99);
    expect(await (await page.request.get("/api/library")).json()).toEqual([]);
    await page.reload();
    await page.getByText("Yes, I bought it").click();
    await page.getByText("Saved to library").waitFor();
    await page.getByRole("link", { name: "Library", exact: true }).click();
    await expect(page.getByText(/Marked by you/)).toBeVisible();
    await expect(page.getByText(/Estimated savings/)).toContainText("$21.00");
    await page.screenshot({ path: "docs/library.png" });
    await page.getByText("Remove", { exact: true }).click();
    await expect(page.getByText(/Marked by you/)).toHaveCount(0);
    await page.getByRole("link", { name: "Watchlist", exact: true }).click();
    await expect(page.getByText("Target reached")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
test("no-click rejection, safe redirects, dismiss and free confirmation", async ({
  page,
}) => {
  const req = page.request;
  const [offer] = await (await req.get("/api/deals")).json();
  expect(
    (
      await req.post("/api/library", { data: { id: offer.id, dismiss: false } })
    ).status(),
  ).toBe(409);
  const path = "/go/" + offer.id;
  expect(
    (
      await req.get(path + "?url=https://example.com", { maxRedirects: 0 })
    ).status(),
  ).toBe(400);
  for (const answer of ["No, dismiss", "Yes, I claimed it"]) {
    expect((await req.get(path, { maxRedirects: 0 })).status()).toBe(302);
    await page.goto("/library");
    await page.getByText(answer).click();
    await expect(page.getByText(answer)).toHaveCount(0);
    expect(await (await req.get("/api/library")).json()).toHaveLength(
      answer.startsWith("Yes") ? 1 : 0,
    );
  }
});
test("mobile, theme, alerts and offline", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.getByText("Hollow Knight").waitFor();
  await page.getByLabel("Toggle theme").click();
  await expect(page.locator("html")).toHaveClass(/light/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.screenshot({ path: "docs/mobile.png" });
  await page.goto("/notifications");
  await page.getByText("Mark as read").click();
  await expect(page.getByText("Mark as read")).toHaveCount(0);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.goto("/games");
  await expect(page.getByText("You’re offline")).toBeVisible();
});
test("demo isolates live endpoints", async ({ request }) => {
  for (const url of [
    "settings",
    "cron/sync-free",
    "cron/price-alerts",
    "export",
  ])
    expect((await request.get("/api/" + url)).status()).toBe(401);
});
test("desktop motion, keyboard and empty state", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.getByRole("link", { name: /Hollow Knight/ }).press("Enter");
  await expect(page.getByText("Compare offers")).toBeVisible();
  await page.getByText("← All deals").click();
  await page.getByLabel("Search games").fill("no such title");
  await expect(page.getByText(/No games match/)).toBeVisible();
  await expect(page.locator("section.panel svg")).toBeVisible();
  expect(errors).toEqual([]);
});
