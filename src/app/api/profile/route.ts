import { NextResponse } from "next/server";
import { fetchProfileNameFromGoodreads } from "@/lib/profileEnrichment";
import { extractUserId } from "@/lib/userId";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = extractUserId(searchParams.get("userId") || "");

  if (!userId) {
    return NextResponse.json(
      { error: "Enter a public Goodreads profile ID or URL." },
      { status: 400 }
    );
  }

  const name = await fetchProfileNameFromGoodreads(userId);

  if (!name) {
    return NextResponse.json(
      { error: "Could not load profile name." },
      { status: 404 }
    );
  }

  return NextResponse.json({ userId, name });
}
