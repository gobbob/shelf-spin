import type { Book, DiscoverResponse } from "./types";

type BooksResponse = {
  count: number;
  shelf: string;
  books: Book[];
};

export type BooksQueryParams = {
  userId: string;
  shelf: string;
  enrichSeries: boolean;
  enrichGenres: boolean;
  fresh?: boolean;
};

export const booksQueryKey = ({
  userId,
  shelf,
  enrichSeries,
  enrichGenres,
}: BooksQueryParams) =>
  ["books", userId, shelf, enrichSeries, enrichGenres] as const;

export async function fetchBooks({
  userId,
  shelf,
  enrichSeries,
  enrichGenres,
  fresh = false,
}: BooksQueryParams): Promise<Book[]> {
  const params = new URLSearchParams({
    userId,
    shelf,
    enrichSeries: enrichSeries ? "true" : "false",
    enrichGenres: enrichGenres ? "true" : "false",
    fresh: fresh ? "true" : "false",
  });

  const res = await fetch(`/api/books?${params}`, {
    cache: fresh ? "no-store" : "default",
  });
  const body = await res.text();

  let data: BooksResponse & { error?: string };
  try {
    data = JSON.parse(body) as BooksResponse & { error?: string };
  } catch {
    throw new Error(
      res.ok
        ? "Server returned an invalid response."
        : `Server error (${res.status}). Try refreshing the page.`
    );
  }

  if (!res.ok) {
    throw new Error(data.error || "Could not load books.");
  }

  return data.books;
}

export const profileQueryKey = (userId: string) =>
  ["profile", userId] as const;

export async function fetchProfileName(userId: string): Promise<string> {
  const res = await fetch(`/api/profile?userId=${encodeURIComponent(userId)}`);

  if (!res.ok) {
    throw new Error("Could not load profile name.");
  }

  const data = (await res.json()) as { name?: string };
  if (!data.name) {
    throw new Error("Could not load profile name.");
  }

  return data.name;
}

export type SeriesGapsQueryParams = {
  userId: string;
  spinShelf: string;
  consumedShelves: string[];
  fresh?: boolean;
};

export type SeriesGapsResponse = {
  gaps: Array<{
    seriesName: string;
    seriesId?: string;
    lastConsumedPosition: number;
    nextSpinPosition: number;
    missingPositions: number[];
    spinBookTitle: string;
  }>;
  source: "multi-shelf";
  discoveredShelves: string[];
  spinSeriesCount: number;
  consumedSeriesCount: number;
  error?: string;
};

export const seriesGapsQueryKey = ({
  userId,
  spinShelf,
  consumedShelves,
}: SeriesGapsQueryParams) =>
  [
    "series-gaps",
    userId,
    spinShelf,
    consumedShelves.join("|"),
  ] as const;

export async function fetchSeriesGaps({
  userId,
  spinShelf,
  consumedShelves,
  fresh = false,
}: SeriesGapsQueryParams): Promise<SeriesGapsResponse> {
  const params = new URLSearchParams({
    userId,
    spinShelf,
    consumedShelves: consumedShelves.join(","),
    fresh: fresh ? "true" : "false",
  });

  const res = await fetch(`/api/series-gaps?${params}`, {
    cache: fresh ? "no-store" : "default",
  });
  const body = await res.text();

  let data: SeriesGapsResponse;
  try {
    data = JSON.parse(body) as SeriesGapsResponse;
  } catch {
    throw new Error(
      res.ok
        ? "Server returned an invalid response."
        : `Server error (${res.status}). Try refreshing the page.`
    );
  }

  if (!res.ok) {
    throw new Error(data.error || "Could not check series gaps.");
  }

  return data;
}

export type DiscoverQueryParams = {
  userId: string;
  tasteShelves: string[];
  manualConstellations: string[];
  dismissedBookIds: string[];
  fresh?: boolean;
  limit?: number;
};

export const discoverBlurbQueryKey = (work: string | undefined) => ["discover-blurb", work] as const;

export async function fetchDiscoverBlurb(work: string, signal: AbortSignal): Promise<string | null> {
  const params = new URLSearchParams({ work });
  const response = await fetch(`/api/discover/blurb?${params}`, { signal });
  if (!response.ok) throw new Error("Could not load the book blurb.");

  const data = await response.json() as { blurb: string | null };
  return data.blurb;
}

export class DiscoverRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export const discoverQueryKey = ({
  userId,
  tasteShelves,
  manualConstellations,
  dismissedBookIds,
}: DiscoverQueryParams) =>
  [
    "discover",
    userId,
    tasteShelves.join("|"),
    manualConstellations.join("|"),
    dismissedBookIds.join("|"),
  ] as const;

export async function fetchDiscover({
  userId,
  tasteShelves,
  manualConstellations,
  dismissedBookIds,
  fresh = false,
  limit = 20,
}: DiscoverQueryParams): Promise<DiscoverResponse> {
  const params = new URLSearchParams({
    userId,
    tasteShelves: tasteShelves.join(","),
    constellations: manualConstellations.join(","),
    dismissed: dismissedBookIds.join(","),
    fresh: fresh ? "true" : "false",
    limit: String(limit),
  });

  const res = await fetch(`/api/discover?${params}`, {
    cache: fresh ? "no-store" : "default",
  });
  const body = await res.text();

  let data: DiscoverResponse & { error?: string };
  try {
    data = JSON.parse(body) as DiscoverResponse & {
      error?: string;
    };
  } catch {
    throw new Error(
      res.ok
        ? "Server returned an invalid response."
        : `Server error (${res.status}). Try refreshing the page.`
    );
  }

  if (!res.ok) {
    throw new DiscoverRequestError(data.error || "Could not load recommendations.", res.status);
  }

  return data;
}
