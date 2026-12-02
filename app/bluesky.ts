const SEARCH_ENDPOINT = "https://api.bsky.app/xrpc/app.bsky.feed.searchPosts";
export const MAX_SEARCH_QUERY_LENGTH = 200;

type BlueskyPost = {
  uri?: string;
  author?: {
    did?: string;
    handle?: string;
    labels?: { val: string; neg?: boolean }[];
  };
  record?: { text?: string };
};

export type Post = { uri: string; handle: string; text: string; url: string };

type SearchResult =
  | { status: "success"; posts: Post[]; cursor: string | null }
  | { status: "unavailable" };

export async function searchBluesky(query: string, cursor?: string): Promise<SearchResult> {
  const url = new URL(SEARCH_ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "50");
  if (cursor) url.searchParams.set("cursor", cursor);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      return { status: "unavailable" };
    }

    const data: { posts?: BlueskyPost[]; cursor?: unknown } = await response.json();
    if (!Array.isArray(data?.posts)) {
      return { status: "unavailable" };
    }

    const seen = new Set<string>();
    const posts = data.posts.flatMap((post): Post[] => {
      const author = post?.author;
      const text = post?.record?.text;
      const uri = post?.uri;
      if (
        typeof uri !== "string" ||
        seen.has(uri) ||
        typeof author?.handle !== "string" ||
        !author.handle.trim() ||
        typeof text !== "string" ||
        !text.trim()
      ) {
        return [];
      }

      const match = uri.match(
        /^at:\/\/(did:[a-z0-9]+:[a-zA-Z0-9._:%-]+)\/app\.bsky\.feed\.post\/([a-zA-Z0-9._:~-]+)$/,
      );
      if (!match || match[1] !== author.did) {
        return [];
      }

      // Bluesky asks public apps to honor this account label even on API results.
      const labels = author.labels;
      if (
        labels !== undefined &&
        (!Array.isArray(labels) ||
          labels.some((label) => label?.val === "!no-unauthenticated" && !label.neg))
      ) {
        return [];
      }

      seen.add(uri);
      return [{
        uri,
        handle: author.handle,
        text,
        url: `https://bsky.app/profile/${author.did}/post/${match[2]}`,
      }];
    });

    const nextCursor = typeof data.cursor === "string" &&
      data.cursor.trim() && data.cursor.length <= 4096 && data.cursor !== cursor
      ? data.cursor
      : null;

    return { status: "success", posts, cursor: nextCursor };
  } catch {
    return { status: "unavailable" };
  }
}
