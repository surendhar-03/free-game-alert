"use client";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Link from "next/link";
import { motion } from "motion/react";
import Image from "next/image";
import { ArrowUpRight, Eye } from "lucide-react";
import { api, money, useData } from "@/lib/client";
import { stores, demo } from "@/lib/core";
import {
  current,
  compare,
  type Low,
  type Product,
  type Offer,
  type Shop,
} from "@/lib/catalog";
import { Signed } from "./Shell";
import { useContext } from "react";
export default function Detail({ slug }: { slug: string }) {
  const q = useData<{ game: Product; offers: Offer[]; lows: Low[] }>(
    "games/" + slug,
  );
  const [clock, set] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (q.isError)
    return (
      <section className="panel">
        <h1>Game unavailable</h1>
        <Link href="/deals">Browse deals</Link>
      </section>
    );
  if (!q.data) return <div className="skeleton" />;
  const { game, lows } = q.data;
  const offers = q.data.offers.filter((o) => !clock || current(o, clock));
  const groups = Array.from(
    new Map(offers.map((o) => [o.currency + o.region, o])).values(),
  );
  if (!groups.length)
    return (
      <article>
        <h1>{game.title}</h1>
        <p>No current offers.</p>
        <Link href="/deals">Browse deals</Link>
      </article>
    );
  return (
    <>
      <Link className="more" href="/deals">
        ← All deals
      </Link>
      {groups.map(({ region, currency }) => (
        <MarketGroup
          key={region + currency}
          region={region}
          currency={currency}
          game={game}
          lows={lows.filter(
            (l) => l.currency === currency && l.region === region,
          )}
          rows={offers}
        />
      ))}
    </>
  );
}
function MarketGroup({
  game,
  lows,
  region,
  currency,
  rows,
}: {
  game: Product;
  lows: Low[];
  region: string;
  currency: string;
  rows: Offer[];
}) {
  const m = { region, currency, signed: useContext(Signed) },
    client = useQueryClient();

  const offers = compare(rows, game.id, region, currency);
  const [first, second] = offers;
  async function save(form: FormData) {
    const target_price = form.get("target") ? Number(form.get("target")) : null,
      min_discount = form.get("cut") ? Number(form.get("cut")) : null;
    const platforms = form.getAll("platforms") as Shop[];
    if (!platforms.length || (target_price === null && min_discount === null))
      return void toast.error("Choose a store and at least one target");
    try {
      await api("watchlist", "POST", {
        game_id: game.id,
        target_price,
        min_discount,
        platforms,
        currency: m.currency,
        region: m.region,
      });
      await client.invalidateQueries({ queryKey: ["watchlist"] });
      toast.success("Watchlist updated");
    } catch {
      toast.error("Could not save target");
    }
  }
  return (
    <>
      <section className="detail" id={currency}>
        <motion.div className="cover" layoutId={"art-" + game.id + region}>
          <Image src={game.image_url || "/hero.webp"} alt="" unoptimized fill />
        </motion.div>
        <div>
          <small>
            {m.region} · {m.currency} {demo ? "· Sample prices" : ""}
          </small>
          <h1>{game.title}</h1>
          <p>{game.genres.join(" · ")}</p>
          {first && (
            <h2>
              {money(first.sale_price, m.currency)}{" "}
              <motion.span
                initial={{ scale: 0.86, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="count"
              >
                Best price
              </motion.span>
            </h2>
          )}
          {second && (
            <p>
              {second.sale_price === first.sale_price
                ? "Tied for best price"
                : money(second.sale_price - first.sale_price, m.currency) +
                  " below the next best offer"}
            </p>
          )}
        </div>
      </section>
      <h2>Compare offers</h2>
      <p>
        Price and availability are set by the store and may have changed.{" "}
        {demo && "These demo prices are illustrative."}
      </p>
      {!m.signed && (
        <p>
          <Link className="more" href="/login">
            Sign in before you leave to save it in your library.
          </Link>
        </p>
      )}
      {!offers.length ? (
        <p>No active offers in this market.</p>
      ) : (
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                {[
                  "Official store",
                  "Price",
                  "Discount",
                  "Ends",
                  "Observed low",
                  "Visit",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => {
                const low = lows.find((l) => l.shop === o.platform);
                return (
                  <tr
                    key={o.id}
                    className={
                      o.sale_price === first.sale_price ? "winner" : ""
                    }
                  >
                    <td>{stores[o.platform]}</td>
                    <td>
                      <motion.strong
                        key={o.sale_price}
                        initial={{ opacity: 0.4 }}
                        animate={{ opacity: 1 }}
                      >
                        {money(o.sale_price, o.currency)} {o.currency}
                      </motion.strong>
                      {o.normal_price !== null && (
                        <s>{money(o.normal_price, o.currency)}</s>
                      )}
                    </td>
                    <td>−{o.discount_percent}%</td>
                    <td>
                      {o.ends_at ? (
                        <a href={"/api/calendar/" + o.id + ".ics"}>
                          {new Date(o.ends_at).toLocaleString()} · Calendar
                        </a>
                      ) : (
                        "End date unknown"
                      )}
                    </td>
                    <td>
                      {low
                        ? money(low.lowest_price, low.currency) +
                          " · " +
                          new Date(low.recorded_at).toLocaleDateString()
                        : "Unavailable"}
                    </td>
                    <td>
                      <a
                        className="primary"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={"Get deal on " + stores[o.platform]}
                        href={"/go/" + o.id}
                      >
                        Get deal <ArrowUpRight />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <article>
        <h2>
          <Eye /> Price watch
        </h2>
        <p>
          Set either target, or both to require both conditions. Alerts use your
          selected channels.
        </p>
        {m.signed ? (
          <form action={save}>
            <div className="row tools">
              <label>
                Target ({m.currency}){" "}
                <input
                  type="number"
                  name="target"
                  step="0.01"
                  min="0"
                  max="10000000"
                  placeholder="Any price"
                />
              </label>
              <label>
                Minimum discount (%){" "}
                <input
                  type="number"
                  name="cut"
                  min="1"
                  max="100"
                  placeholder="Any"
                />
              </label>
            </div>
            <div className="row">
              {Object.entries(stores).map(([k, v]) => (
                <label className="row" key={k}>
                  <input
                    type="checkbox"
                    name="platforms"
                    value={k}
                    defaultChecked
                  />
                  {v}
                </label>
              ))}
            </div>
            <button className="primary">Add to watchlist</button>
          </form>
        ) : (
          <Link href="/login" className="primary">
            Sign in to watch
          </Link>
        )}
      </article>
    </>
  );
}
