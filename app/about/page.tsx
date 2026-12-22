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
        A unique reservation per game, user and event prevents two workers from
        sending the same alert. Isolated delivery tasks let email succeed even
        when push fails. A crash after reservation can miss a delivery. A
        durable retry queue is the next step.
      </p>
    </section>
  );
}
