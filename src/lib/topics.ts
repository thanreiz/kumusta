// "Don't bring this up again": a topic is an event title.
import { classify, raise } from "./safety";
import { eventById } from "./events";
import type { AppState } from "./state";

export const topicOf = (title: string) => title.trim().toLowerCase();

export const isMuted = (s: AppState, eventId: string) => {
  const event = eventById(eventId);
  return !!event && s.muted.includes(topicOf(event.title));
};

export function muteEvent(s: AppState, eventId: string, typed = ""): AppState {
  const event = eventById(eventId);
  if (!event) return s;
  const topic = topicOf(event.title);
  const next = s.muted.includes(topic) ? s : { ...s, muted: [...s.muted, topic], approval: null };
  const marked = next.topicId && isMuted(next, next.topicId) ? { ...next, topicId: null } : next;
  return raise(marked, classify(typed), eventId);
}

export const unmute = (s: AppState, topic: string): AppState => ({ ...s, muted: s.muted.filter((t) => t !== topic), approval: null });
