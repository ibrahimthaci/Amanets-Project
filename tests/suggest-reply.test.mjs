import assert from "node:assert/strict";
import { test } from "node:test";
import { isPromotionalPost, suggestReply } from "../app/suggest-reply.ts";

test("answers the first-home cost question without assuming a purchase", () => {
  const draft = suggestReply("We’re saving for our first home. What costs surprised you?");
  assert.match(draft, /closing fees.*move-in expenses/i);
  assert.doesNotMatch(draft, /congratulations|keys|when I bought|my first home/i);
  assert.match(
    suggestReply("First-time home buyers, what fees surprised you?"),
    /closing fees/i,
  );
  assert.doesNotMatch(
    suggestReply("First-time home buyers worry about fees. How long did closing take?"),
    /move-in expenses/i,
  );
});

test("chooses a concrete detail from a first-home memory and treats it as past", () => {
  const draft = suggestReply(
    "Also, I know information is important. When I bought my first home, minimum wage was $3.35. So there’s that.",
  );
  assert.match(draft, /\$3\.35/);
  assert.match(draft, /minimum wage/i);
  assert.doesNotMatch(draft, /information is important|congratulations|enjoy your new home/i);

  const dated = suggestReply("I bought my first home in 1997. The deposit took me three years.");
  assert.match(dated, /1997|three years/i);
  assert.doesNotMatch(dated, /congratulations/i);
});

test("recognizes getting the keys as a first-home milestone", () => {
  const draft = suggestReply("We got the keys to our first home today!");
  assert.match(draft, /congratulations on your first home/i);
  assert.doesNotMatch(draft, /fees|budget/i);
});

test("treats an ad using first-home terms as an offer", () => {
  for (const text of [
    "Open house Sunday. Could this be your first home? Contact our agent.",
    "Looking for your first home? Open house this Sunday. #ad",
    "Could this be your first home? Contact our agent for pricing.",
    "Our renovated townhouse just hit the market 🎁 OPEN HOUSE Sat Dec 12, 11–1. Could this be your first home?",
  ]) {
    const draft = suggestReply(text);
    assert.equal(isPromotionalPost(text), true);
    assert.match(draft, /open house|listing|property|prospective buyers/i);
    assert.doesNotMatch(draft, /you asked|congratulations|insurance|closing fees|my first home/i);
  }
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
  assert.equal(isPromotionalPost("What should I ask at the open house this Sunday?"), false);
});

test("responds to a family loss with sympathy and no sales offer", () => {
  const draft = suggestReply("My dad passed away last week. I miss him.");
  assert.match(draft, /sorry for your loss/i);
  assert.doesNotMatch(draft, /insurance|policy|offer/i);
  assert.match(suggestReply("I lost my dad last week."), /sorry for your loss/i);
  const recentLoss = suggestReply("I lost my dad this week.");
  assert.match(recentLoss, /sorry for your loss/i);
  assert.doesNotMatch(recentLoss, /\?|insurance|policy|offer/i);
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

test("congratulates a recent business launch and mentions the bookings already made", () => {
  const draft = suggestReply("I started my business 3 weeks ago and am now booked 3 months out.");
  assert.match(draft, /congrats|congratulations/i);
  assert.match(draft, /booked.*(?:3|three) months/i);

  const anotherLaunch = suggestReply("We opened our business 4 days ago and are already booked 6 weeks ahead.");
  assert.match(anotherLaunch, /congrats|congratulations/i);
  assert.match(anotherLaunch, /booked.*(?:6|six) weeks/i);
  assert.match(suggestReply("Today, I started my business!"), /congrats|congratulations/i);
});

test("responds to an old business milestone as a memory", () => {
  for (const year of [1989, 1997]) {
    const draft = suggestReply(`I used those when I started my business in ${year}!`);
    assert.match(draft, /chang|back then|early days/i);
    assert.doesNotMatch(draft, /congrats|congratulations|software|equipment|tools/i);
  }
  assert.doesNotMatch(
    suggestReply("I started my business 18 months ago."),
    /congrats|congratulations/i,
  );
  assert.doesNotMatch(
    suggestReply("Today I was thinking about when I started my business last week."),
    /congrats|congratulations/i,
  );
});

test("addresses the current decision when the launch explains the original purpose", () => {
  const draft = suggestReply(
    "This past spring, I finally made the difficult decision to end lunch service and get back to why I started my business in the first place: to make great pasta.",
  );
  assert.match(draft, /end lunch service/i);
  assert.match(draft, /(?:make|making) great pasta/i);
  assert.doesNotMatch(draft, /congrats|congratulations/i);

  const quoted = suggestReply(
    "“I decided to stop taking custom orders and go back to why I started my business: to design furniture.”",
  );
  assert.match(quoted, /custom orders.*design furniture/i);
  assert.doesNotMatch(quoted, /you decided|your business|congratulations/i);
});

test("keeps a reported business launch with the person quoted", () => {
  const draft = suggestReply("My friend said, ‘I started my business last week.’");
  assert.match(draft, /your friend/i);
  assert.doesNotMatch(draft, /your business|congrats|congratulations/i);
  assert.doesNotMatch(
    suggestReply("“I started my business last week.” — Alex"),
    /your business|congrats|congratulations/i,
  );
});

test("asks about an undated business launch without assuming it is recent", () => {
  const draft = suggestReply("I started my business");
  assert.match(draft, /business/i);
  assert.doesNotMatch(draft, /congrats|congratulations|recent|getting it off the ground/i);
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
  const statement = suggestReply(
    "I know this can be frustrating. I finally repaired the dashboard lights on my old Volvo. That's it. #cars",
  );

  assert.match(question, /service history|independent inspection/i);
  assert.doesNotMatch(question, /when I bought|my car/i);
  assert.match(statement, /repaired the dashboard lights/i);
  assert.doesNotMatch(statement, /can be frustrating|what do you wish more people understood/i);
  assert.notEqual(question, statement);
});

test("does not carry links or tags into the reply and leaves sparse posts for manual review", () => {
  const draft = suggestReply(
    "We restored the tan seats on the old wagon. https://example.com #cars @shop.bsky.social",
  );
  assert.match(draft, /tan seats/i);
  assert.doesNotMatch(draft, /https:|#cars|@shop/i);
  assert.doesNotMatch(
    suggestReply("How to repaint a door. See the tutorial at example.com/guides/repaint."),
    /example\.com/i,
  );
  assert.equal(suggestReply("#cars https://example.com"), "");
});

test("uses a practical detail instead of a guide’s estimated duration", () => {
  const draft = suggestReply(
    "Time needed: 45 minutes. How to Store a Ladder. Call a pro if the ladder has a damaged rung.",
  );
  assert.match(draft, /damaged rung/i);
  assert.doesNotMatch(draft, /45 minutes/i);
});
