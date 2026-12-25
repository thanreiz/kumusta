// Fixed-rule conversation starters: used in mock mode and whenever the AI call fails.
import { clip } from "./deidentify";
import { isMismatch } from "./mismatch";
import type { Shared } from "./payload";
import { MAX_STARTER_TEXT } from "./session-types";

export type Starter = { text: string; sourceIds: string[] };

const quote = (e: Shared) => (e.line ? `“${e.line.replace(/\.+$/, "")}”` : "no note");
const ids = (list: Shared[]) => list.slice(0, 4).map((e) => e.id);

export function makeStarters(entries: Shared[], topicId: string | null): Starter[] {
  if (entries.length === 0) return [];
  const newest = [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const out: Starter[] = [];
  const add = (text: string, list: Shared[]) => out.push({ text: clip(text, MAX_STARTER_TEXT), sourceIds: ids(list) });

  const topic = newest.find((e) => e.id === topicId);
  if (topic) add(`They marked this as what they most want to talk about: ${topic.title} (${quote(topic)}). Start there?`, [topic]);

  const mismatch = newest.filter(isMismatch);
  if (mismatch.length) add(`They tapped “${mismatch[0].tap}” after ${mismatch[0].title} but wrote ${quote(mismatch[0])}. How was that for them?`, mismatch);

  const hard = newest.filter((e) => e.tap === "hard");
  if (hard.length) add(`Some moments felt hard, such as ${hard[0].title} (${quote(hard[0])}). What made it heavy?`, hard);

  const sleep = newest.filter((e) => /tulog|puyat|sleep|slept|insomnia/i.test(e.line));
  if (sleep.length) add(`Sleep came up: ${quote(sleep[0])}. How has sleep been?`, sleep);

  const good = newest.filter((e) => e.tap === "good");
  if (good.length) add(`${good[0].title} felt good (${quote(good[0])}). What helped there, and can there be more of it?`, good);

  // Fill up to three from the latest check-ins.
  add(`Latest check-in, ${newest[0].title}: ${quote(newest[0])}. How have things been since?`, [newest[0]]);
  add(`Looking across these days, what do they wish had gone differently?`, newest);
  add(`What would they like the next two weeks to look like?`, newest);

  return out.slice(0, 3);
}
