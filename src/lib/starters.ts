// Fixed-rule conversation starters: used in mock mode and whenever the AI call fails.
import { clip } from "./deidentify";
import { isAnytime, isDay } from "./events";
import { isMismatch } from "./mismatch";
import type { Shared } from "./payload";
import { MAX_STARTER_TEXT } from "./session-types";

export type Starter = { text: string; sourceIds: string[] };

const quoted = (e: Shared) => `“${e.line.replace(/\.+$/, "")}”`;
/** The words in brackets after a title. A check-in with no line gets none. */
const aside = (e: Shared) => (e.line ? ` (${quoted(e)})` : "");
/** A check-in Ana starts herself has no event title to name. */
const name = (e: Shared) => (isAnytime(e.id) ? "a quick check-in" : isDay(e.id) ? "how the day went" : e.title);
/** "in a quick check-in", "about how the day went", "after Dinner" */
const placed = (e: Shared) => `${isAnytime(e.id) ? "in" : isDay(e.id) ? "about" : "after"} ${name(e)}`;
const noEvent = (e: Shared) => isAnytime(e.id) || isDay(e.id);
const ids = (list: Shared[]) => list.slice(0, 4).map((e) => e.id);

/** A starter, with the same question put to the patient and the check-in it is about. */
type Draft = Starter & { you: Asked };
export type Asked = { question: string; id: string | null };

function drafts(entries: Shared[], topicId: string | null): Draft[] {
  if (entries.length === 0) return [];
  const newest = [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const out: Draft[] = [];
  const add = (text: string, list: Shared[], question: string, about: Shared | null) =>
    out.push({ text: clip(text, MAX_STARTER_TEXT), sourceIds: ids(list), you: { question, id: about?.id ?? null } });
  // Each check-in is quoted by one starter at most, the starred one first.
  const used = new Set<string>();
  const unused = (match: (e: Shared) => boolean) => newest.filter((e) => !used.has(e.id) && match(e));
  const from = (match: (e: Shared) => boolean, text: (e: Shared) => string, question: string) => {
    const list = unused(match);
    if (!list.length) return;
    add(text(list[0]), list, question, list[0]);
    used.add(list[0].id);
  };

  const topic = newest.find((e) => e.id === topicId);
  if (topic) {
    add(`They marked this as what they most want to talk about: ${name(topic)}${aside(topic)}. Start there?`, [topic], "What do you want to say about this?", topic);
    used.add(topic.id);
  }

  from(isMismatch, (e) => `They tapped “${e.tap}” ${placed(e)} but said ${quoted(e)}. How was that for them?`, "How did it really feel for you?");
  from((e) => e.tap === "hard", (e) => `${noEvent(e) ? `They tapped “hard” ${placed(e)}` : `Some moments felt hard, such as ${e.title}`}${aside(e)}. What made it heavy?`, "What made it heavy for you?");
  from((e) => /tulog|puyat|sleep|slept|insomnia/i.test(e.line), (e) => `Sleep came up: ${quoted(e)}. How has sleep been?`, "How has your sleep been?");
  from((e) => e.tap === "good", (e) => `${noEvent(e) ? `They tapped “good” ${placed(e)}` : `${e.title} felt good`}${aside(e)}. What helped there, and can there be more of it?`, "What helped there?");

  // Fill up to three from the latest check-in not yet quoted.
  const latest = unused(() => true)[0];
  if (latest) {
    const which = isAnytime(latest.id) ? "Latest quick check-in" : `Latest check-in, ${name(latest)}`;
    const said = latest.line ? `: ${quoted(latest)}` : `, tapped “${latest.tap}”`;
    add(`${which}${said}. How have things been since?`, [latest], "How have you been since?", latest);
  }
  add(`Looking across these days, what do they wish had gone differently?`, newest, "What do you wish had gone differently?", null);
  add(`What would they like the next two weeks to look like?`, newest, "What would you like the next two weeks to be like?", null);

  return out.slice(0, 3);
}

export const makeStarters = (entries: Shared[], topicId: string | null): Starter[] => drafts(entries, topicId).map(({ text, sourceIds }) => ({ text, sourceIds }));

/** The starters as questions to the patient. Once the AI rewrote any, all are shown word for word, so what she reads is what is sent. */
export function askYou(starters: Starter[], entries: Shared[], topicId: string | null): Asked[] {
  const known = new Map(drafts(entries, topicId).map((d) => [d.text, d.you]));
  if (starters.some((s) => !known.has(s.text))) return starters.map((s) => ({ question: s.text, id: null }));
  return starters.map((s) => known.get(s.text)!);
}
