import { it, expect } from "vitest";
import { settings, webhook } from "../../lib/model";
import { dispatch } from "../../lib/notifications/types";
it("rejects forged owners and non Discord destinations", () => {
  expect(settings.partial().safeParse({ user_id: "x" }).success).toBe(false);
  expect(
    webhook.safeParse("https://discord.com.example.com/api/webhooks/1/a")
      .success,
  ).toBe(false);
});
it("isolates delivery failures", async () => {
  expect(
    await dispatch({
      push: async () => {
        throw Error();
      },
      email: async () => {},
    }),
  ).toEqual(["email"]);
});
