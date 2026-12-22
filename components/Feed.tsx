"use client";
import { AnimatePresence, motion } from "motion/react";
import { Story, Counter, celebrate, SymbolArt } from "./Effects";
import { useState, useContext, useEffect } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { Dialog } from "radix-ui";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CalendarPlus,
  Check,
  Clock3,
  Gift,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, money, useData } from "@/lib/client";
import {
  demo,
  stores,
  left,
  windowMs,
  type Game,
  type Prefs,
} from "@/lib/core";
import { countdown } from "@/lib/time";
import { Signed } from "./Shell";
import { Button } from "./ui/button";
function Cover({ game: g }: { game: Game }) {
  return (
    <motion.div layoutId={g.id} className="cover">
      <Image fill unoptimized src={g.image_url || "/hero.webp"} alt="" />
    </motion.div>
  );
}
export default function Feed({
  home = false,
  library = false,
}: {
  home?: boolean;
  library?: boolean;
}) {
  const signed = useContext(Signed),
    client = useQueryClient();
  const prefs = useData<Prefs>("settings", signed);
  const games = useData<Game[]>(
    "games?region=" + (prefs.data?.region || "IN"),
    !library,
  );
  const claims = useData<Game[]>("library", signed);
  const [selected, select] = useState<Game>();
  const [platform, filter] = useState("all"),
    [search, find] = useState(""),
    [sort, order] = useState("soon");
  const [now, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const saved = claims.data || [],
    has = (g: Game) => saved.some((x) => x.id === g.id);
  const mutation = useMutation({
    mutationFn: ({ g, remove }: { g: Game; remove: boolean }) =>
      api("games/" + g.id + "/claim", remove ? "DELETE" : "POST"),
    onMutate: async ({ g, remove }) => {
      await client.cancelQueries({ queryKey: ["library"] });
      client.setQueryData(
        ["library"],
        remove ? saved.filter((x) => x.id !== g.id) : [g, ...saved],
      );
      return saved;
    },
    onError: (_, __, previous) => {
      client.setQueryData(["library"], previous);
      toast.error("Could not update library");
    },
    onSuccess: (_, v) => {
      if (!v.remove) void celebrate();
      toast.success(v.remove ? "Removed from library" : "Added to library");
      select(undefined);
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["library"] }),
  });
  const query = library ? claims : games;
  const all = (query.data || []).filter(
    (g) => library || left(g.free_end, now) > 0,
  );
  const shown = all
    .filter(
      (g) =>
        (platform === "all" || platform === g.platform) &&
        g.title.toLowerCase().includes(search.toLowerCase()) &&
        (sort !== "ending" || left(g.free_end, now) <= windowMs),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title)
        : left(a.free_end, now) - left(b.free_end, now),
    );
  const totals: Record<string, number> = {};
  for (const g of saved)
    if (g.original_price)
      totals[g.currency] = (totals[g.currency] || 0) + g.original_price;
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
              <i /> {demo ? "DEMO PREVIEW" : "GIVEAWAY TRACKER"}
            </small>
            <h1>
              Never miss a<br />
              <em>free game.</em>
            </h1>
            <p>
              Get notified when paid PC games go free on Epic Games, Steam and
              GOG.
            </p>
            <div className="row">
              <Button asChild>
                <Link href={signed ? "/onboarding" : "/login"}>
                  <BellRing /> Get free alerts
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
        {home ? (
          <h2>
            <Gift /> Free right now <Counter value={all.length} />
          </h2>
        ) : (
          <h1>{library ? "My library" : "Free games"}</h1>
        )}
        {home && (
          <Link className="more" href="/games">
            View all games <ArrowRight />
          </Link>
        )}
      </div>
      {library && (
        <p>
          You have saved{" "}
          {Object.entries(totals)
            .map(([c, v]) => money(v, c))
            .join(" + ") || "$0"}{" "}
          in listed prices.
        </p>
      )}
      {demo && (
        <p className="note">
          Demo listings · Sample prices and platforms, no active offers implied.
        </p>
      )}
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
            aria-label="Sort and filter"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            <option value="soon">Ending soonest</option>
            <option value="name">Title A–Z</option>
            <option value="ending">Ends within 48h</option>
          </select>
        </div>
      )}
      <div className="row filters">
        {Object.entries({ all: "All games", ...stores }).map(([key, value]) => (
          <button
            key={key}
            aria-pressed={platform === key}
            onClick={() => filter(key)}
          >
            {value}
          </button>
        ))}
      </div>
      {query.isPending ? (
        <div className="gridCards" role="status" aria-label="Loading">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" />
          ))}
        </div>
      ) : query.isError ? (
        <button onClick={() => query.refetch()}>
          Could not load games. Retry
        </button>
      ) : !shown.length ? (
        <section className="panel" role="status">
          <SymbolArt />
          {library && !saved.length
            ? "Mark a game as claimed to start your library."
            : "No games match right now."}
        </section>
      ) : (
        <div className="gridCards">
          <AnimatePresence>
            {shown.slice(0, home ? 3 : undefined).map((g, index) => {
              const remaining = left(g.free_end, now);
              return (
                <motion.button
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  whileHover={{ y: -5 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{
                    duration: 0.2,
                    delay: Math.min(index, 4) * 0.035,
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
                  key={g.id}
                  onClick={() => select(g)}
                >
                  <Cover game={g} />
                  <span className="badge">
                    {has(g) ? "✓ Claimed" : demo ? "Sample" : "Free"}
                  </span>
                  <div className="info">
                    <small>{stores[g.platform]}</small>
                    <h3>{g.title}</h3>
                    <div className="row">
                      <span className="timer">
                        <Clock3 />
                        <motion.span
                          key={Number.isFinite(remaining) ? remaining : 0}
                          initial={{ opacity: 0.72 }}
                          animate={{ opacity: 1 }}
                        >
                          {countdown(remaining)}
                        </motion.span>
                      </span>
                      {g.original_price && (
                        <s>{money(g.original_price, g.currency)}</s>
                      )}
                      <strong>Free</strong>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      <Dialog.Root
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) select(undefined);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          {selected && (
            <Dialog.Content className="dialog" data-lenis-prevent>
              <Dialog.Close className="close" aria-label="Close">
                <X />
              </Dialog.Close>
              <Cover game={selected} />
              <div className="info">
                <small>
                  {stores[selected.platform]} ·{" "}
                  {selected.original_price
                    ? money(selected.original_price, selected.currency)
                    : "Price unknown"}
                </small>
                <Dialog.Title>{selected.title}</Dialog.Title>
                <Dialog.Description>{selected.description}</Dialog.Description>
                <p>
                  {selected.free_end
                    ? "Ends " + new Date(selected.free_end).toLocaleString()
                    : "End date unknown"}
                </p>
                <div className="row">
                  <Button asChild>
                    <a
                      href={selected.store_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {demo ? "View on Steam" : "Claim now"} <ArrowUpRight />
                    </a>
                  </Button>
                  <button
                    disabled={
                      mutation.isPending || (signed && claims.isPending)
                    }
                    onClick={() =>
                      signed
                        ? mutation.mutate({
                            g: selected,
                            remove: has(selected),
                          })
                        : location.assign(location.origin + "/login")
                    }
                  >
                    <Check />
                    {has(selected) ? "Remove from library" : "Mark as claimed"}
                  </button>
                  {selected.free_end && (
                    <a
                      className="btn"
                      href={"/api/calendar/" + selected.id + ".ics"}
                    >
                      <CalendarPlus /> Add to calendar
                    </a>
                  )}
                </div>
              </div>
            </Dialog.Content>
          )}
        </Dialog.Portal>
      </Dialog.Root>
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
                "Claim before it ends",
              ].map((t, i) => (
                <article key={t}>
                  <small>0{i + 1}</small>
                  <h3>{t}</h3>
                  <p>
                    {
                      [
                        "Select your region and the platforms you use.",
                        "Get a message by email, push, Discord or Telegram.",
                        "Follow the offer link and save the game in your library.",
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
