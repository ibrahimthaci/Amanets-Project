"use client";

import { useState, useTransition } from "react";
import { ReplyEditor } from "./reply-editor";
import { searchReviewPosts, type ReviewPost } from "./search-review-posts";

type SearchResultsProps = {
  query: string;
  initialPosts: ReviewPost[];
  initialCursor: string | null;
};

const POSTS_PER_PAGE = 10;

export function SearchResults({ query, initialPosts, initialCursor }: SearchResultsProps) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [displayLimit, setDisplayLimit] = useState(POSTS_PER_PAGE);
  const [hidePromotions, setHidePromotions] = useState(false);
  const [notice, setNotice] = useState("");
  const [isLoadingMore, startTransition] = useTransition();
  const matchingPosts = hidePromotions ? posts.filter((post) => !post.isPromotion) : posts;
  const visibleCount = Math.min(displayLimit, matchingPosts.length);
  const visiblePosts = new Set(matchingPosts.slice(0, visibleCount).map((post) => post.uri));
  const hasMoreLoadedPosts = visibleCount < matchingPosts.length;

  function loadMore() {
    if (isLoadingMore) return;
    setNotice("");
    if (hasMoreLoadedPosts) {
      setDisplayLimit(visibleCount + POSTS_PER_PAGE);
      return;
    }
    if (!cursor) return;
    startTransition(async () => {
      try {
        const page = await searchReviewPosts(query, cursor);
        if (page.status === "success") {
          const existing = new Set(posts.map((post) => post.uri));
          const nextPosts = page.posts.filter((post) => !existing.has(post.uri));
          setPosts([...posts, ...nextPosts]);
          setCursor(page.cursor);
          setDisplayLimit((limit) => Math.max(limit, visibleCount + POSTS_PER_PAGE));
          if (!nextPosts.length) setNotice("This batch added no new public posts.");
          return;
        }
      } catch {
        // Retain the current results and cursor so the next page can be retried.
      }
      setNotice("Couldn’t load more posts. Try again.");
    });
  }

  return (
    <section aria-label="Search results">
      {posts.length === 0 ? (
        <p className="status">
          {cursor ? "No public posts in this batch." : "No posts found for this search."}
        </p>
      ) : (
        <>
          <div className="results-controls">
            <label className="results-filter">
              <input
                type="checkbox"
                checked={hidePromotions}
                onChange={(event) => setHidePromotions(event.target.checked)}
              />
              Hide promotions
            </label>
            <span role="status">
              Showing {visibleCount} of {matchingPosts.length} loaded {matchingPosts.length === 1 ? "post" : "posts"}
            </span>
          </div>
          {visibleCount === 0 && (
            <p className="status">All results appear promotional. Turn off Hide promotions to see them.</p>
          )}
          <ul className="posts">
            {posts.map((post) => (
              <li key={post.uri} hidden={!visiblePosts.has(post.uri)}>
                <article>
                  <h2>@{post.handle}</h2>
                  <p dir="auto">{post.text}</p>
                  <a href={post.url}>View original post</a>
                  <ReplyEditor initialDraft={post.initialDraft} />
                </article>
              </li>
            ))}
          </ul>
        </>
      )}
      {(hasMoreLoadedPosts || cursor || notice) && (
        <div className="load-more">
          {(hasMoreLoadedPosts || cursor) && (
            <button type="button" disabled={isLoadingMore} onClick={loadMore}>
              {isLoadingMore ? "Loading more…" : "Load more"}
            </button>
          )}
          <span role="status">{notice}</span>
        </div>
      )}
    </section>
  );
}
