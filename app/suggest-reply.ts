const relative =
  "(?:mom|mum|dad|mother|father|parent|sister|brother|grandma|grandpa|grandmother|grandfather|baby|child|son|daughter|partner|wife|husband)";
const personalLoss = new RegExp(
  String.raw`\b(?:i|we) (?:just |recently )?lost (?:my|our) ${relative}(?=$|[.!?,;\n]| (?:yesterday|today|last (?:night|week|month|year)|this (?:morning|week|month|year)|\d+ (?:days?|weeks?|months?|years?) ago|to (?:cancer|covid|illness|suicide))\b)` +
    String.raw`|\b(?:my|our) ${relative} (?:has )?(?:died|passed away)\b`,
);
const bereavement =
  /\b(?:passed away|lost a parent|lost a family member|grief|grieving|bereavement|funeral|obituary|condolences|rest in peace|pregnancy loss|infant loss|miscarriage|miscarried|stillbirth|stillborn)\b/;
const commercialCallToAction =
  /\b(?:shop now|buy now|order now|book now|book a demo|use (?:promo )?code|get a free quote|lifetime free)\b|#(?:ad|sponsored)\b/i;
const linkedPromotion =
  /\btry [^.!?\n:]{1,60}\bfree:\s*(?:https?:\/\/)?[\w.-]+\.[a-z]{2,}\b|\byou can find [^.!?\n:]{1,50} here:\s*\S+[?&]utm_(?:source|campaign)=/i;
const advertisedPrice = /\b(?:for only|starting at)\s*(?:[$€£₹]\s*\d|\d[\d.,]*\s*(?:USD|EUR|GBP)\b)/i;
const commercialOffer =
  /\b(?:flash sale|on sale|promo code|limited[- ]time offer|while supplies last|free shipping|open house (?:this|on|today|tomorrow)|listed at|for sale)\b|\b\d+%\s*off\b/i;
const personalShopping =
  /\b(?:i|we) (?:just |recently )?(?:bought|found|saw|picked up|got|am looking for|are looking for)\b|\b(?:i'm|we're) (?:looking for|planning to buy)\b/i;
const firstHome =
  /\b(?:first (?:home|house)\b(?! (?:game|match|opener)\b)|first[- ]time (?:home|house)[- ]buyer(?:s)?\b)/;
const homeMilestone =
  /(?:^|[.!?]\s+)\s*(?:(?:today|yesterday),? )?(?:i|we) (?:(?:just|finally) )?(?:got (?:the|our) keys (?:to|for)|closed on|bought) (?:my|our) first (?:home|house)\b/;
const newBaby =
  /\b(?:(?:i|we) (?:just )?(?:welcomed|had) (?:my|our|a) (?:first |new )?baby(?! shower\b)|(?:my|our) (?:first |new )?baby (?:was born|arrived))\b/;
const newBusiness =
  /\b(?:i|we) (?:just |recently )?(?:started|launched|opened) (?:my|our|a) (?:own |small |new )?business\b/;
const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });

export function isPromotionalPost(postText: string): boolean {
  return commercialCallToAction.test(postText) ||
    linkedPromotion.test(postText) ||
    advertisedPrice.test(postText) ||
    (commercialOffer.test(postText) && !personalShopping.test(postText.replaceAll("’", "'")));
}

function findPostDetail(postText: string, preferQuestion: boolean) {
  const cleanText = postText
    .replace(/\b(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, " ")
    .replace(/(^|\s)[@#][\p{L}\p{N}_.-]+/gu, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const sentences = Array.from(sentenceSegmenter.segment(cleanText), ({ segment }) => segment.trim())
    .filter((sentence) => (sentence.match(/\p{L}[\p{L}\p{N}’'-]*/gu)?.length ?? 0) >= 4);
  const detail = sentences.find((sentence) => sentence.endsWith("?") === preferQuestion) ?? sentences[0];

  if (!detail) return;

  // Quote a short part of the source so the draft does not invent an author detail.
  const excerptWords = detail.split(" ").slice(0, 12).join(" ");
  const excerptEnd = excerptWords.length > 120 ? excerptWords.lastIndexOf(" ", 120) : excerptWords.length;
  if (excerptEnd <= 0) return;

  const excerpt = excerptWords.slice(0, excerptEnd).replace(/^[“"]+|[.?!“”"]+$/g, "");
  return { excerpt, isQuestion: detail.endsWith("?"), truncated: excerptEnd < detail.length };
}

export function suggestReply(postText: string): string {
  const text = postText.toLowerCase().replaceAll("’", "'");

  if (personalLoss.test(text)) {
    return "I’m sorry for your loss. Wishing you and those close to you some comfort.";
  }

  if (bereavement.test(text)) {
    return "That’s a difficult subject. Wishing everyone affected some comfort.";
  }

  const isPromotion = isPromotionalPost(postText);
  const detail = findPostDetail(postText, !isPromotion);

  if (isPromotion) {
    return detail
      ? `You mentioned “${detail.excerpt}${detail.truncated ? "…" : ""}”. Where can readers find the full details of the offer?`
      : "Thanks for sharing the offer. Where can readers find the full details?";
  }

  if (firstHome.test(text) && /\bnegative equity\b/.test(text)) {
    return "The risk of negative equity sounds stressful for first-time buyers. What do you wish more people understood about what those buyers are facing?";
  }

  if (firstHome.test(text) && detail?.isQuestion && /\b(?:costs?|fees?|budget)\b/.test(text)) {
    return "Closing fees and move-in expenses are two costs worth budgeting for. Which costs are you trying to estimate right now?";
  }

  if (firstHome.test(text) && homeMilestone.test(text)) {
    return "Congratulations on your first home! I hope you enjoy making it your own.";
  }

  if (newBaby.test(text)) {
    if (/\b(?:nicu|premature(?:ly)?|intensive care)\b/.test(text)) {
      return "Wishing your family support and comfort right now.";
    }

    return "Congratulations on welcoming your baby! Wishing your family plenty of quiet moments together as you settle in.";
  }

  if (newBusiness.test(text)) {
    return "Congratulations on starting your business! What has surprised you most about getting it off the ground?";
  }

  if (!detail) {
    return "";
  }

  if (detail.isQuestion) {
    const question = `${detail.excerpt}${detail.truncated ? "…" : "?"}`;
    return `You asked, “${question}” What would make an answer useful to you?`;
  }

  const excerpt = `${detail.excerpt}${detail.truncated ? "…" : ""}`;
  return `The part about “${excerpt}” stood out to me. What do you wish more people understood about it?`;
}
