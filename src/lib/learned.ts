// Simple patterns from the patient's own check-ins. Fixed rules, on the device, seen only by the patient.
import { isAnytime, isDay } from "./events";
import { isMismatch } from "./mismatch";
import { classify, raise } from "./safety";
import { shareable } from "./notes";
import type { AppState, Entry } from "./state";
import { weekday } from "./time";

/** `entries` are the check-ins it comes from, newest first. `days` is only for the harder days, in the order of the week. */
export type Pattern = { id: string; text: string; count: number; entries: Entry[]; days?: { day: string; entries: Entry[] }[] };

export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

function found(s: AppState): Pattern[] {
  const entries = [...shareable(s)].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const out: Pattern[] = [];
  const add = (id: string, text: string, from: Entry[], min = 2) => from.length >= min && out.push({ id, text, count: from.length, entries: from });
  const line = (e: Entry) => e.line ?? "";
  const unlike = (e: Entry) => isMismatch({ tap: e.tap, line: line(e) });
  const heavy = entries.filter((e) => e.tap === "hard" || unlike(e));

  add("good", "These felt good", entries.filter((e) => e.tap === "good" && !isAnytime(e.eventId) && !isDay(e.eventId)), 1);
  // Days used to be forgotten one by one. Those stay forgotten.
  const days = weekdays
    .filter((day) => s.learned[`day-${day}`] !== null)
    .map((day) => ({ day, entries: heavy.filter((e) => weekday(e.at) === day) }))
    .filter((d) => d.entries.length >= 2);
  if (days.length) {
    const from = heavy.filter((e) => days.some((d) => d.day === weekday(e.at)));
    out.push({ id: "days", text: `${list.format(days.map((d) => `${d.day}s`))} may be harder for you`, count: from.length, entries: from, days });
  }
  add("sleep", "Sleep and late nights came up a few times", entries.filter((e) => /tulog|puyat|sleep|slept|insomnia/i.test(line(e))));
  add("alone", "You mentioned being alone a few times", entries.filter((e) => /mag-?isa|alone|lonely/i.test(line(e))));
  add("mismatch", "Sometimes you tap “good” or “okay” when your words sound heavy", entries.filter(unlike));
  return out;
}

export function patterns(s: AppState): Pattern[] {
  return found(s).flatMap((p) => {
    const edit = s.learned[p.id];
    return edit === null ? [] : [{ ...p, text: edit ?? p.text }];
  });
}

export function editPattern(s: AppState, id: string, text: string): AppState {
  const value = text.trim().slice(0, 200);
  return value ? raise({ ...s, learned: { ...s.learned, [id]: value } }, classify(value), "learned") : s;
}

export const forgetPattern = (s: AppState, id: string): AppState => ({ ...s, learned: { ...s.learned, [id]: null } });
