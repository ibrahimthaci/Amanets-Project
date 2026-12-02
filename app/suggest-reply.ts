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
  /\b(?:flash sale|on sale|promo code|limited[- ]time offer|while supplies last|free shipping|listed at|for sale)\b|\b\d+%\s*off\b/i;
const personalShopping =
  /\b(?:i|we) (?:just |recently )?(?:bought|found|saw|picked up|got|am looking for|are looking for)\b|\b(?:i'm|we're) (?:looking for|planning to buy)\b/i;
const firstHome =
  /\b(?:first (?:home|house)\b(?! (?:game|match|opener)\b)|first[- ]time (?:home|house)[- ]buyer(?:s)?\b)/i;
const scheduledOpenHouse =
  /(?:^|[.!?\n]|\p{Extended_Pictographic})\s*open house\s*[:–—-]?\s*(?:(?:this|next|on)\s+)?(?:today|tomorrow|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/iu;
const propertySalesPrompt =
  /(?:^|[.!?\n])\s*(?:(?:contact|call|message|text) (?:our|the) (?:listing )?agent|(?:book|schedule) (?:a|your) (?:showing|viewing|tour))\b|\b(?:we['’]re|we are|now|just|newly) listed\b/i;
const propertyContext = /\b(?:open house|property|listing|real estate|bedrooms?|realtor|townhouse|condo)\b/i;
const homeMilestone =
  /^\s*(?:(?:today|yesterday),? )?(?:i|we) (?:(?:just|finally) )?(?:got (?:the|our) keys (?:to|for)|closed on|bought) (?:my|our) first (?:home|house)\b/;
const newBaby =
  /\b(?:(?:i|we) (?:just )?(?:welcomed|had) (?:my|our|a) (?:first |new )?baby(?! shower\b)|(?:my|our) (?:first |new )?baby (?:was born|arrived))\b/;
const businessStart =
  /\b(?:i|we) (?:(just|recently|first) )?(?:started|launched|opened) (?:my|our|a) (?:own |small |new )?business\b/i;
const shortTimeAgo = /^(\d+) (days?|weeks?|months?) ago\b/i;
const recentDate = /^(?:today|yesterday|(?:this|last) (?:week|month))\b/i;
const concreteValue =
  /\p{Sc}\s*\d|\b(?:19|20)\d{2}\b|\b\d+(?:[.,]\d+)?\s*(?:%|(?:minutes?|hours?|days?|weeks?|months?|years?|miles?|kilometers?)\b)/u;
const firsthandAction =
  /\b(?:i|we) (?:(?:just|first|finally|recently) )?(?:bought|sold|got|closed|started|launched|opened|found|tried|used|repaired|fixed|restored|built|learned|switched|made|saved|paid|spent|moved|ran|went|worked|lost)\b/i;
const lookingBack =
  /\b(?:when (?:i|we)|back (?:then|in)|used to|(?:days?|weeks?|months?|years?|decades?) ago|last (?:year|decade)|(?:in|since) (?:19|20)\d{2})\b/i;
const practicalAdvice = /\b(?:call a (?:pro|professional) if|check whether|start by|make sure)\b/i;
const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });

function isPropertyPromotion(text: string): boolean {
  return scheduledOpenHouse.test(text) ||
    (propertySalesPrompt.test(text) && (firstHome.test(text) || propertyContext.test(text)));
}

export function isPromotionalPost(postText: string): boolean {
  return isPropertyPromotion(postText) ||
    commercialCallToAction.test(postText) ||
    linkedPromotion.test(postText) ||
    advertisedPrice.test(postText) ||
    (commercialOffer.test(postText) && !personalShopping.test(postText.replaceAll("’", "'")));
}

function findPostDetail(postText: string, preferQuestion: boolean) {
  const cleanText = postText
    .replace(/\b(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:[\w-]+\.)+[a-z]{2,}\/\S+/gi, " ")
    .replace(/(^|\s)[@#][\p{L}\p{N}_.-]+/gu, "$1")
    .trim();
  const sentences = Array.from(sentenceSegmenter.segment(cleanText), ({ segment }) => segment.trim())
    .map((sentence) => ({
      sentence: sentence.replace(/\s+/g, " "),
      isQuestion: /\?["”'’]?$/.test(sentence),
    }))
    .filter(({ sentence, isQuestion }) =>
      (sentence.match(/\p{L}[\p{L}\p{N}’'-]*/gu)?.length ?? 0) >= (isQuestion ? 2 : 4),
    );
  const preferred = sentences.filter(({ isQuestion }) => isQuestion === preferQuestion);
  // Keep question intent ahead of interesting figures, then favor evidence over a generic opener.
  const [detail] = (preferred.length ? preferred : sentences)
    .map((candidate) => ({
      ...candidate,
      score: Number(concreteValue.test(candidate.sentence)) * 4 +
        Number(practicalAdvice.test(candidate.sentence)) * 3 +
        Number(firsthandAction.test(candidate.sentence)) * 2 +
        Number(lookingBack.test(candidate.sentence)) -
        Number(/^(?:time needed|estimated time):/i.test(candidate.sentence)) * 6,
    }))
    .sort((a, b) => b.score - a.score);
  if (!detail) return;

  // Quote a short part of the source so the draft does not invent an author detail.
  const excerptWords = detail.sentence.split(" ").slice(0, 16).join(" ");
  const excerptEnd = excerptWords.length > 120 ? excerptWords.lastIndexOf(" ", 120) : excerptWords.length;
  if (excerptEnd <= 0) return;

  const excerpt = excerptWords.slice(0, excerptEnd).replace(/^[“"]+|[.?!“”"]+$/g, "");
  return { ...detail, excerpt: excerpt + (excerptEnd < detail.sentence.length ? "…" : "") };
}

function suggestBusinessReply(postText: string) {
  const start = businessStart.exec(postText);
  if (!start) return;
  const context = sentenceSegmenter.segment(postText).containing(start.index);
  if (!context) return;

  const offset = start.index - context.index;
  const before = context.segment.slice(0, offset).trim();
  const after = context.segment.slice(offset + start[0].length).trim();
  const friend = /\bmy friend (?:said|wrote|told me)(?:\s+that)?[,:"“‘'\s]*$/i.test(before);
  const quoted = /^["“‘']/.test(postText.trimStart()) || /["“‘']$/.test(before) ||
    /\b(?:said|wrote|posted|told me|told us)(?:[,\s:]|\s+that)*$/i.test(before);

  // When the start explains a later decision, reply to the decision and its stated purpose.
  const decision = /\b(?:decision|decided) to ([^.!?:]+?) and (?:get back to|go back to|return to) why$/i.exec(before)?.[1];
  const purpose = /^(?:in the first place\s*)?:\s*(?:to\s+)?([^.!?;"”\n]+)/i.exec(after)?.[1]?.trim();
  if (decision && purpose) {
    return quoted
      ? `The decision to ${decision} so they could ${purpose} stood out. What drew you to that story?`
      : `You decided to ${decision} so you could ${purpose}. What helped you make that change?`;
  }

  if (friend) return "Thanks for sharing your friend’s story. What stood out to you about it?";
  if (quoted) return "What stood out to you about the experience described in that quote?";

  const year = /^(?:in|back in)\s+((?:19|20)\d{2})\b/i.exec(after)?.[1];
  if (year) return `What has changed the most since you started the business in ${year}?`;

  // A recent date must modify a firsthand launch, rather than a mention inside another statement.
  const duration = shortTimeAgo.exec(after);
  const recentDuration = duration && Number(duration[1]) <= (
    /^day/i.test(duration[2]) ? 31 : /^week/i.test(duration[2]) ? 4 : 1
  );
  const beforeDate = recentDate.exec(before)?.[0] === before.replace(/,$/, "");
  const recentStart = duration ? recentDuration :
    /^(?:just|recently)$/i.test(start[1] ?? "") || beforeDate || recentDate.test(after);
  if ((!before || beforeDate) && recentStart) {
    const bookings = /\b(?:and (?:am|are)|i(?: am|['’]m)|we(?: are|['’]re)) (?:now |already )?booked(?: up)? (\d+ (?:days?|weeks?|months?)) (?:out|ahead|in advance)\b/i.exec(after)?.[1];
    return bookings
      ? `Congratulations on starting your business! Being booked ${bookings} ahead already is a big milestone.`
      : "Congratulations on starting your business! What was the first step that made it feel real?";
  }

  if (lookingBack.test(context.segment)) {
    return "What has changed most since those early days of the business?";
  }

  if (!before && /^[.!]*$/.test(after)) {
    return "What first made you want to start your business?";
  }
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

  if (isPromotion) {
    if (/\bopen house\b/i.test(postText)) {
      return "Thanks for sharing the open house. What should prospective buyers know before visiting?";
    }

    if (isPropertyPromotion(postText)) {
      return "Thanks for sharing the listing. Is there anything prospective buyers should know about the property?";
    }

    const detail = findPostDetail(postText, false);
    return detail
      ? `For readers considering the offer, what should they know about “${detail.excerpt}”?`
      : "Thanks for sharing the offer. Where can readers find the full details?";
  }

  const detail = findPostDetail(postText, true);

  if (firstHome.test(text) && /\bnegative equity\b/.test(text)) {
    return "Negative equity is a tough position for first-time buyers. What options do you see for buyers facing it?";
  }

  if (firstHome.test(text) && detail?.isQuestion && /\b(?:costs?|fees?|budget(?:ing)?)\b/i.test(detail.sentence)) {
    return "Closing fees and move-in expenses are two things worth budgeting for. Have you had a chance to ask for a breakdown of the closing costs?";
  }

  if (Array.from(sentenceSegmenter.segment(text)).some(
    ({ segment }) => homeMilestone.test(segment) && !lookingBack.test(segment),
  )) {
    return "Congratulations on your first home!";
  }

  if (newBaby.test(text)) {
    if (/\b(?:nicu|premature(?:ly)?|intensive care)\b/.test(text)) {
      return "Wishing your family support and comfort right now.";
    }

    return "Congratulations on welcoming your baby! Wishing your family plenty of quiet moments together as you settle in.";
  }

  const businessReply = suggestBusinessReply(postText);
  if (businessReply) return businessReply;

  if (!detail) {
    return "";
  }

  if (detail.isQuestion) {
    if (/\b(?:check|look for|inspect)\b.*\b(?:before buying|when buying|shopping for|looking at)\b.*\bused (?:car|vehicle)\b/i.test(detail.sentence)) {
      return "Start with the service history and ask for an independent inspection before committing.";
    }
    return `On your question about “${detail.excerpt}”, is there a specific situation you’re trying to work through?`;
  }

  if (firsthandAction.test(detail.sentence)) {
    return lookingBack.test(detail.sentence)
      ? `“${detail.excerpt}” puts that experience in perspective. What do you remember most about that time?`
      : `Thanks for sharing how it went, especially “${detail.excerpt}”. What was the hardest part?`;
  }

  if (/^(?:how to|a guide to|tips for)\b/i.test(detail.sentence)) {
    return `Your guide mentions “${detail.excerpt}”. Which step would you suggest a beginner start with?`;
  }

  if (practicalAdvice.test(detail.sentence)) {
    return `Your advice to “${detail.excerpt}” is helpful. What’s one thing people often overlook here?`;
  }

  return `On your point about “${detail.excerpt}”, is there an example that helps put it in context?`;
}
