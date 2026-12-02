import { useEffect, useState, type CSSProperties } from "react";
import { buildDecorStars } from "@/lib/starfieldDecor";
import type { StargazeConstellation } from "@/lib/stargazeLayout";
import styles from "./Stargaze.module.css";

const DUST_LAYERS = [
  { depth: "distant", stars: buildDecorStars(100, 250, 19) },
  { depth: "middle", stars: buildDecorStars(100, 90, 427), twinkleEvery: 18 },
  { depth: "near", stars: buildDecorStars(100, 24, 681), twinkleEvery: 6 },
];

type StargazeSkyProps = {
  constellations: StargazeConstellation[];
  dismissed: ReadonlySet<string>;
  selectedId: string;
  wishNumber?: number;
  onSelect: (id: string) => void;
};

export function StargazeBackdrop() {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setPaused(document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  return (
    <div className={styles.space} aria-hidden="true" data-paused={paused}>
      <div className={styles.skyLight} />
      {DUST_LAYERS.map(({ depth, stars, twinkleEvery }) => (
        <div key={depth} className={styles.dust} data-layer={depth}>
          {stars.map((star, index) => {
            const opacity = 0.35 + star.opacity * 0.68;
            const twinkles = twinkleEvery !== undefined && index % twinkleEvery === 2;
            const style = {
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              opacity,
              ...(twinkles && {
                "--starlight": opacity,
                "--twinkle-period": `${8 + index % 5 * 1.4}s`,
                "--twinkle-phase": `${-(star.delay * 3 + index % 7)}s`,
              }),
            } as CSSProperties;

            return <span key={index} data-twinkle={twinkles || undefined} style={style} />;
          })}
        </div>
      ))}
    </div>
  );
}

export default function StargazeSky({
  constellations,
  dismissed,
  selectedId,
  wishNumber,
  onSelect,
}: StargazeSkyProps) {
  return (
    <section aria-label="Sky map" className={styles.sky}>
      <div className={styles.constellations} data-count={constellations.length}>
        {constellations.map(({ id, label, colorIndex, stars, edges }) => {
          const visible = stars.some(({ book }) => !dismissed.has(book.id));
          const active = stars.some(({ book }) => book.id === selectedId);

          return (
            <section
              key={id}
              aria-hidden={!visible || undefined}
              className={styles.constellation}
              data-tone={colorIndex}
              data-active={active}
              data-visible={visible}
            >
              <h2>{label}</h2>
              <div className={styles.starField}>
                <div className={styles.starPlane}>
                  <svg className={styles.connections} aria-hidden="true">
                    {edges.map(([from, to]) => {
                      const start = stars[from];
                      const end = stars[to];
                      if (dismissed.has(start.book.id) || dismissed.has(end.book.id)) return null;

                      const startsAtSelection = start.book.id === selectedId;
                      const tracesWish = wishNumber !== undefined && (startsAtSelection || end.book.id === selectedId);
                      const [approach, destination] = startsAtSelection ? [end, start] : [start, end];

                      return (
                        <g key={`${from}-${to}`}>
                          <line x1={`${start.x}%`} y1={`${start.y}%`} x2={`${end.x}%`} y2={`${end.y}%`} />
                          {tracesWish && (
                            <line
                              key={wishNumber}
                              className={styles.wishTrace}
                              pathLength={1}
                              x1={`${approach.x}%`}
                              y1={`${approach.y}%`}
                              x2={`${destination.x}%`}
                              y2={`${destination.y}%`}
                            />
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {stars.map(({ book, x, y }) => {
                    if (dismissed.has(book.id)) return null;

                    const selected = book.id === selectedId;
                    const strength = Math.min(Math.max(book.score, 0), 1);
                    const style = {
                      left: `${x}%`,
                      top: `${y}%`,
                      "--star-size": `${5.5 + strength ** 1.6 * 7}px`,
                      "--star-halo": `${7 + strength ** 2 * 17}px`,
                    } as CSSProperties;

                    return (
                      <button
                        key={book.id}
                        type="button"
                        className={styles.star}
                        style={style}
                        data-book-id={book.id}
                        data-bright={strength >= 0.87}
                        aria-label={`${book.title} by ${book.author}`}
                        aria-pressed={selected}
                        title={book.title}
                        onClick={() => onSelect(book.id)}
                      >
                        <span className={styles.starCore} aria-hidden />
                        <span className={styles.starRing} aria-hidden />
                        {selected && wishNumber !== undefined && (
                          <span key={wishNumber} className={styles.wishRipple} aria-hidden />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
