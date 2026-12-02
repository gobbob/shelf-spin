import { NextResponse } from "next/server";
import { fromCacheEntry, getCachedBookMetadata } from "@/lib/bookCache";
import {
  dedupeEditions,
  excludeByWorkKey,
  excludeDismissed,
  excludeOnShelf,
  excludeUnreadySeries,
  isDiscoveryEdition,
  shelfMatchKeys,
} from "@/lib/discoverDedup";
import {
  getCachedDiscover,
  hashDiscoverParams,
  setCachedDiscover,
} from "@/lib/discoverCache";
import { resolveShelfWorkKeys } from "@/lib/discoverWorkResolve";
import { loadReadingEvidence } from "@/lib/discoverTaste";
import {
  fetchOpenLibraryCandidates,
  toDiscoverBook,
} from "@/lib/openLibrary";
import { scoreAndRankCandidates } from "@/lib/discoverScore";
import {
  diversifyByTasteGenres,
  tasteGenresForProfile,
} from "@/lib/discoverDiversify";
import { tagConstellationKeys } from "@/lib/discoverConstellations";
import {
  extractDiscoveredShelves,
  fetchStandardShelfBooks,
  fetchTasteShelfBooks,
} from "@/lib/shelfAggregate";
import { DEFAULT_TASTE_SHELVES } from "@/lib/stargazeSettings";
import {
  buildTasteProfile,
  ensureGenreSignal,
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

async function enrichTasteFromCache(books: Book[]): Promise<Book[]> {
  const cache = await getCachedBookMetadata(books.map((b) => b.id));
  return books.map((book) => {
    const entry = cache.get(book.id);
    if (!entry) return book;
    const { genres, series } = fromCacheEntry(entry);
    return {
      ...book,
      ...(genres.length > 0 ? { genres } : {}),
      ...(series ?? {}),
    };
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
    limit,
  });

  // Keep discovery usable during a cache outage and avoid repeating failures per request.
  let cacheAvailable = true;
  async function tryCachedOperation<T>(operation: () => Promise<T>): Promise<T | undefined> {
    if (!cacheAvailable) return undefined;

    try {
      return await operation();
    } catch {
      cacheAvailable = false;
    }
  }

  if (!fresh) {
    const cached = await tryCachedOperation(() => getCachedDiscover(cacheHash));
    if (cached) {
      return NextResponse.json({ ...cached, cacheHit: true });
    }
  }

  try {
    const [tasteBooksRaw, excludedBooks] = await Promise.all([
      fetchTasteShelfBooks(userId, tasteShelves, fresh),
      fetchStandardShelfBooks(userId, fresh),
    ]);

    const tasteBooks = (await tryCachedOperation(() => enrichTasteFromCache(tasteBooksRaw))) ?? tasteBooksRaw;
    const useManualGenres = constellations.length > 0 && tasteBooks.length < 5;
    const evidence = useManualGenres ? { books: tasteBooks, topics: [] } : await loadReadingEvidence(tasteBooks);
    let profile = buildTasteProfile(evidence.books, constellations);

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
    const searchSubjects = useManualGenres ? constellations : subjects;

    profile = ensureGenreSignal(profile, searchSubjects);

    const year = new Date().getUTCFullYear();
    const rawCandidates = await fetchOpenLibraryCandidates(searchSubjects, authors, evidence.topics, year);

    if (rawCandidates.length === 0) {
      return NextResponse.json(
        { error: "Could not find book suggestions from Open Library." },
        { status: 502 }
      );
    }

    const shelfKeys = shelfMatchKeys([...excludedBooks, ...tasteBooks]);
    const excludedWorkKeys = (await tryCachedOperation(() => resolveShelfWorkKeys(excludedBooks))) ?? new Set<string>();

    const candidates = excludeDismissed(
      excludeByWorkKey(
        excludeOnShelf(dedupeEditions(rawCandidates), shelfKeys),
        excludedWorkKeys
      ),
      dismissed
    );

    const includesChildrensBooks = searchSubjects.includes("juvenile_fiction");
    const available = candidates.filter((candidate) => isDiscoveryEdition(candidate, includesChildrensBooks) &&
      (candidate.firstPublishedYear === undefined || candidate.firstPublishedYear <= year));
    const readBooks = [...excludedBooks, ...tasteBooks].filter(({ shelves }) => shelves?.includes("read"));
    const readyBooks = excludeUnreadySeries(available, readBooks, rawCandidates);
    const ranked = scoreAndRankCandidates(readyBooks, profile, { topics: evidence.topics });
    const tasteGenres = tasteGenresForProfile(profile, constellations);
    const diversified = diversifyByTasteGenres(ranked, tasteGenres, limit, { year });
    const recommendations = tagConstellationKeys(
      diversified.map(({ candidate, score, reasons, constellationKey }) => ({
        ...toDiscoverBook(candidate, score, reasons),
        constellationKey,
      })),
      tasteGenres
    );

    const response = {
      recommendations,
      tasteSummary: {
        topGenres: profile.recentTopGenres.length
          ? profile.recentTopGenres
          : profile.topGenres,
        topAuthors: profile.topAuthors,
        bookCount: profile.bookCount,
      },
      excludedCount: excludedBooks.length,
      discoveredShelves: extractDiscoveredShelves(excludedBooks),
      source: "openlibrary" as const,
      cacheHit: false,
    };

    await tryCachedOperation(() => setCachedDiscover(cacheHash, response));

    return NextResponse.json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to discover books.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
