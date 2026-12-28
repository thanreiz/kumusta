import { MAX_LINE } from "./checkin";
import { clip, swapped } from "./deidentify";
import { toShared } from "./payload";
import { latestScores, total } from "./phq";
import { classify, raise } from "./safety";
import { MAX_SHARED_LINE } from "./session-types";
import type { Starter } from "./starters";
import type { AppState, Entry, Tap } from "./state";
import { atHour, dayKey } from "./time";
import { isMuted } from "./topics";
import consult from "../../data/consult.json";

export const consultAt = consult.consultAt;

/** 5 PM on the day before the consult, Manila time. */
export const reviewFrom = () => atHour(dayKey(new Date(Date.parse(consultAt) - 24 * 60 * 60 * 1000).toISOString()), 17);

export const reviewOpen = (s: AppState) => Date.parse(s.now) >= Date.parse(reviewFrom()) && Date.parse(s.now) < Date.parse(consultAt);

const newestFirst = (a: Entry, b: Entry) => Date.parse(b.at) - Date.parse(a.at);

export const allNotes = (s: AppState) => [...s.entries].sort(newestFirst);

/** What may be sent onward: nothing the patient removed or muted. */
export const shareable = (s: AppState) => allNotes(s).filter((e) => !s.removed.includes(e.eventId) && !isMuted(s, e.eventId));

export function removeEntry(s: AppState, id: string): AppState {
  if (s.removed.includes(id) || !s.entries.some((e) => e.eventId === id)) return s;
  return { ...s, removed: [...s.removed, id], topicId: s.topicId === id ? null : s.topicId, approval: null };
}

export function restoreEntry(s: AppState, id: string): AppState {
  return { ...s, removed: s.removed.filter((x) => x !== id), approval: null };
}

export function setTopic(s: AppState, id: string | null): AppState {
  if (id !== null && !shareable(s).some((e) => e.eventId === id)) return s;
  return { ...s, topicId: id, approval: null };
}

export function editLine(s: AppState, id: string, line: string, tap?: Tap): AppState {
  const text = line.trim().slice(0, MAX_LINE);
  const entries = s.entries.map((e) => (e.eventId === id ? { ...e, tap: tap ?? e.tap, line: text || undefined } : e));
  return raise({ ...s, entries, approval: null }, classify(text), id);
}

/** The patient's own words for the doctor. Never sent to the AI, and checked for risk like any other line. */
export function setAbout(s: AppState, words: string): AppState {
  const about = words.trim().slice(0, MAX_LINE);
  return raise({ ...s, about, approval: null }, classify(about), "about");
}

/** The patient's OK: a de-identified snapshot that is all the doctor page can ever show. */
export function approve(s: AppState, starters: Starter[]): AppState {
  const entries = toShared(shareable(s));
  const allowed = new Set(entries.map((e) => e.id));
  if (starters.some((x) => x.sourceIds.some((id) => !allowed.has(id)))) return s;
  return { ...s, everSent: true, approval: { at: s.now, entries, starters, scores: s.scores.length ? latestScores(s.scores).map((x) => ({ id: x.id, at: x.at, form: x.form, total: total(x) })) : [], topicId: s.topicId, removedCount: s.entries.length - entries.length, about: clip(swapped(s.about ?? ""), MAX_SHARED_LINE) } };
}

/** What My notes says. `waiting`: the connected doctor page could not be reached yet. `lost`: the connection is gone and there is no new one. */
export function sendStatus(s: AppState, waiting: boolean, lost = false): "unsent" | "sending" | "sent" | "lost" | "taking-back" | "back" {
  if (lost && (s.approval || s.everSent)) return "lost";
  if (s.approval) return waiting ? "sending" : "sent";
  if (!s.everSent) return "unsent";
  return waiting ? "taking-back" : "back";
}
