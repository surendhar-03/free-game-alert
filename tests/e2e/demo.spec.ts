import { test, expect } from "@playwright/test";
test("reviewer sign-in and onboarding", async ({ page }) => {
  await page.goto("/login");
  await page.getByText("Enter demo").click();
  await page.getByLabel("Steam").uncheck();
  await page.getByText("Continue").click();
  await page.getByLabel("Weekly digest").check();
  await page.getByText("Continue").click();
  await page.getByText("Finish").click();
  await page.waitForURL("**/games");
  await page.goto("/settings");
  await expect(page.getByLabel("Weekly digest")).toBeChecked();
  await expect(page.getByLabel("Steam")).not.toBeChecked();
  await page.getByLabel("Epic region").selectOption("GB");
  await page.getByText("Save settings").click();
  await expect(page.getByText("Preferences saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Epic region")).toHaveValue("GB");
});
test("filter, inspect and claim a game", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByText("Hollow Knight").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "docs/home.png" });
  await page.getByText("View all games").click();
  await page.getByRole("button", { name: "Steam", exact: true }).click();
  await expect(page.getByText("Hollow Knight")).toHaveCount(0);
  await page.screenshot({ path: "docs/feed.png" });
  await page.getByText("Hades").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.screenshot({ path: "docs/detail.png" });
  await page.getByText("Mark as claimed").click();
  await page.getByText("Added to library").waitFor();
  await page.getByRole("link", { name: "Library" }).click();
  await expect(page.getByText("Hades")).toBeVisible();
  await expect(page.getByText(/You have saved/)).toContainText("$24.99");
  await page.screenshot({ path: "docs/library.png" });
  expect(errors).toEqual([]);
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
  for (const url of ["settings", "cron/check-games", "export", "library"])
    expect((await request.get("/api/" + url)).status()).toBe(401);
});
test("desktop motion, modal keyboard and empty state", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.getByText("Hollow Knight").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByText("View all games").click();
  await page.getByLabel("Search games").fill("no such title");
  await expect(page.getByText(/No games match/)).toBeVisible();
  await expect(page.locator("section.panel svg")).toBeVisible();
  expect(errors).toEqual([]);
});
