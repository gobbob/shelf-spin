"use client";

import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import BookCard from "@/components/BookCard";
import SettingsPanel from "@/components/SettingsPanel";
import ShelfLoader from "@/components/ShelfLoader";
import SpinPromptCard from "@/components/SpinPromptCard";
import {
  filterByGenre,
  pruneSelectedGenres,
  shelfGenres,
} from "@/lib/genres";
import {
  clearProfiles,
  loadProfiles,
  profileName,
  saveProfile,
  type SavedProfile,
} from "@/lib/profiles";
import { preloadCoverImages, type CoverSize } from "@/lib/preload";
import {
  booksQueryKey,
  fetchBooks,
  fetchProfileName,
  fetchSeriesGaps,
  profileQueryKey,
  seriesGapsQueryKey,
} from "@/lib/queries";
import { formatSeriesGap } from "@/lib/seriesGaps";
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  migrateLegacySettings,
  saveSettings,
  shelfLabel,
} from "@/lib/settings";
import { filterSequels as excludeSequelsOnShelf } from "@/lib/sequels";
import { runSpinAnimation } from "@/lib/spin";
import type { Book } from "@/lib/types";
import { parseProfileInput, USER_ID_STORAGE_KEY } from "@/lib/userId";

const EMPTY_BOOKS: Book[] = [];

interface BookPickerProps {
  onUserIdChange?: (userId: string | null) => void;
}

export default function BookPicker({ onUserIdChange }: BookPickerProps = {}) {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [customShelf, setCustomShelf] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [picked, setPicked] = useState<Book | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [ready, setReady] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [genresEnriched, setGenresEnriched] = useState(false);
  const [coverBox, setCoverBox] = useState<CoverSize | null>(null);

  const enrichGenres = settings.filterGenres || genresEnriched;

  const booksQuery = useQuery({
    queryKey: userId
      ? booksQueryKey({
          userId,
          shelf: settings.shelf,
          enrichSeries: settings.skipSequels,
          enrichGenres,
        })
      : ["books", "idle"],
    queryFn: () =>
      fetchBooks({
        userId: userId!,
        shelf: settings.shelf,
        enrichSeries: settings.skipSequels,
        enrichGenres,
      }),
    enabled: Boolean(userId),
    staleTime: 60 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const profileQuery = useQuery({
    queryKey: userId ? profileQueryKey(userId) : ["profile", "idle"],
    queryFn: () => fetchProfileName(userId!),
    enabled: Boolean(userId),
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
  });

  const seriesGapsQuery = useQuery({
    queryKey: userId
      ? seriesGapsQueryKey({
          userId,
          spinShelf: settings.shelf,
          consumedShelves: settings.consumedShelves,
          useAllShelfFeed: settings.useAllShelfFeed,
        })
      : ["series-gaps", "idle"],
    queryFn: () =>
      fetchSeriesGaps({
        userId: userId!,
        spinShelf: settings.shelf,
        consumedShelves: settings.consumedShelves,
        useAllShelfFeed: settings.useAllShelfFeed,
      }),
    enabled: Boolean(userId) && settings.skipSequels,
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
  });

  const books = booksQuery.data ?? EMPTY_BOOKS;
  const shelfLoading = booksQuery.isPending && books.length === 0;
  const shelfFetching = booksQuery.isFetching && books.length > 0;
  const genresLoading =
    settings.filterGenres &&
    shelfGenres(books).length === 0 &&
    booksQuery.isFetching;
  const error =
    booksQuery.error instanceof Error ? booksQuery.error.message : null;

  const sequelFilteredBooks = useMemo(
    () => (settings.skipSequels ? excludeSequelsOnShelf(books) : books),
    [books, settings.skipSequels]
  );

  const eligibleBooks = useMemo(
    () => filterByGenre(sequelFilteredBooks, settings),
    [sequelFilteredBooks, settings]
  );

  const sequelCount = useMemo(
    () => books.length - sequelFilteredBooks.length,
    [books.length, sequelFilteredBooks.length]
  );

  const genreSelectionRequired =
    settings.filterGenres && settings.selectedGenres.length === 0;

  const hasActiveFilters =
    settings.skipSequels ||
    (settings.filterGenres && settings.selectedGenres.length > 0);

  const spinDisabled =
    spinning ||
    genreSelectionRequired ||
    eligibleBooks.length === 0;

  const emptyPoolMessage = useMemo(() => {
    if (genresLoading) {
      return "Loading genre metadata…";
    }
    if (genreSelectionRequired) {
      return "Select at least one genre in Settings to spin.";
    }
    if (settings.filterGenres && eligibleBooks.length === 0) {
      return "No books match your genre filter. Try different genres or turn off the filter in Settings.";
    }
    if (eligibleBooks.length === 0) {
      return "No books are eligible to spin. Check your filters in Settings.";
    }
    return null;
  }, [
    eligibleBooks.length,
    genresLoading,
    genreSelectionRequired,
    settings.filterGenres,
  ]);

  useEffect(() => {
    onUserIdChange?.(userId);
  }, [userId, onUserIdChange]);

  useEffect(() => {
    const stored = localStorage.getItem(USER_ID_STORAGE_KEY);
    let profiles = loadProfiles();
    if (stored) {
      setUserId(stored);
      if (!profiles.some((profile) => profile.userId === stored)) {
        profiles = saveProfile(stored, `User ${stored}`);
      }
    }
    setSavedProfiles(profiles);
    const initial = migrateLegacySettings();
    setSettings(initial);
    setCustomShelf(
      initial.shelf !== "to-read" &&
        initial.shelf !== "currently-reading" &&
        initial.shelf !== "read"
        ? initial.shelf
        : ""
    );
    setReady(true);
  }, []);

  useEffect(() => {
    if (!profileQuery.data || !userId) return;
    setSavedProfiles(saveProfile(userId, profileQuery.data));
  }, [profileQuery.data, userId]);

  useEffect(() => {
    setGenresEnriched(false);
    setCoverBox(null);
  }, [userId, settings.shelf, settings.skipSequels]);

  useEffect(() => {
    if (shelfGenres(books).length > 0) {
      setGenresEnriched(true);
    }
  }, [books]);

  useEffect(() => {
    if (books.length === 0) return;
    preloadCoverImages(books);

    setSettings((current) => {
      const pruned = pruneSelectedGenres(current.selectedGenres, books);
      if (pruned.length === current.selectedGenres.length) return current;
      const next = { ...current, selectedGenres: pruned };
      saveSettings(next);
      return next;
    });
  }, [books]);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    setPicked(null);
    setCoverBox(null);
  }, []);

  const connectProfile = useCallback((id: string, name: string) => {
    localStorage.setItem(USER_ID_STORAGE_KEY, id);
    setSavedProfiles(saveProfile(id, name));
    setUserId(id);
    setInputValue("");
    setInputError(null);
    setPicked(null);
    void queryClient.invalidateQueries({ queryKey: profileQueryKey(id) });
  }, [queryClient]);

  const selectProfile = useCallback(
    (profile: SavedProfile) => {
      connectProfile(profile.userId, profile.name);
    },
    [connectProfile]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseProfileInput(inputValue);
    if (!parsed) {
      setInputError("Enter a numeric user ID or Goodreads profile URL.");
      return;
    }
    connectProfile(parsed.userId, parsed.name);
  };

  const handleClearProfiles = () => {
    clearProfiles();
    setSavedProfiles([]);
  };

  const changeProfile = () => {
    localStorage.removeItem(USER_ID_STORAGE_KEY);
    setUserId(null);
    setInputValue("");
    setPicked(null);
    setInputError(null);
    queryClient.removeQueries({ queryKey: ["books"] });
    queryClient.removeQueries({ queryKey: ["profile"] });
  };

  const refreshShelf = async () => {
    if (!userId) return;
    setRefreshing(true);
    try {
      const freshBooks = await fetchBooks({
        userId,
        shelf: settings.shelf,
        enrichSeries: settings.skipSequels,
        enrichGenres,
        fresh: true,
      });
      queryClient.setQueryData(
        booksQueryKey({
          userId,
          shelf: settings.shelf,
          enrichSeries: settings.skipSequels,
          enrichGenres,
        }),
        freshBooks
      );
      await queryClient.invalidateQueries({
        queryKey: seriesGapsQueryKey({
          userId,
          spinShelf: settings.shelf,
          consumedShelves: settings.consumedShelves,
          useAllShelfFeed: settings.useAllShelfFeed,
        }),
      });
    } catch {
      await booksQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const spin = async () => {
    if (spinDisabled) return;
    setSpinning(true);
    setPicked(null);

    try {
      await runSpinAnimation(eligibleBooks, (book) => setPicked(book), {
        onCoverSpace: (space) => {
          if (space) setCoverBox(space);
        },
      });
    } finally {
      setSpinning(false);
    }
  };

  if (!ready) {
    return null;
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-5 sm:px-6 sm:py-6">
      <header className="mb-4 text-center sm:mb-5">
        <p className="mb-1 text-xs font-medium tracking-widest text-accent uppercase sm:mb-1.5 sm:text-sm">
          Goodreads
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Shelf Spin</h1>
        <p className="mt-1 text-sm text-muted sm:mt-1.5">
          Can&apos;t decide what to read? Let fate choose.
        </p>
      </header>

      <main className="flex w-full min-w-0 flex-1 flex-col justify-center gap-4 sm:gap-5">
        {!userId ? (
          <form
            onSubmit={handleSubmit}
            className="w-full rounded-2xl border border-border bg-card p-6"
          >
            <h2 className="mb-2 text-lg font-semibold">Connect your shelf</h2>

            {savedProfiles.length > 0 && (
              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium">Saved profiles</span>
                  <button
                    type="button"
                    onClick={handleClearProfiles}
                    className="text-xs text-muted hover:text-foreground"
                  >
                    Clear all
                  </button>
                </div>
                <ul className="space-y-2">
                  {savedProfiles.map((profile) => (
                    <li key={profile.userId}>
                      <button
                        type="button"
                        onClick={() => selectProfile(profile)}
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-left text-sm transition-colors hover:border-accent"
                      >
                        <span className="font-medium">{profile.name}</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          ID {profile.userId}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mb-4 text-sm text-muted">
              Enter your public Goodreads user ID or profile URL. Find it at{" "}
              <span className="whitespace-nowrap">
                goodreads.com/user/show/<strong>12345</strong>-name
              </span>
            </p>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="12345678 or profile URL"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
              autoFocus
            />
            {inputError && (
              <p className="mt-2 text-sm text-red-600">{inputError}</p>
            )}
            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-accent px-6 py-3 font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              Load shelf
            </button>
          </form>
        ) : shelfLoading ? (
          <ShelfLoader shelf={shelfLabel(settings.shelf)} />
        ) : error && books.length === 0 ? (
          <div className="w-full rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-muted">{error}</p>
            <p className="mt-3 text-sm text-muted">
              Make sure the Goodreads profile is public and the shelf name is
              correct.
            </p>
            <button
              onClick={changeProfile}
              className="mt-4 text-sm font-medium text-accent underline-offset-2 hover:underline"
            >
              Try a different profile
            </button>
          </div>
        ) : (
          <>
            {picked ? (
              <BookCard
                book={picked}
                settled={!spinning}
                coverBox={coverBox}
              />
            ) : (
              <SpinPromptCard coverBox={coverBox} />
            )}

            {shelfFetching && (
              <p className="text-center text-xs text-muted">Updating shelf…</p>
            )}

            <button
              onClick={spin}
              disabled={spinDisabled}
              className="animate-pulse-glow w-full rounded-2xl bg-accent px-6 py-3 text-lg font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-8 sm:py-3.5"
            >
              {spinning ? "Spinning…" : "Spin the Shelf"}
            </button>

            {emptyPoolMessage && (
              <p className="text-center text-sm text-muted">{emptyPoolMessage}</p>
            )}

            {settings.skipSequels && seriesGapsQuery.isFetching && (
              <p className="text-center text-xs text-muted">
                Checking series gaps across shelves…
              </p>
            )}

            {settings.skipSequels &&
              (seriesGapsQuery.data?.gaps.length ?? 0) > 0 && (
                <div
                  className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm"
                  role="status"
                >
                  <p className="font-medium text-amber-950">
                    Possible series gaps
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-snug text-amber-950/90">
                    {seriesGapsQuery.data!.gaps.map((gap) => (
                      <li key={`${gap.seriesName}-${gap.nextSpinPosition}`}>
                        {formatSeriesGap(gap)}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[10px] text-muted">
                    Source:{" "}
                    {seriesGapsQuery.data!.source === "all-feed"
                      ? "Goodreads #ALL# feed"
                      : "per-shelf RSS"}
                    . Only books on your Goodreads shelves can be checked.
                  </p>
                </div>
              )}

            <p className="text-center text-sm text-muted">
              {eligibleBooks.length} book{eligibleBooks.length !== 1 ? "s" : ""}
              {hasActiveFilters ? " eligible" : ""} on{" "}
              {shelfLabel(settings.shelf)}
              {settings.skipSequels && sequelCount > 0 && (
                <> · {sequelCount} sequels hidden</>
              )}
              {settings.filterGenres && settings.selectedGenres.length > 0 && (
                <>
                  {" "}
                  · genre filter: {settings.selectedGenres.length} selected
                </>
              )}
            </p>
          </>
        )}
      </main>

      {userId && (
        <footer className="mt-4 flex flex-wrap justify-center gap-4 text-center sm:mt-5 sm:gap-6">
          <button
            onClick={refreshShelf}
            disabled={shelfLoading || shelfFetching || refreshing}
            className="text-sm text-muted underline-offset-2 hover:underline disabled:opacity-50"
          >
            Refresh shelf
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="text-sm text-muted underline-offset-2 hover:underline"
          >
            Settings
          </button>
          <button
            onClick={changeProfile}
            className="text-sm text-muted underline-offset-2 hover:underline"
          >
            {profileName(savedProfiles, userId)
              ? `Switch profile (${profileName(savedProfiles, userId)})`
              : "Change profile"}
          </button>
        </footer>
      )}

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={updateSettings}
        books={books}
        genresLoading={genresLoading}
        seriesGaps={seriesGapsQuery.data?.gaps ?? []}
        seriesGapsSource={seriesGapsQuery.data?.source}
        discoveredShelves={seriesGapsQuery.data?.discoveredShelves ?? []}
        customShelf={customShelf}
        onCustomShelfChange={setCustomShelf}
      />
    </div>
  );
}
