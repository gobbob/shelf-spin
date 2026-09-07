import BookCover from "@/components/BookCover";
import SeriesBadge from "@/components/SeriesBadge";
import { DEFAULT_COVER_BOX, type CoverSize } from "@/lib/preload";
import type { Book } from "@/lib/types";
import { displayTitle } from "@/lib/sequels";

interface BookCardProps {
  book: Book;
  /** When false (during spin), layout slots stay fixed to avoid jumping. */
  settled?: boolean;
  coverBox?: CoverSize | null;
}

function CoverFrame({
  book,
  title,
  box,
}: {
  book: Book;
  title: string;
  box: CoverSize;
}) {
  const hasSeries = book.seriesName != null && book.seriesPosition != null;

  return (
    <div
      className="relative mx-auto mb-3 sm:mb-4"
      style={{ width: box.width, height: box.height }}
    >
      <BookCover coverUrl={book.coverUrl} title={title} box={box} />
      {hasSeries && (
        <SeriesBadge
          seriesName={book.seriesName!}
          seriesPosition={book.seriesPosition!}
        />
      )}
    </div>
  );
}

export default function BookCard({
  book,
  settled = true,
  coverBox,
}: BookCardProps) {
  const title = displayTitle(book.title);
  const box = coverBox ?? DEFAULT_COVER_BOX;

  return (
    <article
      className={`w-full rounded-2xl border border-border bg-card p-4 text-center shadow-sm sm:p-5${
        settled ? " animate-reveal" : ""
      }`}
    >
      <CoverFrame book={book} title={title} box={box} />
      <h2 className="text-xl font-semibold leading-snug">{title}</h2>
      <p className="mt-1 text-muted">{book.author}</p>

      <div className="mt-4 flex min-h-5 justify-center">
        {settled && book.goodreadsUrl ? (
          <a
            href={book.goodreadsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-accent hover:underline"
          >
            View on Goodreads →
          </a>
        ) : (
          <div
            className="h-5 w-36 animate-pulse rounded bg-border/60"
            aria-hidden
          />
        )}
      </div>
    </article>
  );
}
