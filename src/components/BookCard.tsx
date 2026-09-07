import Image from "next/image";
import type { Book } from "@/lib/types";
import { displayTitle } from "@/lib/sequels";

interface BookCardProps {
  book: Book;
  showLink?: boolean;
}

export default function BookCard({ book, showLink = true }: BookCardProps) {
  const title = displayTitle(book.title);

  return (
    <article className="w-full rounded-2xl border border-border bg-card p-4 text-center shadow-sm animate-reveal sm:p-5">
      {book.coverUrl ? (
        <Image
          src={book.coverUrl}
          alt={`Cover of ${title}`}
          width={160}
          height={224}
          referrerPolicy="no-referrer"
          unoptimized
          className="mx-auto mb-3 h-48 w-36 rounded-lg object-cover shadow-md sm:mb-4 sm:h-52 sm:w-40"
        />
      ) : (
        <div
          className="mx-auto mb-3 flex h-48 w-36 items-center justify-center rounded-lg bg-border/40 sm:mb-4 sm:h-52 sm:w-40"
          aria-hidden
        >
          <span className="text-4xl opacity-40">📚</span>
        </div>
      )}
      <h2 className="text-xl font-semibold leading-snug">{title}</h2>
      <p className="mt-1 text-muted">{book.author}</p>
      {book.seriesName && book.seriesPosition != null && (
        <p className="mt-2 text-xs text-muted">
          {book.seriesName} · #{book.seriesPosition}
        </p>
      )}
      {book.goodreadsUrl && showLink && (
        <a
          href={book.goodreadsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block text-sm font-medium text-accent hover:underline"
        >
          View on Goodreads →
        </a>
      )}
    </article>
  );
}
