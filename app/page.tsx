import { searchBluesky } from "./bluesky";
import { suggestReply } from "./suggest-reply";

const MAX_QUERY_LENGTH = 200;
const EXAMPLES = ["first home", "started my business"];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const invalid = query.length > MAX_QUERY_LENGTH;
  const result = query && !invalid ? await searchBluesky(query) : undefined;

  return (
    <main className="shell">
      <header className="intro">
        <p className="brand">Amanets Project</p>
        <h1>Social Listening Outreach Agent</h1>
        <p>Find public Bluesky posts and review a suggested reply for each one.</p>
      </header>

      <form action="/" method="get" role="search">
        <label htmlFor="query">Keyword, phrase, or hashtag</label>
        <div className="search-row">
          <input
            id="query"
            type="search"
            name="q"
            placeholder='e.g. "first home" or #SmallBusiness'
            defaultValue={query.slice(0, MAX_QUERY_LENGTH)}
            maxLength={MAX_QUERY_LENGTH}
            required
          />
          <button type="submit">Search</button>
        </div>
      </form>
      <nav className="examples" aria-label="Example searches">
        <span>Try</span>
        {EXAMPLES.map((example) => (
          <a key={example} href={`/?${new URLSearchParams({ q: `"${example}"` })}`}>
            {example}
          </a>
        ))}
      </nav>

      {invalid && (
        <p className="status" role="alert">Enter up to {MAX_QUERY_LENGTH} characters.</p>
      )}

      {result?.status === "unavailable" && (
        <p className="status error" role="alert">
          Bluesky couldn’t complete the search. Try again.
        </p>
      )}

      {result?.status === "success" && (
        <section aria-label="Search results">
          {result.posts.length === 0 ? (
            <p className="status">No posts found for this search.</p>
          ) : (
            <ul className="posts">
              {result.posts.map((post, index) => (
                <li key={post.uri}>
                  <article>
                    <h2>@{post.handle}</h2>
                    <p dir="auto">{post.text}</p>
                    <a href={post.url}>View original post</a>
                    <div className="reply">
                      <label htmlFor={`draft-${index}`}>Suggested reply</label>
                      <textarea
                        id={`draft-${index}`}
                        rows={3}
                        defaultValue={suggestReply(post.text)}
                      />
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
