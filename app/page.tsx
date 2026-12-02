import Form from "next/form";
import { MAX_SEARCH_QUERY_LENGTH } from "./bluesky";
import { SearchButton } from "./search-button";
import { SearchResults } from "./search-results";
import { searchReviewPosts } from "./search-review-posts";

const EXAMPLES = ["first home", "started my business"];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const invalid = query.length > MAX_SEARCH_QUERY_LENGTH;
  const result = query && !invalid ? await searchReviewPosts(query) : undefined;

  return (
    <main className="shell">
      <header className="intro">
        <p className="brand">Amanets Project</p>
        <h1>Social Listening Outreach Agent</h1>
        <p>Find public Bluesky posts and review a suggested reply for each one.</p>
      </header>

      <Form action="/" role="search">
        <label htmlFor="query">Keyword, phrase, or hashtag</label>
        <div className="search-row">
          <input
            id="query"
            key={query}
            type="search"
            name="q"
            placeholder='e.g. "first home" or #SmallBusiness'
            defaultValue={query.slice(0, MAX_SEARCH_QUERY_LENGTH)}
            maxLength={MAX_SEARCH_QUERY_LENGTH}
            required
          />
          <SearchButton />
        </div>
      </Form>
      <nav className="examples" aria-label="Example searches">
        <span>Try</span>
        {EXAMPLES.map((example) => (
          <a key={example} href={`/?${new URLSearchParams({ q: `"${example}"` })}`}>
            {example}
          </a>
        ))}
      </nav>

      {invalid && (
        <p className="status" role="alert">Enter up to {MAX_SEARCH_QUERY_LENGTH} characters.</p>
      )}

      {result?.status === "unavailable" && (
        <p className="status error" role="alert">
          Bluesky couldn’t complete the search. Try again.
        </p>
      )}

      {result?.status === "success" && (
        <SearchResults
          key={JSON.stringify([query, result.cursor, result.posts.map((post) => post.uri)])}
          query={query}
          initialPosts={result.posts}
          initialCursor={result.cursor}
        />
      )}
    </main>
  );
}
