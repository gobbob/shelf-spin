import type { Page } from "@playwright/test";
import type { DiscoverBook } from "../src/lib/types";

export const TEST_USER_ID = "playwright-user";

export const DEFAULT_TEST_SETTINGS = {
  shelf: "to-read",
  skipSequels: true,
  filterGenres: false,
  selectedGenres: [] as string[],
  consumedShelves: ["read", "currently-reading"],
};

export const MOCK_BOOKS = [
  {
    id: "storm-3",
    title: "Oathbringer",
    author: "Brandon Sanderson",
    seriesName: "The Stormlight Archive",
    seriesPosition: 3,
    coverUrl: "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/1.jpg",
    goodreadsUrl: "https://www.goodreads.com/book/show/storm-3",
  },
  {
    id: "storm-5",
    title: "Wind and Truth",
    author: "Brandon Sanderson",
    seriesName: "The Stormlight Archive",
    seriesPosition: 5,
    coverUrl: "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/2.jpg",
    goodreadsUrl: "https://www.goodreads.com/book/show/storm-5",
  },
  {
    id: "standalone",
    title: "Standalone Novel",
    author: "Other Author",
    coverUrl: "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/3.jpg",
    goodreadsUrl: "https://www.goodreads.com/book/show/standalone",
  },
];

export const MOCK_SERIES_GAP = {
  seriesName: "The Stormlight Archive",
  lastConsumedPosition: 3,
  nextSpinPosition: 5,
  missingPositions: [4],
  spinBookTitle: "Wind and Truth",
};

export async function seedConnectedUser(
  page: Page,
  settings = DEFAULT_TEST_SETTINGS
) {
  await page.addInitScript(
    ({ userId, appSettings }) => {
      localStorage.setItem("shelf-spin-user-id", userId);
      localStorage.setItem("shelf-spin-settings", JSON.stringify(appSettings));
    },
    { userId: TEST_USER_ID, appSettings: settings }
  );
}

export const MOCK_DISCOVER_BOOKS: Array<DiscoverBook & { coverUrl: string }> = [
  {
    id: "openlibrary:OL1W",
    source: "openlibrary" as const,
    title: "Starsight",
    author: "Brandon Sanderson",
    coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
    subjects: ["fantasy"],
    blurb: "A young pilot undertakes a risky mission among the stars.",
    score: 0.95,
    reasons: ["Matches Fantasy — 40% of your reads"],
    goodreadsSearchUrl:
      "https://www.goodreads.com/search?q=Starsight+Brandon+Sanderson",
    constellationKey: "genre:fantasy",
  },
  {
    id: "openlibrary:OL2W",
    source: "openlibrary" as const,
    title: "Skyward",
    author: "Brandon Sanderson",
    coverUrl: "https://covers.openlibrary.org/b/id/2-M.jpg",
    subjects: ["science_fiction"],
    blurb: "A young recruit sets her sights on the sky above a besieged world.",
    score: 0.8,
    reasons: ["Suggested from your reading history"],
    goodreadsSearchUrl:
      "https://www.goodreads.com/search?q=Skyward+Brandon+Sanderson",
    constellationKey: "genre:science_fiction",
  },
];

export async function mockDiscoverApi(
  page: Page,
  options: {
    recommendations?: typeof MOCK_DISCOVER_BOOKS;
    bookCount?: number;
  } = {}
) {
  const recommendations = options.recommendations ?? MOCK_DISCOVER_BOOKS;
  const bookCount = options.bookCount ?? 12;

  await page.route("**/api/discover?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        recommendations,
        tasteSummary: {
          topGenres: ["Fantasy", "Science Fiction"],
          topAuthors: ["Brandon Sanderson"],
          bookCount,
        },
        excludedCount: 50,
        discoveredShelves: ["read", "currently-reading", "to-read"],
        source: "openlibrary",
        cacheHit: false,
      }),
    });
  });
}

export async function mockShelfApis(
  page: Page,
  options: {
    books?: typeof MOCK_BOOKS;
    gaps?: Array<typeof MOCK_SERIES_GAP>;
    profileName?: string;
  } = {}
) {
  const books = options.books ?? MOCK_BOOKS;
  const gaps = options.gaps ?? [];
  const profileName = options.profileName ?? "Playwright Reader";

  await page.route("**/api/books?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        count: books.length,
        shelf: "to-read",
        books,
      }),
    });
  });

  await page.route("**/api/series-gaps?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        spinShelf: "to-read",
        consumedShelves: ["read", "currently-reading"],
        gaps,
        source: "multi-shelf",
        discoveredShelves: ["read", "to-read"],
        spinSeriesCount: books.length,
        consumedSeriesCount: gaps.length > 0 ? 1 : 0,
      }),
    });
  });

  await page.route("**/api/profile?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ name: profileName }),
    });
  });
}
