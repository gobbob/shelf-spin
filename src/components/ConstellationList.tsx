import type { StargazeConstellation } from "@/lib/stargazeLayout";
import type { DiscoverBook } from "@/lib/types";
import styles from "./Stargaze.module.css";

type ConstellationListProps = {
  books: DiscoverBook[];
  constellations: StargazeConstellation[];
  featuredId: string;
  onSelect: (id: string) => void;
};

export default function ConstellationList({
  books,
  constellations,
  featuredId,
  onSelect,
}: ConstellationListProps) {
  const groupByBook = new Map(
    constellations.flatMap((group) => group.stars.map(({ book }) => [book.id, group] as const))
  );

  return (
    <section className={styles.listPane} aria-label="Ranked book list">
      <ol className={styles.rankedList}>
        {books.map((book, index) => {
          const group = groupByBook.get(book.id);

          return (
            <li key={book.id}>
              <button
                type="button"
                aria-pressed={book.id === featuredId}
                data-book-id={book.id}
                data-tone={group?.colorIndex}
                onClick={() => onSelect(book.id)}
              >
                <span className={styles.rank}>{index + 1}</span>
                <span className={styles.listIdentity}>
                  <span>{book.title}</span>
                  <span className={styles.listAuthor}>
                    {book.author}{book.firstPublishedYear ? `, ${book.firstPublishedYear}` : ""}
                  </span>
                </span>
                {group && <span className={styles.listGenre}>{group.label}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
