import { skipToken, useQuery } from "@tanstack/react-query";
import { useEffect, useState, type PointerEvent } from "react";
import StargazeCover from "@/components/StargazeCover";
import { useCoverParallax } from "@/components/useCoverParallax";
import { openLibraryWorkId } from "@/lib/discoverBlurb";
import { discoverBlurbQueryKey, fetchDiscoverBlurb } from "@/lib/queries";
import type { StargazeConstellation } from "@/lib/stargazeLayout";
import type { DiscoverBook } from "@/lib/types";
import styles from "./Stargaze.module.css";

type DiscoverCardProps = {
  book: DiscoverBook;
  constellation: StargazeConstellation;
  relatedGenres: string[];
  onDismiss: () => void;
};

export default function DiscoverCard({
  book,
  constellation,
  relatedGenres,
  onDismiss,
}: DiscoverCardProps) {
  const { artworkRef, aim } = useCoverParallax(book.id);
  const [coverTapped, setCoverTapped] = useState(false);
  useEffect(() => setCoverTapped(false), [book.id]);

  const work = book.blurb ? undefined : openLibraryWorkId(book.id);
  const blurbQuery = useQuery({
    queryKey: discoverBlurbQueryKey(work),
    queryFn: work ? ({ signal }) => fetchDiscoverBlurb(work, signal) : skipToken,
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
  });
  const blurb = book.blurb ?? blurbQuery.data;

  function moveCover(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || !book.coverUrl) return;

    event.stopPropagation();
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    aim(x, y);
  }

  return (
    <article
      className={styles.book}
      data-tone={constellation.colorIndex}
      data-cover-tapped={coverTapped}
      onPointerMove={moveCover}
      onPointerLeave={() => aim(0, 0)}
      onPointerUp={(event) => {
        if (event.pointerType === "touch" && book.coverUrl &&
          event.target instanceof Element && !event.target.closest("a, button")) {
          setCoverTapped((tapped) => !tapped);
        }
      }}
    >
      <StargazeCover url={book.coverUrl} artworkRef={artworkRef} />
      <h2>{book.title}</h2>
      <p className={styles.author}>
        {book.author}{book.firstPublishedYear ? `, ${book.firstPublishedYear}` : ""}
      </p>
      <p className={styles.bookGenre}>{constellation.label}</p>
      {blurb && <p className={styles.blurb}>{blurb}</p>}

      {book.reasons.length > 0 && (
        <div className={styles.reasons}>
          <h3>Why this book</h3>
          <ul>
            {book.reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
        </div>
      )}

      {relatedGenres.length > 0 && (
        <p className={styles.related}>Also in {relatedGenres.join(", ")}</p>
      )}

      <a className={styles.bookLink} href={book.goodreadsSearchUrl} target="_blank" rel="noopener noreferrer">
        Search on Goodreads
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden>
          <path d="M4 12 12 4m-6 0h6v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
      <button type="button" className={styles.dismiss} onClick={onDismiss}>
        Not interested
      </button>
    </article>
  );
}
