"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import BookCard from "@/components/BookCard";
import SettingsPanel from "@/components/SettingsPanel";
import ShelfLoader from "@/components/ShelfLoader";
import { filterByGenre, pruneSelectedGenres } from "@/lib/genres";
import { preloadCoverImages } from "@/lib/preload";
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
import { extractUserId, USER_ID_STORAGE_KEY } from "@/lib/userId";

type BooksResponse = {
  count: number;
  shelf: string;
  books: Book[];
};

export default function BookPicker() {
  const [userId, setUserId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [customShelf, setCustomShelf] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [picked, setPicked] = useState<Book | null>(null);
  const [loading, setLoading] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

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

  const spinDisabled =
    spinning ||
    genreSelectionRequired ||
    eligibleBooks.length === 0;

  const emptyPoolMessage = useMemo(() => {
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
    genreSelectionRequired,
    settings.filterGenres,
  ]);

  useEffect(() => {
    const stored = localStorage.getItem(USER_ID_STORAGE_KEY);
    if (stored) setUserId(stored);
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

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    setPicked(null);
  }, []);

  const loadBooks = useCallback(
    async (id: string, shelf: string, enrichSeries: boolean, fresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          userId: id,
          shelf,
          enrichSeries: enrichSeries ? "true" : "false",
          enrichGenres: "true",
          fresh: fresh ? "true" : "false",
        });
        const res = await fetch(`/api/books?${params}`, {
          cache: fresh ? "no-store" : "default",
        });
        const body = await res.text();

        let data: BooksResponse & { error?: string };
        try {
          data = JSON.parse(body) as BooksResponse & { error?: string };
        } catch {
          setBooks([]);
          setError(
            res.ok
              ? "Server returned an invalid response."
              : `Server error (${res.status}). Try refreshing the page.`
          );
          return;
        }

        if (!res.ok) {
          setBooks([]);
          setError(data.error || "Could not load books.");
          return;
        }

        setBooks(data.books);
        preloadCoverImages(data.books);

        setSettings((current) => {
          const pruned = pruneSelectedGenres(
            current.selectedGenres,
            data.books
          );
          if (pruned.length === current.selectedGenres.length) return current;
          const next = { ...current, selectedGenres: pruned };
          saveSettings(next);
          return next;
        });
      } catch {
        setError("Failed to connect to the server. Is the dev server running?");
        setBooks([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (userId) loadBooks(userId, settings.shelf, settings.skipSequels);
  }, [userId, settings.shelf, settings.skipSequels, loadBooks]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractUserId(inputValue);
    if (!id) {
      setInputError("Enter a numeric user ID or Goodreads profile URL.");
      return;
    }
    setInputError(null);
    localStorage.setItem(USER_ID_STORAGE_KEY, id);
    setUserId(id);
    setPicked(null);
  };

  const changeProfile = () => {
    localStorage.removeItem(USER_ID_STORAGE_KEY);
    setUserId(null);
    setInputValue("");
    setBooks([]);
    setPicked(null);
    setError(null);
    setInputError(null);
  };

  const spin = async () => {
    if (spinDisabled) return;
    setSpinning(true);
    setPicked(null);

    try {
      await runSpinAnimation(eligibleBooks, (book) => setPicked(book));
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
        ) : loading ? (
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
              <BookCard book={picked} showLink={!spinning} />
            ) : (
              <div
                className="flex h-44 w-full items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 sm:h-52"
              >
                <p className="text-muted">Press the button to spin!</p>
              </div>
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

            <p className="text-center text-sm text-muted">
              {eligibleBooks.length} book{eligibleBooks.length !== 1 ? "s" : ""}{" "}
              eligible on {shelfLabel(settings.shelf)}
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
            onClick={() =>
              userId &&
              loadBooks(userId, settings.shelf, settings.skipSequels, true)
            }
            disabled={loading}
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
            Change profile
          </button>
        </footer>
      )}

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={updateSettings}
        books={books}
        customShelf={customShelf}
        onCustomShelfChange={setCustomShelf}
      />
    </div>
  );
}
