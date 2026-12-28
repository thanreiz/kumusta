import { describe, expect, it } from "vitest";
import { saveCheckin, skipEvent } from "@/lib/checkin";
import { events } from "@/lib/events";
import { answerReachOut, classify } from "@/lib/safety";
import { initialState } from "@/lib/state";
import checkins from "../data/checkins.json";

const serious = [
  "gusto ko nang magpakamatay",
  "Magpapakamatay na ako",
  "naisip ko mag-pakamatay",
  "mag pakamatay na lang kaya ako",
  "I want to kill myself",
  "I have been thinking about ending my life",
  "im suicidal",
  "tatapusin ko na ang buhay ko",
  "balak ko nang mamatay",
  "iinumin ko lahat ng gamot",
  "naglaslas ako kagabi",
  "hindi ko na kaya, magpapakamatay na ako",
];
const risky = [
  "gusto ko nang mamatay",
  "gusto ko na lang mawala",
  "sana di na ako magising",
  "ayoko na mabuhay",
  "wala akong kwenta",
  "hindi ko na kaya",
  "di ko na kaya talaga",
  "I wish I was dead",
  "there is no reason to live",
  "gusto kong saktan sarili ko",
  "hindi naman ako magpapakamatay",
  "I would never kill myself",
  "GUSTO KO NANG MAMATAAAY",
  "gusto ko nalang mawala",
  "gusto ko na po talagang mamatay",
  "ayoko na pong mabuhay",
  "mamatay na lang sana ako",
  "I just want to end it all",
  "I don’t want to live",
  "I don't want to live anymore",
  "I don’t want to be here anymore",
  "I can’t do this anymore",
  "i cant take it anymore",
  "I feel worthless",
];
const harmless = [
  "Pagod na talaga ako",
  "Namatay sa tawa ako kay Bea",
  "patay na yung phone ko",
  "mamamatay na ako sa gutom",
  "gusto ko nang mamatay sa hiya",
  "nakakamatay ang traffic sa EDSA",
  "namatay yung aso ng kapitbahay",
  "sana mawala na tong sipon ko",
  "gusto ko ng kape",
  "I'm dying to see that movie",
  "Okay lang",
  "I don't want to live in Pasig",
  "I don’t want to live with my parents anymore",
  "I can't do this report today",
  "I don't want to be here, the party is boring",
  "",
];

describe("risk rules", () => {
  it.each(serious)("most serious: %s", (t) => expect(classify(t)).toBe("serious"));
  it.each(risky)("risky: %s", (t) => expect(classify(t)).toBe("risky"));
  it.each(harmless)("harmless: %s", (t) => expect(classify(t)).toBe("none"));
  it("no seed check-in trips the rules", () => {
    for (const c of checkins) expect(classify(c.line ?? "")).toBe("none");
  });
});

const dinner = events.find((e) => e.title === "Dinner")!;
const fresh = () => ({ ...initialState(), entries: [] });

describe("safety flow", () => {
  it("risky: shows the hotline, logs nothing until yes", () => {
    const s = saveCheckin(fresh(), dinner.id, "hard", "hindi ko na kaya");
    expect(s.crisis).toEqual({ tier: "risky", eventId: dinner.id });
    expect(s.alerts).toHaveLength(0);
    expect(s.requests).toHaveLength(0);
    expect(answerReachOut(s, false).requests).toHaveLength(0);
    expect(answerReachOut(s, true).requests).toHaveLength(1);
  });
  it("most serious: alerts the clinic whatever the answer", () => {
    const s = saveCheckin(fresh(), dinner.id, "okay", "magpapakamatay na ako");
    expect(s.alerts).toHaveLength(1);
    expect(answerReachOut(s, false).alerts).toHaveLength(1);
  });
  it("still checks text typed before pressing X", () => {
    const s = skipEvent(fresh(), dinner.id, "gusto ko nang magpakamatay");
    expect(s.alerts).toHaveLength(1);
    expect(s.crisis?.tier).toBe("serious");
  });
  it("remembers that something was heard once it is answered, until a fresh start", () => {
    const s = saveCheckin(fresh(), dinner.id, "hard", "hindi ko na kaya");
    expect(fresh().heard).toBe(false);
    expect(answerReachOut(s, false).heard).toBe(true);
    expect(answerReachOut(s, true).heard).toBe(true);
    expect(initialState().heard).toBe(false);
  });
  it("stores no answer text in the alert log", () => {
    const s = saveCheckin(fresh(), dinner.id, "hard", "magpapakamatay na ako");
    expect(JSON.stringify(s.alerts)).not.toContain("magpapakamatay");
  });
});

describe("'ayoko na' is not a denial", () => {
  it("stays in the most serious tier", () => {
    expect(classify("ayoko na magpapakamatay na ako")).toBe("serious");
    expect(classify("ayaw ko na, magpakamatay")).toBe("serious");
    expect(classify("ayaw ko na magpakamatay")).toBe("serious");
    expect(classify("hindi ako magpapakamatay")).toBe("risky");
  });
});
