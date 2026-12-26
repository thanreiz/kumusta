import calendar from "../../data/calendar.json";

export type CalEvent = { id: string; title: string; start: string; end: string };

export const events: CalEvent[] = calendar;

/** A check-in the patient starts, with no calendar event. The id carries the time, so it needs no other storage. */
const ANYTIME = /^now-(\d{12,14})-\d{1,4}$/;
export const isAnytime = (id: string) => ANYTIME.test(id);
export const anytimeId = (now: string, count: number) => `now-${Date.parse(now)}-${count}`;

export function eventById(id: string): CalEvent | undefined {
  const time = ANYTIME.exec(id)?.[1];
  if (!time) return events.find((e) => e.id === id);
  const at = new Date(Number(time)).toISOString();
  return { id, title: "Quick check-in", start: at, end: at };
}
