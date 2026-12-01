# Amanets Project

A social listening outreach agent for finding public Bluesky posts and reviewing editable reply suggestions.

## Run locally

Use Node.js 24 and npm.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm test` for the draft and search tests and `npm run build` for a production build.

## How it works

- **Search.** The Next.js server sends the query to the public `api.bsky.app` search endpoint and requests up to 10 posts. It honors Bluesky’s visibility preference for signed-out visitors and shows each result with the author’s handle, original text, and permalink. Empty results and source failures have distinct messages.
- **Suggested replies.** [The TypeScript rules](app/suggest-reply.ts) use the text of each post. They check for bereavement and promotions first, then look for cues such as a first-home costs question, a new baby, or a business launch. The fallback asks a neutral follow-up. Drafts are in English and editing happens in the page. The workflow ends at human review.

## Known limits

- Bluesky search can return off-topic matches and promotions. The initial sample for `#SmallBusiness` was dominated by promotions.
- The draft rules recognize a small set of English cues and can miss context, sarcasm, or details in attached media. Review each suggestion against its source. Edits can reset when you reload or navigate.
