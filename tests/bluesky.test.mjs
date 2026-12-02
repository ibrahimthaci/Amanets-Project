import assert from "node:assert/strict";
import { test } from "node:test";
import { searchBluesky } from "../app/bluesky.ts";

test("sends the hashtag as the query and honors logged-out visibility", async (t) => {
  const publicPost = {
    uri: "at://did:plc:public/app.bsky.feed.post/example",
    author: { did: "did:plc:public", handle: "public.example.com" },
    record: { text: "Public text." },
  };
  const hiddenPost = {
    ...publicPost,
    uri: "at://did:plc:hidden/app.bsky.feed.post/example",
    author: {
      did: "did:plc:hidden",
      handle: "hidden.example.com",
      labels: [{ val: "!no-unauthenticated" }],
    },
    record: { text: "Hidden text." },
  };

  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.hostname, "api.bsky.app");
    assert.equal(url.searchParams.get("q"), "#SmallBusiness");
    const malformedPost = { ...publicPost, uri: 42 };
    const unreadableLabels = {
      ...hiddenPost,
      author: { ...hiddenPost.author, labels: { val: "!no-unauthenticated" } },
    };
    return Response.json({
      posts: [malformedPost, publicPost, publicPost, unreadableLabels, hiddenPost],
      cursor: "next batch",
    });
  });

  assert.deepEqual(await searchBluesky("#SmallBusiness"), {
    status: "success",
    cursor: "next batch",
    posts: [{
      uri: publicPost.uri,
      handle: publicPost.author.handle,
      text: publicPost.record.text,
      url: "https://bsky.app/profile/did:plc:public/post/example",
    }],
  });
});

test("distinguishes zero results from a Bluesky failure", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ posts: [] }));
  assert.deepEqual(await searchBluesky("nothing"), { status: "success", posts: [], cursor: null });

  fetch.mock.mockImplementation(async () => new Response("Unavailable", { status: 503 }));
  assert.deepEqual(await searchBluesky("outage"), { status: "unavailable" });

  fetch.mock.mockImplementation(async () => { throw new Error("Network error"); });
  assert.deepEqual(await searchBluesky("offline"), { status: "unavailable" });
});

test("passes an opaque cursor to Bluesky and stops when the service repeats it", async (t) => {
  const cursor = "next+/=: page";
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.searchParams.get("q"), "#cars");
    assert.equal(url.searchParams.get("cursor"), cursor);
    assert.equal(url.searchParams.get("limit"), "50");
    return Response.json({ posts: [], cursor });
  });

  assert.deepEqual(await searchBluesky("#cars", cursor), {
    status: "success",
    posts: [],
    cursor: null,
  });
});
