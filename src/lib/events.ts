import calendar from "../../data/calendar.json";

export type CalEvent = { id: string; title: string; start: string; end: string };

export const events: CalEvent[] = calendar;

export const eventById = (id: string) => events.find((e) => e.id === id);
