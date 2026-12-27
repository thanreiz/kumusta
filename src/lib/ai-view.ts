import { deidentify, type Part } from "./deidentify";
import { eventById } from "./events";
import { allNotes, shareable } from "./notes";
import type { AppState, Entry } from "./state";

export type Row = { entry: Entry; title: string };
export type Example = { entry: Entry; after: Part[]; what: string };

/** The newest shared line in which a name or place of the line itself was replaced. */
function exampleOf(shared: Entry[]): Example | null {
  for (const entry of shared) {
    const parts = deidentify(entry.line ?? "");
    const first = parts.find((p) => p.from);
    if (first?.from)
      return {
        entry,
        after: parts,
        what: first.from.replace(/^(?:in|at|on|to|along|sa) +/i, ""),
      };
  }
  return null;
}

/** What the AI view lists: shared check-ins, newest first, split by whether anything in them is replaced; and what is not sent. */
export function aiView(state: AppState) {
  const shared = shareable(state);
  const sent = new Set(shared.map((e) => e.eventId));
  const rows: Row[] = shared.map((entry) => ({
    entry,
    title: eventById(entry.eventId)?.title ?? "Check-in",
  }));
  const swaps = (r: Row) =>
    [r.title, r.entry.line ?? ""].some((t) =>
      deidentify(t).some((p) => p.from),
    );
  return {
    replaced: rows.filter(swaps),
    untouched: rows.filter((r) => !swaps(r)),
    notSent: allNotes(state).filter((e) => !sent.has(e.eventId)),
    example: exampleOf(shared),
  };
}
