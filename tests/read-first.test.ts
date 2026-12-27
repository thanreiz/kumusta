import { expect, test } from "vitest";
import { readFirst } from "@/lib/read-first";
import type { Shared } from "@/lib/payload";
import type { Approval } from "@/lib/state";

const entry = (id: string, line: string, at: string, tap: Shared["tap"] = "okay"): Shared => ({ id, title: "Dinner", tap, line, at });
const approval = (entries: Shared[], about = ""): Approval => ({ at: "2026-12-28T09:00:00+08:00", entries, starters: [], scores: [], topicId: null, removedCount: 0, about });

test("nothing found gives nothing", () => {
  expect(readFirst(approval([entry("a", "Had coffee with a friend.", "2026-12-26T19:00:00+08:00")], "Holidays are hard for me."))).toEqual([]);
});

test("only the sentence that matches is found, and the line stays whole", () => {
  const [r] = readFirst(approval([entry("a", "It was fine. I want to kill myself. Then I slept.", "2026-12-27T19:00:00+08:00")]));
  expect(r.from).toBe("check-in");
  expect(r.tier).toBe("serious");
  expect(r.parts.map((p) => p.text).join("")).toBe("It was fine. I want to kill myself. Then I slept.");
  expect(r.parts.filter((p) => p.found).map((p) => p.text.trim())).toEqual(["I want to kill myself."]);
});

test("serious lines come first, then risky, newest first in each", () => {
  const found = readFirst(
    approval([
      entry("old-risky", "hindi ko na kaya", "2026-12-20T19:00:00+08:00"),
      entry("new-risky", "I feel hopeless", "2026-12-26T19:00:00+08:00"),
      entry("old-serious", "I want to kill myself", "2026-12-21T19:00:00+08:00"),
      entry("fine", "Nice day", "2026-12-27T19:00:00+08:00"),
    ]),
  );
  expect(found.map((r) => (r.from === "check-in" ? r.entry.id : r.from))).toEqual(["old-serious", "new-risky", "old-risky"]);
  expect(found.map((r) => r.tier)).toEqual(["serious", "risky", "risky"]);
});

test("own words count too, and carry no entry", () => {
  const found = readFirst(approval([], "Some days I think about suicide."));
  expect(found).toHaveLength(1);
  expect(found[0].from).toBe("about");
  expect("entry" in found[0]).toBe(false);
  expect(found[0].parts.every((p) => p.found)).toBe(true);
});

test("when no single sentence matches alone, the whole line counts", () => {
  const [s] = readFirst(approval([entry("b", "I wish. To die.", "2026-12-27T19:00:00+08:00")]));
  expect(s).toBeDefined();
  expect(s.parts.every((p) => p.found)).toBe(true);
});

test("a line without a note, or empty own words, is skipped", () => {
  expect(readFirst(approval([entry("a", "", "2026-12-27T19:00:00+08:00")], ""))).toEqual([]);
});
