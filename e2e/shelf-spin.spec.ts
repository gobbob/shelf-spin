import { expect, test } from "@playwright/test";
import {
  MOCK_BOOKS,
  MOCK_SERIES_GAP,
  mockShelfApis,
  seedConnectedUser,
  DEFAULT_TEST_SETTINGS,
} from "./helpers";

test.describe("Shelf Spin", () => {
  test("shows connect form for new visitors", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Connect your shelf" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Load shelf" })).toBeVisible();
  });

  test("shows spin prompt card with question-mark placeholder", async ({
    page,
  }) => {
    await seedConnectedUser(page, {
      ...DEFAULT_TEST_SETTINGS,
      skipSequels: false,
      filterGenres: false,
    });
    await mockShelfApis(page);
    await page.goto("/");

    await expect(page.getByRole("button", { name: "Spin the Shelf" })).toBeVisible();
    await expect(page.getByText("Press the button to spin!")).toBeVisible();
    await expect(page.getByText("?", { exact: true })).toBeVisible();
    await expect(page.getByText(/3 books on Want to Read/)).toBeVisible();
    await expect(page.getByText(/eligible/)).toHaveCount(0);
  });

  test("shows series gap warning when cross-shelf analysis finds a hole", async ({
    page,
  }) => {
    await seedConnectedUser(page);
    await mockShelfApis(page, { gaps: [MOCK_SERIES_GAP] });
    await page.goto("/");

    await expect(page.getByText("Possible series gaps")).toBeVisible();
    await expect(
      page.getByText(/read #3, spin shelf has #5 \(#4 not on your shelves\)/)
    ).toBeVisible();
    await expect(page.getByText("Checks books on your selected Goodreads shelves.")).toBeVisible();
  });

  test("lists gap details in settings when skip sequels is enabled", async ({
    page,
  }) => {
    await seedConnectedUser(page);
    await mockShelfApis(page, { gaps: [MOCK_SERIES_GAP] });
    await page.goto("/");

    await page.getByRole("button", { name: "Settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Shelves that count as read")).toBeVisible();
    await expect(
      dialog.getByText(/#4 not on your shelves/)
    ).toBeVisible();
  });

  test("uses eligible count copy when filters are active", async ({ page }) => {
    await seedConnectedUser(page, {
      ...DEFAULT_TEST_SETTINGS,
      skipSequels: true,
    });
    await mockShelfApis(page);
    await page.goto("/");

    await expect(page.getByText(/books eligible on Want to Read/)).toBeVisible();
  });

  test("renders the cover and sequel badge on a picked book", async ({ page }) => {
    await seedConnectedUser(page);
    await mockShelfApis(page, { books: [MOCK_BOOKS[1]] });
    await page.route(MOCK_BOOKS[1].coverUrl, (route) => route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="180"><rect width="120" height="180" fill="#567" /></svg>',
    }));
    await page.goto("/");

    await page.getByRole("button", { name: "Spin the Shelf" }).click();
    await expect(page.getByText("Spinning…")).toBeVisible();
    await expect(page.getByText("Wind and Truth")).toBeVisible({ timeout: 10_000 });
    const cover = page.getByRole("img", { name: "Cover of Wind and Truth" });
    await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalHeight)).toBe(180);
    await expect(page.getByText("#5")).toBeVisible();
    await expect(page.getByRole("link", { name: /View on Goodreads/ })).toBeVisible();
  });
});
