interface ShelfLoaderProps {
  shelf: string;
}

const SPINES = [
  { height: 44, shade: "#a34a1c", delay: "0s" },
  { height: 52, shade: "#c45c26", delay: "0.12s" },
  { height: 48, shade: "#d4733a", delay: "0.24s" },
  { height: 56, shade: "#c45c26", delay: "0.36s" },
  { height: 42, shade: "#a34a1c", delay: "0.48s" },
];

export default function ShelfLoader({ shelf }: ShelfLoaderProps) {
  return (
    <div
      className="flex w-full flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-8 text-center"
      role="status"
      aria-live="polite"
      aria-label={`Loading ${shelf}`}
    >
      <div
        className="mb-5 flex items-end justify-center gap-1.5"
        aria-hidden="true"
      >
        {SPINES.map((spine, index) => (
          <div
            key={index}
            className="shelf-loader-spine w-3 rounded-sm shadow-sm"
            style={{
              height: spine.height,
              backgroundColor: spine.shade,
              animationDelay: spine.delay,
            }}
          />
        ))}
      </div>

      <p className="text-base font-semibold tracking-tight">
        Summoning your shelf
      </p>
      <p className="mt-1 text-sm text-muted">{shelf}</p>
      <p className="mt-3 text-xs text-muted/80">
        Goodreads is fetching the goods…
      </p>
    </div>
  );
}
