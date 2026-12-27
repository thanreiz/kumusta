import calendar from "../../data/calendar.json";
import { atHour, dayKey } from "./time";

export type CalEvent = { id: string; title: string; start: string; end: string };

export const events: CalEvent[] = calendar;

/** A check-in the patient starts, with no calendar event. The id carries the time, so it needs no other storage. */
const ANYTIME = /^now-(\d{12,14})-\d{1,4}$/;
export const isAnytime = (id: string) => ANYTIME.test(id);
export const anytimeId = (now: string, count: number) => `now-${Date.parse(now)}-${count}`;

/** The evening question on a day with nothing planned. The id carries the day. */
const DAY_ID = /^day-(\d{4}-\d\d-\d\d)$/;
export const isDay = (id: string) => DAY_ID.test(id);
export const dayId = (key: string) => `day-${key}`;

export function eventById(id: string): CalEvent | undefined {
  const key = DAY_ID.exec(id)?.[1];
  if (key) {
    const evening = atHour(key, 20);
    // A date that does not exist is refused, or moves to another day.
    if (Number.isNaN(Date.parse(evening)) || dayKey(evening) !== key) return undefined;
    return { id, title: "How the day went", start: evening, end: evening };
  }
  const time = ANYTIME.exec(id)?.[1];
  if (!time) return events.find((e) => e.id === id);
  const at = new Date(Number(time)).toISOString();
  return { id, title: "Quick check-in", start: at, end: at };
}
