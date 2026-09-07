import BookCover from "@/components/BookCover";
import { DEFAULT_COVER_BOX, type CoverSize } from "@/lib/preload";
import type { DiscoverBook } from "@/lib/types";
import CoverPlaceholder from "@/components/CoverPlaceholder";

interface DiscoverCardProps {
  book: DiscoverBook | null;
  settled?: boolean;
  coverBox?: CoverSize | null;
  prompt?: boolean;
}

export default function DiscoverCard({
  book,
  settled = true,
  coverBox,
  prompt = false,
}: DiscoverCardProps) {
  const box = coverBox ?? DEFAULT_COVER_BOX;

  if (prompt || !book) {
    return (
      <article className="w-full rounded-2xl border border-border bg-card p-4 text-center shadow-sm sm:p-5">
        <div
          className="mx-auto mb-3 sm:mb-4"
          style={{ width: box.width, height: box.height }}
        >
          <CoverPlaceholder box={box} fill />
        </div>
        <div className="flex min-h-[5.5rem] items-center justify-center sm:min-h-[6rem]">
          <h2 className="text-xl font-semibold leading-snug text-muted">
            Press the button for a suggestion
          </h2>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`w-full rounded-2xl border border-border bg-card p-4 text-center shadow-sm sm:p-5${
        settled ? " animate-reveal" : ""
      }`}
    >
      <div
        className="relative mx-auto mb-3 sm:mb-4"
        style={{ width: box.width, height: box.height }}
      >
        <BookCover coverUrl={book.coverUrl} title={book.title} box={box} />
      </div>
      <h2 className="text-xl font-semibold leading-snug">{book.title}</h2>
      <p className="mt-1 text-muted">{book.author}</p>

      {book.reasons.length > 0 && (
        <ul className="mt-3 space-y-1 text-left text-xs text-muted">
          {book.reasons.map((reason) => (
            <li key={reason}>✦ {reason}</li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex min-h-5 justify-center">
        {settled && (
          <a
            href={book.goodreadsSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-accent hover:underline"
          >
            Search on Goodreads →
          </a>
        )}
      </div>
    </article>
  );
}
