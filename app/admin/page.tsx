"use client";
import { useData } from "@/lib/client";
export default function Admin() {
  const q =
    useData<
      {
        id: string;
        started_at: string;
        source: string;
        region: string;
        status: string;
        offers_found: number;
        duration_ms: number;
        error: string;
      }[]
    >("admin");
  return (
    <section className="panel">
      <h1>Source health</h1>
      {q.isError
        ? "Admin access required or data unavailable."
        : q.isPending
          ? "Loading…"
          : !q.data?.length
            ? "No runs yet."
            : q.data.map((r) => (
                <article key={r.id}>
                  <h3>
                    {r.source} · {r.region}
                  </h3>
                  {r.started_at} · {r.status} · {r.offers_found} offers ·{" "}
                  {r.duration_ms} ms<p>{r.error}</p>
                </article>
              ))}
    </section>
  );
}
