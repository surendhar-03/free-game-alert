import Link from "next/link";
export default function Missing() {
  return (
    <section className="panel">
      <h1>Page not found</h1>
      <Link href="/games">Browse games</Link>
    </section>
  );
}
