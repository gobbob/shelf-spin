export interface DecorStar {
  x: number;
  y: number;
  size: number;
  delay: number;
  opacity: number;
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Fixed background stars for the sky canvas — same vibe as the loader. */
export function buildDecorStars(
  worldSize: number,
  count = 120,
  seed = 42
): DecorStar[] {
  return Array.from({ length: count }, (_, index) => {
    const r1 = pseudoRandom(seed + index * 3);
    const r2 = pseudoRandom(seed + index * 3 + 1);
    const r3 = pseudoRandom(seed + index * 3 + 2);
    return {
      x: r1 * worldSize,
      y: r2 * worldSize,
      size: r3 < 0.15 ? 2.2 : r3 < 0.45 ? 1.6 : 1.1,
      delay: (index % 7) * 0.35,
      opacity: 0.25 + r3 * 0.55,
    };
  });
}

export function twinkleDelayForId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 8) * 0.35;
}
