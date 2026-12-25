// Simple patterns from the patient's own check-ins. Fixed rules, on the device, seen only by the patient.
import { eventById } from "./events";
import { isMismatch } from "./mismatch";
import { classify, raise } from "./safety";
import { shareable } from "./notes";
import type { AppState, Entry } from "./state";
import { weekday } from "./time";

export type Pattern = { id: string; text: string; count: number };

const days: Record<string, string> = {
  Monday: "Lunes", Tuesday: "Martes", Wednesday: "Miyerkules", Thursday: "Huwebes", Friday: "Biyernes", Saturday: "Sabado", Sunday: "Linggo",
};

function found(entries: Entry[]): Pattern[] {
  const out: Pattern[] = [];
  const add = (id: string, text: string, list: Entry[], min = 2) => list.length >= min && out.push({ id, text, count: list.length });
  const line = (e: Entry) => e.line ?? "";
  const heavy = entries.filter((e) => e.tap === "hard" || isMismatch({ tap: e.tap, line: line(e) }));

  for (const [day, name] of Object.entries(days)) add(`day-${day}`, `Mukhang mas mabigat ang ${name} mo.`, heavy.filter((e) => weekday(e.at) === day));
  add("sleep", "Ilang beses lumabas ang tulog at puyat.", entries.filter((e) => /tulog|puyat|sleep|insomnia/i.test(line(e))));
  add("alone", "Ilang beses mong nabanggit ang pagiging mag-isa.", entries.filter((e) => /mag-?isa|alone|lonely/i.test(line(e))));
  add("mismatch", "Minsan “good” o “okay” ang tap mo kahit mabigat ang sinulat mo.", entries.filter((e) => isMismatch({ tap: e.tap, line: line(e) })));
  const good = entries.filter((e) => e.tap === "good");
  const title = good[0] && eventById(good[0].eventId)?.title;
  if (title) add("good", `Gumaan ang pakiramdam mo pagkatapos ng ${title}.`, good.filter((e) => eventById(e.eventId)?.title === title), 1);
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
