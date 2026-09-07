import type { Book } from "./types";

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
