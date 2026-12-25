// The only shape of a check-in that leaves the patient's screen: names and places already swapped.
import { swapped } from "./deidentify";
import { eventById } from "./events";
import type { Entry, Tap } from "./state";

export type Shared = { id: string; title: string; tap: Tap; line: string; at: string };

export const toShared = (entries: Entry[]): Shared[] =>
  entries.map((e) => ({
    id: e.eventId,
    title: swapped(eventById(e.eventId)?.title ?? "Check-in"),
    tap: e.tap,
    line: swapped(e.line ?? ""),
    at: e.at,
  }));
