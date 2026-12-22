export default function Page() {
  return (
    <section className="panel">
      <h1>How FreeGameAlert works</h1>
      <p>
        Store feeds change independently, so each adapter validates its input,
        records failures and preserves unknown end dates. Postgres keeps library
        entries even after listings disappear.
      </p>
      <p>
        Each canonical game can have multiple offers. Comparisons require
        matching editions, regions and currencies. A server-recorded visit and
        your confirmation create a self-reported library entry.
      </p>
      <p>
        A unique reservation per offer, user and event prevents two workers from
        sending the same alert. Isolated delivery tasks let email succeed even
        when push fails. A crash after reservation can miss a delivery. A
        durable retry queue is the next step.
      </p>
    </section>
  );
}
