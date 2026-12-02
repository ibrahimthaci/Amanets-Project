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

- **Search.** The Next.js server sends the query to the public `api.bsky.app` search endpoint and requests up to 50 posts. **Load more** reveals 10 more results at a time and retains draft edits. After all loaded results are shown, it requests another batch if Bluesky supplies a cursor. It honors Bluesky’s visibility preference for signed-out visitors and shows each result with the author’s handle, original text, and permalink. Use **Hide promotions** to exclude likely promotions. Empty results and source failures have distinct messages.
- **Suggested replies.** [The TypeScript rules](app/suggest-reply.ts) use the text of each post. They check for bereavement and promotions first, then look for cues such as a first-home costs question, a new baby, or a business launch. For other topics, a short excerpt grounds the follow-up. Posts with little usable text can be drafted manually in the same field. Review and edit the English draft, then use **Copy reply** to copy the current text.

## Known limits

- Bluesky search can return off-topic matches and promotions. The initial sample for `#SmallBusiness` was dominated by promotions.
- The public endpoint returned HTTP 403 for cursor requests during testing. If this happens, the first batch stays available for review.
- The draft rules recognize a small set of English cues and can miss context, sarcasm, or details in attached media. Review each suggestion against its source. Edits can reset when you reload or navigate.
