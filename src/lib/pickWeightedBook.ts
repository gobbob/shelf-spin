import type { DiscoverBook } from "./types";

const EPSILON = 0.05;

export function pickWeightedDiscoverBook(
  books: DiscoverBook[]
): DiscoverBook | null {
  if (books.length === 0) return null;
  if (books.length === 1) return books[0];

  const weights = books.map((b) => b.score * b.score + EPSILON);
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = Math.random() * total;

  for (let i = 0; i < books.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return books[i];
  }

  return books[books.length - 1];
}
