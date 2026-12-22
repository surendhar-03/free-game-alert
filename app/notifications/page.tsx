"use client";
import { useData, api, type Notice } from "@/lib/client";
import { toast } from "sonner";
export default function Alerts() {
  const q = useData<Notice[]>("notifications");
  return (
    <section className="panel">
      <h1>Notifications</h1>
      {q.isError ? (
        <button onClick={() => q.refetch()}>Retry</button>
      ) : q.isPending ? (
        <p>Loading…</p>
      ) : !q.data.length ? (
        <p>No alerts yet.</p>
      ) : (
        q.data.map((n) => (
          <article key={n.id}>
            <small>
              {n.type.replaceAll("_", " ")} ·{" "}
              {new Date(n.sent_at).toLocaleString()}
            </small>
            <h3>{n.game.title}</h3>
            <div className="row">
              {n.sent_via.length
                ? n.sent_via.map((v) => (
                    <span key={v} className="count">
                      {v}
                    </span>
                  ))
                : "Delivery unconfirmed"}
              {!n.is_read && (
                <button
                  onClick={() =>
                    api("notifications", "PATCH", { id: n.id })
                      .then(() => q.refetch())
                      .catch(() => toast.error("Update failed"))
                  }
                >
                  Mark as read
                </button>
              )}
            </div>
          </article>
        ))
      )}
    </section>
  );
}
