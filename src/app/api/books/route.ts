import { NextResponse } from "next/server";
import { fetchWantToReadFromRss } from "@/lib/goodreads";
import { extractUserId } from "@/lib/userId";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userIdParam = searchParams.get("userId");
  const envUserId = process.env.GOODREADS_USER_ID;
  const userId = extractUserId(userIdParam || "") || envUserId;

  if (!userId) {
    return NextResponse.json(
      {
        error: "Enter a public Goodreads profile ID or URL.",
      },
      { status: 404 }
    );
  }

  try {
    const books = await fetchWantToReadFromRss(userId);
    return NextResponse.json({
      count: books.length,
      books,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch books.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
