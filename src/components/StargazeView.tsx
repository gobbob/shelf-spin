"use client";

import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import ConstellationList from "@/components/ConstellationList";
import ConstellationPicker from "@/components/ConstellationPicker";
import DiscoverCard from "@/components/DiscoverCard";
import ModeSwitcher from "@/components/ModeSwitcher";
import StarfieldLoader from "@/components/StarfieldLoader";
import StargazeSettingsPanel from "@/components/StargazeSettingsPanel";
import StargazeSky, { StargazeBackdrop } from "@/components/StargazeSky";
import { crossfadeDetailSide } from "@/components/stargazeDetailMotion";
import type { AppMode } from "@/lib/mode";
import { pickWeightedDiscoverBook } from "@/lib/pickWeightedBook";
import { preloadCoverImages } from "@/lib/preload";
import { DiscoverRequestError, discoverQueryKey, fetchDiscover } from "@/lib/queries";
import { mergeShelfChoices } from "@/lib/settings";
import { buildStargazeConstellations, stargazeRelatedGenres } from "@/lib/stargazeLayout";
import {
  dismissBook,
  loadStargazeSettings,
  saveStargazeSettings,
  type StargazeSettings,
} from "@/lib/stargazeSettings";
import styles from "./Stargaze.module.css";

type StargazeViewProps = {
  userId: string | null;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
};

function moveSky(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;

  const { clientX, clientY, currentTarget } = event;
  currentTarget.style.setProperty("--look-x", String((clientX / window.innerWidth - 0.5) * 2));
  currentTarget.style.setProperty("--look-y", String((clientY / window.innerHeight - 0.5) * 2));
}

function settleSky(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty("--look-x");
  event.currentTarget.style.removeProperty("--look-y");
}

function sideForConstellation(index: number) {
  return index % 3 === 0 ? "left" : "right";
}

export default function StargazeView({ userId, mode, onModeChange }: StargazeViewProps) {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState(loadStargazeSettings);
  const [view, setView] = useState<"sky" | "list">("sky");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [wish, setWish] = useState<{ bookId: string; number: number }>();
  const [draftGenres, setDraftGenres] = useState<string[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const atlasRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const outgoingDetailRef = useRef<HTMLDivElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);

  const params = userId ? { userId, ...settings } : null;
  const discoverQuery = useQuery({
    queryKey: params ? discoverQueryKey(params) : ["discover", "idle"],
    queryFn: params ? () => fetchDiscover(params) : skipToken,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });

  const result = discoverQuery.data;
  const taste = result?.tasteSummary;
  const dismissed = useMemo(
    () => new Set(settings.dismissedBookIds),
    [settings.dismissedBookIds]
  );
  const rankedBooks = useMemo(
    () => [...(result?.recommendations ?? [])].sort((a, b) => b.score - a.score),
    [result?.recommendations]
  );
  const constellations = useMemo(
    () => buildStargazeConstellations(rankedBooks, taste?.topGenres ?? []),
    [rankedBooks, taste?.topGenres]
  );
  const recommendations = useMemo(
    () => rankedBooks.filter((book) => !dismissed.has(book.id)),
    [rankedBooks, dismissed]
  );
  useEffect(() => {
    void preloadCoverImages(recommendations, "low");
  }, [recommendations]);

  const featured = recommendations.find((book) => book.id === selectedId) ?? recommendations[0];
  const constellationIndex = (id: string | undefined) => constellations.findIndex(
    (group) => group.stars.some(({ book }) => book.id === id)
  );
  const featuredConstellationIndex = constellationIndex(featured?.id);
  const featuredConstellation = constellations[featuredConstellationIndex];
  const detailSide = sideForConstellation(featuredConstellationIndex);
  const constellationCount = new Set(
    constellations
      .filter((group) => group.stars.some(({ book }) => !dismissed.has(book.id)))
      .map((group) => group.genreKey)
  ).size;

  const error = discoverQuery.error;
  const needsGenres = settings.manualConstellations.length === 0 && (
    (taste !== undefined && taste.bookCount < 5)
    || (error instanceof DiscoverRequestError && error.status === 422)
  );
  const availableShelves = mergeShelfChoices(result?.discoveredShelves ?? [], settings.tasteShelves);

  function updateSettings(next: StargazeSettings) {
    setSettings(next);
    saveStargazeSettings(next);
  }

  async function refreshSky() {
    if (!params) return;

    setRefreshing(true);
    try {
      await queryClient.fetchQuery({
        queryKey: discoverQueryKey(params),
        queryFn: () => fetchDiscover({ ...params, fresh: true }),
        staleTime: 0,
      });
    } catch {
      // React Query exposes the failure alongside any existing recommendations.
    } finally {
      setRefreshing(false);
    }
  }

  function setFeaturedBook(id: string | undefined) {
    const detail = detailRef.current;
    const outgoing = outgoingDetailRef.current;
    if (detail && outgoing && id && sideForConstellation(constellationIndex(id)) !== detailSide) {
      crossfadeDetailSide(detail, outgoing);
    }
    setSelectedId(id);
  }

  function revealBook(id: string) {
    const detail = detailRef.current;
    if (view === "sky" && detail) {
      // Preserve the current scroll position when a shorter description reduces the page height.
      const root = document.documentElement;
      const spaceBelow = root.scrollHeight - root.clientHeight - window.scrollY;
      const minimum = Math.max(0, Math.ceil(detail.getBoundingClientRect().height - spaceBelow));
      detail.style.minHeight = window.scrollY > 0 ? `${minimum}px` : "";
    }
    setFeaturedBook(id);

    if (view === "list" && window.matchMedia("(max-width: 880px)").matches) {
      requestAnimationFrame(() => {
        const detail = detailRef.current;
        if (!detail) return;

        const { top, bottom } = detail.getBoundingClientRect();
        if (bottom > 0 && top <= window.innerHeight - 72) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        detail.scrollIntoView({ block: "start", behavior: reducedMotion ? "instant" : "smooth" });
      });
    }
  }

  function selectBook(id: string) {
    setWish(undefined);
    revealBook(id);
  }

  function wishOnAStar() {
    const pick = pickWeightedDiscoverBook(recommendations.filter((book) => book.id !== featured?.id));
    if (!pick) return;

    setWish((last) => ({ bookId: pick.id, number: (last?.number ?? 0) + 1 }));
    revealBook(pick.id);
  }

  function hideFeaturedBook() {
    if (!featured || !userId) return;

    const next = dismissBook(settings, featured.id);
    const nextBook = recommendations.find((book) => book.id !== featured.id);
    if (result) {
      // Keep the current sky in place. The next explicit refresh uses the new exclusions.
      queryClient.setQueryData(discoverQueryKey({ userId, ...next }), result);
    }
    updateSettings(next);
    setFeaturedBook(nextBook?.id);
    setWish(undefined);

    requestAnimationFrame(() => {
      const bookButton = nextBook && atlasRef.current?.querySelector<HTMLElement>(
        `[data-book-id="${CSS.escape(nextBook.id)}"]`
      );
      (bookButton || settingsButtonRef.current)?.focus();
    });
  }

  function changeView(nextView: "sky" | "list") {
    detailRef.current?.style.removeProperty("min-height");
    setView(nextView);
    setWish(undefined);
  }

  return (
    <div className={styles.page} data-view={view} onPointerMove={moveSky} onPointerLeave={settleSky}>
      <StargazeBackdrop />
      <div className={styles.shell}>
        <div className={styles.navigation}>
          {userId && <ModeSwitcher mode={mode} onChange={onModeChange} />}
          {userId && (
            <button
              ref={settingsButtonRef}
              type="button"
              className={styles.settings}
              onClick={() => setSettingsOpen(true)}
            >
              Settings
            </button>
          )}
        </div>

        <main>
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {featured ? `Selected ${featured.title} by ${featured.author}` : ""}
          </p>
          <header className={styles.masthead}>
            <div>
              <h1>Stargaze</h1>
              {recommendations.length > 0 && (
                <p>
                  {recommendations.length} {recommendations.length === 1 ? "recommendation" : "recommendations"}
                  {" across "}
                  {constellationCount} {constellationCount === 1 ? "constellation" : "constellations"}
                </p>
              )}
            </div>

            {recommendations.length > 0 && (
              <button
                type="button"
                className={styles.wish}
                onClick={wishOnAStar}
                disabled={recommendations.length < 2}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden>
                  <path d="M12 2.5c0 5.25 4.25 9.5 9.5 9.5-5.25 0-9.5 4.25-9.5 9.5 0-5.25-4.25-9.5-9.5-9.5 5.25 0 9.5-4.25 9.5-9.5Z" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                Wish on a star
              </button>
            )}
          </header>

          {!userId && (
            <section className={styles.status}>
              <h2>Connect your reading shelf</h2>
              <p>Use a public Goodreads profile to find books based on what you read.</p>
              <button type="button" className={styles.textButton} onClick={() => onModeChange("shelf-spin")}>
                Connect Goodreads in Shelf Spin
              </button>
            </section>
          )}

          {userId && discoverQuery.isPending && <div className={styles.status}><StarfieldLoader /></div>}

          {userId && needsGenres && (
            <section className={styles.status}>
              <h2>Pick a few genres</h2>
              <p>Few books on your taste shelves. Choose genres you like for better suggestions.</p>
              {draftGenres ? (
                <>
                  <ConstellationPicker selected={draftGenres} onChange={setDraftGenres} />
                  <button
                    type="button"
                    className={styles.textButton}
                    disabled={draftGenres.length === 0}
                    onClick={() => {
                      updateSettings({ ...settings, manualConstellations: draftGenres });
                      setDraftGenres(null);
                    }}
                  >
                    Find recommendations
                  </button>
                </>
              ) : (
                <button type="button" className={styles.textButton} onClick={() => setDraftGenres([])}>
                  Pick genres
                </button>
              )}
            </section>
          )}

          {error && !needsGenres && (
            <section className={styles.status} role="alert">
              <h2>{result ? "Could not refresh the sky" : "Could not load recommendations"}</h2>
              <p>{error.message}</p>
              <button type="button" className={styles.textButton} onClick={refreshSky} disabled={refreshing}>
                {refreshing ? "Refreshing…" : "Try again"}
              </button>
            </section>
          )}

          {userId && !discoverQuery.isPending && !error && !needsGenres && !featured && (
            <section className={styles.status}>
              <h2>No recommendations yet</h2>
              <p>Refresh the sky or adjust your taste shelves in Settings.</p>
              <button type="button" className={styles.textButton} onClick={refreshSky} disabled={refreshing}>
                {refreshing ? "Refreshing…" : "Refresh recommendations"}
              </button>
            </section>
          )}

          {featured && featuredConstellation && (
            <div ref={atlasRef}>
              <div className={styles.toolbar} role="group" aria-label="Recommendation view">
                <button type="button" aria-pressed={view === "sky"} onClick={() => changeView("sky")}>
                  Sky map
                </button>
                <button type="button" aria-pressed={view === "list"} onClick={() => changeView("list")}>
                  Book list
                </button>
              </div>

              <div className={styles.atlasBody} data-view={view} data-regions={constellations.length} data-detail-side={detailSide}>
                {view === "sky" ? (
                  <StargazeSky
                    constellations={constellations}
                    dismissed={dismissed}
                    selectedId={featured.id}
                    wishNumber={wish?.bookId === featured.id ? wish.number : undefined}
                    onSelect={selectBook}
                  />
                ) : (
                  <ConstellationList
                    books={recommendations}
                    constellations={constellations}
                    featuredId={featured.id}
                    onSelect={selectBook}
                  />
                )}

                <aside className={styles.detail} aria-label="Selected recommendation" ref={detailRef}>
                  <DiscoverCard
                    book={featured}
                    constellation={featuredConstellation}
                    relatedGenres={stargazeRelatedGenres(featured, featuredConstellation.label, [
                      ...(taste?.topGenres ?? []),
                      ...constellations.map((group) => group.label),
                    ])}
                    onDismiss={hideFeaturedBook}
                  />
                </aside>
                {view === "sky" && (
                  <div className={styles.outgoingDetail} ref={outgoingDetailRef} aria-hidden="true" inert />
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <StargazeSettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={updateSettings}
        onRefresh={refreshSky}
        refreshing={refreshing}
        availableShelves={availableShelves}
      />
    </div>
  );
}
