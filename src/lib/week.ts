import type { AppState, Tap } from "./state";
import { dayKey, weekday } from "./time";

const DAY = 24 * 60 * 60 * 1000;

export type WeekDay = { date: number; letter: string; name: string; tap: Tap | null; today: boolean; key: string };

/** Monday to Sunday (Manila) around the demo clock, each with its latest check-in. */
export function weekOf(s: AppState): WeekDay[] {
  const today = dayKey(s.now);
  const midnight = Date.parse(`${today}T00:00:00Z`);
  const monday = midnight - ((new Date(midnight).getUTCDay() + 6) % 7) * DAY;
  const oldestFirst = [...s.entries].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const taps = new Map(oldestFirst.map((e) => [dayKey(e.at), e.tap]));
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday + i * DAY);
    const key = date.toISOString().slice(0, 10);
    const name = weekday(`${key}T12:00:00+08:00`);
    return { date: date.getUTCDate(), letter: name[0], name, tap: taps.get(key) ?? null, today: key === today, key };
  });
}
