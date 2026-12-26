// The only shape of a check-in that leaves the patient's screen: names and places already swapped.
import { clip, swapped } from "./deidentify";
import { eventById } from "./events";
import { MAX_SHARED_LINE, MAX_TITLE } from "./session-types";
import type { Entry, Tap } from "./state";

export type Shared = { id: string; title: string; tap: Tap; line: string; at: string };

export const toShared = (entries: Entry[]): Shared[] =>
  entries.map((e) => ({
    id: e.eventId,
    title: clip(swapped(eventById(e.eventId)?.title ?? "Check-in"), MAX_TITLE),
    tap: e.tap,
    line: clip(swapped(e.line ?? ""), MAX_SHARED_LINE),
    at: e.at,
  }));
