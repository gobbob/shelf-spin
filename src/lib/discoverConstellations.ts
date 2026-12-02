import {
  constellationKeyForTasteGenres,
  pickDiscoverySubject,
  tasteGenreLabel,
} from "./discoverSubjects";
import type { DiscoverBook } from "./types";

export const SKY_WORLD_SIZE = 3600;
export const MIN_STAR_SPACING = 140;
export const MIN_SKY_ZOOM = 0.08;
export const MAX_SKY_ZOOM = 3;

export interface SkyLink {
  fromId: string;
  toId: string;
}

export interface SkyLayout {
  positions: Record<string, { x: number; y: number }>;
  links: SkyLink[];
  labels: Array<{ id: string; label: string; x: number; y: number }>;
}

function normalizeAuthor(author: string): string {
  return author.trim().toLowerCase();
}

export function constellationKeyForBook(book: DiscoverBook): string {
  return book.constellationKey ?? inferConstellationKey(book);
}

function inferConstellationKey(
  book: DiscoverBook,
  tasteGenres: string[] = []
): string {
  const key = constellationKeyForTasteGenres(
    book.subjects,
    tasteGenres
  );
  if (key) return key;
  return `genre:${pickDiscoverySubject(book.subjects)}`;
}

export function constellationLabelForKey(
  key: string,
  _books: DiscoverBook[] = []
): string {
  if (key.startsWith("genre:")) {
    const slug = key.slice("genre:".length).split(":")[0];
    if (slug === "misc") return "Assorted";
    return tasteGenreLabel(slug);
  }
  if (key.startsWith("subject:")) {
    return tasteGenreLabel(key.slice("subject:".length));
  }
  return _books[0]?.title ?? "Books";
}

export function bookAffinity(a: DiscoverBook, b: DiscoverBook): number {
  let score = 0;
  if (normalizeAuthor(a.author) === normalizeAuthor(b.author)) score += 0.6;

  const subjectsA = new Set((a.subjects ?? []).map((s) => s.toLowerCase()));
  for (const subject of b.subjects ?? []) {
    if (subjectsA.has(subject.toLowerCase())) score += 0.25;
  }

  if (a.constellationKey && a.constellationKey === b.constellationKey) {
    score += 0.4;
  }

  return score;
}

function groupBooks(books: DiscoverBook[]): Map<string, DiscoverBook[]> {
  const groups = new Map<string, DiscoverBook[]>();
  for (const book of books) {
    const key = constellationKeyForBook(book);
    const list = groups.get(key) ?? [];
    list.push(book);
    groups.set(key, list);
  }
  return groups;
}

/** Links following shape edges in book order (index = shape node). */
export function sparseConstellationLinks(
  books: DiscoverBook[],
  edges?: Array<[number, number]>
): SkyLink[] {
  if (books.length < 2) return [];

  if (edges?.length) {
    return edges
      .filter(([from, to]) => from < books.length && to < books.length)
      .map(([from, to]) => ({
        fromId: books[from].id,
        toId: books[to].id,
      }));
  }

  const links: SkyLink[] = [];
  for (let i = 0; i < books.length - 1; i++) {
    links.push({ fromId: books[i].id, toId: books[i + 1].id });
  }
  return links;
}

type NormPoint = { x: number; y: number };

interface ConstellationShape {
  points: NormPoint[];
  edges: Array<[number, number]>;
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function rotatePoint(point: NormPoint, radians: number): NormPoint {
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return {
    x: point.x * cos - point.y * sin,
    y: point.x * sin + point.y * cos,
  };
}

const SHAPES_BY_COUNT: Record<number, ConstellationShape[]> = {
  2: [
    {
      points: [{ x: -0.5, y: 0.35 }, { x: 0.55, y: -0.35 }],
      edges: [[0, 1]],
    },
    {
      points: [{ x: 0, y: 0.55 }, { x: 0.45, y: -0.45 }],
      edges: [[0, 1]],
    },
  ],
  3: [
    {
      points: [{ x: 0, y: 0.72 }, { x: 0, y: 0 }, { x: 0.68, y: -0.38 }],
      edges: [[1, 0], [1, 2]],
    },
    {
      points: [{ x: -0.62, y: -0.35 }, { x: 0, y: 0.12 }, { x: 0.62, y: -0.35 }],
      edges: [[1, 0], [1, 2]],
    },
    {
      points: [{ x: 0, y: 0.65 }, { x: -0.55, y: -0.35 }, { x: 0.55, y: -0.35 }],
      edges: [[0, 1], [0, 2]],
    },
  ],
  4: [
    {
      points: [
        { x: 0, y: 0.75 },
        { x: 0, y: 0 },
        { x: 0.72, y: 0 },
        { x: -0.72, y: 0 },
      ],
      edges: [[1, 0], [1, 2], [1, 3]],
    },
    {
      points: [
        { x: -0.55, y: 0.55 },
        { x: 0, y: 0 },
        { x: 0.55, y: 0.55 },
        { x: 0, y: -0.72 },
      ],
      edges: [[1, 0], [1, 2], [1, 3]],
    },
  ],
  5: [
    {
      points: [
        { x: 0, y: 0.85 },
        { x: 0, y: 0.12 },
        { x: -0.78, y: -0.22 },
        { x: 0.78, y: -0.22 },
        { x: 0, y: -0.82 },
      ],
      edges: [[1, 0], [1, 2], [1, 3], [1, 4]],
    },
    {
      points: [
        { x: 0, y: 0.7 },
        { x: -0.55, y: 0.05 },
        { x: 0.55, y: 0.05 },
        { x: -0.35, y: -0.65 },
        { x: 0.35, y: -0.65 },
      ],
      edges: [[1, 0], [1, 2], [2, 4], [0, 3]],
    },
  ],
  6: [
    {
      points: [
        { x: 0, y: 0.88 },
        { x: 0.82, y: 0.05 },
        { x: 0, y: 0 },
        { x: -0.82, y: 0.05 },
        { x: 0, y: -0.48 },
        { x: 0, y: -0.88 },
      ],
      edges: [[2, 0], [2, 1], [2, 3], [2, 4], [4, 5]],
    },
    {
      points: [
        { x: 0, y: 0.75 },
        { x: 0.65, y: 0.2 },
        { x: 0, y: 0 },
        { x: -0.65, y: 0.2 },
        { x: 0.42, y: -0.62 },
        { x: -0.42, y: -0.62 },
      ],
      edges: [[2, 0], [2, 1], [2, 3], [1, 4], [3, 5]],
    },
  ],
  7: [
    {
      points: [
        { x: 0, y: 0.88 },
        { x: -0.58, y: 0.38 },
        { x: 0.58, y: 0.38 },
        { x: 0, y: 0.02 },
        { x: -0.68, y: -0.22 },
        { x: 0.68, y: -0.22 },
        { x: 0, y: -0.82 },
      ],
      edges: [[3, 0], [3, 1], [3, 2], [3, 4], [3, 5], [4, 6], [5, 6]],
    },
  ],
  8: [
    {
      points: [
        { x: -0.82, y: 0.38 },
        { x: -0.42, y: 0.58 },
        { x: 0, y: 0.12 },
        { x: 0.42, y: 0.58 },
        { x: 0.82, y: 0.38 },
        { x: 0.38, y: -0.32 },
        { x: 0, y: -0.78 },
        { x: -0.38, y: -0.32 },
      ],
      edges: [[2, 0], [2, 1], [2, 3], [2, 4], [2, 5], [2, 7], [5, 6], [7, 6]],
    },
  ],
};

function trimShape(shape: ConstellationShape, count: number): ConstellationShape {
  const points = shape.points.slice(0, count);
  const edges = shape.edges.filter(([from, to]) => from < count && to < count);
  return { points, edges };
}

/** Hub-and-spoke tree for larger constellations (9+ stars). */
function branchedLayout(count: number, groupKey: string): ConstellationShape {
  const branches = Math.min(4, Math.max(3, Math.round(Math.sqrt(count))));
  const hub = { x: 0, y: 0 };
  const points: NormPoint[] = [hub];
  const edges: Array<[number, number]> = [];
  let remaining = count - 1;
  let branch = 0;

  while (remaining > 0 && branch < branches) {
    const angle =
      (branch / branches) * Math.PI * 2 +
      ((hashString(groupKey) % 60) - 30) * (Math.PI / 180);
    const starsOnBranch = Math.ceil(remaining / (branches - branch));
    let prev = 0;

    for (let step = 0; step < starsOnBranch && remaining > 0; step++) {
      const dist = 0.36 + step * 0.28;
      const sway = Math.sin(step * 1.4 + branch) * 0.05;
      points.push({
        x: Math.cos(angle) * dist + sway,
        y: Math.sin(angle) * dist + sway * 0.35,
      });
      const index = points.length - 1;
      edges.push([prev, index]);
      prev = index;
      remaining--;
    }
    branch++;
  }

  return { points, edges };
}

function hubIndex(shape: ConstellationShape): number {
  const degree = Array(shape.points.length).fill(0);
  for (const [from, to] of shape.edges) {
    degree[from]++;
    degree[to]++;
  }
  return degree.reduce(
    (best, value, index) => (value > degree[best] ? index : best),
    0
  );
}

/** Walk branches from the hub so author runs land on the same spoke. */
function branchSlotOrder(shape: ConstellationShape, hub: number): number[] {
  const slots: number[] = [];
  const visited = new Set<number>([hub]);

  const walkBranch = (start: number) => {
    let current: number | undefined = start;
    while (current !== undefined) {
      visited.add(current);
      slots.push(current);
      const next = shape.edges
        .flatMap(([from, to]) => {
          if (from === current && !visited.has(to)) return [to];
          if (to === current && !visited.has(from)) return [from];
          return [];
        })[0];
      current = next;
    }
  };

  const hubNeighbors = shape.edges.flatMap(([from, to]) => {
    if (from === hub && !visited.has(to)) return [to];
    if (to === hub && !visited.has(from)) return [from];
    return [];
  });

  for (const start of hubNeighbors) walkBranch(start);

  for (let index = 0; index < shape.points.length; index++) {
    if (!visited.has(index)) slots.push(index);
  }

  return slots;
}

function orderBooksForShape(
  books: DiscoverBook[],
  shape: ConstellationShape
): DiscoverBook[] {
  const hub = hubIndex(shape);
  const slots = branchSlotOrder(shape, hub);
  const sorted = [...books].sort((a, b) => b.score - a.score);
  const placed: Array<DiscoverBook | undefined> = Array(shape.points.length);
  const used = new Set<string>();

  placed[hub] = sorted[0];
  used.add(sorted[0].id);

  const authorRuns = [...groupBooksByAuthor(sorted.slice(1))]
    .filter((run) => run.books.some((entry) => !used.has(entry.id)))
    .sort((a, b) => b.topScore - a.topScore);

  let cursor = 0;
  for (const run of authorRuns) {
    for (const entry of run.books) {
      if (used.has(entry.id)) continue;
      while (cursor < slots.length && placed[slots[cursor]]) cursor++;
      if (cursor >= slots.length) break;
      placed[slots[cursor]] = entry;
      used.add(entry.id);
      cursor++;
    }
  }

  for (const entry of sorted) {
    if (used.has(entry.id)) continue;
    const empty = slots.find((slot) => !placed[slot]);
    if (empty === undefined) break;
    placed[empty] = entry;
    used.add(entry.id);
  }

  for (let index = 0; index < shape.points.length; index++) {
    if (!placed[index]) {
      const filler = sorted.find((entry) => !used.has(entry.id));
      if (!filler) break;
      placed[index] = filler;
      used.add(filler.id);
    }
  }

  return placed as DiscoverBook[];
}

function groupBooksByAuthor(books: DiscoverBook[]) {
  const byAuthor = new Map<string, DiscoverBook[]>();
  for (const entry of books) {
    const key = normalizeAuthor(entry.author);
    const list = byAuthor.get(key) ?? [];
    list.push(entry);
    byAuthor.set(key, list);
  }
  return [...byAuthor.entries()].map(([author, run]) => ({
    author,
    books: [...run].sort((a, b) => b.score - a.score),
    topScore: Math.max(...run.map((book) => book.score)),
  }));
}

function constellationLinksForGroup(
  ordered: DiscoverBook[],
  shape: ConstellationShape
): SkyLink[] {
  return sparseConstellationLinks(ordered, shape.edges);
}

function pickConstellationShape(
  count: number,
  groupKey: string
): ConstellationShape {
  if (count > 8) return branchedLayout(count, groupKey);

  const capped = Math.min(Math.max(count, 2), 8);
  const pool = SHAPES_BY_COUNT[capped] ?? SHAPES_BY_COUNT[6];
  const base = pool[hashString(groupKey) % pool.length];
  const rotation = (hashString(`${groupKey}:rot`) % 12) * (Math.PI / 18);
  const rotated = {
    points: base.points.map((point) => rotatePoint(point, rotation)),
    edges: base.edges,
  };

  return trimShape(rotated, count);
}

function layoutGroup(
  books: DiscoverBook[],
  groupKey: string
): {
  ordered: DiscoverBook[];
  offsets: Array<{ x: number; y: number }>;
  links: SkyLink[];
} {
  if (books.length === 1) {
    return {
      ordered: books,
      offsets: [{ x: 0, y: 0 }],
      links: [],
    };
  }

  const shape = pickConstellationShape(books.length, groupKey);
  const ordered = orderBooksForShape(books, shape);
  const spacing = MIN_STAR_SPACING;

  const offsets = shape.points.map((point) => ({
    x: point.x * spacing,
    y: point.y * spacing,
  }));

  return {
    ordered,
    offsets,
    links: constellationLinksForGroup(ordered, shape),
  };
}

/** Each group gets its own region; stars and lines follow a fixed template shape. */
export function buildSkyLayout(
  books: DiscoverBook[],
  worldSize = SKY_WORLD_SIZE
): SkyLayout {
  if (books.length === 0) {
    return { positions: {}, links: [], labels: [] };
  }

  const groups = [...groupBooks(books).entries()].sort(([, a], [, b]) => {
    const scoreA = a.reduce((sum, book) => sum + book.score, 0);
    const scoreB = b.reduce((sum, book) => sum + book.score, 0);
    return scoreB - scoreA;
  });

  const positions: Record<string, { x: number; y: number }> = {};
  const links: SkyLink[] = [];
  const labels: SkyLayout["labels"] = [];

  const center = worldSize / 2;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const groupSpacing = MIN_STAR_SPACING * 5;

  groups.forEach(([key, groupBooks], groupIndex) => {
    const { ordered, offsets, links: groupLinks } = layoutGroup(groupBooks, key);

    const radius = groupSpacing * Math.sqrt(groupIndex + 1);
    const theta = groupIndex * golden * 1.1;
    const anchorX = center + Math.cos(theta) * radius;
    const anchorY = center + Math.sin(theta) * radius;

    const placed: Array<{ x: number; y: number }> = [];
    ordered.forEach((book, index) => {
      const offset = offsets[index];
      if (!offset) return;
      const position = {
        x: anchorX + offset.x,
        y: anchorY + offset.y,
      };
      positions[book.id] = position;
      placed.push(position);
    });

    links.push(...groupLinks);

    if (placed.length > 0) {
      const minY = Math.min(...placed.map((point) => point.y));
      const maxY = Math.max(...placed.map((point) => point.y));
      const centerX =
        placed.reduce((sum, point) => sum + point.x, 0) / placed.length;
      labels.push({
        id: key,
        label: constellationLabelForKey(key, ordered),
        x: centerX,
        y: minY - MIN_STAR_SPACING * (maxY - minY > MIN_STAR_SPACING ? 1.35 : 1.05),
      });
    }
  });

  return { positions, links, labels };
}

export function skyBounds(positions: Record<string, { x: number; y: number }>) {
  const coords = Object.values(positions);
  if (coords.length === 0) {
    return { minX: 0, minY: 0, maxX: SKY_WORLD_SIZE, maxY: SKY_WORLD_SIZE };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const { x, y } of coords) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  const pad = MIN_STAR_SPACING;
  return {
    minX: minX - pad,
    minY: minY - pad,
    maxX: maxX + pad,
    maxY: maxY + pad,
  };
}

export function initialViewportTransform(
  positions: Record<string, { x: number; y: number }>,
  viewportWidth: number,
  viewportHeight: number,
  padding = 72
): { pan: { x: number; y: number }; zoom: number } {
  const coords = Object.values(positions);
  if (coords.length === 0 || viewportWidth <= 0 || viewportHeight <= 0) {
    return { pan: { x: 0, y: 0 }, zoom: 1 };
  }

  const bounds = skyBounds(positions);
  const contentW = Math.max(bounds.maxX - bounds.minX, 1);
  const contentH = Math.max(bounds.maxY - bounds.minY, 1);
  const fitZoom = Math.min(
    (viewportWidth - padding * 2) / contentW,
    (viewportHeight - padding * 2) / contentH
  );
  const zoom = Math.max(MIN_SKY_ZOOM, Math.min(fitZoom, 1));

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  return {
    zoom,
    pan: {
      x: viewportWidth / 2 - centerX * zoom,
      y: viewportHeight / 2 - centerY * zoom,
    },
  };
}

export function initialViewportPan(
  positions: Record<string, { x: number; y: number }>,
  viewportWidth: number,
  viewportHeight: number
): { x: number; y: number } {
  return initialViewportTransform(positions, viewportWidth, viewportHeight).pan;
}

export function zoomAtPoint(
  pan: { x: number; y: number },
  zoom: number,
  nextZoom: number,
  focalX: number,
  focalY: number
): { pan: { x: number; y: number }; zoom: number } {
  const clamped = Math.max(MIN_SKY_ZOOM, Math.min(nextZoom, MAX_SKY_ZOOM));
  const worldX = (focalX - pan.x) / zoom;
  const worldY = (focalY - pan.y) / zoom;
  return {
    zoom: clamped,
    pan: {
      x: focalX - worldX * clamped,
      y: focalY - worldY * clamped,
    },
  };
}

export function tagConstellationKeys(
  books: DiscoverBook[],
  tasteGenres: string[] = []
): DiscoverBook[] {
  return books.map((book) => ({
    ...book,
    constellationKey:
      book.constellationKey ?? inferConstellationKey(book, tasteGenres),
  }));
}

// Legacy exports kept for tests
export type ConstellationGroup = {
  id: string;
  label: string;
  books: DiscoverBook[];
  nodes: { bookId: string; localX: number; localY: number }[];
  edges?: Array<[number, number]>;
};

export function buildConstellations(books: DiscoverBook[]): ConstellationGroup[] {
  const groups = groupBooks(books);
  return [...groups.entries()].map(([id, clusterBooks]) => {
    const { ordered, offsets, links } = layoutGroup(clusterBooks, id);
    return {
      id,
      label: constellationLabelForKey(id, ordered),
      books: ordered,
      nodes: ordered.map((book, index) => ({
        bookId: book.id,
        localX: offsets[index]?.x ?? 0,
        localY: offsets[index]?.y ?? 0,
      })),
      edges: links.map((link) => {
        const from = ordered.findIndex((book) => book.id === link.fromId);
        const to = ordered.findIndex((book) => book.id === link.toId);
        return [from, to] as [number, number];
      }).filter(([from, to]) => from >= 0 && to >= 0),
    };
  });
}

export function constellationLinks(
  group: ConstellationGroup
): Array<[string, string]> {
  return sparseConstellationLinks(group.books, group.edges).map((link) => [
    link.fromId,
    link.toId,
  ]);
}
