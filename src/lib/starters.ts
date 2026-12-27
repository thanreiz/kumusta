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

export function makeStarters(entries: Shared[], topicId: string | null): Starter[] {
  if (entries.length === 0) return [];
  const newest = [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const out: Starter[] = [];
  const add = (text: string, list: Shared[]) => out.push({ text: clip(text, MAX_STARTER_TEXT), sourceIds: ids(list) });
  // Each check-in is quoted by one starter at most, the starred one first.
  const used = new Set<string>();
  const unused = (match: (e: Shared) => boolean) => newest.filter((e) => !used.has(e.id) && match(e));
  const from = (match: (e: Shared) => boolean, text: (e: Shared) => string) => {
    const list = unused(match);
    if (!list.length) return;
    add(text(list[0]), list);
    used.add(list[0].id);
  };

  const topic = newest.find((e) => e.id === topicId);
  if (topic) {
    add(`They marked this as what they most want to talk about: ${name(topic)}${aside(topic)}. Start there?`, [topic]);
    used.add(topic.id);
  }

  from(isMismatch, (e) => `They tapped “${e.tap}” ${placed(e)} but said ${quoted(e)}. How was that for them?`);
  from((e) => e.tap === "hard", (e) => `${noEvent(e) ? `They tapped “hard” ${placed(e)}` : `Some moments felt hard, such as ${e.title}`}${aside(e)}. What made it heavy?`);
  from((e) => /tulog|puyat|sleep|slept|insomnia/i.test(e.line), (e) => `Sleep came up: ${quoted(e)}. How has sleep been?`);
  from((e) => e.tap === "good", (e) => `${noEvent(e) ? `They tapped “good” ${placed(e)}` : `${e.title} felt good`}${aside(e)}. What helped there, and can there be more of it?`);

  // Fill up to three from the latest check-in not yet quoted.
  const latest = unused(() => true)[0];
  if (latest) {
    const which = isAnytime(latest.id) ? "Latest quick check-in" : `Latest check-in, ${name(latest)}`;
    const said = latest.line ? `: ${quoted(latest)}` : `, tapped “${latest.tap}”`;
    add(`${which}${said}. How have things been since?`, [latest]);
  }
  add(`Looking across these days, what do they wish had gone differently?`, newest);
  add(`What would they like the next two weeks to look like?`, newest);

  return out.slice(0, 3);
}
