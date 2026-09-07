import { getSeriesInfo, type SeriesInfo } from "./sequels";
import type { Book } from "./types";

export interface SeriesGap {
  seriesName: string;
  seriesId?: string;
  lastConsumedPosition: number;
  nextSpinPosition: number;
  missingPositions: number[];
  spinBookTitle: string;
}

interface SeriesExtrema {
  series: SeriesInfo;
  title: string;
}

function keyForSeries(series: SeriesInfo): string {
  if (series.seriesId) return `id:${series.seriesId}`;
  return series.seriesName.trim().toLowerCase();
}

function seriesExtrema(
  books: Book[],
  pick: "max" | "min"
): Map<string, SeriesExtrema> {
  const byKey = new Map<string, SeriesExtrema>();

  for (const book of books) {
    const series = getSeriesInfo(book);
    if (!series) continue;

    const key = keyForSeries(series);
    const existing = byKey.get(key);
    if (
      !existing ||
      (pick === "max"
        ? series.seriesPosition > existing.series.seriesPosition
        : series.seriesPosition < existing.series.seriesPosition)
    ) {
      byKey.set(key, { series, title: book.title });
    }
  }

  return byKey;
}

export function detectSeriesGaps(
  spinBooks: Book[],
  consumedBooks: Book[]
): SeriesGap[] {
  const consumedMax = seriesExtrema(consumedBooks, "max");
  const spinMin = seriesExtrema(spinBooks, "min");
  const gaps: SeriesGap[] = [];

  for (const [key, spinEntry] of spinMin) {
    const consumedEntry = consumedMax.get(key);
    if (!consumedEntry) continue;

    const lastConsumed = consumedEntry.series.seriesPosition;
    const nextSpin = spinEntry.series.seriesPosition;
    if (nextSpin <= lastConsumed + 1) continue;

    const missingPositions: number[] = [];
    for (let pos = lastConsumed + 1; pos < nextSpin; pos++) {
      missingPositions.push(pos);
    }

    gaps.push({
      seriesName: spinEntry.series.seriesName,
      seriesId: spinEntry.series.seriesId,
      lastConsumedPosition: lastConsumed,
      nextSpinPosition: nextSpin,
      missingPositions,
      spinBookTitle: spinEntry.title,
    });
  }

  return gaps.sort((a, b) => a.seriesName.localeCompare(b.seriesName));
}

export function formatSeriesGap(gap: SeriesGap): string {
  const missing =
    gap.missingPositions.length === 1
      ? `#${gap.missingPositions[0]}`
      : `#${gap.missingPositions[0]}–#${gap.missingPositions.at(-1)}`;

  return `${gap.seriesName}: read #${gap.lastConsumedPosition}, spin shelf has #${gap.nextSpinPosition} (${missing} not on your shelves)`;
}
