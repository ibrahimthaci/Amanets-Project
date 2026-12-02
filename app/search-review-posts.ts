"use server";

import { MAX_SEARCH_QUERY_LENGTH, searchBluesky, type Post } from "./bluesky";
import { isPromotionalPost, suggestReply } from "./suggest-reply";

export type ReviewPost = Post & { initialDraft: string; isPromotion: boolean };

type ReviewResults =
  | { status: "success"; posts: ReviewPost[]; cursor: string | null }
  | { status: "unavailable" };

export async function searchReviewPosts(query: string, cursor?: string): Promise<ReviewResults> {
  const term = typeof query === "string" ? query.trim() : "";
  if (
    !term ||
    term.length > MAX_SEARCH_QUERY_LENGTH ||
    (cursor !== undefined && (typeof cursor !== "string" || !cursor.trim() || cursor.length > 4096))
  ) {
    return { status: "unavailable" };
  }

  const result = await searchBluesky(term, cursor);
  if (result.status === "unavailable") return result;

  return {
    ...result,
    posts: result.posts.map((post) => ({
      ...post,
      initialDraft: suggestReply(post.text),
      isPromotion: isPromotionalPost(post.text),
    })),
  };
}
