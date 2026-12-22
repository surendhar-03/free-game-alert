import { demo, defaults, type Game } from "./core";
import { useQuery } from "@tanstack/react-query";
export const seed: Game[] = [
  "Hollow Knight",
  "Hades",
  "Celeste",
  "Dead Cells",
  "Stardew Valley",
  "Transistor",
].map((title, i) => {
  const id = String([367520, 1145360, 504230, 588650, 413150, 237930][i]);
  return {
    title,
    id,
    image_url: "/" + id + ".jpg",
    store_url: "https://store.steampowered.com/app/" + id,
    description:
      "Sample listing for exploring the library. No current giveaway is implied.",
    original_price: [14.99, 24.99, 19.99, 24.99, 14.99, 19.99][i],
    currency: "USD",
    platform: (["epic", "steam", "gog"] as const)[i % 3],
    free_end: null,
  };
});
export type Notice = {
  id: string;
  game: Game;
  type: string;
  is_read: boolean;
  sent_via: string[];
  sent_at: string;
};
function sample(path: string, method: string, body: unknown) {
  const key = "fga-demo";
  const state = JSON.parse(localStorage.getItem(key) || "null") ?? {
    settings: defaults,
    library: [],
    notifications: [
      {
        game: seed[0],
        id: "1",
        type: "Example alert",
        is_read: false,
        sent_via: ["email"],
        sent_at: new Date().toISOString(),
      },
    ],
  };
  if (path === "account") {
    localStorage.removeItem(key);
    return {};
  }
  if (path === "export") return state;
  if (path === "test" || path.startsWith("push"))
    throw Error("Delivery requires a live account");
  if (path.startsWith("games?")) return seed;
  if (method !== "GET") {
    if (path === "settings") state.settings = body;
    if (path === "notifications") state.notifications[0].is_read = true;
    if (path.endsWith("/claim")) {
      const id = path.split("/")[1];
      state.library = state.library.filter((g: Game) => g.id !== id);
      if (method === "POST")
        state.library.unshift(seed.find((g) => g.id === id));
    }
    localStorage.setItem(key, JSON.stringify(state));
  }
  return state[path] || {};
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (demo) return sample(path, method, body);
  const res = await fetch("/api/" + path, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers: { "content-type": "application/json" },
  });
  if (res.status === 401) {
    location.assign(location.origin + "/login");
    throw Error("Sign in required");
  }
  if (!res.ok)
    throw Error(
      res.status === 400 ? "Check your inputs" : "Request failed. Try again.",
    );
  return res.json();
}
export function useData<T>(path: string, enabled = true) {
  return useQuery<T>({
    queryKey: [path],
    queryFn: () => api<T>(path),
    enabled,
    refetchInterval: 60000,
    retry: 1,
  });
}
export function money(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    amount,
  );
}
export async function pushDevice(enable: boolean) {
  if (demo || !navigator.serviceWorker || !window.PushManager)
    throw Error("Push requires a supported browser and live account");
  if (enable && (await Notification.requestPermission()) !== "granted")
    throw Error("Allow notifications in browser settings");
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (enable)
    await api(
      "push/subscribe",
      "POST",
      sub ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
        })),
    );
  else if (sub) {
    await api("push/subscribe", "DELETE", { endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
}
