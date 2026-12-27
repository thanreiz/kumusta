import { describe, expect, it } from "vitest";
import { duePrompt, nextQuietDay, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import { eventById, events } from "@/lib/events";
import { every, followUp } from "@/lib/follow-ups";
import { patterns } from "@/lib/learned";
import { toShared } from "@/lib/payload";
import { classify } from "@/lib/safety";
import { makeStarters } from "@/lib/starters";
import { initialState, type AppState } from "@/lib/state";
import { muteEvent } from "@/lib/topics";

// specs/deeper-questions.md
const at = (now: string): AppState => ({ ...initialState(), entries: [], now });
const quiet = at("2026-12-30T20:15:00+08:00");
const id = "day-2026-12-30";

describe("a day with nothing planned", () => {
  it("asks about the day from 8 PM, not before", () => {
    expect(duePrompt(at("2026-12-30T19:59:00+08:00"))).toBeNull();
    const due = duePrompt(quiet)!;
    expect(due.id).toBe(id);
    expect(promptText(due)).toBe("How was your day?");
  });
  it("stays away on a day with events, even when they were skipped", () => {
    const sunday = events.filter((e) => e.end.startsWith("2026-12-27"));
    const s = sunday.reduce((acc, e) => skipEvent(acc, e.id), at("2026-12-27T21:00:00+08:00"));
    expect(duePrompt(s)?.id ?? "").not.toMatch(/^day-/);
  });
  it("is asked once: not after an answer, a skip, another check-in or a mute", () => {
    expect(duePrompt(saveCheckin(quiet, id, "okay"))).toBeNull();
    expect(duePrompt(skipEvent(quiet, id))).toBeNull();
    expect(duePrompt({ ...quiet, entries: [{ eventId: "now-1798372800000-0", tap: "good" as const, at: quiet.now }] })).toBeNull();
    const muted = muteEvent(quiet, id);
    expect(duePrompt(muted)).toBeNull();
    expect(duePrompt({ ...muted, now: "2026-12-31T20:15:00+08:00" })).toBeNull();
  });
  it("counts a day as quiet when its only events are muted", () => {
    const s = events.filter((e) => e.end.startsWith("2026-12-22")).reduce((acc, e) => muteEvent(acc, e.id), at("2026-12-22T20:30:00+08:00"));
    expect(duePrompt(s)?.id).toBe("day-2026-12-22");
  });
  it("refuses a made-up day and one that has not reached 8 PM", () => {
    expect(eventById("day-2026-13-40")).toBeUndefined();
    expect(eventById("day-2026-02-30")).toBeUndefined();
    expect(saveCheckin(at("2026-12-30T12:00:00+08:00"), id, "good").entries).toHaveLength(0);
  });
  it("finds the next quiet evening", () => {
    expect(nextQuietDay(at("2026-12-27T19:45:00+08:00"))).toBe("2026-12-29T20:00:00+08:00");
  });
  it("reads well on the doctor page and in the learned patterns", () => {
    for (const tap of ["good", "okay", "hard"] as const) {
      const s = saveCheckin(quiet, id, tap, "Fine.");
      const shared = toShared(s.entries);
      expect(shared[0].title).toBe("How the day went");
      for (const topic of [null, id]) {
        const text = makeStarters(shared, topic)[0].text;
        expect(text).toMatch(/how the day went/);
        expect(text).not.toMatch(/after how|How the day went felt/);
      }
      expect(patterns(s).map((p) => p.id)).not.toContain("good");
    }
  });
});

describe("follow-up questions", () => {
  const about = (title: string, tap: "good" | "okay" | "hard" = "okay") => followUp({ title }, tap);
  it("fit what happened and the face picked", () => {
    const asked = ["Dinner", "Lunch with Bea", "Commute to work", "Team standup", "Sunday mass", "How the day went"].map((t) => about(t).opening);
    expect(new Set(asked).size).toBe(6);
    expect(about("Family dinner")).toBe(about("Coffee with Migs"));
    expect(about("Quick check-in")).toBe(about("How the day went"));
    expect(new Set((["good", "okay", "hard"] as const).map((t) => about("Dinner", t).opening)).size).toBe(3);
  });
  it("each have three or four different answers, each with its own deeper question", () => {
    for (const { answers } of every) {
      expect(answers.length === 3 || answers.length === 4).toBe(true);
      expect(new Set(answers.map((a) => a.line)).size).toBe(answers.length);
      expect(new Set(answers.map((a) => a.more)).size).toBe(answers.length);
    }
  });
  it("after Okay, always allow that it was just okay", () => {
    for (const event of events) expect(followUp(event, "okay").answers.at(-1)!.line).toBe("Just okay.");
  });
  it("are safe: no risk phrase, no names invited, no diagnosis, no advice", () => {
    for (const f of every) {
      for (const text of [f.opening, ...f.answers.flatMap((a) => [a.line, a.more])]) {
        expect(classify(text), text).toBe("none");
        expect(text, text).not.toMatch(/\bwho\b|depress|anxiety|disorder|symptom|should|you need to|why didn/i);
        expect(text.length, text).toBeLessThanOrEqual(64);
      }
      // A kind word and an invitation, not a question to pass.
      expect(f.opening).toMatch(/^[^?]+\. Tell me [^?]+\.$/);
      for (const { line, more } of f.answers) {
        expect(line).toMatch(/\.$/);
        expect(more).toMatch(/\?$/);
      }
    }
  });
});
