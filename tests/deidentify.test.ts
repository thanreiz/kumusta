import { describe, expect, it } from "vitest";
import { deidentify, swapped } from "@/lib/deidentify";
import calendar from "../data/calendar.json";
import checkins from "../data/checkins.json";

export const seedSecrets = /\b(Bea|Paolo|Migs|Liza|Pasig|Kapitolyo|EDSA|BGC)\b/i;

describe("de-identification", () => {
  it("leaves no seed name or place in any check-in or event title", () => {
    const all = [...checkins.map((c) => c.line ?? ""), ...calendar.map((e) => e.title)];
    expect(all.some((t) => seedSecrets.test(t))).toBe(true);
    for (const t of all) expect(swapped(t)).not.toMatch(seedSecrets);
  });

  it.each([
    ["Kasama ko si jm kanina", "jm"],
    ["Sabi ni Jenrose okay daw", "Jenrose"],
    ["Had lunch with Bartholomew today", "Bartholomew"],
    ["Pumunta kami sa Vigan nung Sabado", "Vigan"],
    ["Galit na naman si Tita Baby", "Baby"],
    ["Kinausap ako ni Sir Dela Cruz", "Cruz"],
    ["Umiyak ako kay mark", "mark"],
    ["nakita ko si ex sa trinoma", "trinoma"],
    ["Text mo ako sa 0917 123 4567 o ana@example.com", "4567"],
    ["Nag-away kami ni Mama ni Kyle", "Kyle"],
  ])("removes unseen identifiers: %s", (text, secret) => {
    expect(swapped(text)).not.toMatch(new RegExp(`\\b${secret}\\b`, "i"));
  });

  it.each(["Pagod na talaga ako", "Kay sarap ng tulog ko", "May gagawin pa ako bukas", "Grabe ang traffic kanina", "Okay lang, medyo mag-isa"])(
    "keeps ordinary words: %s",
    (t) => expect(swapped(t)).toBe(t),
  );

  it("labels friends and places and reports what was swapped", () => {
    const parts = deidentify("Coffee with Migs sa Kapitolyo");
    expect(parts.map((p) => p.text).join("")).toBe("Coffee with a friend sa a place");
    expect(parts.filter((p) => p.from).map((p) => p.from)).toEqual(["Migs", "Kapitolyo"]);
  });
});

describe("chained markers", () => {
  it("swaps a lowercase name behind two markers or a kinship title", () => {
    for (const text of ["kasama si jenrose", "with si jm", "si tita jenrose", "kasama ni kuya dodong kanina"]) {
      expect(swapped(text)).not.toMatch(/jenrose|\bjm\b|dodong/);
    }
  });
});

describe("ordinary words survive", () => {
  const expected: Record<string, string> = {
    e02: "Siksikan sa MRT, dalawang oras bago nakauwi.",
    e03: "Natapos naman. Pagod na talaga ako, halos di ako nakatulog kagabi.",
    e04: "Ang saya kausap si a friend, matagal na kaming di nagkikita.",
    e05: "Ako na naman gumawa ng report ni a friend.",
    e06: "Ngiti ngiti lang ako pero gusto ko na umuwi sa a place.",
    e09: "Okay lang. Traffic sa a place tapos mag-isa na naman ako pag-uwi.",
    e11: "Nag-coffee kami ni a friend sa a place, gumaan loob ko.",
    e12: "Masaya naman sila. Ako parang wala sa sarili.",
    e14: "Tinanong na naman ni Tita kung kailan ako mag-aasawa. Naiyak ako sa CR.",
  };

  it("swaps only names and places in every seed line", () => {
    const got = Object.fromEntries(checkins.flatMap((c) => (c.line ? [[c.eventId, swapped(c.line)]] : [])));
    expect(got).toEqual(expected);
  });

  it("leaves the word after a kinship title alone when it is not a name", () => {
    for (const text of ["Tinanong ni Tita kung kailan", "kasama ni kuya kanina"]) expect(swapped(text)).toBe(text);
    expect(swapped("si tita jenrose")).not.toContain("jenrose");
  });
});
