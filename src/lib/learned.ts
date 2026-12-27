// Simple patterns from the patient's own check-ins. Fixed rules, on the device, seen only by the patient.
import { eventById, isAnytime, isDay } from "./events";
import { isMismatch } from "./mismatch";
import { classify, raise } from "./safety";
import { shareable } from "./notes";
import type { AppState, Entry } from "./state";
import { weekday } from "./time";

/** `strong` is the part of `text` that matters most, empty once the patient rewrote it. `entries` are the check-ins it comes from, newest first. */
export type Pattern = { id: string; text: string; strong: string; count: number; entries: Entry[] };

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

const relatives = "family|tita|tito|mom|dad|mama|papa|nanay|tatay|lola|lolo|ate|kuya|cousins?";
/** What an event is about, read from its title. */
const kinds = {
  home: /\bcommute home\b/i,
  family: new RegExp(`\\b(${relatives}|christmas eve|noche buena)\\b`, "i"),
  friends: /\b(friends?|barkada)\b|\b(lunch|dinner|breakfast|coffee|brunch|movie) with\b/i,
};
const kindOf = (title: string) => (Object.keys(kinds) as (keyof typeof kinds)[]).find((kind) => kinds[kind].test(title));

const newestFirst = (s: AppState) => [...shareable(s)].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
const titleOf = (e: Entry) => eventById(e.eventId)?.title ?? "a check-in";

function found(s: AppState): Pattern[] {
  const entries = newestFirst(s);
  const out: Pattern[] = [];
  const add = (id: string, text: string, strong: string, from: Entry[], min = 2) => from.length >= min && out.push({ id, text, strong, count: from.length, entries: from });
  const line = (e: Entry) => e.line ?? "";
  const unlike = (e: Entry) => isMismatch({ tap: e.tap, line: line(e) });
  const heavy = entries.filter((e) => e.tap === "hard" || unlike(e));

  const good = entries.filter((e) => e.tap === "good" && !isAnytime(e.eventId) && !isDay(e.eventId));
  // A kind of moment is only pointed out when it went one way at least twice, and more often than the other way.
  const mostly = (kind: keyof typeof kinds, from: Entry[], other: Entry[]) => {
    const of = (list: Entry[]) => list.filter((e) => kindOf(titleOf(e)) === kind);
    return of(from).length >= 2 && of(from).length > of(other).length ? of(from) : [];
  };
  const calm = good.filter((e) => !unlike(e));
  const friends = mostly("friends", calm, heavy);
  add("friends", "Time with friends feels good to you", "Time with friends", friends);
  const others = good.filter((e) => !friends.includes(e));
  const named = [...new Set(others.map(titleOf))].slice(0, 2);
  const more = others.filter((e) => !named.includes(titleOf(e))).length;
  const moments = named.join(more ? ", " : " and ");
  add("good", `You felt good at ${moments}${more ? ` and ${more} more` : ""}`, moments, others, 1);
  add("family", "Family get-togethers can feel heavy", "Family get-togethers", mostly("family", heavy, calm));
  add("home", "The trip home can be a hard part of your day", "The trip home", mostly("home", heavy, calm));
  // Days used to be forgotten one by one. Those stay forgotten.
  const days = weekdays
    .filter((day) => s.learned[`day-${day}`] !== null)
    .map((day) => ({ day, entries: heavy.filter((e) => weekday(e.at) === day) }))
    .filter((d) => d.entries.length >= 2);
  if (days.length) {
    const names = list.format(days.map((d) => `${d.day}s`));
    add("days", `${names} may be harder for you`, names, heavy.filter((e) => days.some((d) => d.day === weekday(e.at))));
  }
  add("sleep", "Sleep and late nights came up a few times", "Sleep and late nights", entries.filter((e) => /tulog|puyat|sleep|slept|insomnia/i.test(line(e))));
  add("alone", "You mentioned being alone a few times", "being alone", entries.filter((e) => /mag-?isa|alone|lonely/i.test(line(e))));
  const unsaid = entries.filter(unlike);
  const taps = (["good", "okay"] as const).filter((tap) => unsaid.some((e) => e.tap === tap));
  add("mismatch", `Sometimes you tap ${taps.map((tap) => `“${tap}”`).join(" or ")} when your words sound heavy`, "your words sound heavy", unsaid);
  return out;
}

export function patterns(s: AppState): Pattern[] {
  return found(s).flatMap((p) => {
    const edit = s.learned[p.id];
    return edit === null ? [] : [edit ? { ...p, text: edit, strong: "" } : p];
  });
}

/** A few of her own words about how a good moment felt, exactly as she wrote them. The newest one. */
export function inHerWords(s: AppState): { text: string; title: string } | null {
  for (const e of newestFirst(s)) {
    if (e.tap !== "good" || !e.line || isMismatch({ tap: e.tap, line: e.line }) || classify(e.line) !== "none") continue;
    const felt = /\bI (?:felt|feel) [^.,!?;]+/.exec(e.line)?.[0].trim();
    const text = felt ?? e.line.trim();
    if (text.length <= 60) return { text, title: titleOf(e) };
  }
  return null;
}

export function editPattern(s: AppState, id: string, text: string): AppState {
  const value = text.trim().slice(0, 200);
  return value ? raise({ ...s, learned: { ...s.learned, [id]: value } }, classify(value), "learned") : s;
}

export const forgetPattern = (s: AppState, id: string): AppState => ({ ...s, learned: { ...s.learned, [id]: null } });
