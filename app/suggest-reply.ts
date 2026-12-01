const relative =
  "(?:mom|mum|dad|mother|father|parent|sister|brother|grandma|grandpa|grandmother|grandfather|baby|child|son|daughter|partner|wife|husband)";
const personalLoss = new RegExp(
  String.raw`\b(?:i|we) (?:just |recently )?lost (?:my|our) ${relative}\b(?!'s| (?:weight|teeth|tooth)\b)` +
    String.raw`|\b(?:my|our) ${relative} (?:has )?(?:died|passed away)\b`,
);
const bereavement =
  /\b(?:passed away|lost a parent|lost a family member|grief|grieving|bereavement|funeral|obituary|condolences|rest in peace|pregnancy loss|infant loss|miscarriage|miscarried|stillbirth|stillborn)\b/;
const promotion =
  /\b(?:flash sale|on sale|shop now|buy now|order now|book now|promo code|use code|limited[- ]time offer|while supplies last|free shipping|open house|listed at|for sale)\b|\b\d+%\s*off\b|#(?:ad|sponsored)\b/;
const firstHome = /\bfirst (?:home|house)\b(?! (?:game|match|opener)\b)/;
const homeMilestone =
  /(?:^|[.!?]\s+)\s*(?:(?:today|yesterday),? )?(?:i|we) (?:(?:just|finally) )?(?:got (?:the|our) keys (?:to|for)|closed on|bought) (?:my|our) first (?:home|house)\b/;
const newBaby =
  /\b(?:(?:i|we) (?:just )?(?:welcomed|had) (?:my|our|a) (?:first |new )?baby(?! shower\b)|(?:my|our) (?:first |new )?baby (?:was born|arrived))\b/;
const newBusiness =
  /\b(?:i|we) (?:just |recently )?(?:started|launched|opened) (?:my|our|a) (?:own |small |new )?business\b/;

export function suggestReply(postText: string): string {
  const text = postText.toLowerCase().replaceAll("’", "'");
  const asksQuestion = text.includes("?");

  if (personalLoss.test(text)) {
    return "I’m sorry for your loss. Wishing you and those close to you some comfort.";
  }

  if (bereavement.test(text)) {
    return "That’s a difficult subject. Wishing everyone affected some comfort.";
  }

  if (promotion.test(text)) {
    return "Thanks for sharing the offer. Where can readers find the full details?";
  }

  if (firstHome.test(text) && /\bnegative equity\b/.test(text)) {
    return "The risk of negative equity sounds stressful for first-time buyers. What do you wish more people understood about what those buyers are facing?";
  }

  if (firstHome.test(text) && asksQuestion && /\b(?:costs?|fees?|budget)\b/.test(text)) {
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

  if (asksQuestion) {
    return "What part of the question would you most like to talk through?";
  }

  return "Thanks for sharing this. What would you add for someone learning about it?";
}
