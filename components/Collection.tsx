"use client";
import { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, money, useData } from "@/lib/client";
import { demo, stores, type Prefs } from "@/lib/core";
import {
  compare,
  hit,
  type Item,
  type Offer,
  type Pending,
  type Watch,
} from "@/lib/catalog";
import { celebrate, SymbolArt } from "./Effects";
import { Signed } from "./Shell";
export function useMarket() {
  const signed = useContext(Signed);
  const prefs = useData<Prefs>("settings", signed);
  const region = prefs.data?.region || (demo ? "US" : "IN"),
    currency = prefs.data?.currency || (demo ? "USD" : "INR");
  return {
    region,
    currency,
    signed,
    ready: !signed || !!prefs.data,
    params: "?region=" + region + "&currency=" + currency,
  };
}
export function ReturnPrompt() {
  const signed = useContext(Signed),
    q = useData<Pending | null>("pending", signed),
    client = useQueryClient();
  const { refetch } = q;
  useEffect(() => {
    if (!signed) return;
    const check = () => {
      void refetch();
    };
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [signed, refetch]);
  const [busy, set] = useState(false);
  const c = q.data;
  if (!signed || !c) return null;
  async function answer(dismiss: boolean) {
    set(true);
    try {
      await api("library", "POST", { id: c?.id, dismiss });
      if (!dismiss) {
        void celebrate();
        toast.success("Saved to library");
        await client.invalidateQueries({ queryKey: ["library"] });
      }
    } catch {
      toast.error("Could not save confirmation");
    } finally {
      await refetch();
      set(false);
    }
  }
  return (
    <article className="return" aria-live="polite">
      <small>Back from {stores[c.offer.platform]}?</small>
      <h3>
        {c.offer.game.title} · {money(c.sale_price, c.currency)} {c.currency}
      </h3>
      <p>
        Did you {c.sale_price ? "buy" : "claim"} this game? We record your
        answer and the listed price at click time.
      </p>
      <div className="row">
        <button
          disabled={busy}
          className="primary"
          onClick={() => answer(false)}
        >
          {c.sale_price ? "Yes, I bought it" : "Yes, I claimed it"}
        </button>
        <button disabled={busy} onClick={() => answer(true)}>
          No, dismiss
        </button>
      </div>
    </article>
  );
}
function WatchRow({ w, remove }: { w: Watch; remove: () => void }) {
  const q = useData<Offer[]>(
    "deals" + "?region=" + w.region + "&currency=" + w.currency,
  );
  const best = compare(q.data || [], w.game_id, w.region, w.currency).find(
    (o) => w.platforms.includes(o.platform),
  );
  return (
    <article>
      <Link className="more" href={"/game/" + w.game.slug}>
        {w.game.title} →
      </Link>
      <h3>
        {q.isPending
          ? "Checking prices…"
          : q.isError
            ? "Price unavailable"
            : best
              ? money(best.sale_price, w.currency) +
                " on " +
                stores[best.platform]
              : "No active offer"}
      </h3>
      <p>
        {w.region} · {w.platforms.map((k) => stores[k]).join(", ")} ·{" "}
        {w.target_price !== null &&
          "Up to " + money(w.target_price, w.currency)}{" "}
        {w.min_discount !== null && w.min_discount + "% off or more"}
      </p>
      {best && hit(w, best) && <strong>Target reached</strong>}
      <button onClick={remove}>Remove</button>
    </article>
  );
}
export function Collection({ watch = false }: { watch?: boolean }) {
  const path = watch ? "watchlist" : "library";
  const q = useData<Watch[]>("watchlist", watch),
    library = useData<Item[]>("library", !watch);
  const state = watch ? q : library;
  const items = library.data || [];
  const totals: Record<string, number> = {};
  for (const i of items)
    if (i.normal_price !== null)
      totals[i.currency] =
        (totals[i.currency] || 0) + Math.max(0, i.normal_price - i.price_paid);
  async function remove(id: string) {
    try {
      await api(
        watch ? path : path + "/" + id,
        "DELETE",
        watch ? { game_id: id } : undefined,
      );
      await state.refetch();
    } catch {
      toast.error("Unable to remove entry");
    }
  }
  return (
    <>
      <h1>{watch ? "Watchlist" : "My library"}</h1>
      {!watch && (
        <p>
          Estimated savings ·{" "}
          {Object.entries(totals)
            .map(([c, v]) => money(v, c) + " " + c)
            .join(" + ") || "No known savings yet"}
          . Based on listed prices at click time.
        </p>
      )}
      {state.isError ? (
        <button onClick={() => state.refetch()}>Retry</button>
      ) : state.isPending ? (
        <div className="skeleton" />
      ) : !state.data?.length ? (
        <div className="panel">
          <SymbolArt />
          <p>
            {watch
              ? "Choose a game and set a target price."
              : "Confirm a purchase or claim after visiting a store."}
          </p>
          <Link className="more" href="/deals">
            Explore deals →
          </Link>
        </div>
      ) : watch ? (
        <div className="gridCards">
          {q.data?.map((w) => (
            <WatchRow key={w.game_id} w={w} remove={() => remove(w.game_id)} />
          ))}
        </div>
      ) : (
        Object.entries(stores).map(([key, label]) => {
          const rows = items.filter((i) => i.platform === key);
          return rows.length ? (
            <section key={key}>
              <h2 className="heading">{label}</h2>
              <div className="gridCards">
                {rows.map((i) => (
                  <article key={i.id}>
                    <Link className="more" href={"/game/" + i.game.slug}>
                      {i.game.title} →
                    </Link>
                    <p>
                      {i.acquisition === "claimed_free"
                        ? "Claimed free"
                        : "Bought via site · " +
                          money(i.price_paid, i.currency)}{" "}
                      · Marked by you
                    </p>
                    <button onClick={() => remove(i.id)}>Remove</button>
                  </article>
                ))}
              </div>
            </section>
          ) : null;
        })
      )}
    </>
  );
}
