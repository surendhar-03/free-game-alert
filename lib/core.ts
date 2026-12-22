export type { Prefs } from "./model";
import type { Prefs } from "./model";
export const demo = process.env.NEXT_PUBLIC_DEMO === "true";
export const stores = { epic: "Epic Games", steam: "Steam", gog: "GOG" };
export const defaults: Prefs = {
  platforms: ["epic", "steam", "gog"],
  region: "IN",
  currency: "INR",
  email_enabled: false,
  push_enabled: false,
  expiry_reminders: true,
  digest_enabled: false,
  telegram_chat_id: null,
  discord_webhook_url: null,
  quiet_start: 0,
  quiet_end: 0,
};
export type Game = {
  id: string;
  title: string;
  description: string;
  platform: keyof typeof stores;
  image_url: string;
  store_url: string;
  original_price: number | null;
  currency: string;
  free_end: string | null;
};
export const windowMs = 48 * 3600000;
export function left(end: string | null, now: number) {
  return end ? Date.parse(end) - now : Infinity;
}
