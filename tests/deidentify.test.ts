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
    expect(parts.map((p) => p.text).join("")).toBe("Coffee with a friend somewhere");
    expect(parts.filter((p) => p.from).map((p) => p.from)).toEqual(["Migs", "sa Kapitolyo"]);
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
    e02: "Packed MRT, two hours before I got home.",
    e03: "We got through it. I'm really tired, I barely slept last night.",
    e04: "So nice talking with a friend, it had been a long time.",
    e05: "I did the report for a friend again.",
    e06: "Kept smiling, but I wanted to go home somewhere.",
    e09: "It was fine. Traffic somewhere, then alone again when I got home.",
    e11: "Had coffee with a friend somewhere, I felt lighter.",
    e12: "They all looked happy. I just felt not myself.",
    e14: "Tita asked again when I am getting married. I cried in the restroom.",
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

describe("places read as normal English", () => {
  it.each([
    ["Get-together with friends in BGC", "Get-together with friends somewhere"],
    ["Traffic on EDSA today", "Traffic somewhere today"],
    ["Stuck along Commonwealth again", "Stuck somewhere again"],
    ["We drove to Tagaytay.", "We drove somewhere."],
    ["In Makati, it rained.", "Somewhere, it rained."],
    ["We are from Cebu", "We are from somewhere"],
    ["I stayed near Ortigas all day", "I stayed near somewhere all day"],
    ["Nakita ko si ex sa trinoma", "Nakita ko si ex somewhere"],
    ["We went to Vigan", "We went somewhere"],
    ["Pumunta kami sa Vigan nung Sabado", "Pumunta kami somewhere nung Sabado"],
    ["Commute from Makati to BGC", "Commute from somewhere to somewhere"],
  ])("%s", (text, expected) => expect(swapped(text)).toBe(expected));

  // Where "somewhere" would not fit, the old wording stays.
  it.each([
    ["I work in Makati office now", "I work in a place office now"],
    ["BGC was crowded", "a place was crowded"],
  ])("%s", (text, expected) => expect(swapped(text)).toBe(expected));

  it("marks the whole phrase, so nothing of the place is left outside", () => {
    expect(deidentify("friends in BGC").filter((p) => p.from)).toEqual([{ text: "somewhere", from: "in BGC" }]);
  });
});

describe("seed notes read exactly as before", () => {
  it("keeps every event title", () => {
    const changed = calendar.flatMap((e) => (swapped(e.title) === e.title ? [] : [[e.title, swapped(e.title)]]));
    expect(changed).toEqual([
      ["Lunch with Bea", "Lunch with a friend"],
      ["Coffee with Migs", "Coffee with a friend"],
      ["Lunch with Tita Liza", "Lunch with a friend"],
      ["Get-together with friends in BGC", "Get-together with friends somewhere"],
    ]);
  });
});

describe("contact details", () => {
  it.each([
    "+63 917 123 4567",
    "+63-917-123-4567",
    "63 917 123 4567",
    "+639171234567",
    "09171234567",
    "0917-123-4567",
    "0917.123.4567",
    "0917 1234567",
    "(0917) 123 4567",
    "(+63) 917 123 4567",
    "917 123 4567",
    "(02) 8123 4567",
    "02-8123-4567",
    "(032) 234 5678",
    "+63 2 8123 4567",
    "０９１７ １２３ ４５６７",
    "＋６３９１７１２３４５６７",
    "ana.reyes@gmail.com",
    "@jenrose_22",
    "@jm.santos",
    "facebook.com/jenrose.delacruz",
    "https://fb.com/jm.santos",
    "www.instagram.com/bong",
    "t.me/bong_22",
    "bongsantos.com",
  ])("removes %s whole", (contact) => {
    expect(swapped(`reach me: ${contact} okay`)).toBe("reach me: a contact detail okay");
  });

  it("keeps the dot that ends the sentence", () => {
    expect(swapped("Go to facebook.com/bong.")).toBe("Go to a contact detail.");
  });

  it.each([
    "I slept at 3:30 and woke at 10:45",
    "It was 12/28/2026, or 2026-12-28",
    "Took 5-10 minutes",
    "In 2026 it got worse, 2025-2026 too",
    "I owe ₱1,500 and 12,000.50 more",
    "We waited 8 123 times @ 5pm",
    "See you @5pm",
    "I was tired.me too",
    "Grabe 100.5 ang lagnat",
  ])("keeps plain numbers and text: %s", (t) => expect(swapped(t)).toBe(t));
});

describe("a name that starts a sentence", () => {
  it.each([
    ["Jenrose yelled at me today", "a friend yelled at me today"],
    ["Precious made me cry", "a friend made me cry"],
    ["Junjun texted me", "a friend texted me"],
    ["Grace texted me", "a friend texted me"],
    ["Joy called me", "a friend called me"],
    ["Kyrie said no", "a friend said no"],
    ["Dodong told me to stop", "a friend told me to stop"],
    ["Bartholomew asked about it", "a friend asked about it"],
    ["Jenrose also texted me", "a friend also texted me"],
    ["I cried. Jenrose shouted at me", "I cried. a friend shouted at me"],
    ["Jenrose's party was loud", "a friend's party was loud"],
    ["Junjun’s mom was there", "a friend’s mom was there"],
  ])("%s", (text, expected) => expect(swapped(text)).toBe(expected));

  it.each([
    "I called my mom",
    "He said no",
    "She told me",
    "They asked again",
    "Someone called",
    "Everyone texted me",
    "Nobody asked",
    "People said things",
    "Work made me tired",
    "Traffic made me late",
    "Mama called me",
    "Boss yelled at me",
    "Teacher asked me",
    "Monday made me sad",
    "Overtime made me cry",
    "Sleeping made me feel better",
    "Loneliness made me cry",
    "Just called to check",
    "Never said a word",
    "Grace period ends today",
    "Joy is hard to find",
    "It's party time",
    "Today's party was fine",
    "Christmas party was loud",
    "Mom's house is quiet",
    "Work's been a lot",
  ])("keeps: %s", (t) => expect(swapped(t)).toBe(t));
});

describe("a lowercase name behind a marker and a title", () => {
  it.each([
    ["si lola rosa", "si lola a friend"],
    ["ni sir dodong", "ni sir a friend"],
    ["kay nanay rosa", "kay nanay a friend"],
    ["galit si ninang cora", "galit si ninang a friend"],
  ])("%s", (text, expected) => expect(swapped(text)).toBe(expected));

  it.each([
    "si lola",
    "kay nanay",
    "Tinanong ni Tita kung kailan",
    "si lola may sakit",
    "si mama galit na naman",
    "kay nanay tumawag ako",
    "si sir nagalit",
    "kay lola kanina",
    "si nanay umiyak",
    "si lola is sick",
    "si mama nasa bahay",
    "si papa umuwi na",
    "kay nanay sinabi ko",
    "si mama busy",
  ])("keeps: %s", (t) => expect(swapped(t)).toBe(t));
});

describe("ordinary words that looked like names", () => {
  it.each([
    "I was SO tired",
    "It was VERY loud and I am NOT okay",
    "Meeting with HR",
    "I prayed with God",
    "I talked to HR",
    "Kay bigat ng araw",
    "The OPD line was long",
  ])("keeps: %s", (t) => expect(swapped(t)).toBe(t));

  it("still swaps a name typed in capitals", () => {
    expect(swapped("I saw JENROSE today")).toBe("I saw a friend today");
  });

  it.each([
    ["I talked to Ana", "I talked to a friend"],
    ["I said sorry and spoke to Jenrose", "I said sorry and spoke to a friend"],
    ["I opened up to Kyrie", "I opened up to a friend"],
  ])("%s", (text, expected) => expect(swapped(text)).toBe(expected));
});

describe("street addresses", () => {
  it.each([
    ["I live at 12 Mabini Street, Barangay San Antonio", "I live at a place, a place"],
    ["Meet at 45 Katipunan Ave. later", "Meet at a place later"],
    ["Brgy. 176 is far", "a place is far"],
  ])("%s", (text, expected) => expect(swapped(text)).toBe(expected));
});

describe("long repeated input", () => {
  it.each(["a.", "0", "0 ", "+63 ", "(0", "@", "@a.", "Ab ", "Ab's ", "si lola ", "1 Ab ", "a-", "www.", "Barangay "])(
    "stays fast: %j",
    (unit) => {
      const text = unit.repeat(280).slice(0, 280);
      const from = performance.now();
      swapped(text);
      expect(performance.now() - from).toBeLessThan(200);
    },
  );
});

describe("words after a parent or a title stay", () => {
  it.each([
    "Dinner with Mama after work",
    "I went with papa to church",
    "Had lunch with mama tonight",
    "I ate with nanay last night",
    "kasama ko si lola buong araw",
    "si papa lasing na naman",
    "si mama nakita ko",
    "with lola before mass",
    "si nanay then left",
    "kay tatay for help",
  ])("keeps: %s", (t) => expect(swapped(t)).toBe(t));

  it.each(["Dinner", "Lunch", "Breakfast", "Coffee", "Commute", "Standup", "Party", "Family", "Kids", "Anxiety", "Memories", "Pressure", "Food"])(
    "keeps: %s made me sad",
    (thing) => expect(swapped(`${thing} made me sad`)).toBe(`${thing} made me sad`),
  );

  it.each(["Stayed @home", "lunch @work", "nap @office", "tired @school"])("keeps: %s", (t) => expect(swapped(t)).toBe(t));
});

describe("meaning survives", () => {
  it.each([
    "Movies made me cry", "Exercise made me happy", "Rest made me calm", "Karaoke made me laugh", "Jollibee made me happy", "Prayer made me feel better",
    "Baby's birthday was fun", "Son called", "si lolo namatay", "si tatay iniwan kami", "si doc sabi okay lang", "si nanay nahulog", "si lola naospital",
  ])("%j stays", (t) => expect(swapped(t)).toBe(t));
  it.each([["Jenrose made me cry", "a friend made me cry"], ["Hope texted me", "a friend texted me"], ["si lola nati", "si lola a friend"], ["si lola rosa", "si lola a friend"]])("%j is still swapped", (t, out) => expect(swapped(t)).toBe(out));
});
