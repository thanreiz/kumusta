// What stands out in the approved check-ins, counted by fixed rules. Nothing is rated, and no AI writes it.
import { isMismatch } from "./mismatch";
import type { Shared } from "./payload";

/** One line of the summary, with its main words apart, and the check-ins it counted. */
export type SummaryLine = { before: string; strong: string; after: string; entries: Shared[] };

/** The sleep and alone words are the ones in learned.ts. */
const themes: [string, RegExp][] = [
  ["sleep", /tulog|puyat|sleep|slept|insomnia/i],
  ["being alone", /mag-?isa|alone|lonely/i],
];
const NAMED = 2;

export function summarize(entries: Shared[]): { title: string; lines: SummaryLine[] } {
  const newest = [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const hard = newest.filter((e) => e.tap === "hard");
  const differ = newest.filter(isMismatch);
  const came = themes.filter(([, words]) => newest.some((e) => words.test(e.line)));
  const lines: SummaryLine[] = [];

  if (hard.length) {
    const named = [...new Set(hard.map((e) => e.title))].slice(0, NAMED);
    const more = hard.length - named.length;
    lines.push({ before: "Hard: ", strong: named.join(", "), after: more ? ` and ${more} more` : "", entries: hard });
  }
  if (differ.length) lines.push({ before: "", strong: differ.length === 1 ? "Once" : `${differ.length} times`, after: " the tap and the words differ", entries: differ });
  if (came.length) lines.push({ before: "What came up: ", strong: came.map(([name]) => name).join(", "), after: "", entries: newest.filter((e) => came.some(([, words]) => words.test(e.line))) });

  const title = !newest.length
    ? "No check-ins shared"
    : !hard.length
      ? "No check-in was tapped “hard”"
      : newest.length === 1
        ? "1 check-in, and it felt hard"
        : `${hard.length} of ${newest.length} check-ins felt hard`;
  return { title, lines };
}
