import "server-only";
import { post, type Delivery } from "./types";
import { webhook } from "../model";
export const discord: Delivery = ({ prefs, subject, text }) =>
  post(webhook.parse(prefs.discord_webhook_url), {
    content: subject + "\n" + text,
    allowed_mentions: { parse: [] },
  });
