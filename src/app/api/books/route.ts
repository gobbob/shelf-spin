import { NextResponse } from "next/server";
import { fetchShelfFromRss } from "@/lib/goodreads";
import { extractUserId } from "@/lib/userId";

export const maxDuration = 30;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userIdParam = searchParams.get("userId");
  const envUserId = process.env.GOODREADS_USER_ID;
  const userId = extractUserId(userIdParam || "") || envUserId;
  const shelf = searchParams.get("shelf")?.trim() || "to-read";
  const enrichSeries = searchParams.get("enrichSeries") !== "false";
  const enrichGenres = searchParams.get("enrichGenres") !== "false";
  const fresh = searchParams.get("fresh") === "true";

  if (!userId) {
    return NextResponse.json(
      {
        error: "Enter a public Goodreads profile ID or URL.",
      },
      { status: 404 }
    );
  }

  try {
    const books = await fetchShelfFromRss(
      userId,
      shelf,
      enrichSeries,
      fresh,
      enrichGenres
    );
    return NextResponse.json({
      count: books.length,
      shelf,
      books,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch books.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
