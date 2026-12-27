// Shared content and behaviour for the three direction mockups. Synthetic data only.
// ?state=long shows a long event and a 280-character line, ?state=empty shows a first day with no question.
const state = new URLSearchParams(location.search).get("state") || "normal";
const paths = {
  check: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5-6",
  notes: "M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM9 8h6M9 12h6M9 16h3",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  leaf: "M5 19c0-9 5-14 15-14 0 10-5 15-15 14zM5 19l7-7",
  phone: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3c0 2-1 3-3 3C10 21 3 14 3 6c0-2 1-3 3-3z",
  pencil: "M4 20l1-4L16 5l3 3L8 19z",
  person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-5 4-7 8-7s7 2 8 7",
  close: "M6 6l12 12M18 6L6 18",
};
const mouths = { good: "M13 25q7 8 14 0", okay: "M14 27h12", hard: "M14 29q6-6 12 0" };
const STAR = "M100 32L119 80 170 82 130 115 143 166 100 138 57 166 70 115 30 82 81 80Z";
const words = { good: "Good", okay: "Okay", hard: "Hard" };

const K = {
  state,
  words,
  taps: ["good", "okay", "hard"],
  saved: false,
  open: state === "long",
  line: state === "long" ? "Aaaaaaahhhhhhh".repeat(20) : "",
  skipped: false,
  icon: (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`,
  face: (t) => `<svg class="face ${t}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19"/><path d="M14 16v1.500M26 16v1.500${mouths[t]}" fill="none" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  bareFace: (t) => `<svg class="bare" viewBox="8 11 24 22" aria-hidden="true"><path d="M14 16v1.500M26 16v1.500${mouths[t]}" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  star: (t) => `<svg class="star ${t}" viewBox="15 17 170 164" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><path class="edge" d="${STAR}" stroke-width="24"/><path class="body" d="${STAR}" stroke-width="17"/><circle class="disc" cx="100" cy="104" r="38"/><path class="ink" d="M87 97v4M113 97v4${{ good: "M84 114q16 17 32 0", okay: "M87 117h26", hard: "M86 121q14-14 28 0" }[t]}" fill="none" stroke-width="6"/></svg>`,
  parol: (lit) => `<svg class="parol" viewBox="0 0 200 230" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><circle class="ring" cx="100" cy="104" r="72" stroke-width="7"/><path class="gold" d="${STAR}" stroke-width="12"/><circle class="disc" cx="100" cy="108" r="27"/><path class="ink" d="${lit ? "M86 104q5 5 10 0M104 104q5 5 10 0M94 118q6 3 12 0" : "M90 101v4M110 101v4M90 117q10 9 20 0"}" stroke-width="4.5"/>${[57, 143].map((x) => `<path class="ring" d="M${x} 170v14" stroke-width="5"/><path class="gold" d="M${x - 7} 188h14l3 32h-20z" stroke-width="4"/>`).join("")}</svg>`,
  week: [
    ["M", "Mon", 21, "okay", "Commute home"],
    ["T", "Tue", 22, null, ""],
    ["W", "Wed", 23, "good", "Coffee with Migs"],
    ["T", "Thu", 24, "okay", "Christmas Eve dinner"],
    ["F", "Fri", 25, "hard", "Lunch with Tita Liza"],
    ["S", "Sat", 26, "good", "Get-together with friends in BGC"],
    ["S", "Sun", 27, null, ""],
  ].map(([l, d, n, tap, title]) => ({ l, d, n, tap: state === "empty" ? null : tap, title: state === "empty" ? "" : title, today: n === 27 })),
  when: "Sun, Dec 27, 7:30 PM",
  time: "7:30 PM",
  question: state === "long" ? "How was your get-together with friends in BGC and the whole Mendoza side of the family after the late Sunday mass?" : "How was your dinner?",
  doctor: () => `<button class="doctor" type="button">${K.icon("person")}<span>Connected to Dr. Lim</span></button>`,
  skip: () => `<button class="skip" type="button" data-do="skip" aria-label="Skip this check-in">${K.icon("close")}</button>`,
  answers: (draw) => `<div class="answers" role="group" aria-label="Your answer">${K.taps.map((t) => `<button type="button" class="answer ${t}" data-do="save">${draw(t)}<span>${words[t]}</span></button>`).join("")}</div>`,
  line_: () => K.open
    ? `<div class="line"><label for="line">One line, if you like. Then tap an answer to save it.</label><div class="box"><textarea id="line" rows="3" maxlength="280">${K.line}</textarea></div><p class="count">${K.line.length}/280</p></div>`
    : `<button type="button" class="add" data-do="open">${K.icon("pencil")}<span>Add a line</span></button>`,
  mute: () => `<button type="button" class="mute" data-do="skip">Don't bring this up again</button>`,
  short: () => state === "empty" ? "" : `<section class="short" aria-label="Weekly questions"><p>I have a short check, just 2 questions.</p><div><button type="button" class="now">Answer now</button><button type="button" class="later">Not now</button></div></section>`,
  hotline: () => `<p class="hotline">${K.icon("phone")}<span>Need to talk to someone now?</span> <a href="tel:1553">Call NCMH 1553</a></p>`,
  nav: () => `<nav aria-label="Main">${[["check", "Check-in"], ["notes", "My notes"], ["eye", "AI view"], ["leaf", "Learned"]].map(([i, l], n) => `<a href="#" ${n ? "" : 'aria-current="page"'}>${K.icon(i)}<span>${l}</span></a>`).join("")}</nav>`,
  note: () => (K.open ? K.line_() : ""),
  add: () => (K.open ? "" : K.line_()),
  nothing: () => `<div class="nothing"><h2>Nothing to ask right now. I'm here.</h2><p>Next on your calendar: Commute to work, Mon, Dec 28, 7:30 AM.</p></div>`,
  done: () => `<div class="saved"><h2 role="status">Saved.</h2><button type="button" class="add" data-do="reset">Done</button></div>`,
  mount(view) {
    const draw = () => {
      document.body.dataset.state = state;
      document.body.innerHTML = view(K.saved ? "saved" : state === "empty" || K.skipped ? "empty" : "ask");
    };
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-do]");
      if (e.target.closest('a[href="#"]')) e.preventDefault();
      if (!b) return;
      ({ save: () => (K.saved = true), open: () => (K.open = true), skip: () => (K.skipped = true), reset: () => (K.saved = false) })[b.dataset.do]();
      draw();
      (document.querySelector("textarea") || document.querySelector(".saved .add"))?.focus();
    });
    draw();
  },
};
