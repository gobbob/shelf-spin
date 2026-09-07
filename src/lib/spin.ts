import type { Book } from "./types";
import { pickRandomBooks } from "./types";
import {
  type CoverSize,
  measureBooksCoverSpace,
} from "./preload";

export const SPIN_TICK_COUNT = 12;
export const SPIN_TICK_MS = 100;

export type SpinAnimationOptions = {
  ticks?: number;
  tickMs?: number;
  onCoverSpace?: (space: CoverSize | null) => void;
};

export function buildSpinSequence(pool: Book[], ticks: number): Book[] {
  return pickRandomBooks(pool, ticks);
}

export async function runSpinAnimation(
  pool: Book[],
  onTick: (book: Book) => void,
  options: SpinAnimationOptions = {}
): Promise<{ book: Book; coverSpace: CoverSize | null }> {
  const ticks = options.ticks ?? SPIN_TICK_COUNT;
  const tickMs = options.tickMs ?? SPIN_TICK_MS;
  const sequence = buildSpinSequence(pool, ticks);
  const coverSpace = await measureBooksCoverSpace(sequence);
  options.onCoverSpace?.(coverSpace);

  for (let i = 0; i < sequence.length; i++) {
    if (i > 0) {
      await new Promise((resolve) => setTimeout(resolve, tickMs));
    }
    onTick(sequence[i]);
  }

  return { book: sequence[sequence.length - 1], coverSpace };
}
