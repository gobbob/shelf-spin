import { NextResponse } from "next/server";
import { fromCacheEntry, getCachedBookMetadata } from "@/lib/bookCache";
import {
  dedupeEditions,
  excludeByWorkKey,
  excludeDismissed,
  excludeOnShelf,
  shelfMatchKeys,
} from "@/lib/discoverDedup";
import {
  getCachedDiscover,
  hashDiscoverParams,
  setCachedDiscover,
} from "@/lib/discoverCache";
import { resolveShelfWorkKeys } from "@/lib/discoverWorkResolve";
import {
  fetchOpenLibraryCandidates,
  toDiscoverBook,
} from "@/lib/openLibrary";
import { scoreAndRankCandidates } from "@/lib/discoverScore";
import {
  extractDiscoveredShelves,
  fetchAllShelfBooksForExclusion,
  fetchTasteShelfBooks,
} from "@/lib/shelfAggregate";
import { DEFAULT_TASTE_SHELVES } from "@/lib/stargazeSettings";
import {
  buildTasteProfile,
  hasTasteSignal,
  tasteProfileQueries,
} from "@/lib/tasteProfile";
import { extractUserId } from "@/lib/userId";
import type { Book } from "@/lib/types";

export const maxDuration = 30;

function parseList(raw: string | null): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function enrichGenresFromCache(books: Book[]): Promise<Book[]> {
  const cache = await getCachedBookMetadata(books.map((b) => b.id));
  return books.map((book) => {
    const entry = cache.get(book.id);
    if (!entry) return book;
    const { genres } = fromCacheEntry(entry);
    if (genres.length === 0) return book;
    return { ...book, genres };
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userIdParam = searchParams.get("userId");
  const envUserId = process.env.GOODREADS_USER_ID;
  const userId = extractUserId(userIdParam || "") || envUserId;
  const tasteShelves =
    parseList(searchParams.get("tasteShelves")).length > 0
      ? parseList(searchParams.get("tasteShelves"))
      : [...DEFAULT_TASTE_SHELVES];
  const constellations = parseList(searchParams.get("constellations"));
  const dismissed = parseList(searchParams.get("dismissed"));
  const fresh = searchParams.get("fresh") === "true";
  const limit = Math.min(
    30,
    Math.max(1, Number.parseInt(searchParams.get("limit") ?? "20", 10) || 20)
  );

  if (!userId) {
    return NextResponse.json(
      { error: "Enter a public Goodreads profile ID or URL." },
      { status: 404 }
    );
  }

  const cacheHash = hashDiscoverParams({
    userId,
    tasteShelves,
    constellations,
    dismissed,
  });

  if (!fresh) {
    const cached = await getCachedDiscover(cacheHash);
    if (cached) {
      return NextResponse.json({ ...cached, cacheHit: true });
    }
  }

  try {
    const [tasteBooksRaw, exclusion] = await Promise.all([
      fetchTasteShelfBooks(userId, tasteShelves, fresh),
      fetchAllShelfBooksForExclusion(userId, true, fresh),
    ]);

    const tasteBooks = await enrichGenresFromCache(tasteBooksRaw);
    const profile = buildTasteProfile(tasteBooks, constellations);

    if (!hasTasteSignal(profile, constellations)) {
      return NextResponse.json(
        {
          error:
            "Not enough reading history. Add books to Read or pick constellations in Chart settings.",
        },
        { status: 422 }
      );
    }

    const { subjects, authors } = tasteProfileQueries(profile);
    const searchSubjects =
      constellations.length > 0 && profile.bookCount < 5
        ? constellations
        : subjects;

    const rawCandidates = await fetchOpenLibraryCandidates(
      searchSubjects,
      authors
    );

    if (rawCandidates.length === 0) {
      return NextResponse.json(
        { error: "Could not find book suggestions from Open Library." },
        { status: 502 }
      );
    }

    const [shelfKeys, excludedWorkKeys] = await Promise.all([
      Promise.resolve(shelfMatchKeys(exclusion.books)),
      resolveShelfWorkKeys(exclusion.books),
    ]);

    const candidates = excludeDismissed(
      excludeByWorkKey(
        excludeOnShelf(dedupeEditions(rawCandidates), shelfKeys),
        excludedWorkKeys
      ),
      dismissed
    );

    const ranked = scoreAndRankCandidates(candidates, profile);
    const recommendations = ranked
      .slice(0, limit)
      .map(({ candidate, score, reasons }) =>
        toDiscoverBook(candidate, score, reasons)
      );

    const response = {
      recommendations,
      tasteSummary: {
        topGenres: profile.topGenres,
        topAuthors: profile.topAuthors,
        bookCount: profile.bookCount,
      },
      excludedCount: exclusion.books.length,
      discoveredShelves: extractDiscoveredShelves(exclusion.books),
      source: "openlibrary" as const,
      cacheHit: false,
    };

    await setCachedDiscover(cacheHash, response);

    return NextResponse.json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to discover books.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
