import "server-only";
import { Resend } from "resend";
import { createHmac } from "node:crypto";
import type { Delivery } from "./types";
export const token = (id: string) =>
  createHmac("sha256", process.env.CRON_SECRET!)
    .update("unsubscribe:" + id)
    .digest("hex");
export const email: Delivery = async ({ user, email, text, subject }) => {
  if (!email) throw Error("Missing address");
  const url =
    process.env.NEXT_PUBLIC_APP_URL +
    "/api/unsubscribe?id=" +
    user +
    "&token=" +
    token(user);
  const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.EMAIL_FROM!,
    to: email,
    subject,
    text: text + "\n\nUnsubscribe: " + url,
  });
  if (result.error) throw Error("Email failed");
};
