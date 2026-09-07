"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import ConstellationList from "@/components/ConstellationList";
import ConstellationPicker from "@/components/ConstellationPicker";
import DiscoverCard from "@/components/DiscoverCard";
import ModeSwitcher from "@/components/ModeSwitcher";
import StarfieldLoader from "@/components/StarfieldLoader";
import StargazeSettingsPanel from "@/components/StargazeSettingsPanel";
import { pickWeightedDiscoverBook } from "@/lib/pickWeightedBook";
import { discoverQueryKey, fetchDiscover } from "@/lib/queries";
import type { AppMode } from "@/lib/mode";
import {
  dismissBook,
  loadStargazeSettings,
  saveStargazeSettings,
  type StargazeSettings,
} from "@/lib/stargazeSettings";
import { mergeShelfChoices } from "@/lib/settings";
import type { DiscoverBook } from "@/lib/types";
import { USER_ID_STORAGE_KEY } from "@/lib/userId";

interface StargazeViewProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export default function StargazeView({ mode, onModeChange }: StargazeViewProps) {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<StargazeSettings>(() =>
    loadStargazeSettings()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [featured, setFeatured] = useState<DiscoverBook | null>(null);
  const [wishing, setWishing] = useState(false);
  const [showColdStartPicker, setShowColdStartPicker] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(USER_ID_STORAGE_KEY);
    if (stored) setUserId(stored);
    setReady(true);
  }, []);

  const discoverQuery = useQuery({
    queryKey: userId
      ? discoverQueryKey({
          userId,
          tasteShelves: settings.tasteShelves,
          manualConstellations: settings.manualConstellations,
          dismissedBookIds: settings.dismissedBookIds,
        })
      : ["discover", "idle"],
    queryFn: () =>
      fetchDiscover({
        userId: userId!,
        tasteShelves: settings.tasteShelves,
        manualConstellations: settings.manualConstellations,
        dismissedBookIds: settings.dismissedBookIds,
      }),
    enabled: Boolean(userId),
    staleTime: 60 * 60 * 1000,
    retry: false,
  });

  const recommendations = useMemo(() => {
    const raw = discoverQuery.data?.recommendations ?? [];
    const dismissed = new Set(settings.dismissedBookIds);
    return raw.filter((book) => !dismissed.has(book.id));
  }, [discoverQuery.data?.recommendations, settings.dismissedBookIds]);
  const tasteSummary = discoverQuery.data?.tasteSummary;
  const availableShelves = useMemo(
    () =>
      mergeShelfChoices(
        discoverQuery.data?.discoveredShelves ?? [],
        settings.tasteShelves
      ),
    [discoverQuery.data?.discoveredShelves, settings.tasteShelves]
  );
  const error =
    discoverQuery.error instanceof Error ? discoverQuery.error.message : null;

  const coldStart =
    (tasteSummary?.bookCount ?? 0) < 5 &&
    settings.manualConstellations.length === 0;

  const canWish = useMemo(() => {
    if (!userId || recommendations.length === 0) return false;
    if (coldStart && !showColdStartPicker) return false;
    return true;
  }, [userId, recommendations.length, coldStart, showColdStartPicker]);

  const updateSettings = useCallback((next: StargazeSettings) => {
    setSettings(next);
    saveStargazeSettings(next);
  }, []);

  const refreshSky = async () => {
    if (!userId) return;
    setRefreshing(true);
    try {
      await queryClient.fetchQuery({
        queryKey: discoverQueryKey({
          userId,
          tasteShelves: settings.tasteShelves,
          manualConstellations: settings.manualConstellations,
          dismissedBookIds: settings.dismissedBookIds,
        }),
        queryFn: () =>
          fetchDiscover({
            userId,
            tasteShelves: settings.tasteShelves,
            manualConstellations: settings.manualConstellations,
            dismissedBookIds: settings.dismissedBookIds,
            fresh: true,
          }),
      });
    } finally {
      setRefreshing(false);
    }
  };

  const wish = async () => {
    if (!canWish || wishing) return;
    setWishing(true);
    setFeatured(null);
    await new Promise((r) => setTimeout(r, 1200));
    const pick = pickWeightedDiscoverBook(recommendations);
    setFeatured(pick);
    setWishing(false);
  };

  const handleDismiss = (book: DiscoverBook) => {
    const next = dismissBook(settings, book.id);
    updateSettings(next);
    if (featured?.id === book.id) setFeatured(null);
    queryClient.invalidateQueries({
      queryKey: discoverQueryKey({
        userId: userId!,
        tasteShelves: settings.tasteShelves,
        manualConstellations: settings.manualConstellations,
        dismissedBookIds: next.dismissedBookIds,
      }),
    });
  };

  const saveConstellations = (slugs: string[]) => {
    updateSettings({ ...settings, manualConstellations: slugs });
    setShowColdStartPicker(false);
    queryClient.invalidateQueries({ queryKey: ["discover"] });
  };

  if (!ready) return null;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-5 sm:px-6 sm:py-6">
      <header className="mb-4 text-center sm:mb-5">
        <p className="mb-1 text-xs font-medium tracking-widest text-accent uppercase sm:mb-1.5 sm:text-sm">
          Discover
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Stargaze
        </h1>
        <p className="mt-1 text-sm text-muted sm:mt-1.5">
          New book ideas based on what you have read.
        </p>
      </header>

      {userId && (
        <ModeSwitcher mode={mode} onChange={onModeChange} />
      )}

      <main className="flex w-full min-w-0 flex-1 flex-col justify-center gap-4 sm:gap-5">
        {!userId ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-muted">
              Connect your Goodreads profile in{" "}
              <button
                type="button"
                onClick={() => onModeChange("shelf-spin")}
                className="font-medium text-accent underline-offset-2 hover:underline"
              >
                Shelf Spin
              </button>{" "}
              first, then switch to Stargaze.
            </p>
          </div>
        ) : discoverQuery.isPending ? (
          <StarfieldLoader />
        ) : error && recommendations.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-muted">{error}</p>
            <button
              type="button"
              onClick={() => discoverQuery.refetch()}
              className="mt-4 text-sm font-medium text-accent underline-offset-2 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {tasteSummary && tasteSummary.bookCount >= 5 && (
              <p className="text-center text-xs text-muted">
                Based on your reads:{" "}
                {tasteSummary.topGenres.slice(0, 3).join(", ") ||
                  (tasteSummary.topAuthors.length > 0
                    ? `${tasteSummary.topAuthors.slice(0, 2).join(", ")} (by author)`
                    : "loading…")}
              </p>
            )}

            {coldStart && (
              <div className="rounded-xl border border-border bg-card px-4 py-3 text-center text-sm">
                <p className="text-muted">
                  Few books on your taste shelves — pick some genres for
                  better suggestions.
                </p>
                {!showColdStartPicker ? (
                  <button
                    type="button"
                    onClick={() => setShowColdStartPicker(true)}
                    className="mt-2 text-sm font-medium text-accent underline-offset-2 hover:underline"
                  >
                    Pick genres
                  </button>
                ) : (
                  <div className="mt-3">
                    <ConstellationPicker
                      selected={settings.manualConstellations}
                      onChange={saveConstellations}
                    />
                  </div>
                )}
              </div>
            )}

            {featured ? (
              <DiscoverCard book={featured} settled={!wishing} />
            ) : (
              <DiscoverCard book={null} prompt />
            )}

            {featured && (
              <button
                type="button"
                onClick={() => handleDismiss(featured)}
                className="text-center text-xs text-muted underline-offset-2 hover:text-foreground hover:underline"
              >
                Not interested
              </button>
            )}

            <button
              type="button"
              onClick={wish}
              disabled={!canWish || wishing}
              className="animate-pulse-glow w-full rounded-2xl bg-accent px-6 py-3 text-lg font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-8 sm:py-3.5"
            >
              {wishing ? "Picking…" : "Surprise me"}
            </button>

            {!canWish && recommendations.length === 0 && !coldStart && (
              <p className="text-center text-sm text-muted">
                No recommendations yet. Try refreshing or open Settings.
              </p>
            )}

            <ConstellationList
              books={recommendations}
              featuredId={featured?.id}
              onSelect={setFeatured}
              onDismiss={handleDismiss}
            />

            <p className="text-center text-sm text-muted">
              {recommendations.length} recommendation
              {recommendations.length !== 1 ? "s" : ""}
            </p>
          </>
        )}
      </main>

      {userId && (
        <footer className="mt-4 text-center sm:mt-5">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="text-sm text-muted underline-offset-2 hover:underline"
          >
            Settings
          </button>
        </footer>
      )}

      <StargazeSettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={(next) => {
          updateSettings(next);
          queryClient.invalidateQueries({ queryKey: ["discover"] });
        }}
        onRefresh={refreshSky}
        refreshing={refreshing}
        availableShelves={availableShelves}
      />
    </div>
  );
}
