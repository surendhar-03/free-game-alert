export function countdown(ms: number) {
  if (!Number.isFinite(ms)) return "End date unknown";
  if (ms <= 0) return "Ended";
  const s = Math.floor(ms / 1000);
  return (
    [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":") + " left"
  );
}
