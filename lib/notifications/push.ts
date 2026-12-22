import "server-only";
import { sendNotification } from "web-push";
import { z } from "zod";
import { admin } from "../db/server";
import type { Delivery } from "./types";
export const endpoint = z
  .string()
  .max(2048)
  .regex(
    /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[\w/:?=&%.-]+$/,
  );
export const device = z.object({
  endpoint,
  keys: z.object({
    auth: z.base64url().max(100),
    p256dh: z.base64url().max(200),
  }),
});
export const push: Delivery = async ({ user, text, subject }) => {
  const db = admin();
  const { data } = await db
    .from("push_subscriptions")
    .select("endpoint,keys")
    .eq("user_id", user)
    .throwOnError();
  const results = await Promise.allSettled(
    data.map(async (row) => {
      try {
        await sendNotification(
          device.parse(row),
          JSON.stringify({
            title: subject,
            body: text.slice(0, 300),
            url: "/games",
          }),
          {
            timeout: 8000,
            vapidDetails: {
              publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
              privateKey: process.env.VAPID_PRIVATE_KEY!,
              subject: process.env.VAPID_SUBJECT!,
            },
          },
        );
      } catch (e) {
        if (
          e &&
          typeof e === "object" &&
          "statusCode" in e &&
          [404, 410].includes(Number(e.statusCode))
        )
          await db
            .from("push_subscriptions")
            .delete()
            .eq("endpoint", row.endpoint)
            .eq("user_id", user);
        throw e;
      }
    }),
  );
  if (!results.some((r) => r.status === "fulfilled"))
    throw Error("No reachable devices");
};
