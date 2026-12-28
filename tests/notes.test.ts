import { describe, expect, it } from "vitest";
import { approve, editLine, removeEntry, restoreEntry, reviewOpen, sendStatus, setTopic, shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { makeStarters } from "@/lib/starters";
import { initialState } from "@/lib/state";
import { seedSecrets } from "./deidentify.test";

const s0 = initialState();
const draft = (s = s0) => makeStarters(toShared(shareable(s)), s.topicId);

describe("notes for the consult", () => {
  it("opens the evening before the consult", () => {
    expect(reviewOpen(s0)).toBe(false);
    expect(reviewOpen({ ...s0, now: "2026-12-28T17:00:00+08:00" })).toBe(true);
    expect(reviewOpen({ ...s0, now: "2026-12-29T11:00:00+08:00" })).toBe(false);
  });
  it("removes with undo and counts what was removed", () => {
    const id = s0.entries[0].eventId;
    const s = removeEntry(s0, id);
    expect(shareable(s).map((e) => e.eventId)).not.toContain(id);
    expect(s.removed).toEqual([id]);
    expect(removeEntry(s, id).removed).toHaveLength(1);
    expect(restoreEntry(s, id).removed).toHaveLength(0);
  });
  it("never cites a removed entry", () => {
    const first = draft();
    expect(first).toHaveLength(3);
    const cited = first[0].sourceIds[0];
    const after = draft(removeEntry(s0, cited));
    expect(after).toHaveLength(3);
    expect(after.flatMap((x) => x.sourceIds)).not.toContain(cited);
    expect(after).not.toEqual(first);
  });
  it("puts the marked topic first and drops it if removed", () => {
    const id = "e07";
    const s = setTopic(s0, id);
    expect(draft(s)[0].sourceIds).toEqual([id]);
    expect(removeEntry(s, id).topicId).toBeNull();
    expect(setTopic(removeEntry(s0, id), id).topicId).toBeNull();
  });
  it("still gives exactly three with one entry, and none with no entries", () => {
    const one = { ...s0, entries: s0.entries.slice(0, 1) };
    expect(draft(one)).toHaveLength(3);
    expect(draft({ ...s0, entries: [] })).toEqual([]);
  });
  it("the shared copy holds no seed names or places", () => {
    expect(JSON.stringify(toShared(shareable(s0)))).not.toMatch(seedSecrets);
    expect(JSON.stringify(draft())).not.toMatch(seedSecrets);
  });
  it("approval is a de-identified snapshot, cancelled by any later change", () => {
    const s = approve(s0, draft());
    expect(s.approval?.entries).toHaveLength(s0.entries.length);
    expect(JSON.stringify(s.approval)).not.toMatch(seedSecrets);
    expect(removeEntry(s, "e02").approval).toBeNull();
    expect(setTopic(s, "e02").approval).toBeNull();
    expect(editLine(s, "e02", "iba na").approval).toBeNull();
    expect(restoreEntry(removeEntry(s, "e02"), "e02").approval).toBeNull();
  });
  it("never says sent after the connection was lost", () => {
    const approved = approve(initialState(), []);
    expect(sendStatus(approved, false, true)).toBe("lost");
    expect(sendStatus(approved, false)).toBe("sent");
    expect(sendStatus({ ...approved, approval: null }, false, true)).toBe("lost");
    expect(sendStatus(initialState(), false, true)).toBe("unsent");
  });

  it("editing a line still runs the safety check", () => {
    const s = editLine(s0, "e02", "magpapakamatay na ako");
    expect(s.alerts).toHaveLength(1);
    expect(removeEntry(s, "e02").alerts).toHaveLength(1);
  });
});
