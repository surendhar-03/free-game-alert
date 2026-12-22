"use client";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BellRing, Clock3, Search } from "lucide-react";
import { Story, Counter, SymbolArt } from "./Effects";
import { Button } from "./ui/button";
import { useMarket } from "./Collection";
import { useData, money } from "@/lib/client";
import { demo, stores, left, windowMs } from "@/lib/core";
import { current, type Offer, type Shop } from "@/lib/catalog";
import { countdown } from "@/lib/time";
import { usePathname } from "next/navigation";
const Card = motion.create(Link);
export default function Feed({
  home = false,
  shop,
}: {
  home?: boolean;
  shop?: Shop;
}) {
  const { signed, region, currency, params, ready } = useMarket();
  const path = usePathname();
  const Heading = home ? "h2" : "h1";
  const Title = home ? "h3" : "h2";
  const [kind, choose] = useState(
      path === "/games" ? "Free to keep" : "All deals",
    ),
    [search, find] = useState(""),
    [sort, order] = useState("Featured"),
    [cut, discount] = useState(""),
    [cap, price] = useState(""),
    [genre, setGenre] = useState(""),
    [soon, limit] = useState(false);
  const [now, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const query = useData<Offer[]>("deals" + params, ready);
  const all = (query.data || []).filter((o) => !now || current(o, now));
  const genres = [...new Set(all.flatMap((o) => o.game.genres))];
  const filtered = all.filter(
    (o) =>
      (!shop || o.platform === shop) &&
      (kind === "All deals" ||
        (kind === "Discounts") === (o.deal_type === "discount")) &&
      o.game.title.toLowerCase().includes(search.toLowerCase()) &&
      (!genre || o.game.genres.includes(genre)) &&
      (!soon || left(o.ends_at, now) <= windowMs) &&
      (!cap || o.sale_price <= Number(cap)) &&
      o.discount_percent >= Number(cut),
  );
  const best = new Map<string, Offer>();
  for (const o of filtered)
    if (!best.has(o.game_id) || best.get(o.game_id)!.sale_price > o.sale_price)
      best.set(o.game_id, o);
  const shown = [...best.values()].sort((a, b) =>
    sort === "Lowest price"
      ? a.sale_price - b.sale_price
      : sort === "Best discount"
        ? b.discount_percent - a.discount_percent
        : sort === "Ending soonest"
          ? left(a.ends_at, now) - left(b.ends_at, now)
          : 0,
  );
  return (
    <>
      {home && <Story />}
      {home && (
        <section className="hero">
          <picture>
            <source media="(max-width: 760px)" srcSet="/hero-small.webp" />
            <Image
              src="/hero.webp"
              alt=""
              fill
              loading="eager"
              fetchPriority="high"
              unoptimized
            />
          </picture>
          <div className="pitch">
            <small>
              <i /> {demo ? "DEMO PREVIEW" : "PC GAME DEALS"}
            </small>
            <h1>
              Find your next
              <br />
              <em>great deal.</em>
            </h1>
            <p>
              Compare PC game prices, claim free games and get alerts when
              prices drop.
            </p>
            <div className="row">
              <Button asChild>
                <Link href={signed ? "/onboarding" : "/login"}>
                  <BellRing /> Set up alerts
                </Link>
              </Button>
              <Link className="more" href="#how">
                How it works <ArrowRight />
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="heading row">
        <Heading className="dealtitle">
          {home
            ? "Featured deals"
            : shop
              ? stores[shop] + " deals"
              : "All deals"}
        </Heading>
        {home && (
          <Link className="more" href="/deals">
            View all deals <ArrowRight />
          </Link>
        )}
      </div>
      <div className="row stats">
        <span>
          <Counter value={all.filter((o) => !o.sale_price).length} /> Free now
        </span>
        <span>
          <Counter value={all.filter((o) => o.sale_price > 0).length} />{" "}
          Discounts today
        </span>
        <span>
          {region} · {currency}
        </span>
        {demo && <span>Demo · Sample prices only</span>}
      </div>
      {!home && (
        <div className="row filters shoplinks">
          <Link href="/deals" aria-current={!shop ? "page" : undefined}>
            All stores
          </Link>
          {Object.entries(stores).map(([k, v]) => (
            <Link
              href={"/platform/" + k}
              aria-current={shop === k ? "page" : undefined}
              key={k}
            >
              {shop === k && (
                <motion.span className="storeLine" layoutId="store-line" />
              )}
              {v}
            </Link>
          ))}
          <Link href="/platform/prime">Prime · Coming soon</Link>
        </div>
      )}
      <div className="row filters">
        {["All deals", "Free to keep", "Discounts"].map((k) => (
          <button key={k} aria-pressed={kind === k} onClick={() => choose(k)}>
            {k}
          </button>
        ))}
      </div>
      {!home && (
        <div className="row tools">
          <label>
            <Search />
            <input
              aria-label="Search games"
              placeholder="Search games"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <select
            aria-label="Sort deals"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            {[
              "Featured",
              "Best discount",
              "Lowest price",
              "Ending soonest",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            aria-label="Minimum discount"
            type="number"
            min="0"
            max="100"
            placeholder="Min % off"
            value={cut}
            onChange={(e) => discount(e.target.value)}
          />
          <input
            aria-label="Max price"
            type="number"
            min="0"
            step=".01"
            placeholder={"Max " + currency}
            value={cap}
            onChange={(e) => price(e.target.value)}
          />
          {!!genres.length && (
            <select
              aria-label="Genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
            >
              <option value="">All genres</option>
              {genres.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          )}
          <button aria-pressed={soon} onClick={() => limit(!soon)}>
            Ending soon
          </button>
        </div>
      )}
      {query.isError ? (
        <button onClick={() => query.refetch()}>
          Unable to load deals. Retry
        </button>
      ) : query.isPending ? (
        <div className="gridCards">
          {[1, 2, 3].map((i) => (
            <div className="skeleton" key={i} />
          ))}
        </div>
      ) : !shown.length ? (
        <section className="panel" role="status">
          <SymbolArt />
          No games match your filters in {region} / {currency}.{" "}
          {demo && "Demo offers use US / USD."}
        </section>
      ) : (
        <div className="gridCards">
          <AnimatePresence>
            {shown.slice(0, home ? 3 : undefined).map((o, index) => {
              const other = all
                .filter(
                  (x) => x.game_id === o.game_id && x.platform !== o.platform,
                )
                .sort((a, b) => a.sale_price - b.sale_price);
              const remaining = left(o.ends_at, now);
              return (
                <Card
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{
                    duration: 0.16,
                    delay: Math.min(index, 4) * 0.025,
                  }}
                  onPointerMove={(e) => {
                    if (e.pointerType === "mouse") {
                      const el = e.currentTarget,
                        r = el.getBoundingClientRect();
                      el.style.setProperty(
                        "--glow",
                        "translate(" +
                          (e.clientX - r.left - 110) +
                          "px," +
                          (e.clientY - r.top - 110) +
                          "px)",
                      );
                    }
                  }}
                  className={"card " + (remaining < windowMs ? "urgent" : "")}
                  key={o.game_id}
                  href={"/game/" + o.game.slug}
                >
                  <motion.div layoutId={"art-" + o.game_id} className="cover">
                    <Image
                      fill
                      unoptimized
                      src={o.game.image_url || "/hero.webp"}
                      alt=""
                    />
                  </motion.div>
                  <span className="badge">
                    {o.sale_price
                      ? "−" + o.discount_percent + "%"
                      : "Free to keep"}
                  </span>
                  <div className="info">
                    <small>{stores[o.platform]}</small>
                    <Title className="gameName">{o.game.title}</Title>
                    <div className="row">
                      <span className="timer">
                        <Clock3 />
                        <motion.span
                          key={countdown(remaining)}
                          initial={{ opacity: 0.75 }}
                          animate={{ opacity: 1 }}
                        >
                          {countdown(remaining)}
                        </motion.span>
                      </span>
                      {o.normal_price !== null && (
                        <s>{money(o.normal_price, currency)}</s>
                      )}
                      <strong>
                        {o.sale_price ? money(o.sale_price, currency) : "Free"}
                      </strong>
                    </div>
                    <p className="hint">
                      {other.length
                        ? "Also on " +
                          other.length +
                          " other " +
                          (other.length === 1 ? "store" : "stores") +
                          " from " +
                          money(other[0].sale_price, currency) +
                          " →"
                        : "View deal →"}
                    </p>
                  </div>
                </Card>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      {home && (
        <>
          <div className="stores">
            <div>
              {[0, 1].map((i) => (
                <span key={i} aria-hidden={!!i}>
                  <b>
                    EPIC
                    <br />
                    GAMES
                  </b>{" "}
                  STEAM　 /　 GOG　 /　 Prime Gaming · Coming soon　　
                </span>
              ))}
            </div>
          </div>
          <section id="how">
            <h2>How it works</h2>
            <div className="gridCards">
              {[
                "Pick your stores",
                "Choose your alerts",
                "Compare and claim",
              ].map((t, i) => (
                <article key={t}>
                  <small>0{i + 1}</small>
                  <h3>{t}</h3>
                  <p>
                    {
                      [
                        "Select your region and the platforms you use.",
                        "Get a message by email, push, Discord or Telegram.",
                        "Open a store and confirm your claim or purchase when you return.",
                      ][i]
                    }
                  </p>
                </article>
              ))}
            </div>
            <Link className="primary" href="/onboarding">
              Set up alerts <ArrowRight />
            </Link>
          </section>
        </>
      )}
    </>
  );
}
