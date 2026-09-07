import type { Book } from "./types";
import { pickRandomBooks } from "./types";
import { preloadCoverImages } from "./preload";

export const SPIN_TICK_COUNT = 12;
export const SPIN_TICK_MS = 100;

export function buildSpinSequence(pool: Book[], ticks: number): Book[] {
  return pickRandomBooks(pool, ticks);
}

export async function runSpinAnimation(
  pool: Book[],
  onTick: (book: Book) => void,
  ticks = SPIN_TICK_COUNT,
  tickMs = SPIN_TICK_MS
): Promise<Book> {
  const sequence = buildSpinSequence(pool, ticks);
  await preloadCoverImages(sequence);

  for (let i = 0; i < sequence.length; i++) {
    if (i > 0) {
      await new Promise((resolve) => setTimeout(resolve, tickMs));
    }
    onTick(sequence[i]);
  }

  return sequence[sequence.length - 1];
}
