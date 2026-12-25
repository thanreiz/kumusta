import { expect, test } from "vitest";
import { approve, setAbout } from "@/lib/notes";
import { initialState } from "@/lib/state";

test("own words are trimmed, swapped only in the approved copy, and an edit withdraws it", () => {
  const s = setAbout(initialState(), "  Holidays with Paolo are hard. ");
  expect(s.about).toBe("Holidays with Paolo are hard.");
  const sent = approve(s, []);
  expect(sent.approval?.about).toBe("Holidays with a friend are hard.");
  expect(setAbout(sent, "New").approval).toBeNull();
  expect(setAbout(s, "x".repeat(500)).about).toHaveLength(280);
});

test("skipping is remembered and sends nothing", () => {
  expect(initialState().about).toBeNull();
  expect(approve(setAbout(initialState(), ""), []).approval?.about).toBe("");
});

test("a serious line is raised like any check-in", () => {
  const s = setAbout(initialState(), "I want to kill myself");
  expect(s.crisis).toEqual({ tier: "serious", eventId: "about" });
  expect(s.alerts).toEqual([{ at: s.now, eventId: "about" }]);
});
