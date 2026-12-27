// Simple patterns from the patient's own check-ins. Fixed rules, on the device, seen only by the patient.
import { eventById, isAnytime, isDay } from "./events";
import { isMismatch } from "./mismatch";
import { classify, raise } from "./safety";
import { shareable } from "./notes";
import type { AppState, Entry } from "./state";
import { weekday } from "./time";

export type Pattern = { id: string; text: string; count: number };

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function found(entries: Entry[]): Pattern[] {
  const out: Pattern[] = [];
  const add = (id: string, text: string, list: Entry[], min = 2) => list.length >= min && out.push({ id, text, count: list.length });
  const line = (e: Entry) => e.line ?? "";
  const heavy = entries.filter((e) => e.tap === "hard" || isMismatch({ tap: e.tap, line: line(e) }));

  for (const day of days) add(`day-${day}`, `${day}s look harder for you.`, heavy.filter((e) => weekday(e.at) === day));
  add("sleep", "Sleep and late nights came up a few times.", entries.filter((e) => /tulog|puyat|sleep|slept|insomnia/i.test(line(e))));
  add("alone", "You mentioned being alone a few times.", entries.filter((e) => /mag-?isa|alone|lonely/i.test(line(e))));
  add("mismatch", "Sometimes you tap “good” or “okay” when your words sound heavy.", entries.filter((e) => isMismatch({ tap: e.tap, line: line(e) })));
  const good = entries.filter((e) => e.tap === "good" && !isAnytime(e.eventId) && !isDay(e.eventId));
  const title = good[0] && eventById(good[0].eventId)?.title;
  if (title) add("good", `You felt lighter after: ${title}.`, good.filter((e) => eventById(e.eventId)?.title === title), 1);
  return out;
}

export function patterns(s: AppState): Pattern[] {
  return found(shareable(s)).flatMap((p) => {
    const edit = s.learned[p.id];
    return edit === null ? [] : [{ ...p, text: edit ?? p.text }];
  });
}

export function editPattern(s: AppState, id: string, text: string): AppState {
  const value = text.trim().slice(0, 200);
  return value ? raise({ ...s, learned: { ...s.learned, [id]: value } }, classify(value), "learned") : s;
}

export const forgetPattern = (s: AppState, id: string): AppState => ({ ...s, learned: { ...s.learned, [id]: null } });
