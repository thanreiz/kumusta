// Swaps other people's names and places for generic labels before any text leaves the device.
// It errs on the side of swapping too much. A list can never be complete: the patient sees the
// result on the "what the AI sees" screen and can remove any entry.

const places = [
  "Metro Manila", "Quezon City", "Manila", "Makati", "Taguig", "Pasig", "Pasay", "Mandaluyong", "Marikina",
  "Muntinlupa", "Paranaque", "Parañaque", "Las Pinas", "Las Piñas", "Caloocan", "Malabon", "Navotas", "Valenzuela",
  "San Juan", "Pateros", "BGC", "Bonifacio Global City", "Ortigas", "Eastwood", "Cubao", "Katipunan", "Kapitolyo",
  "Poblacion", "Alabang", "Ermita", "Malate", "Sampaloc", "Intramuros", "Binondo", "Maginhawa", "Tomas Morato",
  "Greenbelt", "Glorietta", "Trinoma", "SM North", "Megamall", "Gateway", "Robinsons", "MOA", "EDSA", "Commonwealth",
  "Cavite", "Laguna", "Rizal", "Bulacan", "Batangas", "Pampanga", "Baguio", "Tagaytay", "Antipolo", "Cebu", "Davao",
];

const names = [
  "Alex", "Alyssa", "Andrea", "Andrei", "Angela", "Angelica", "Angelo", "Anna", "Bea", "Bianca", "Camille", "Carl",
  "Carlo", "Cathy", "Christian", "Christine", "Daniel", "Danica", "Dennis", "Diane", "Ella", "Enzo", "Erika",
  "Francis", "Gab", "Gabriel", "Jacob", "James", "Jane", "Janine", "Jasmine", "Jayson", "Jenny", "Jericho", "Jerome",
  "Jessa", "Jessica", "Joanna", "Jomar", "Jon", "John", "Jonathan", "Jose", "Joseph", "Joshua", "Juan", "Julia",
  "Justine", "Karen", "Karl", "Kathleen", "Kevin", "Kim", "Kyle", "Kristine", "Liam", "Liza", "Lorraine", "Lyka",
  "Maria", "Marie", "Marvin", "Matthew", "Mica", "Michael", "Michelle", "Migs", "Miguel", "Mika", "Nathan",
  "Nathaniel", "Nicole", "Nikki", "Paolo", "Patricia", "Paula", "Rafael", "Ralph", "Raymond", "Renz", "Rhea",
  "Rina", "Ryan", "Samantha", "Sofia", "Trisha", "Vanessa", "Vince", "Ysa", "Santos", "Reyes", "Cruz", "Bautista",
  "Ocampo", "Garcia", "Mendoza", "Torres", "Ramos", "Aquino", "Villanueva", "Dela Cruz", "Gonzales", "Flores",
  "Althea", "Chloe", "Zia", "Ezekiel", "Jayden",
];

// Also everyday words: only swapped when capitalised in the middle of a sentence, or after a name marker.
const ambiguous = ["Mark", "Joy", "Grace", "Hope", "Rose", "Angel", "Love", "Art", "May", "June", "April", "Faith", "Will", "Bless", "Sunshine"];

// Words that may follow "si", "ni", "kay" and friends without being a name.
const notNames = new Set(
  ("a ang ako akong ko ka kayo siya sila kami tayo mo niya nila namin natin mga na ng sa at hindi di wala isa " +
    "man nga din rin daw raw lang pa ba kasi parang sobra sobrang sarap ganda hirap bait saya lungkot init lamig " +
    "laki liit tagal bilis dami konti my the an his her their our your me us them him it this that some no " +
    "mama papa nanay tatay mom dad boss tita tito kuya ate lola lolo ex jowa doc dr dra sir maam mam " +
    // Function words that often follow "ni Tita" or "kay Mama".
    "kung kanina kahapon kagabi kailan bakit saan paano pero tapos nung noong habang bago para dahil kaya and about but when " +
    "ngayon bukas kapag pag nang naman ulit uli din rin yung ung ang po opo").split(" "),
);

// Capitalised words that are fine to keep.
const keep = new Set(
  ("I I'm Im Ako Doc Dr Dra Sir Ma'am Maam Mama Papa Nanay Tatay Mom Dad Boss Tita Tito Kuya Ate Lola Lolo Ninang Ninong " +
    "Monday Tuesday Wednesday Thursday Friday Saturday Sunday Lunes Martes Miyerkules Huwebes Biyernes Sabado Linggo " +
    "January February March July August September October November December Christmas Pasko Noche Buena Simbang " +
    "New Year Year's Year’s God Lord MRT LRT CR OT HR WFH AI Netflix Grab Zoom Teams Slack Email Messenger Facebook Instagram TikTok").split(" "),
);

export type Part = { text: string; from?: string };
type Hit = { start: number; end: number; label: string };

const FRIEND = "a friend";
const PLACE = "a place";
// A listed place after one of these reads better as "somewhere": "friends somewhere", not "friends in a place".
const SOMEWHERE = "somewhere";
const dropped = /(?<!\p{L})(?:in|at|on|to|along|sa) +$/iu; // the word goes with the place
const stays = /(?<!\p{L})(?:from|near|taga) +$/iu;
// Only when the place ends the thought. Before a noun ("in Makati office") the old wording stays.
const ends =
  /^(?:$|[.,;!?)"”\n]| +(?:i|we|it|they|to|and|then|but|so|with|after|before|again|all|today|tonight|yesterday|earlier|last|this|for|when|while|because|nung|noong|kanina|kahapon|kagabi|ako|kami|tapos|pero|kasi|na|lang|ng)(?!\p{L}))/iu;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const edge = (inner: string, flags: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${inner})(?![\\p{L}\\p{N}])`, flags);
const listRule = (list: string[], flags: string) => edge([...list].sort((a, b) => b.length - a.length).map(escape).join("|"), flags);

const Word = "\\p{Lu}[\\p{L}'’]*";
const honorific = "Tita|Tito|Kuya|Ate|Lola|Lolo|Ninang|Ninong|Sir|Ma'am|Maam|Doc|Dr\\.?|Dra\\.?|Atty\\.?|Engr\\.?";

export function deidentify(text: string): Part[] {
  const hits: Hit[] = [];
  const add = (start: number, value: string, label: string) => hits.push({ start, end: start + value.length, label });
  const each = (rule: RegExp, fn: (m: RegExpExecArray) => void) => {
    for (const m of text.matchAll(rule)) fn(m as RegExpExecArray);
  };

  each(/[\w.+-]+@[\w-]+\.[\w.]+|(?:\+?63|0)9\d{2}[ -]?\d{3}[ -]?\d{4}/g, (m) => add(m.index, m[0], "a contact detail"));
  const place = (at: number, value: string) => {
    const before = text.slice(0, at);
    const word = ends.test(text.slice(at + value.length)) ? (dropped.exec(before) ?? stays.exec(before)) : null;
    if (!word) return add(at, value, PLACE);
    // "from somewhere to somewhere": the "to" between two places stays.
    const second = /^to /i.test(word[0]) && hits.some((h) => h.label === SOMEWHERE && h.end === word.index - 1);
    const start = dropped.test(before) && !second ? word.index : at;
    const label = /^\p{Lu}[\p{Ll} ]/u.test(text.slice(start, at)) ? "Somewhere" : SOMEWHERE;
    hits.push({ start, end: at + value.length, label });
  };
  each(listRule(places, "giu"), (m) => place(m.index, m[0]));
  each(listRule(names, "giu"), (m) => add(m.index, m[0], FRIEND));

  // "Tita Liza", "Sir Dela Cruz"
  each(new RegExp(`(?<!\\p{L})(?:${honorific}) +(${Word}(?: +${Word})*)`, "gu"), (m) => {
    if (!keep.has(m[1].split(" ")[0])) add(m.index, m[0], FRIEND);
  });

  // "si jm", "ni Jenrose", "with Bartholomew"
  // Markers and kinship titles can be chained: "kasama si tita jenrose".
  const marker = "si|ni|kay|sina|nina|kina|kasama|with";
  each(edge(`(?:${marker}) +(?:(?:${marker}|tita|tito|kuya|ate) +)*([\\p{L}'’]+)`, "giu"), (m) => {
    const word = m[1];
    if (notNames.has(word.toLowerCase()) || new RegExp(`^(?:${marker})$`, "i").test(word)) return;
    // after "with" and "kasama", only a capitalised word is taken as a name
    if (/^(?:with|kasama) +[\p{L}'’]+$/iu.test(m[0]) && !/^\p{Lu}/u.test(word)) return;
    add(m.index + m[0].length - word.length, word, FRIEND);
  });

  // Any other capitalised word in the middle of a sentence.
  each(new RegExp(`(?<![\\p{L}\\p{N}])${Word}`, "gu"), (m) => {
    const before = text.slice(0, m.index).trimEnd();
    if (!before || /[.!?\n:(“"]$/.test(before) || keep.has(m[0])) return;
    if (m[0] === "Eve" && /(?:Christmas|New Year['’]?s)$/.test(before)) return;
    // A listed place was handled above.
    if (hits.some((h) => h.start <= m.index && h.end > m.index)) return;
    if (/(?<!\p{L})(?:sa|in|at|to|from|taga)$/iu.test(before)) place(m.index, m[0]);
    else add(m.index, m[0], FRIEND);
  });

  // Words that are both names and everyday words, at the start of a sentence, stay.
  each(listRule(ambiguous, "gu"), (m) => {
    if (m.index > 0 && !/[.!?\n]$/.test(text.slice(0, m.index).trimEnd())) add(m.index, m[0], FRIEND);
  });

  // Merge overlapping and space-separated hits, then cut the text into parts.
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: Hit[] = [];
  for (const h of hits) {
    const last = merged.at(-1);
    if (last && (h.start < last.end || (h.label === last.label && /^ +$/.test(text.slice(last.end, h.start))))) {
      last.end = Math.max(last.end, h.end);
    } else {
      merged.push({ ...h });
    }
  }

  const parts: Part[] = [];
  let at = 0;
  for (const h of merged) {
    if (h.start > at) parts.push({ text: text.slice(at, h.start) });
    parts.push({ text: h.label, from: text.slice(h.start, h.end) });
    at = h.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

export const swapped = (text: string) => deidentify(text).map((p) => p.text).join("");

/** Swapping can lengthen text. Cuts at a space, so no word is left half, and never inside a surrogate pair. */
export function clip(text: string, max: number) {
  if (text.length <= max) return text;
  const space = text.slice(0, max + 1).search(/\s+\S*$/);
  return space > 0 ? text.slice(0, space) : text.slice(0, max).replace(/[\uD800-\uDBFF]$/, "");
}
