// Rule-based risk check. Plain code, no AI and no network, so the hotline shows at once.
// Tiers follow data/RESEARCH.md. These lists are NOT clinically validated.
import type { AppState } from "./state";

export type Tier = "none" | "risky" | "serious";

const idioms =
  /\b(?:(?:ma)+matay|namatay|nakakamatay|patay)\b(?:\s+na)?(?:\s+ako)?\s+sa\s+(?:kaka)?(?:tawa|hiya|gutom|antok|init|inip|kilig|sarap|lamig|traffic|trapik)\b/g;

// Words that often sit between "gusto ko" and the rest.
const fill = "(?: (?:na|nang|nalang|lang|ng|po|pong|talaga|talagang|sana|sanang|naman|rin|din|nga))*";

const serious = [
  /\b(?:mag|nag|pag)\s?(?:pa){1,2}\s?kamatay\b/,
  /\bpakamatay\b/,
  /\bkill(?:ing|ed)? myself\b/,
  /\bi?kill (?:ang )?sarili ko\b/,
  /\bend(?:ing)? myself\b/,
  /\bi?end(?: ko)?(?: na)?(?: ang)? buhay ko\b/,
  /\b(?:pa)?patayin ko (?:(?:na|lang|nalang) )*(?:ang )?sarili ko\b/,
  /\bkms\b/,
  /\bend(?:ing)? my (?:own )?life\b/,
  /\btak(?:e|ing) my own life\b/,
  /\btak(?:e|ing) my life\b(?! (?:back|seriously|one (?:day|step) at|day by day|step by step|for granted|into my|savings|story|to (?:the|a|another) (?:next |new |whole |different |higher )*(?:level|place|direction)|in (?:a|another) (?:new |whole |better |different )*direction)\b)/,
  /\bsuicidal\b/,
  /\b(?:commit|(?:mag|nag)(?:su)?) ?suicide\b/,
  /\bsuicide (?:plan|note)\b/,
  /\b(?:ta)?(?:tapusin|wakasan|kitilin)\b.{0,20}\b(?:buhay ko|sarili ko)\b/,
  /\bbuhay ko\b.{0,12}\b(?:tapusin|wakasan)\b/,
  /\b(?:balak|plano|pinaplano)\b.{0,15}\bmamatay\b/,
  /\b(?:mag|nag) ?(?:bi)?bigti\b/,
  /\bmagpatiwakal\b/,
  /\b(?:i)?inumin ko (?:na )?(?:ang )?lahat ng (?:gamot|pills)\b/,
  /\b(?:lunukin|inumin) lahat ng (?:gamot|pills)\b/,
  /\b(?:take|taking|took) all (?:my |the )?pills\b/,
  /\boverdos(?:e|ed|ing)\b/,
  /\bhang(?:ing)? myself\b/,
  /\bjump(?:ing)? off (?:a |the )?(?:building|bridge|roof)\b/,
  /\b(?:tumalon|tatalon)(?: ako)? sa (?:building|tulay|rooftop)\b/,
  /\b(?:nag|mag) ?(?:la)?laslas\b/,
  /\bcut(?:ting)? myself\b/,
  /\b(?:sinaktan|sinasaktan) ko (?:(?:na|ulit) )?(?:ang )?sarili ko\b/,
];

const risky = [
  new RegExp(`\\b(?:gusto|gustong|nais|want)(?: ko(?:ng)?)?${fill} (?:mamatay|maglaho|mawala\\b(?! (?:ang|yung|tong)))`),
  /\bsana\b.{0,20}\b(?:mamatay|mawala)\b.{0,12}\bako\b/,
  /\bsana (?:ako )?(?:di|hindi) na (?:ako )?magising\b/,
  /\bmamatay na (?:lang |nalang )?(?:sana )?ako\b/,
  new RegExp(`\\b(?:ayaw|ayoko)(?: ko)?${fill} (?:mabuhay|gumising|magising)\\b`),
  /\bwala (?:na )?(?:akong|kong) (?:silbi|saysay|(?:kwenta|kuwenta)(?:ng)?)\b/,
  /\b(?:di|hindi) ko na(?: (?:talaga|po))* kaya\b/,
  /\b(?:want(?:ed)?|wish)\b.{0,15}\b(?:to (?:just )?die|i was dead|i were dead|to be dead|to be gone|to disappear|not wake up|not to wake up|never wake up)\b/,
  /\b(?:id|i would) rather (?:die|be dead)\b/,
  /\b(?:hope|wish) i (?:could |would )?die\b/,
  /\bwish i (?:wouldnt|would never|didnt|did not) wake up\b/,
  /\bnever been born\b/,
  /\bfeel like dying\b/,
  /\bbetter off dead\b/,
  /\bno reason to live\b/,
  /\bcant (?:go on|keep going(?! to\b))\b/,
  /\bi (?:just )?cant any ?more\b/,
  /\bcant (?:do (?:this|it)|take (?:it|this)|go on like this) (?:any ?more|any longer)\b/,
  /\b(?:dont(?: even)? want|no longer want)(?: to)? (?:(?:be alive|exist|wake up)\b|be here any ?more\b|live\b(?! (?:in|with|at|near|there|here|alone|like|far)\b))/,
  /\b(?:im|i am|i feel) (?:so )?worthless\b/,
  /\bhopeless\b/,
  /\bend it all\b/,
  /\b(?:sa)?saktan (?:ko )?(?:ang )?sarili\b/,
  /\bhurt(?:ing)? myself\b/,
  /\bsuicide\b/,
];

const negator =
  /\b(?:hindi|di|never|not|ayaw|ayoko|dont|wont)(?: (?:ako|akong|ko|kong|naman|na|pa|pang|would|will|going to|gonna|want to|wanna|thinking of|thought of|planning to))*(?: to)? $/;

// Short, joined and mistyped spellings, each written out once, so the rules above need only one.
const spellings: [RegExp, string][] = [
  [/aa/g, "a"], // mamataay
  [/\bwanna\b/g, "want to"],
  [/\b(?:do|does) not\b/g, "dont"],
  [/\bwill not\b/g, "wont"],
  [/\b(?:cannot|can not)\b/g, "cant"],
  [/\bdnt\b/g, "dont"],
  [/\bdis\b/g, "this"],
  [/\banymroe\b/g, "anymore"],
  [/\b(?:k1ll|k i l l)\b|\bkil(?= my)/g, "kill"],
  [/\b((?:kill|hurt|cut|hang)(?:ed|ing|ting)?) ?my ?(?:own )?self\b(?! (?:esteem|confidence|care|worth|respect|image|doubt|control|discipline)\b)/g, "$1 myself"],
  [/\bs(?:u|iu)cid(?=(?:e|al)\b)/g, "suicid"],
  [/\bwant(?= die\b)/g, "want to"],
  [/\bmag ?die\b/g, "mamatay"],
  [/\bkona\b/g, "ko na"],
  [/\bdiko\b/g, "di ko"],
  [/\bd(?= ko ?na\b)/g, "di"],
  [/\b(?:hnd|ndi|hinde)\b/g, "hindi"],
  [/\b(?:gsto|gus2)\b/g, "gusto"],
  [/\bq\b/g, "ko"],
  [/\bnlng\b/g, "nalang"],
  [/\blng\b/g, "lang"],
  [/\bwla\b/g, "wala"],
  [/\bmg(?= ?pa)/g, "mag"],
  [/pak(?:amtay|matay)/g, "pakamatay"],
];

/**
 * One spelling for the many ways of typing the same words.
 * `flat` drops punctuation, emoji and line breaks. `doubled` keeps "ll" and "ss", as in "killll".
 */
export function normalize(text: string, flat = false, doubled = false) {
  let t = text
    .toLowerCase()
    .replace(/[\p{Cf}'’‘ʼ`´′＇]/gu, "") // apostrophes and characters nobody can see
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\p{L})\1{2,}/gu, (_, c) => (doubled && (c === "l" || c === "s") ? c + c : c)); // mamataaay
  t = flat ? t.replace(/[^\p{L}\p{N}]+/gu, " ") : t.replace(/(\p{L})-(?=\p{L})/gu, "$1").replace(/\n+/g, ". "); // mag-pakamatay
  t = t.replace(/\s+/g, " ").trim();
  for (const [from, to] of spellings) t = t.replace(from, to);
  return t;
}

function read(t: string): Tier {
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

/** Read with and without the sentence breaks, and the more serious reading counts: "why not. kill myself" is not a denial. */
export function classify(text: string): Tier {
  let tier: Tier = "none";
  for (const flat of [false, true]) {
    for (const doubled of [false, true]) {
      const found = read(normalize(text, flat, doubled).replace(idioms, " "));
      if (found === "serious") return found;
      if (found === "risky") tier = found;
    }
  }
  return tier;
}

/** Shows the crisis screen and, for the most serious tier, alerts the clinic. */
export function raise(s: AppState, tier: Tier, eventId: string): AppState {
  if (tier === "none") return s;
  // The same words can be seen twice, saved and then left. The log holds only a time and a place, so once is enough.
  const logged = s.alerts.some((a) => a.at === s.now && a.eventId === eventId);
  const alerts = tier === "serious" && !logged ? [...s.alerts, { at: s.now, eventId }] : s.alerts;
  return { ...s, alerts, crisis: { tier, eventId } };
}

export function answerReachOut(s: AppState, yes: boolean): AppState {
  if (!s.crisis) return s;
  const requests = yes ? [...s.requests, { at: s.now, eventId: s.crisis.eventId }] : s.requests;
  return { ...s, requests, crisis: null, heard: true };
}
