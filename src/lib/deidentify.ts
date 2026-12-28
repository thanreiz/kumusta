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
    "man nga din rin daw raw lang pa ba kasi parang sobra sobrang sarap ganda hirap bigat bait saya lungkot init lamig " +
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
    "New Year Year's Year’s God Lord MRT LRT CR OT HR WFH AI Netflix Grab Zoom Teams Slack Email Messenger Facebook Instagram TikTok " +
    "OPD CPA ER ICU IT QA PE TV").split(" "),
);

// Words typed in capitals for stress. A name in capitals is still swapped.
const stress = new Set(
  "SO VERY TOO NOT NO NEVER ALWAYS REALLY SUPER SOBRA ALL EVERY JUST ONLY SAD TIRED HAPPY MAD ANGRY OKAY OK FINE BAD GOOD HATE LOVE WHY HOW WHAT NOW AGAIN".split(" "),
);

// Phones, emails, @handles and web addresses. Full-width characters are read as plain ones.
const gap = "[ .\\-–]{0,3}";
const contacts = new RegExp(
  [
    "[\\w.+-]+@[\\w-]+\\.[\\w.]+",
    // mobile: +63 917 123 4567, (0917) 123 4567, 0917.123.4567
    `(?:(?:\\(?\\+?63\\)?${gap}\\(?0?|\\(?0)9\\d{2}\\)?|(?<!\\d)9\\d{2}(?=[ .-]))${gap}\\d{3}${gap}\\d{4}`,
    // landline, only with an area code: (02) 8123 4567
    `(?:\\(0\\d{1,3}\\)|\\+63${gap}\\(?\\d{1,2}\\)?|(?<![\\d.,:/])0\\d{1,2}(?=[ -]))${gap}\\d{3,4}${gap}\\d{4}(?!\\d)`,
    // "@jenrose_22", but not "@5pm" or "@home"
    "(?<![\\p{L}\\p{N}._%+-])@(?!(?:\\d{1,2}(?::\\d\\d)?(?:am|pm)?|home|work|office|school)(?![\\p{L}\\p{N}_]))[\\p{L}\\p{N}_](?:[\\p{L}\\p{N}_.]*[\\p{L}\\p{N}_])?",
    "(?:https?://|(?<![\\p{L}\\p{N}])www\\.)\\S*[^\\s.,;:!?)\"'”]",
    // "facebook.com/jm", "bongsantos.com"
    "(?<![\\p{L}\\p{N}@.-])(?:[a-z0-9-]+\\.){1,3}(?:(?:com|net|org|ph|me|ly|co|io|app|gg)/(?:\\S*[^\\s.,;:!?)\"'”])?|(?:com|net|org|ph)(?![\\p{L}\\p{N}]))",
  ].join("|"),
  "giu",
);
const narrow = (text: string) => text.replace(/[\uFF01-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\u3000/g, " ");

// "12 Mabini Street", "Barangay San Antonio"
const address =
  /(?<![\p{L}\p{N}])(?:\d{1,5}[A-Za-z]?,? +(?:\p{Lu}[\p{L}'’]* +){1,3}(?:Street|St\.|Avenue|Ave\.?|Road|Rd\.|Boulevard|Blvd\.?)|(?:[Bb]arangay|[Bb]rgy\.?) +(?:\d+|\p{Lu}[\p{L}'’]*(?: +\p{Lu}[\p{L}'’]*){0,2}))(?![\p{L}\p{N}])/gu;

// At the start of a sentence a capital says nothing. What follows can: something only a person does,
const does = /^ +(?:(?:also|just|even|suddenly|then|finally) +)?(?:(?:yelled|shouted) +at +me|texted +me|told +me|made +me|called|said|asked)(?!\p{L})/u;
// or something a person has.
const has =
  /^['’]s +(?:party|mom|mum|dad|mother|father|parents|sister|brother|friend|boyfriend|girlfriend|husband|wife|family|baby|house|place|car|dog|birthday|wedding|message|messages|text|chat|post|comment|email|voice|face|attitude|mood)(?!\p{L})/u;
// Words that can stand there without being a name. Words ending like "Sleeping" or "Loneliness" are not names either.
const notPeople = new Set(
  ("he she we they you it that this these those there here what who which when where why how someone somebody anyone anybody everyone " +
    "everybody nobody nothing everything something people others another each both all some many most few none one the a an my our your his her their " +
    "just never always also then finally suddenly even only still again literally actually basically earlier later yesterday today tonight tomorrow now last once " +
    "and but so or because if yet not no yes okay work office school company team staff bank traffic rain weather music sleep stress life love money home mass church " +
    "overtime class exam deadline report meeting christmas teacher professor prof manager supervisor client customer landlord doctor nurse therapist coworker " +
    "officemate classmate friend neighbor driver guard mother father sister brother husband wife partner girlfriend boyfriend grandma grandpa auntie uncle cousin " +
    "mum mommy daddy inay itay dinner lunch breakfast coffee commute standup party family kids kid baby son daughter boss nurse anxiety memories pressure food " +
    "rest exercise yoga gym karaoke movie movies song songs book books game games nature prayer beach shopping gifts photos pictures news jollibee mcdonalds starbucks therapy medicine meds alcohol wine beer hunger heat guilt shame fear depression grief siya sila kami tayo kayo ako ikaw wala walang lahat tao trabaho kanina kahapon pero kasi tapos nung yung ang si ni kay sina sabi").split(" "),
);
const notAPerson = (word: string) => keep.has(word) || stress.has(word) || notPeople.has(word.toLowerCase()) || /(?:ing|ness|tion|ment)$/i.test(word);

// "I talked to Ana": after these, "to" leads to a person, not a place.
const spokeTo = /(?<!\p{L})(?:talk(?:ed|ing|s)?|spoke|speak(?:ing)?|chat(?:ted|ting)?|vent(?:ed|ing)?|messaged|texted|said|wrote|reached out|opened up|complained) +to$/iu;

// After "lola", "nanay" and the like, a lowercase word is often not a name: "si mama galit", "kay nanay tumawag".
const notAName = new Set(
  ("nasa andun nandito nandoon umuwi dito doon sinabi tinawag pinagalitan ayos mabait masungit busy sick matanda tulog gising may galit nagalit masaya malungkot pagod ay yata pala talaga wala meron mayroon gusto ayaw lagi palagi medyo sobrang grabe noong is was has had " +
    "she he today yesterday again to in on for after before because then so we i last tonight buong nakita lasing " +
    "namatay naospital nahulog natulog narinig nalungkot nawala naiyak nasaktan nadulas iniwan sinaktan sinigawan tinulungan iniisip inaway sabi").split(" "),
);
const verbLike = /^(?:nag|mag|pina|[bdghklpst]?um)/i;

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

  // Same length as the text, so the places found in it are the places in the text.
  for (const m of narrow(text).matchAll(contacts)) add(m.index, text.slice(m.index, m.index + m[0].length), "a contact detail");
  each(address, (m) => add(m.index, m[0], PLACE));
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
  const titles = "lola|lolo|nanay|tatay|ninang|ninong|sir|maam|ma'am|doc|dra";
  each(edge(`(?:${marker}) +(?:(?:${marker}|tita|tito|kuya|ate|${titles}) +)*([\\p{L}'’]+)`, "giu"), (m) => {
    const word = m[1];
    if (notNames.has(word.toLowerCase()) || keep.has(word) || stress.has(word) || new RegExp(`^(?:${marker})$`, "i").test(word)) return;
    const behind = new RegExp(`(?:${titles}) +${word}$`, "i").test(m[0]);
    if (behind && (notAName.has(word.toLowerCase()) || verbLike.test(word) || (/^(?:with|kasama) /i.test(m[0]) && !/^\p{Lu}/u.test(word)))) return;
    // after "with" and "kasama", only a capitalised word is taken as a name
    if (/^(?:with|kasama) +[\p{L}'’]+$/iu.test(m[0]) && !/^\p{Lu}/u.test(word)) return;
    add(m.index + m[0].length - word.length, word, FRIEND);
  });

  // Any other capitalised word in the middle of a sentence.
  each(new RegExp(`(?<![\\p{L}\\p{N}])${Word}`, "gu"), (m) => {
    const before = text.slice(0, m.index).trimEnd();
    if (keep.has(m[0]) || stress.has(m[0])) return;
    if (!before || /[.!?\n:(“"]$/.test(before)) {
      const name = m[0].replace(/['’]s$/, "");
      const after = text.slice(m.index + name.length);
      if (!notAPerson(name) && (does.test(after) || has.test(after)) && !hits.some((h) => h.start <= m.index && h.end > m.index)) add(m.index, name, FRIEND);
      return;
    }
    if (m[0] === "Eve" && /(?:Christmas|New Year['’]?s)$/.test(before)) return;
    // A listed place was handled above.
    if (hits.some((h) => h.start <= m.index && h.end > m.index)) return;
    if (!spokeTo.test(before) && /(?<!\p{L})(?:sa|in|at|to|from|taga)$/iu.test(before)) place(m.index, m[0]);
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
