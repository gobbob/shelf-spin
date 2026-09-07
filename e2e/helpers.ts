import type { Page } from "@playwright/test";

export const TEST_USER_ID = "playwright-user";

export const DEFAULT_TEST_SETTINGS = {
  shelf: "to-read",
  skipSequels: true,
  filterGenres: false,
  selectedGenres: [] as string[],
  consumedShelves: ["read", "currently-reading"],
  useAllShelfFeed: true,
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

export async function mockShelfApis(
  page: Page,
  options: {
    books?: typeof MOCK_BOOKS;
    gaps?: Array<typeof MOCK_SERIES_GAP>;
    gapsSource?: "all-feed" | "multi-shelf";
    profileName?: string;
  } = {}
) {
  const books = options.books ?? MOCK_BOOKS;
  const gaps = options.gaps ?? [];
  const gapsSource = options.gapsSource ?? "all-feed";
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
        source: gapsSource,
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
