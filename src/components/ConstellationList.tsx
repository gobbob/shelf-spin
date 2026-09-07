import type { DiscoverBook } from "@/lib/types";

interface ConstellationListProps {
  books: DiscoverBook[];
  featuredId?: string | null;
  onSelect: (book: DiscoverBook) => void;
  onDismiss?: (book: DiscoverBook) => void;
}

export default function ConstellationList({
  books,
  featuredId,
  onSelect,
  onDismiss,
}: ConstellationListProps) {
  if (books.length === 0) return null;

  return (
    <section className="w-full" aria-label="Suggestions">
      <h2 className="mb-2 text-center text-sm font-medium text-muted">
        More ideas
      </h2>
      <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {books.map((book) => {
          const active = book.id === featuredId;
          return (
            <li key={book.id}>
              <div
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                  active
                    ? "border-accent bg-card"
                    : "border-border bg-card/60 hover:border-accent/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(book)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  {book.coverUrl ? (
                    <img
                      src={book.coverUrl}
                      alt=""
                      className="size-10 shrink-0 rounded object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div
                      className="flex size-10 shrink-0 items-center justify-center rounded bg-border/40 text-xs text-muted"
                      aria-hidden
                    >
                      ★
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{book.title}</p>
                    <p className="truncate text-xs text-muted">{book.author}</p>
                    {book.reasons[0] && (
                      <p className="mt-0.5 truncate text-[10px] text-muted">
                        {book.reasons[0]}
                      </p>
                    )}
                  </div>
                </button>
                {onDismiss && (
                  <button
                    type="button"
                    onClick={() => onDismiss(book)}
                    className="shrink-0 text-[10px] text-muted underline-offset-2 hover:text-foreground hover:underline"
                    aria-label={`Hide ${book.title}`}
                  >
                    Hide
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
