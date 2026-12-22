import { z } from "zod";
export * from "./core";
export const platforms = z.enum(["epic", "steam", "gog"]);
export const regions = z.enum(["IN", "US", "GB", "DE", "CA", "AU"]);
export const channels = z.enum(["email", "push", "telegram", "discord"]);
export const webhook = z
  .string()
  .max(300)
  .regex(/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/);
export const settings = z.strictObject({
  region: regions,
  currency: z.enum(["USD", "INR", "GBP", "CAD", "AUD", "EUR"]),
  platforms: z.array(platforms).max(3),
  email_enabled: z.boolean(),
  push_enabled: z.boolean(),
  telegram_chat_id: z
    .string()
    .regex(/^-?\d{1,20}$/)
    .nullable(),
  discord_webhook_url: webhook.nullable(),
  expiry_reminders: z.boolean(),
  digest_enabled: z.boolean(),
  quiet_start: z.int().min(0).max(23),
  quiet_end: z.int().min(0).max(23),
});
export type Prefs = z.infer<typeof settings>;
