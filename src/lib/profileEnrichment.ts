import { fetchGoodreadsUrl } from "./goodreadsFetch";

export function parseProfileNameFromHtml(html: string): string | null {
  const match = html.match(/property="og:title"\s+content="([^"]+)"/i);
  const name = match?.[1]?.trim();
  return name || null;
}

export async function fetchProfileNameFromGoodreads(
  userId: string
): Promise<string | null> {
  try {
    const response = await fetchGoodreadsUrl(
      `https://www.goodreads.com/user/show/${userId}`,
      { redirect: "follow", next: { revalidate: 86400 } }
    );

    if (!response.ok) return null;

    const html = await response.text();
    return parseProfileNameFromHtml(html);
  } catch {
    return null;
  }
}
