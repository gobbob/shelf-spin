"use client";

import { useCallback, useEffect, useState } from "react";
import type { Book } from "@/lib/types";
import { pickRandomBook } from "@/lib/types";
import { extractUserId, USER_ID_STORAGE_KEY } from "@/lib/userId";

type BooksResponse = {
  count: number;
  books: Book[];
};

export default function BookPicker() {
  const [userId, setUserId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [picked, setPicked] = useState<Book | null>(null);
  const [loading, setLoading] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(USER_ID_STORAGE_KEY);
    if (stored) setUserId(stored);
    setReady(true);
  }, []);

  const loadBooks = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/books?userId=${encodeURIComponent(id)}`);
      const data = await res.json();

      if (!res.ok) {
        setBooks([]);
        setError(data.error || "Could not load books.");
        return;
      }

      const payload = data as BooksResponse;
      setBooks(payload.books);
    } catch {
      setError("Failed to connect to the server.");
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userId) loadBooks(userId);
  }, [userId, loadBooks]);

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

  const spin = () => {
    if (books.length === 0) return;
    setSpinning(true);
    setPicked(null);

    let ticks = 0;
    const maxTicks = 12;
    const interval = setInterval(() => {
      setPicked(pickRandomBook(books));
      ticks++;
      if (ticks >= maxTicks) {
        clearInterval(interval);
        setPicked(pickRandomBook(books));
        setSpinning(false);
      }
    }, 100);
  };

  if (!ready) {
    return null;
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 py-10">
      <header className="mb-10 text-center">
        <p className="mb-2 text-sm font-medium tracking-widest text-accent uppercase">
          Goodreads
        </p>
        <h1 className="text-4xl font-bold tracking-tight">Shelf Spin</h1>
        <p className="mt-2 text-muted">
          Can&apos;t decide what to read? Let fate choose.
        </p>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8">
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
          <p className="text-muted">Loading your shelf…</p>
        ) : error && books.length === 0 ? (
          <div className="w-full rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-muted">{error}</p>
            <p className="mt-3 text-sm text-muted">
              Make sure the Goodreads profile is public.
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
              <article
                key={picked.id + (spinning ? "-spin" : "")}
                className={`w-full rounded-2xl border border-border bg-card p-6 text-center shadow-sm ${
                  spinning ? "" : "animate-reveal"
                }`}
              >
                {picked.coverUrl && (
                  <img
                    src={picked.coverUrl}
                    alt={`Cover of ${picked.title}`}
                    className="mx-auto mb-4 h-48 w-32 rounded-lg object-cover shadow-md"
                  />
                )}
                <h2 className="text-xl font-semibold leading-snug">
                  {picked.title}
                </h2>
                <p className="mt-1 text-muted">{picked.author}</p>
                {picked.goodreadsUrl && !spinning && (
                  <a
                    href={picked.goodreadsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-block text-sm font-medium text-accent hover:underline"
                  >
                    View on Goodreads →
                  </a>
                )}
              </article>
            ) : (
              <div
                className="flex h-48 w-full items-center justify-center rounded-2xl border border-dashed border-border bg-card/50"
              >
                <p className="text-muted">Press the button to spin!</p>
              </div>
            )}

            <button
              onClick={spin}
              disabled={spinning || books.length === 0}
              className="animate-pulse-glow w-full rounded-2xl bg-accent px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {spinning ? "Spinning…" : "Spin the Shelf"}
            </button>

            <p className="text-center text-sm text-muted">
              {books.length} book{books.length !== 1 ? "s" : ""} on your Want to
              Read shelf
            </p>
          </>
        )}
      </main>

      {userId && (
        <footer className="mt-10 flex justify-center gap-6 text-center">
          <button
            onClick={() => userId && loadBooks(userId)}
            disabled={loading}
            className="text-sm text-muted underline-offset-2 hover:underline disabled:opacity-50"
          >
            Refresh shelf
          </button>
          <button
            onClick={changeProfile}
            className="text-sm text-muted underline-offset-2 hover:underline"
          >
            Change profile
          </button>
        </footer>
      )}
    </div>
  );
}
