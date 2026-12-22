import type { Prefs } from "../model";
export type Delivery = (ctx: {
  prefs: Prefs;
  user: string;
  email?: string;
  text: string;
  subject: string;
}) => Promise<void>;
export async function post(url: string, body: object) {
  const res = await fetch(url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw Error("Provider rejected delivery");
}
export async function dispatch(tasks: Record<string, () => Promise<void>>) {
  const entries = Object.entries(tasks);
  const results = await Promise.allSettled(entries.map(async ([, fn]) => fn()));
  return entries
    .filter((_, i) => results[i].status === "fulfilled")
    .map(([key]) => key);
}
