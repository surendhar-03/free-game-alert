import { test, expect } from "@playwright/test";
test("development magic link and protected settings", async ({ page }) => {
  const email = process.env.E2E_EMAIL;
  test.skip(
    !email || process.env.E2E_LIVE !== "true",
    "Requires an authorized development mailbox",
  );
  test.setTimeout(180000);
  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByText("Send magic link").click();
  await expect(page.getByText(/Open the magic link/)).toBeVisible();
  // The browser context owns the PKCE verifier. Open the emailed URL here.
  await expect
    .poll(async () => (await page.request.get("/api/settings")).status(), {
      timeout: 150000,
    })
    .toBe(200);
  await page.goto("/settings");
  await expect(page.getByText("Save settings")).toBeVisible();
});
