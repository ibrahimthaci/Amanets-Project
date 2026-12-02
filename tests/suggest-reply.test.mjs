import assert from "node:assert/strict";
import { test } from "node:test";
import { isPromotionalPost, suggestReply } from "../app/suggest-reply.ts";

test("answers the first-home cost question without assuming a purchase", () => {
  const draft = suggestReply("We’re saving for our first home. What costs surprised you?");
  assert.match(draft, /closing fees.*move-in expenses/i);
  assert.match(draft, /which costs/i);
  assert.doesNotMatch(draft, /congratulations|keys/i);
  assert.match(
    suggestReply("First-time home buyers, what fees surprised you?"),
    /closing fees/i,
  );
});

test("recognizes getting the keys as a first-home milestone", () => {
  const draft = suggestReply("We got the keys to our first home today!");
  assert.match(draft, /congratulations on your first home/i);
  assert.doesNotMatch(draft, /fees|budget/i);
});

test("treats an ad using first-home terms as an offer", () => {
  const draft = suggestReply("Looking for your first home? Open house this Sunday. #ad");
  assert.match(draft, /open house this Sunday.*full details.*the offer/i);
  assert.doesNotMatch(draft, /congratulations|insurance/i);
});

test("flags clear offers while preserving personal shopping discussions", () => {
  assert.equal(isPromotionalPost("Book a demo of our invoicing app. #SmallBusiness"), true);
  assert.equal(isPromotionalPost("Flash sale on car parts this weekend!"), true);
  assert.equal(isPromotionalPost("Try 3 website checks free: https://example.com/try"), true);
  assert.equal(isPromotionalPost("Want a portrait? Get one for only $3!"), true);
  assert.equal(isPromotionalPost("You can find Maqron here: maqron.dev?utm_source=bluesky"), true);
  assert.equal(isPromotionalPost("You can find the study here: https://example.com/paper"), false);
  assert.equal(isPromotionalPost("I found a stroller on sale yesterday. Has anyone used it?"), false);
  assert.equal(isPromotionalPost("What should I ask at an open house as a first-time buyer?"), false);
});

test("responds to a family loss with sympathy and no sales offer", () => {
  const draft = suggestReply("My dad passed away last week. I miss him.");
  assert.match(draft, /sorry for your loss/i);
  assert.doesNotMatch(draft, /insurance|policy|offer/i);
  assert.match(suggestReply("I lost my dad last week."), /sorry for your loss/i);
});

test("responds to the first-home buyers' risk without assuming it is the author's situation", () => {
  const draft = suggestReply(
    "First home buyers who saved for a deposit are now close to negative equity.",
  );
  assert.match(draft, /negative equity.*first-time buyers/i);
  assert.doesNotMatch(draft, /your mortgage|your deposit|insurance/i);
});

test("acknowledges an explicit birth announcement", () => {
  assert.match(suggestReply("We just welcomed our first baby!"), /congratulations.*your baby/i);
  assert.doesNotMatch(suggestReply("We just had a baby shower."), /your baby/i);
});

test("responds gently when a birth announcement mentions loss or intensive care", () => {
  for (const text of [
    "Our baby was born stillborn last month.",
    "Our baby was born prematurely last night.",
    "We just welcomed our baby and they are in the NICU.",
  ]) {
    const draft = suggestReply(text);
    assert.match(draft, /comfort/i);
    assert.doesNotMatch(draft, /congratulations|insurance/i);
  }
});

test("does not turn ambiguous phrasing into a life event", () => {
  assert.doesNotMatch(suggestReply("How much did your first home game cost?"), /closing fees/i);
  assert.doesNotMatch(suggestReply("We haven’t got the keys to our first home."), /congratulations/i);
  assert.doesNotMatch(suggestReply("We bought furniture for our first home."), /congratulations/i);
  assert.doesNotMatch(suggestReply("If we closed on our first home today, I’d be shocked."), /congratulations/i);
  assert.doesNotMatch(suggestReply("I lost my dad’s phone."), /sorry for your loss/i);
  assert.doesNotMatch(suggestReply("I lost my dad at the mall, then found him near the exit."), /sorry for your loss/i);
  assert.doesNotMatch(suggestReply("I lost my baby weight."), /sorry for your loss/i);
});

test("grounds drafts for unrelated search results in different details", () => {
  const question = suggestReply("What should I check before buying a used car? #cars");
  const statement = suggestReply("I finally repaired the dashboard lights on my old Volvo. #cars");

  assert.match(question, /before buying a used car\?/i);
  assert.match(statement, /repaired the dashboard lights/i);
  assert.notEqual(question, statement);
});

test("does not carry links or tags into the reply and leaves sparse posts for manual review", () => {
  const draft = suggestReply(
    "We restored the tan seats on the old wagon. https://example.com #cars @shop.bsky.social",
  );
  assert.match(draft, /tan seats/i);
  assert.doesNotMatch(draft, /https:|#cars|@shop/i);
  assert.equal(suggestReply("#cars https://example.com"), "");
});
