export default function Page() {
  return (
    <section className="panel">
      <h1>Privacy</h1>
      <p>
        Sign-in uses essential Supabase cookies. Your email, settings, library,
        alert history, device tokens and optional destinations are stored for
        delivery. We store your watchlist, outbound clicks, session identifier,
        price and confirmation time. The demo uses local storage and seven-day
        cookies for the latest click and library. Reset them in Settings.
      </p>
      <p>
        Delivery providers receive the address or token and message needed to
        send alerts. Store images may expose your IP to the host. Export or
        delete your account in Settings. Operational logs and provider backups
        may persist under their retention policies.
      </p>
    </section>
  );
}
