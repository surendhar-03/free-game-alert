import "server-only";
import { post, type Delivery } from "./types";
export const telegram: Delivery = ({ prefs, subject, text }) =>
  post(
    "https://api.telegram.org/bot" +
      process.env.TELEGRAM_BOT_TOKEN +
      "/sendMessage",
    { chat_id: prefs.telegram_chat_id, text: subject + "\n" + text },
  );
