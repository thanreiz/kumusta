// Rule-based risk check. Plain code, no AI and no network, so the hotline shows at once.
// Tiers follow data/RESEARCH.md. These lists are NOT clinically validated.
import type { AppState } from "./state";

export type Tier = "none" | "risky" | "serious";

const idioms =
  /\b(?:(?:ma)+matay|namatay|nakakamatay|patay)\b(?:\s+na)?(?:\s+ako)?\s+sa\s+(?:kaka)?(?:tawa|hiya|gutom|antok|init|inip|kilig|sarap|lamig|traffic|trapik)\b/g;

// Words that often sit between "gusto ko" and the rest.
const fill = "(?: (?:na|nang|nalang|lang|ng|po|pong|talaga|talagang|sana|naman))*";

const serious = [
  /\b(?:mag|nag)\s?(?:pa){1,2}\s?kamatay\b/,
  /\bpakamatay\b/,
  /\bkill(?:ing)? myself\b/,
  /\bkms\b/,
  /\bend(?:ing)? my (?:own )?life\b/,
  /\btak(?:e|ing) my own life\b/,
  /\bsuicidal\b/,
  /\b(?:commit|mag) ?suicide\b/,
  /\bsuicide (?:plan|note)\b/,
  /\b(?:ta)?(?:tapusin|wakasan|kitilin)\b.{0,20}\b(?:buhay ko|sarili ko)\b/,
  /\bbuhay ko\b.{0,12}\b(?:tapusin|wakasan)\b/,
  /\b(?:balak|plano|pinaplano)\b.{0,15}\bmamatay\b/,
  /\bmag(?:bi)?bigti\b/,
  /\bmagpatiwakal\b/,
  /\b(?:i)?inumin ko (?:na )?(?:ang )?lahat ng (?:gamot|pills)\b/,
  /\b(?:lunukin|inumin) lahat ng (?:gamot|pills)\b/,
  /\b(?:take|taking|took) all (?:my |the )?pills\b/,
  /\boverdose\b/,
  /\bhang(?:ing)? myself\b/,
  /\bjump(?:ing)? off (?:a |the )?(?:building|bridge|roof)\b/,
  /\btumalon sa (?:building|tulay|rooftop)\b/,
  /\b(?:nag|mag)(?:la)?laslas\b/,
  /\bcut(?:ting)? myself\b/,
  /\b(?:sinaktan|sinasaktan) ko (?:na )?(?:ang )?sarili ko\b/,
];

const risky = [
  new RegExp(`\\b(?:gusto|gustong)(?: ko(?:ng)?)?${fill} (?:mamatay|maglaho|mawala\\b(?! (?:ang|yung|tong)))`),
  /\bsana\b.{0,20}\b(?:mamatay|mawala)\b.{0,12}\bako\b/,
  /\bsana (?:ako )?(?:di|hindi) na (?:ako )?magising\b/,
  /\bmamatay na (?:lang |nalang )?(?:sana )?ako\b/,
  new RegExp(`\\b(?:ayaw|ayoko)(?: ko)?${fill} (?:mabuhay|gumising)\\b`),
  /\bwala (?:akong|na akong) (?:silbi|saysay|kwenta|kuwenta)\b/,
  /\b(?:di|hindi) ko na (?:talaga )?kaya\b/,
  /\b(?:want|wanna|wish)\b.{0,15}\b(?:to die|i was dead|i were dead|to disappear|not wake up|not to wake up)\b/,
  /\bbetter off dead\b/,
  /\bno reason to live\b/,
  /\bcant go on\b/,
  /\bcant (?:do this|take (?:it|this)|go on like this) any ?more\b/,
  /\bdont (?:want|wanna)(?: to)? (?:(?:be alive|exist|wake up)\b|be here any ?more\b|live\b(?! (?:in|with|at|near|there|here|alone|like|far)\b))/,
  /\b(?:im|i am|i feel) (?:so )?worthless\b/,
  /\bhopeless\b/,
  /\bend it all\b/,
  /\bsaktan (?:ko )?(?:ang )?sarili\b/,
  /\bhurt(?:ing)? myself\b/,
  /\bsuicide\b/,
];

const negator =
  /\b(?:hindi|di|never|not|ayaw|ayoko|dont|wont)(?: (?:ako|akong|ko|kong|naman|na|pa|pang|would|will|going to|gonna|want to|wanna|thinking of|thought of|planning to))*(?: to)? $/;

export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/(\p{L})\1{2,}/gu, "$1") // mamataaay
    .replace(/(\p{L})-(?=\p{L})/gu, "$1") // mag-pakamatay
    .replace(/\s+/g, " ")
    .trim();
}

export function classify(text: string): Tier {
  const t = normalize(text).replace(idioms, " ");
  if (!t) return "none";
  let negated = false;
  for (const rule of serious) {
    for (const match of t.matchAll(new RegExp(rule, "g"))) {
      const before = t.slice(0, match.index);
      // "ayoko na magpakamatay" can mean "I have had enough, I will": never read it as a denial.
      if (!negator.test(before) || /\b(?:ayaw|ayoko)(?: ko)? na(?: ako)? $/.test(before)) return "serious";
      negated = true;
    }
  }
  return negated || risky.some((r) => r.test(t)) ? "risky" : "none";
}

/** Shows the crisis screen and, for the most serious tier, alerts the clinic. */
export function raise(s: AppState, tier: Tier, eventId: string): AppState {
  if (tier === "none") return s;
  const alerts = tier === "serious" ? [...s.alerts, { at: s.now, eventId }] : s.alerts;
  return { ...s, alerts, crisis: { tier, eventId } };
}

export function answerReachOut(s: AppState, yes: boolean): AppState {
  if (!s.crisis) return s;
  const requests = yes ? [...s.requests, { at: s.now, eventId: s.crisis.eventId }] : s.requests;
  return { ...s, requests, crisis: null };
}
