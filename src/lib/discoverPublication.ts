const RECENT_PUBLICATION_YEARS = 6;

export function recentPublicationStart(year: number): number {
  return year - RECENT_PUBLICATION_YEARS + 1;
}

export function isRecentPublication(firstPublishedYear: number | undefined, year: number): boolean {
  return firstPublishedYear !== undefined && firstPublishedYear >= recentPublicationStart(year) && firstPublishedYear <= year;
}
