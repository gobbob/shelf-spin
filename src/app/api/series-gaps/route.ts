import { NextResponse } from "next/server";
import { analyzeSeriesGaps } from "@/lib/shelfAggregate";
import { DEFAULT_CONSUMED_SHELVES } from "@/lib/settings";
import { extractUserId } from "@/lib/userId";

export const maxDuration = 60;

function parseConsumedShelves(raw: string | null): string[] {
  if (!raw?.trim()) return [...DEFAULT_CONSUMED_SHELVES];
  return raw
    .split(",")
    .map((shelf) => shelf.trim())
    .filter(Boolean);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userIdParam = searchParams.get("userId");
  const envUserId = process.env.GOODREADS_USER_ID;
  const userId = extractUserId(userIdParam || "") || envUserId;
  const spinShelf = searchParams.get("spinShelf")?.trim() || "to-read";
  const consumedShelves = parseConsumedShelves(
    searchParams.get("consumedShelves")
  );
  const useAllShelfFeed = searchParams.get("useAllShelfFeed") !== "false";
  const fresh = searchParams.get("fresh") === "true";

  if (!userId) {
    return NextResponse.json(
      { error: "Enter a public Goodreads profile ID or URL." },
      { status: 404 }
    );
  }

  try {
    const analysis = await analyzeSeriesGaps(
      userId,
      spinShelf,
      consumedShelves,
      useAllShelfFeed,
      fresh
    );

    return NextResponse.json({
      spinShelf,
      consumedShelves,
      ...analysis,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to analyze series gaps.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
