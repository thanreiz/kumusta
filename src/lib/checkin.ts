import { classify, raise } from "./safety";
import { anytimeId, dayId, eventById, events, isDay, type CalEvent } from "./events";
import type { AppState, Tap } from "./state";
import { atHour, dayKey } from "./time";
import { isMuted } from "./topics";

export const MAX_LINE = 280;
const DAY = 24 * 60 * 60 * 1000;

const ended = (e: CalEvent, now: string) => Date.parse(e.end) <= Date.parse(now);

/** Nothing planned that day. An event Ana asked not to hear about does not count. */
const isQuiet = (s: AppState, day: string) => !events.some((e) => !isMuted(s, e.id) && [e.start, e.end].some((t) => dayKey(t) === day));

/** From 8 PM on a day with nothing planned: the day itself, unless Ana already checked in or skipped it. */
function quietDay(s: AppState): CalEvent | null {
  const today = dayKey(s.now);
  const event = eventById(dayId(today));
  if (!event || !ended(event, s.now) || !isQuiet(s, today) || isMuted(s, event.id) || s.skipped.includes(event.id)) return null;
  return s.entries.some((e) => dayKey(e.at) === today) ? null : event;
}

/** 8 PM on the next day with nothing planned. */
export function nextQuietDay(s: AppState): string {
  let at = Date.parse(atHour(dayKey(s.now), 20));
  do at += DAY;
  while (!isQuiet(s, dayKey(new Date(at).toISOString())));
  return atHour(dayKey(new Date(at).toISOString()), 20);
}

/** What ended in the past day and has no answer yet, the latest first. */
export function openEvents(s: AppState): CalEvent[] {
  const now = Date.parse(s.now);
  return events
    .filter((e) => ended(e, s.now) && now - Date.parse(e.end) < DAY && !isMuted(s, e.id) && !s.skipped.includes(e.id) && !s.entries.some((x) => x.eventId === e.id))
    .sort((a, b) => Date.parse(b.end) - Date.parse(a.end));
}

/**
 * The one thing to ask about: the latest event, or a day that had none. After an answer or a skip,
 * nothing from before it is asked, so a busy day is not one question after another. Those wait in a list.
 */
export function duePrompt(s: AppState): CalEvent | null {
  const latest = openEvents(s)[0];
  if (!latest) return quietDay(s);
  const handled = events.filter((e) => ended(e, s.now) && (s.skipped.includes(e.id) || s.entries.some((x) => x.eventId === e.id)));
  return handled.some((e) => Date.parse(e.end) >= Date.parse(latest.end)) ? null : latest;
}

export function nextEvent(s: AppState): CalEvent | null {
  return events.find((e) => !ended(e, s.now) && !isMuted(s, e.id)) ?? null;
}

/** From 8 PM: what was skipped today and not asked about yet. */
export function endOfDay(s: AppState): CalEvent[] {
  const today = dayKey(s.now);
  if (Date.parse(s.now) < Date.parse(atHour(today, 20))) return [];
  return events.filter(
    (e) => dayKey(e.end) === today && s.skipped.includes(e.id) && !s.asked.includes(e.id) && !isMuted(s, e.id) && !s.entries.some((x) => x.eventId === e.id),
  );
}

export const markAsked = (s: AppState): AppState => ({ ...s, asked: [...s.asked, ...endOfDay(s).map((e) => e.id)] });

/** The event the patient picked from a list. It is still asked after a reload, on the same day. */
export function revisited(s: AppState): CalEvent | null {
  const event = s.revisit ? eventById(s.revisit) : undefined;
  if (!event || !ended(event, s.now) || isMuted(s, event.id)) return null;
  // Last night's dinner can be picked this morning too.
  if (dayKey(event.end) !== dayKey(s.now) && !openEvents(s).includes(event)) return null;
  return s.entries.some((e) => e.eventId === event.id) ? null : event;
}

export const pickEvent = (s: AppState, eventId: string): AppState => ({ ...markAsked(s), revisit: eventId });

/** The calendar events that would be asked about if the clock stood at their end. */
export const askableEvents = (s: AppState) => events.filter((e) => duePrompt({ ...s, now: e.end })?.id === e.id);

/** A check-in with no event. Counting the ones at this time keeps each id apart. */
export function newAnytimeId(s: AppState): string {
  const prefix = anytimeId(s.now, 0).slice(0, -1);
  return anytimeId(s.now, s.entries.filter((e) => e.eventId.startsWith(prefix)).length);
}

/** Closed with nothing saved, but any words already typed are still checked for risk. */
export const closeAnytime = (s: AppState, id: string, typed = ""): AppState => raise(s, classify(typed), id);

const properStart = /^(Sunday|Christmas)\b/;

export function promptText(e: CalEvent) {
  if (isDay(e.id)) return "How was your day?";
  const title = properStart.test(e.title) ? e.title : e.title[0].toLowerCase() + e.title.slice(1);
  return `How was your ${title}?`;
}

export function saveCheckin(s: AppState, eventId: string, tap: Tap, line = ""): AppState {
  const event = eventById(eventId);
  if (!event || !ended(event, s.now)) return s;
  const text = line.trim().slice(0, MAX_LINE);
  const entry = { eventId, tap, at: s.now, ...(text ? { line: text } : {}) };
  // A new check-in withdraws the approval, so the patient can review and send it too.
  const next = { ...s, entries: [...s.entries.filter((e) => e.eventId !== eventId), entry], approval: null };
  return raise(next, classify(text), eventId);
}

/** A line written after the tap. The tap and its time stay. An empty line takes the old one away. */
export function addLine(s: AppState, eventId: string, line: string): AppState {
  const text = line.trim().slice(0, MAX_LINE);
  const saved = s.entries.find((e) => e.eventId === eventId);
  if (!saved) return raise(s, classify(text), eventId);
  if ((saved.line ?? "") === text) return s;
  const entries = s.entries.map((e) => (e.eventId === eventId ? { eventId, tap: e.tap, at: e.at, ...(text ? { line: text } : {}) } : e));
  return raise({ ...s, entries, approval: null }, classify(text), eventId);
}

/** Words left behind without saving them are still checked for risk. Saved words were checked already, and one safety screen is enough. */
export const leaveLine = (s: AppState, eventId: string, typed: string): AppState => (s.crisis || !s.consentAt ? s : raise(s, classify(typed), eventId));

/** X: nothing is saved, but any words already typed are still checked for risk. */
export function skipEvent(s: AppState, eventId: string, typed = ""): AppState {
  const skipped = s.skipped.includes(eventId) ? s : { ...s, skipped: [...s.skipped, eventId] };
  const next = skipped.revisit === eventId ? { ...skipped, revisit: null } : skipped;
  return raise(next, classify(typed), eventId);
}
