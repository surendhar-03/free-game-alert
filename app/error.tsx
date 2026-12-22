"use client";
import { useEffect } from "react";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: error.name }),
    }).catch(() => {});
  }, [error]);
  return (
    <section className="panel">
      <h1>Something went wrong</h1>
      <button onClick={reset}>Try again</button>
    </section>
  );
}
