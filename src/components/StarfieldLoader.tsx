import { buildDecorStars } from "@/lib/starfieldDecor";

const LOADER_STARS = buildDecorStars(320, 18, 7);

export default function StarfieldLoader() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 py-12"
      role="status"
      aria-label="Loading recommendations"
    >
      <div className="relative h-28 w-full max-w-xs">
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 320 112"
          aria-hidden
        >
          <defs>
            <filter id="loader-glow">
              <feGaussianBlur stdDeviation="1.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <polyline
            points="48,58 112,42 176,56 248,38"
            fill="none"
            stroke="var(--accent)"
            strokeOpacity={0.35}
            strokeWidth={1}
            strokeLinecap="round"
            filter="url(#loader-glow)"
          />
          <polyline
            points="176,56 196,78 220,88"
            fill="none"
            stroke="var(--accent)"
            strokeOpacity={0.25}
            strokeWidth={1}
            strokeLinecap="round"
            filter="url(#loader-glow)"
          />
        </svg>
        {LOADER_STARS.map((star, index) => (
          <span
            key={index}
            className="absolute rounded-full bg-accent starfield-dot"
            style={{
              left: `${(star.x / 320) * 100}%`,
              top: `${(star.y / 112) * 100}%`,
              width: star.size * 2,
              height: star.size * 2,
              opacity: star.opacity,
              animationDelay: `${star.delay}s`,
            }}
          />
        ))}
      </div>
      <p className="text-sm text-muted">Finding recommendations…</p>
    </div>
  );
}
