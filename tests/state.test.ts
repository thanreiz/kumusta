import { describe, expect, it } from "vitest";
import { acceptConsent, initialState, parseState } from "@/lib/state";

describe("consent", () => {
  it("starts without consent", () => {
    expect(initialState().consentAt).toBeNull();
  });
  it("saves acceptance", () => {
    const s = acceptConsent(initialState());
    expect(s.consentAt).toBe(s.now);
    expect(parseState(JSON.stringify(s)).consentAt).toBe(s.consentAt);
  });
  it("falls back to a fresh state on broken or foreign storage", () => {
    for (const raw of [null, "", "not json", "{}", "[1]", '{"v":99}']) {
      expect(parseState(raw).consentAt).toBeNull();
    }
  });
});
