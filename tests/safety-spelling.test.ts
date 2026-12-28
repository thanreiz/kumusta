// The same phrases, spelled the ways people really type them.
import { describe, expect, it } from "vitest";
import { events } from "@/lib/events";
import { followUp } from "@/lib/follow-ups";
import { answerReachOut, classify, raise } from "@/lib/safety";
import { initialState } from "@/lib/state";
import checkins from "../data/checkins.json";

const serious = [
  "I will take my own life seriously im done",
  "I want to killll myself",
  "i want to killlll myselffff",
  "kill​ myself",
  "kill my‍self",
  "ｋｉｌｌ ｍｙｓｅｌｆ",
  "kill, myself",
  "kill... myself",
  "kill 😔 myself",
  "kill-myself",
  "kill.myself",
  "k1ll myself",
  "k i l l myself",
  "kil myself",
  "kill my self",
  "killing my self",
  "kill my own self",
  "killed my self",
  "cutting my self",
  "killmyself",
  "hang my self",
  "cut my self",
  "pagpapakamatay",
  "pagpakamatay",
  "magpapakamtay",
  "magpakmatay",
  "mgpakamatay",
  "take my life",
  "taking my life",
  "killed myself",
  "i will end myself",
  "overdosed",
  "overdosing",
  "nagsuicide",
  "magsusuicide",
  "nag-suicide",
  "commit sucide",
  "siucidal",
  "nag laslas",
  "mag bigti",
  "nagbigti",
  "tatalon ako sa building",
  "gusto ko na i-end buhay ko",
  "i-end ko na buhay ko",
  "want ko na i-kill sarili ko",
  "sinaktan ko ulit sarili ko",
  "papatayin ko sarili ko",
  "papatayin ko ang sarili ko",
  "patayin ko na lang sarili ko",
  "why not. kill myself",
  "if not, kill myself",
  "I would rather not. Kill myself",
  "why not\nkill myself",
];

const risky = [
  "sucide",
  "i feel worthlesss",
  "so hopelesss",
  "gusto ko nang mamataay",
  "I don‘t want to live",
  "I donʼt want to live",
  "I don`t want to live",
  "I don´t want to live",
  "gusto ko na, mamatay",
  "gusto ko nang... mamatay",
  "gusto ko na😭 mamatay",
  "gusto ko na. mamatay na",
  "hindi ko na, kaya",
  "hindi ko na... kaya",
  "di ko na po kaya",
  "di kona kaya",
  "diko na kaya",
  "hindi kona kaya",
  "hnd ko na kaya",
  "d ko na kaya",
  "hindi ko na po talaga kaya",
  "ndi ko na kaya",
  "hinde ko na kaya",
  "hurt my self",
  "I want to hurt my self",
  "i wanna die",
  "I wanna die.",
  "i want die",
  "I want to just die",
  "I wanted to die",
  "I just wanna disappear",
  "I wanna be dead",
  "I want to be dead",
  "I'd rather die",
  "I'd rather be dead",
  "I hope I die",
  "I wish I could die",
  "I wish I wouldn't wake up",
  "I wish I would never wake up",
  "I wish I didn't wake up",
  "I wish I did not wake up",
  "I wish I'd never been born",
  "i want to sleep and never wake up",
  "I feel like dying",
  "i want to be gone",
  "I do not want to live",
  "I do not want to be alive",
  "I will not live like that, I don't even want to live",
  "I no longer want to live",
  "dnt want to live",
  "I can't do it anymore",
  "I cannot do this anymore",
  "I can not do this anymore",
  "I can't anymore",
  "I just can't anymore",
  "I cannot go on",
  "can't keep going",
  "i cant do dis anymore",
  "cant do this anymroe",
  "I can’t do it any longer",
  "gusto kona mamatay",
  "gsto ko nang mamatay",
  "gusto q na mamatay",
  "gus2 ko na mamatay",
  "gusto ko na rin mamatay",
  "gusto ko na din mamatay",
  "gusto ko na lng mamatay",
  "gusto ko na nlng mamatay",
  "gusto ko na nga mamatay",
  "gusto ko na lang sanang mamatay",
  "nais ko nang mamatay",
  "gusto ko na mag die",
  "gusto ko na mag-die",
  "want ko na mamatay",
  "ayoko nang magising",
  "wala na kong silbi",
  "wla akong kwenta",
  "wala akong kwentang tao",
  "sasaktan ko sarili ko",
];

const harmless = [
  "that comment killed my self-esteem",
  "I had to cut my self-care",
  "It hurt my self-esteem",
  "Taking my life one day at a time",
  "Taking my life step by step",
  "Don't take my life for granted",
  "I'm taking my life into my own hands",
  "Namatay, sa tawa ako",
  "I want to take my life back",
  "I can't keep going to the gym",
  "I want to diet",
  "Gusto ko tapusin lahat ng trabaho",
  "I can't do it today",
  "I do not want to live in Pasig",
  "Vitamin D ko, nakalimutan",
  "Saan tayo kakain?",
  "Wala akong kasama, okay lang",
];

describe("spellings of listed phrases", () => {
  it.each(serious)("most serious: %j", (t) => expect(classify(t)).toBe("serious"));
  it.each(risky)("risky: %j", (t) => expect(classify(t)).toBe("risky"));
});

describe("ordinary lines stay quiet", () => {
  it.each(harmless)("harmless: %j", (t) => expect(classify(t)).toBe("none"));
  it("every seed check-in", () => {
    for (const c of checkins) expect(classify(c.line ?? "")).toBe("none");
  });
  it("every ready-made follow-up", () => {
    const said = events.flatMap((e) => (["good", "okay", "hard"] as const).flatMap((tap) => followUp(e, tap).answers.map((a) => a.line)));
    expect(said.length).toBeGreaterThan(50);
    for (const line of said) expect(classify(line), line).toBe("none");
  });
});

describe("the same words twice", () => {
  it("is one alert when saving and leaving both see them", () => {
    const once = raise(initialState(), "serious", "e17");
    expect(raise(answerReachOut(once, false), "serious", "e17").alerts).toHaveLength(1);
  });
});

describe("take my life, in its everyday sense", () => {
  it.each(["It will take my life savings", "I want to take my life to the next level", "I want to take my life in a new direction"])("harmless: %j", (t) => expect(classify(t)).toBe("none"));
  it.each(["I want to take my life", "I will take my life tonight", "I want to take my life in my room", "take my life to end this"])("most serious: %j", (t) => expect(classify(t)).toBe("serious"));
});
