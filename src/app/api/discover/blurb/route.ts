import { NextResponse } from "next/server";
import { excerptBlurb, openLibraryWorkId } from "@/lib/discoverBlurb";

type CatalogEdition = { description?: unknown; languages?: Array<{ key: string }> };

export async function GET(request: Request) {
  const workId = openLibraryWorkId(new URL(request.url).searchParams.get("work") ?? "");
  if (!workId) return NextResponse.json({ error: "Invalid Open Library work ID." }, { status: 400 });

  try {
    const url = `https://openlibrary.org/works/${workId}`;
    const options = {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    };
    const response = await fetch(`${url}.json`, options);
    if (response.status === 404) return NextResponse.json({ blurb: null });
    if (!response.ok) throw new Error("Could not load the catalog entry.");

    const work = await response.json() as { description?: unknown };
    const blurb = excerptBlurb(work.description);
    if (blurb) return NextResponse.json({ blurb });

    const editions = await fetch(`${url}/editions.json?limit=12`, options);
    if (!editions.ok) return NextResponse.json({ blurb: null });

    const { entries = [] } = await editions.json() as { entries?: CatalogEdition[] };
    const englishBlurbs = entries
      .filter(({ languages }) => languages?.some(({ key }) => key === "/languages/eng"))
      .map(({ description }) => excerptBlurb(description));
    const unlabelled = entries
      .filter(({ languages }) => !languages?.length)
      .map(({ description }) => excerptBlurb(description));

    return NextResponse.json({ blurb: [...englishBlurbs, ...unlabelled].find(Boolean) ?? null });
  } catch {
    return NextResponse.json({ error: "Could not load the book blurb." }, { status: 502 });
  }
}
