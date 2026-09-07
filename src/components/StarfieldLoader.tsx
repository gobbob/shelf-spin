export default function StarfieldLoader() {
  const stars = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div
      className="flex flex-col items-center justify-center gap-4 py-12"
      role="status"
      aria-label="Loading recommendations"
    >
      <div className="relative h-24 w-full max-w-xs">
        {stars.map((i) => (
          <span
            key={i}
            className="absolute size-1.5 rounded-full bg-accent starfield-dot"
            style={{
              left: `${(i * 17 + 8) % 92}%`,
              top: `${(i * 23 + 12) % 75}%`,
              animationDelay: `${(i % 5) * 0.35}s`,
            }}
          />
        ))}
      </div>
      <p className="text-sm text-muted">Finding recommendations…</p>
    </div>
  );
}
