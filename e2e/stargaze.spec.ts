import { test, expect, type Page } from "@playwright/test";
import {
  mockDiscoverApi,
  mockShelfApis,
  MOCK_DISCOVER_BOOKS,
  seedConnectedUser,
} from "./helpers";

const COVER_FIXTURE = '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="270"><rect width="180" height="270" fill="#57a" /></svg>';
const WIDE_RECOMMENDATIONS = ["fantasy", "science_fiction", "horror", "mystery", "romance"].flatMap((genre, index) => (
  Array.from({ length: 4 }, (_, star) => ({
    ...MOCK_DISCOVER_BOOKS[index === 2 ? 1 : 0],
    id: `book-${genre}-${star}`,
    title: `${genre} book ${star + 1}`,
    subjects: [genre],
    constellationKey: `genre:${genre}`,
    score: 1 - index * 0.1 - star * 0.01,
  }))
));

async function seedStargaze(page: Page) {
  await seedConnectedUser(page);
  await page.addInitScript(() => localStorage.setItem("shelf-spin-mode", "stargaze"));
}

test.describe("Stargaze", () => {
  test("switches to Stargaze and shows the sky map", async ({ page }) => {
    await seedConnectedUser(page);
    await mockShelfApis(page);
    await mockDiscoverApi(page);
    await page.goto("/");

    await page.getByRole("tab", { name: "Stargaze" }).click();
    await expect(page.getByRole("heading", { name: "Stargaze" })).toBeVisible();
    await expect(page.getByText("2 recommendations across 2 constellations")).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Sky map" }).getByRole("button", { name: "Skyward by Brandon Sanderson" })
    ).toBeVisible();
  });

  test("selecting a book updates the featured card", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.goto("/");

    const star = page.getByRole("button", { name: "Skyward by Brandon Sanderson" });
    await star.focus();
    await star.press("Enter");
    await expect(page.getByRole("heading", { name: "Skyward" })).toBeVisible();
  });

  test("featured book shows existing reasons and related genres", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page, {
      recommendations: [{ ...MOCK_DISCOVER_BOOKS[0], subjects: ["fantasy", "science_fiction"] }],
    });
    await page.goto("/");

    await expect(
      page.getByText(MOCK_DISCOVER_BOOKS[0].reasons[0])
    ).toBeVisible();
    await expect(page.getByText(/Also in science fiction/i)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Search on Goodreads/ })
    ).toBeVisible();
  });

  test("preloads covers and focuses the artwork on hover or keyboard focus", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.route("https://covers.openlibrary.org/**", (route) => route.fulfill({
      contentType: "image/svg+xml",
      body: COVER_FIXTURE,
    }));
    const secondCoverRequest = page.waitForRequest(MOCK_DISCOVER_BOOKS[1].coverUrl);
    await page.goto("/");
    await secondCoverRequest;

    const sky = page.getByRole("region", { name: "Sky map" });
    const details = page.getByRole("complementary", { name: "Selected recommendation" });
    const artwork = details.locator("img");
    await expect(details.getByRole("button", { name: /cover/i })).toHaveCount(0);
    await expect(artwork).toHaveCount(1);
    await expect(artwork).toHaveCSS("filter", /blur\(28px\)/);
    const skyBounds = await sky.boundingBox();
    const detailBounds = await details.boundingBox();
    const artworkBounds = await artwork.boundingBox();

    await details.getByRole("heading", { name: "Starsight" }).hover();
    await expect(artwork).toHaveCSS("filter", /blur\(0px\)/);
    await expect(details.getByText(MOCK_DISCOVER_BOOKS[0].blurb!)).toBeVisible();
    expect(await sky.boundingBox()).toEqual(skyBounds);
    expect(await details.boundingBox()).toEqual(detailBounds);
    expect(await artwork.boundingBox()).toEqual(artworkBounds);

    await page.getByRole("heading", { name: "Stargaze" }).hover();
    await expect(artwork).toHaveCSS("filter", /blur\(28px\)/);
    await sky.getByRole("button").last().focus();
    await page.keyboard.press("Tab");
    await expect(details.getByRole("link", { name: "Search on Goodreads" })).toBeFocused();
    await expect(artwork).toHaveCSS("filter", /blur\(0px\)/);
  });

  test("the cover sharpens on hover and softens over a slower fade", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.route("https://covers.openlibrary.org/**", (route) => route.fulfill({
      contentType: "image/svg+xml",
      body: COVER_FIXTURE,
    }));
    await page.goto("/");

    const details = page.getByRole("complementary", { name: "Selected recommendation" });
    const image = details.locator("img");
    await expect(image).toHaveCSS("opacity", "1");
    await details.getByRole("heading", { name: "Starsight" }).hover();
    await expect(image).toHaveCSS("transition-duration", "0.48s, 0.28s");
    await expect(image).toHaveCSS("filter", "blur(0px) saturate(1.15) contrast(0.88) brightness(0.81)");

    await page.getByRole("heading", { name: "Stargaze" }).hover();
    await expect(image).toHaveCSS("transition-duration", "0.48s, 0.9s");
    await expect(image).toHaveCSS("filter", /blur\(28px\)/);
  });

  test("the cover spans the book details and eases through pointer reversals", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.route("https://covers.openlibrary.org/**", (route) => route.fulfill({
      contentType: "image/svg+xml",
      body: COVER_FIXTURE,
    }));
    await page.goto("/");

    const blurb = page.getByText(MOCK_DISCOVER_BOOKS[0].blurb!);
    const details = page.getByRole("complementary", { name: "Selected recommendation" });
    const image = details.locator("img");
    const artwork = image.locator("..");
    const title = details.getByRole("heading", { name: "Starsight" });
    const star = page.getByRole("button", { name: "Starsight by Brandon Sanderson" });
    await expect(image).toHaveCSS("opacity", "1");
    await expect(image).toHaveCSS("object-fit", "cover");
    const coverBounds = (await image.boundingBox())!;
    const bookBounds = (await details.locator("article").boundingBox())!;
    const textBounds = (await blurb.boundingBox())!;
    expect(coverBounds.y).toBeLessThan((await title.boundingBox())!.y);
    expect(coverBounds.y + coverBounds.height).toBeGreaterThan((await details.getByRole("button", { name: "Not interested" }).boundingBox())!.y);
    const starBounds = await star.boundingBox();
    const horizontalOffset = () => artwork.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).m41);

    await page.mouse.move(bookBounds.x + bookBounds.width * 0.15, textBounds.y + textBounds.height * 0.25);
    await expect.poll(horizontalOffset).toBeLessThan(-4);
    await page.mouse.move(bookBounds.x + bookBounds.width * 0.85, textBounds.y + textBounds.height * 0.75);
    await expect.poll(horizontalOffset).toBeCloseTo(4.2, 1);
    await expect(image).toHaveCSS("filter", /blur\(0px\)/);

    const samples = await artwork.evaluate(async (layer) => {
      const article = layer.closest("article")!;
      const bounds = article.getBoundingClientRect();
      const positions = [new DOMMatrix(getComputedStyle(layer).transform).m41];
      article.dispatchEvent(new PointerEvent("pointermove", {
        bubbles: true, pointerType: "mouse", clientX: bounds.left + bounds.width * 0.15, clientY: bounds.top + 8,
      }));

      for (let frame = 0; frame < 8; frame++) {
        await new Promise(requestAnimationFrame);
        positions.push(new DOMMatrix(getComputedStyle(layer).transform).m41);
      }
      return positions;
    });
    expect(samples[1]).toBeGreaterThan(0);
    expect(samples.at(-1)).toBeLessThan(samples[0] - 0.5);
    expect(Math.max(...samples.slice(1).map((value, index) => Math.abs(value - samples[index])))).toBeLessThan(3.5);
    expect(await blurb.boundingBox()).toEqual(textBounds);
    expect(await star.boundingBox()).toEqual(starBounds);

    await page.getByRole("heading", { name: "Stargaze" }).hover();
    await expect.poll(horizontalOffset).toBeCloseTo(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await blurb.hover({ position: { x: 12, y: 8 } });
    await expect(artwork).toHaveCSS("transform", "none");
    await expect(image).toHaveCSS("filter", /blur\(0px\)/);
  });

  test.describe("touch", () => {
    test.use({ hasTouch: true, viewport: { width: 320, height: 720 } });

    test("tapping reveals the artwork without moving the description", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await seedStargaze(page);
      await mockDiscoverApi(page);
      await page.route("https://covers.openlibrary.org/**", (route) => route.fulfill({
        contentType: "image/svg+xml",
        body: COVER_FIXTURE,
      }));
      await page.goto("/");

      const details = page.getByRole("complementary", { name: "Selected recommendation" });
      const title = details.getByRole("heading", { name: "Starsight" });
      const artwork = details.locator("img");
      await title.scrollIntoViewIfNeeded();
      const scrollPosition = await page.evaluate(() => scrollY);
      const detailBounds = await details.boundingBox();

      await title.tap();
      await expect(artwork).toHaveCSS("filter", /blur\(0px\)/);
      expect(await details.boundingBox()).toEqual(detailBounds);
      expect(await page.evaluate(() => scrollY)).toEqual(scrollPosition);
      await title.tap();
      await expect(artwork).toHaveCSS("filter", /blur\(28px\)/);
    });
  });

  test("the selected book falls back to a work blurb and clears it on selection", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page, {
      recommendations: [{ ...MOCK_DISCOVER_BOOKS[0], blurb: undefined }, MOCK_DISCOVER_BOOKS[1]],
    });
    await page.route("**/api/discover/blurb?work=OL1W", (route) => route.fulfill({
      json: { blurb: "A visitor arrives from a distant world." },
    }));
    await page.goto("/");

    await expect(page.getByText("A visitor arrives from a distant world.")).toBeVisible();
    await page.getByRole("button", { name: "Skyward by Brandon Sanderson" }).press("Enter");
    await expect(page.getByText("A visitor arrives from a distant world.")).toHaveCount(0);
    await expect(page.getByText(MOCK_DISCOVER_BOOKS[1].blurb!)).toBeVisible();
  });

  test("deep space fills the viewport and the strongest matches shine brighter", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.goto("/");

    const sky = page.getByRole("region", { name: "Sky map" });
    const strong = sky.getByRole("button", { name: "Starsight by Brandon Sanderson" }).locator("span").first();
    const weaker = sky.getByRole("button", { name: "Skyward by Brandon Sanderson" }).locator("span").first();
    expect((await strong.boundingBox())!.width).toBeGreaterThan((await weaker.boundingBox())!.width);
    const near = page.locator('[data-layer="near"]');
    const distant = page.locator('[data-layer="distant"]');
    expect(await near.evaluate((layer) => layer.parentElement?.getBoundingClientRect().height)).toBe(900);
    expect(await distant.locator("span").count()).toBeGreaterThan(200);
    const foreground = await near.locator("span").evaluateAll((stars) => Math.max(...stars.map((star) => star.getBoundingClientRect().width)));
    expect(foreground).toBeLessThan((await weaker.boundingBox())!.width);

    const translation = (layer: Element) => {
      const matrix = new DOMMatrix(getComputedStyle(layer).transform);
      return { x: matrix.m41, z: matrix.m43 };
    };
    await page.mouse.move(1250, 300);
    await expect.poll(async () => (await near.evaluate(translation)).x).toBeGreaterThan(15);
    expect((await near.evaluate(translation)).z).toBeGreaterThan(0);
    expect((await distant.evaluate(translation)).x).toBeLessThan(0);
    expect((await distant.evaluate(translation)).z).toBeLessThan(0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(near).toHaveCSS("transform", "none");
  });

  test("only a few background stars twinkle and the twinkle pauses when motion is reduced or hidden", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.goto("/");

    const twinkles = page.locator('[data-layer] [data-twinkle]');
    const twinkle = twinkles.first();
    const bookStar = page.getByRole("button", { name: "Starsight by Brandon Sanderson" }).locator("span").first();
    await expect(twinkle).toHaveCSS("animation-iteration-count", "infinite");
    expect(await twinkles.count()).toBeLessThan(14);
    await expect(bookStar).toHaveCSS("animation-name", "none");
    const before = await twinkle.boundingBox();
    const [low, high] = await twinkle.evaluate(async (node) => {
      const [animation] = node.getAnimations();
      animation.pause();
      await animation.ready;
      const { duration, delay = 0 } = animation.effect!.getTiming();
      const opacityAt = (progress: number) => {
        animation.currentTime = Number(duration) * (1 + progress) + delay;
        return Number(getComputedStyle(node).opacity);
      };

      const levels = [opacityAt(0.32), opacityAt(0.67)];
      animation.play();
      return levels;
    });
    expect(high - low).toBeGreaterThan(0.12);
    expect(await twinkle.boundingBox()).toEqual(before);

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(twinkle).toHaveCSS("animation-play-state", "paused");
    await page.evaluate(() => {
      Reflect.deleteProperty(document, "hidden");
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(twinkle).toHaveCSS("animation-play-state", "running");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(twinkle).toHaveCSS("animation-name", "none");
  });

  test("the wide sky staggers constellations and fits the blurb into open space on either side", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedStargaze(page);
    await mockDiscoverApi(page, { recommendations: WIDE_RECOMMENDATIONS });
    await page.goto("/");

    const sky = page.getByRole("region", { name: "Sky map" });
    const regions = sky.locator("section");
    const details = page.getByRole("complementary", { name: "Selected recommendation" });
    await expect(regions).toHaveCount(5);
    const measureGroups = () => regions.evaluateAll((groups) => groups.map((group) => {
      const points = Array.from(group.querySelectorAll("button"), (button) => button.getBoundingClientRect());
      return {
        labelTop: group.querySelector("h2")!.getBoundingClientRect().top,
        left: Math.min(...points.map(({ left }) => left)),
        right: Math.max(...points.map(({ right }) => right)),
        top: Math.min(...points.map(({ top }) => top)),
        bottom: Math.max(...points.map(({ bottom }) => bottom)),
      };
    }));
    const bounds = await measureGroups();

    expect(bounds[2].right - bounds[0].left).toBeGreaterThan(1640);
    expect(bounds[0].labelTop - bounds[1].labelTop).toBeGreaterThan(24);
    expect(bounds[2].labelTop - bounds[1].labelTop).toBeGreaterThan(42);
    expect(bounds[4].labelTop - bounds[3].labelTop).toBeGreaterThan(30);
    for (const [index, a] of bounds.entries()) {
      for (const b of bounds.slice(index + 1)) {
        const separation = Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
        expect(separation).toBeGreaterThan(32);
      }
    }

    const leftDetail = (await details.boundingBox())!;
    expect(leftDetail.y).toBeGreaterThan(bounds[0].bottom);
    expect(bounds[3].left - (leftDetail.x + leftDetail.width)).toBeGreaterThan(24);
    const rightmost = sky.getByRole("button", { name: "horror book 1 by Brandon Sanderson" });
    await rightmost.click();
    await expect(details.getByRole("heading", { name: "horror book 1" })).toBeVisible();
    const rightDetail = (await details.boundingBox())!;
    expect(rightDetail.y).toEqual(leftDetail.y);
    expect(rightDetail.y).toBeGreaterThan(bounds[2].bottom);
    expect(rightDetail.x - bounds[4].right).toBeGreaterThan(24);
    expect(await measureGroups()).toEqual(bounds);
    await expect(page.locator('aside[aria-label="Selected recommendation"]')).toHaveCount(1);
  });

  test("a side change fades both blurbs and preserves the cover blend without moving the stars", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await seedStargaze(page);
    await mockDiscoverApi(page, { recommendations: WIDE_RECOMMENDATIONS });
    const firstUrl = MOCK_DISCOVER_BOOKS[0].coverUrl;
    const nextUrl = MOCK_DISCOVER_BOOKS[1].coverUrl;
    const releaseCover = Promise.withResolvers<void>();
    await page.route(firstUrl, (route) => route.fulfill({ contentType: "image/svg+xml", body: COVER_FIXTURE }));
    await page.route(nextUrl, async (route) => {
      await releaseCover.promise;
      await route.fulfill({ contentType: "image/svg+xml", body: COVER_FIXTURE.replace("#57a", "#b53") });
    });

    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const details = page.getByRole("complementary", { name: "Selected recommendation" });
      const first = details.locator(`img[src="${firstUrl}"]`);
      const next = details.locator(`img[src="${nextUrl}"]`);
      const star = page.getByRole("button", { name: "horror book 1 by Brandon Sanderson" });
      const sky = page.getByRole("region", { name: "Sky map" });
      await expect(first).toHaveCSS("opacity", "1");
      const starBounds = await star.boundingBox();
      const skyBounds = await sky.boundingBox();
      const fade = page.waitForFunction(() => {
        const atlas = document.querySelector('[data-detail-side="right"]');
        const live = atlas?.querySelector(":scope > aside");
        const outgoing = atlas?.querySelector("[inert] > aside");
        if (!live || !outgoing) return false;

        const bothFading = [live, outgoing].every((panel) => {
          const opacity = Number(getComputedStyle(panel).opacity);
          return opacity > 0 && opacity < 1;
        });
        return bothFading && outgoing.getBoundingClientRect().right < live.getBoundingClientRect().left;
      });
      await star.press("Enter");
      await fade;
      await expect(details.getByRole("heading", { name: "horror book 1" })).toBeVisible();
      await expect(details).toHaveCount(1);
      await expect(first).toHaveCSS("opacity", "1");
      await expect(next).toHaveCSS("opacity", "0");

      releaseCover.resolve();
      await page.waitForFunction(({ firstUrl, nextUrl }) => {
        const panel = document.querySelector('[data-detail-side="right"] > aside');
        return [firstUrl, nextUrl].every((url) => {
          const image = panel?.querySelector(`img[src="${url}"]`);
          if (!image) return false;
          const opacity = Number(getComputedStyle(image).opacity);
          return opacity > 0 && opacity < 1;
        });
      }, { firstUrl, nextUrl });
      await expect(next).toHaveCSS("opacity", "1");
      await expect(page.locator('[inert] > aside')).toHaveCount(0);
      expect(await star.boundingBox()).toEqual(starBounds);
      expect(await sky.boundingBox()).toEqual(skyBounds);
    } finally {
      releaseCover.resolve();
    }
  });

  test("selecting a star blends a delayed cover in without shifting the sky", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedStargaze(page);
    await mockDiscoverApi(page);
    const firstUrl = MOCK_DISCOVER_BOOKS[0].coverUrl;
    const nextUrl = MOCK_DISCOVER_BOOKS[1].coverUrl;
    const nextCover = Promise.withResolvers<void>();
    await page.route(firstUrl, (route) => route.fulfill({ contentType: "image/svg+xml", body: COVER_FIXTURE }));
    await page.route(nextUrl, async (route) => {
      await nextCover.promise;
      await route.fulfill({ contentType: "image/svg+xml", body: COVER_FIXTURE.replace("#57a", "#b53") });
    });

    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const sky = page.getByRole("region", { name: "Sky map" });
      const star = sky.getByRole("button", { name: "Skyward by Brandon Sanderson" });
      const details = page.getByRole("complementary", { name: "Selected recommendation" });
      const first = details.locator(`img[src="${firstUrl}"]`);
      const next = details.locator(`img[src="${nextUrl}"]`);
      await expect(first).toHaveCSS("opacity", "1");
      await star.focus();
      const skyBounds = await sky.boundingBox();
      const starBounds = await star.boundingBox();
      const scrollPosition = await page.evaluate(() => scrollY);

      await star.press("Enter");
      await expect(details.getByRole("heading", { name: "Skyward" })).toBeVisible();
      await expect(first).toHaveCSS("opacity", "1");
      await expect(next).toHaveCSS("opacity", "0");

      nextCover.resolve();
      await page.waitForFunction(({ firstUrl, nextUrl }) => {
        const images = [firstUrl, nextUrl].map((url) => document.querySelector(`img[src="${url}"]`));
        return images.every((image) => {
          if (!image) return false;
          const opacity = Number(getComputedStyle(image).opacity);
          return opacity > 0 && opacity < 1;
        });
      }, { firstUrl, nextUrl });
      await expect(next).toHaveCSS("opacity", "1");
      await expect(first).toHaveCount(0);
      expect(await sky.boundingBox()).toEqual(skyBounds);
      expect(await star.boundingBox()).toEqual(starBounds);
      expect(await page.evaluate(() => scrollY)).toEqual(scrollPosition);
    } finally {
      nextCover.resolve();
    }
  });

  test("keeps the description usable when a cover is unavailable", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.route(MOCK_DISCOVER_BOOKS[0].coverUrl, (route) => route.abort());
    await page.route(MOCK_DISCOVER_BOOKS[1].coverUrl, (route) => route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" />',
    }));
    await page.goto("/");

    const details = page.getByRole("complementary", { name: "Selected recommendation" });
    await expect(details.getByRole("heading", { name: "Starsight" })).toBeVisible();
    await expect(details.getByRole("button", { name: "Show cover" })).toBeHidden();

    const coverResponse = page.waitForResponse(MOCK_DISCOVER_BOOKS[1].coverUrl);
    await page.getByRole("button", { name: "Skyward by Brandon Sanderson" }).click();
    await coverResponse;
    await expect(details.getByRole("heading", { name: "Skyward" })).toBeVisible();
    await expect(details.locator("img")).toHaveCount(0);
    await expect(details.getByRole("button", { name: "Show cover" })).toBeHidden();
    await expect(details.getByRole("link", { name: "Search on Goodreads" })).toBeVisible();
  });

  test("list ranks by score and shares the selected book with the map and wish", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page, { recommendations: [...MOCK_DISCOVER_BOOKS].reverse() });
    await page.goto("/");

    await page.getByRole("button", { name: "Book list" }).click();
    const list = page.getByRole("region", { name: "Ranked book list" });
    await expect(list.getByRole("listitem").first()).toContainText("Starsight");
    await list.getByRole("button", { name: /Skyward/ }).click();
    await expect(page.getByRole("heading", { name: "Skyward" })).toBeVisible();

    await page.getByRole("button", { name: "Sky map" }).click();
    await expect(page.getByRole("button", { name: "Skyward by Brandon Sanderson" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Wish on a star" }).click();
    await expect(page.getByRole("button", { name: "Starsight by Brandon Sanderson" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: "Starsight" })).toBeVisible();
  });

  test("cold start shows genre picker when taste is thin", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page, { bookCount: 2 });
    await page.goto("/");

    await expect(
      page.getByText(/Few books on your taste shelves/)
    ).toBeVisible();
    await page.getByRole("button", { name: "Pick genres" }).click();
    await expect(
      page.getByRole("button", { name: "Fantasy", exact: true })
    ).toBeVisible();
  });

  test("a profile with no taste signal can recover by picking a genre", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.route("**/api/discover?**", async (route) => {
      const params = new URL(route.request().url()).searchParams;
      if (params.get("constellations")) return route.fallback();

      await route.fulfill({ status: 422, json: { error: "Not enough reading history." } });
    });
    await page.goto("/");

    await page.getByRole("button", { name: "Pick genres" }).click();
    await page.getByRole("button", { name: "Fantasy", exact: true }).click();
    await page.getByRole("button", { name: "Find recommendations" }).click();
    await expect(page.getByRole("region", { name: "Sky map" })).toBeVisible();
  });

  test("dismissing a book keeps the remaining stars in place and persists", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.goto("/");

    const remainingStar = page.getByRole("button", { name: "Skyward by Brandon Sanderson" });
    const dismissedStar = page.getByRole("button", { name: "Starsight by Brandon Sanderson" });
    const dismiss = page.getByRole("button", { name: "Not interested" });
    await expect(remainingStar).toBeVisible();
    await dismiss.scrollIntoViewIfNeeded();
    const priorPosition = await remainingStar.boundingBox();

    await dismiss.click();
    await expect(dismissedStar).toHaveCount(0);
    await expect(remainingStar).toBeFocused();
    expect(await remainingStar.boundingBox()).toEqual(priorPosition);

    await page.reload();
    await expect(remainingStar).toBeVisible();
    await expect(dismissedStar).toHaveCount(0);
  });

  test("selecting a longer book description leaves the sky geometry unchanged", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedStargaze(page);
    await mockDiscoverApi(page, {
      recommendations: [MOCK_DISCOVER_BOOKS[0], {
        ...MOCK_DISCOVER_BOOKS[1],
        reasons: ["Story and theme. ".repeat(85)],
      }],
    });
    await page.goto("/");

    const sky = page.getByRole("region", { name: "Sky map" });
    const star = sky.getByRole("button", { name: "Skyward by Brandon Sanderson" });
    await expect(star).toBeVisible();
    const skyBounds = await sky.boundingBox();
    const starBounds = await star.boundingBox();

    await star.click();
    await expect(page.getByRole("heading", { name: "Skyward" })).toBeVisible();
    expect(await sky.boundingBox()).toEqual(skyBounds);
    expect(await star.boundingBox()).toEqual(starBounds);
  });

  test("a shorter description keeps the mobile sky still at the bottom of the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedStargaze(page);
    await mockDiscoverApi(page, {
      recommendations: [{
        ...MOCK_DISCOVER_BOOKS[0],
        reasons: ["A match for the places, characters, and adventures you read about in your favourite recent books.".repeat(2)],
      }, MOCK_DISCOVER_BOOKS[1]],
    });
    await page.goto("/");

    const sky = page.getByRole("region", { name: "Sky map" });
    const star = sky.getByRole("button", { name: "Skyward by Brandon Sanderson" });
    await expect(star).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const scrollPosition = await page.evaluate(() => scrollY);
    const skyBounds = await sky.boundingBox();
    expect(scrollPosition).toBeGreaterThan(0);

    await star.evaluate((button: HTMLButtonElement) => button.focus({ preventScroll: true }));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Skyward" })).toBeVisible();
    expect(await sky.boundingBox()).toEqual(skyBounds);
    expect(await page.evaluate(() => scrollY)).toEqual(scrollPosition);
  });

  test("dense constellations keep separate tap targets at phone widths", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedStargaze(page);
    await mockDiscoverApi(page, {
      recommendations: Array.from({ length: 15 }, (_, index) => {
        const seed = MOCK_DISCOVER_BOOKS[index < 9 ? 0 : 1];
        return { ...seed, id: `test-book-${index}`, title: `${seed.title} ${index + 1}` };
      }),
    });
    await page.goto("/");

    const stars = page.getByRole("region", { name: "Sky map" }).getByRole("button");
    await expect(stars).toHaveCount(15);
    const overlapping = await stars.evaluateAll((buttons) => {
      const bounds = buttons.map((button) => button.getBoundingClientRect());
      return bounds.some((a, index) => bounds.slice(index + 1).some((b) => (
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      )));
    });
    expect(overlapping).toBe(false);
    await stars.last().click();
    await expect(page.getByRole("heading", { name: "Skyward 15" })).toBeVisible();
  });

  test("mode persists across reload", async ({ page }) => {
    await seedConnectedUser(page);
    await mockDiscoverApi(page);
    await page.goto("/");
    await page.getByRole("tab", { name: "Stargaze" }).click();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Stargaze" })).toBeVisible();
  });

  test("settings can refresh the sky and return keyboard focus", async ({ page }) => {
    await seedStargaze(page);
    await mockDiscoverApi(page);
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Sky map" })).toBeVisible();

    const settings = page.getByRole("button", { name: "Settings" });
    await settings.click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();
    const refreshRequest = page.waitForRequest((request) => (
      new URL(request.url()).searchParams.get("fresh") === "true"
    ));
    await dialog.getByRole("button", { name: "Refresh recommendations" }).click();
    await refreshRequest;
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(settings).toBeFocused();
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
