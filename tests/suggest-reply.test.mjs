import assert from "node:assert/strict";
import { test } from "node:test";
import { suggestReply } from "../app/suggest-reply.ts";

test("answers the first-home cost question without assuming a purchase", () => {
  const draft = suggestReply("We’re saving for our first home. What costs surprised you?");
  assert.match(draft, /closing fees.*move-in expenses/i);
  assert.match(draft, /which costs/i);
  assert.doesNotMatch(draft, /congratulations|keys/i);
});

test("recognizes getting the keys as a first-home milestone", () => {
  const draft = suggestReply("We got the keys to our first home today!");
  assert.match(draft, /congratulations on your first home/i);
  assert.doesNotMatch(draft, /fees|budget/i);
});

test("treats an ad using first-home terms as an offer", () => {
  const draft = suggestReply("Looking for your first home? Open house this Sunday. #ad");
  assert.match(draft, /the offer.*full details/i);
  assert.doesNotMatch(draft, /congratulations|insurance/i);
});

test("responds to a family loss with sympathy and no sales offer", () => {
  const draft = suggestReply("My dad passed away last week. I miss him.");
  assert.match(draft, /sorry for your loss/i);
  assert.doesNotMatch(draft, /insurance|policy|offer/i);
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
  assert.doesNotMatch(suggestReply("I lost my baby weight."), /sorry for your loss/i);
});
