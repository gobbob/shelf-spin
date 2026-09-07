import { test, expect } from "@playwright/test";
import {
  mockDiscoverApi,
  mockShelfApis,
  MOCK_DISCOVER_BOOKS,
  seedConnectedUser,
} from "./helpers";

test.describe("Stargaze", () => {
  test("switches to night theme and shows constellation", async ({ page }) => {
    await seedConnectedUser(page);
    await mockShelfApis(page);
    await mockDiscoverApi(page);
    await page.goto("/");

    await page.getByRole("tab", { name: "Stargaze" }).click();
    await expect(page.getByRole("heading", { name: "Stargaze" })).toBeVisible();
    await expect(page.getByText("Starsight")).toBeVisible();
    await expect(page.getByText("2 recommendations")).toBeVisible();
  });

  test("wish on a star reveals recommendation with reasons", async ({
    page,
  }) => {
    await seedConnectedUser(page);
    await mockDiscoverApi(page);
    await page.addInitScript(() => {
      localStorage.setItem("shelf-spin-mode", "stargaze");
    });
    await page.goto("/");

    await page.getByRole("button", { name: "Surprise me" }).click();
    await expect(page.getByText("Picking…")).toBeVisible();
    await expect(
      page.getByText("Matches Fantasy — 40% of your reads")
    ).toBeVisible({ timeout: 5000 });
    await expect(
      page.getByRole("link", { name: /Search on Goodreads/ })
    ).toBeVisible();
  });

  test("constellation card selection updates featured book", async ({
    page,
  }) => {
    await seedConnectedUser(page);
    await mockDiscoverApi(page);
    await page.addInitScript(() => {
      localStorage.setItem("shelf-spin-mode", "stargaze");
    });
    await page.goto("/");

    await page.getByRole("button", { name: "Skyward Brandon Sanderson" }).click();
    await expect(page.getByRole("heading", { name: "Skyward" })).toBeVisible();
  });

  test("cold start shows constellation picker when taste is thin", async ({
    page,
  }) => {
    await seedConnectedUser(page);
    await mockDiscoverApi(page, { bookCount: 2 });
    await page.addInitScript(() => {
      localStorage.setItem("shelf-spin-mode", "stargaze");
    });
    await page.goto("/");

    await expect(
      page.getByText(/Few books on your taste shelves/)
    ).toBeVisible();
    await page.getByRole("button", { name: "Pick genres" }).click();
    await expect(
      page.getByRole("button", { name: "Fantasy", exact: true })
    ).toBeVisible();
  });

  test("fade star dismisses and persists", async ({ page }) => {
    await seedConnectedUser(page);
    await mockDiscoverApi(page);
    await page.addInitScript(() => {
      localStorage.setItem("shelf-spin-mode", "stargaze");
    });
    await page.goto("/");

    await page.getByRole("button", { name: /Hide/ }).first().click();
    await expect(page.getByText("Starsight")).toHaveCount(0);

    const dismissed = await page.evaluate(() => {
      const raw = localStorage.getItem("shelf-spin-stargaze-settings");
      return raw ? JSON.parse(raw).dismissedBookIds : [];
    });
    expect(dismissed).toContain("openlibrary:OL1W");
  });

  test("mode persists across reload", async ({ page }) => {
    await seedConnectedUser(page);
    await mockDiscoverApi(page);
    await page.goto("/");
    await page.getByRole("tab", { name: "Stargaze" }).click();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Stargaze" })).toBeVisible();
  });

  test("shelf spin mode unchanged after round trip", async ({ page }) => {
    await seedConnectedUser(page);
    await mockShelfApis(page);
    await mockDiscoverApi(page);
    await page.goto("/");

    await page.getByRole("tab", { name: "Stargaze" }).click();
    await page.getByRole("tab", { name: "Shelf Spin" }).click();
    await expect(page.getByRole("heading", { name: "Shelf Spin" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Spin the Shelf" })
    ).toBeVisible();
  });
});
