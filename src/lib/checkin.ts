import { classify, raise } from "./safety";
import { eventById, events, type CalEvent } from "./events";
import type { AppState, Tap } from "./state";
import { atHour, dayKey } from "./time";
import { isMuted } from "./topics";

export const MAX_LINE = 280;
const DAY = 24 * 60 * 60 * 1000;

const ended = (e: CalEvent, now: string) => Date.parse(e.end) <= Date.parse(now);

/** The one event to ask about: the latest that ended in the past day and is still open. */
export function duePrompt(s: AppState): CalEvent | null {
  const now = Date.parse(s.now);
  const open = events.filter(
    (e) => ended(e, s.now) && now - Date.parse(e.end) < DAY && !isMuted(s, e.id) && !s.skipped.includes(e.id) && !s.entries.some((x) => x.eventId === e.id),
  );
  return open.sort((a, b) => Date.parse(b.end) - Date.parse(a.end))[0] ?? null;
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

const properStart = /^(Noche|Simbang|Sunday|Christmas)\b/;

export function promptText(e: CalEvent) {
  const title = properStart.test(e.title) ? e.title : e.title[0].toLowerCase() + e.title.slice(1);
  return `Kumusta yung ${title}?`;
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

/** X: nothing is saved, but any words already typed are still checked for risk. */
export function skipEvent(s: AppState, eventId: string, typed = ""): AppState {
  const next = s.skipped.includes(eventId) ? s : { ...s, skipped: [...s.skipped, eventId] };
  return raise(next, classify(typed), eventId);
}
