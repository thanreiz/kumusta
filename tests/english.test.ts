import { describe, expect, it } from "vitest";
import { promptText } from "@/lib/checkin";
import { swapped } from "@/lib/deidentify";
import { events } from "@/lib/events";
import { patterns } from "@/lib/learned";
import { isMismatch } from "@/lib/mismatch";
import { initialState } from "@/lib/state";

describe("English input", () => {
  it("reads phone apostrophes in heavy words", () => {
    expect(isMismatch({ tap: "okay", line: "I couldn’t sleep" })).toBe(true);
  });
  it("counts 'slept' as a sleep mention", () => {
    const line = "I barely slept";
    const entries = [1, 2].map((n) => ({ eventId: events[n].id, tap: "okay" as const, at: events[n].end, line }));
    expect(patterns({ ...initialState(), entries }).map((p) => p.id)).toContain("sleep");
  });
  it("keeps the holiday but still swaps a person called Eve", () => {
    expect(swapped("Christmas Eve dinner")).toBe("Christmas Eve dinner");
    expect(swapped("We stayed up on New Year’s Eve")).toBe("We stayed up on New Year’s Eve");
    expect(swapped("Lunch with Eve")).toBe("Lunch with a friend");
    expect(swapped("Then Eve got upset")).toBe("Then a friend got upset");
  });
  it("asks a natural question", () => {
    const ask = (title: string) => promptText({ ...events[0], title });
    expect(ask("Commute to work")).toBe("How was your commute to work?");
    expect(ask("Christmas Eve dinner")).toBe("How was your Christmas Eve dinner?");
  });
});
