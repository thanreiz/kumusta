// Kumusta drawings and shared markup for the brand pages. Plain functions that return HTML strings.
// Colours come from components.css, never from here. Synthetic data only.
const PATHS = {
  check: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5-6",
  tick: "M5 13l4.500 4.500L19 7",
  notes: "M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM9 8h6M9 12h6M9 16h3",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  leaf: "M5 19c0-9 5-14 15-14 0 10-5 15-15 14zM5 19l7-7",
  phone: "M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3c0 2-1 3-3 3C10 21 3 14 3 6c0-2 1-3 3-3z",
  pencil: "M4 20l1-4L16 5l3 3L8 19z",
  person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-5 4-7 8-7s7 2 8 7",
  people: "M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.700 3.500 5.500",
  clipboard: "M9 4h6v3H9zM9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 12h6M9 16h4",
  print: "M7 8V3h10v5M7 17H4v-6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6h-3M7 14h10v7H7z",
  close: "M6 6l12 12M18 6L6 18",
  chevron: "M9 5l7 7-7 7",
  alert: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.500v5.500M12 16.500v.01",
};
const STAR = "M100 32L119 80 170 82 130 115 143 166 100 138 57 166 70 115 30 82 81 80Z";
const FRINGE = "M94 192l-7 25M100 192v28M106 192l7 25";
const WORDS = { good: "Good", okay: "Okay", hard: "Hard" };

const Art = {
  words: WORDS,
  icon: (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`,
  face: (t) => `<svg class="face mood-${t}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19"/><path d="M14 16v1.500M26 16v1.500${{ good: "M13 25q7 8 14 0", okay: "M14 27h12", hard: "M14 29q6-6 12 0" }[t]}"/></svg>`,
  star: (t) => `<svg class="star mood-${t}" viewBox="15 17 170 164" aria-hidden="true"><path class="edge" d="${STAR}"/><path class="body" d="${STAR}"/><circle class="disc" cx="100" cy="104" r="38"/><path class="ink" d="M87 97v4M113 97v4${{ good: "M84 114q16 17 32 0", okay: "M87 117h26", hard: "M86 121q14-14 28 0" }[t]}"/></svg>`,
  // look: "blank" (waiting, no face), "awake", "content" (after saving), "off" (not lit yet)
  parol: (look = "blank") => `<svg class="parol parol-${look}" viewBox="0 0 200 230" aria-hidden="true"><circle class="ring" cx="100" cy="104" r="72"/><path class="gold" d="${STAR}"/><circle class="disc" cx="100" cy="108" r="27"/>${{ awake: '<path class="ink" d="M90 101v4M110 101v4M90 117q10 9 20 0"/>', content: '<path class="ink" d="M86 104q5 5 10 0M104 104q5 5 10 0M94 118q6 3 12 0"/>' }[look] || ""}<path class="ring" d="M100 176v12"/><path class="fringe" d="${FRINGE}"/></svg>`,
  // Same drawing as logo/mark-dark.svg
  logo: () => `<span class="logo"><svg viewBox="6 2 188 220" aria-hidden="true">${LOGO}</svg><span>Kumusta</span></span>`,
  // items: [{ art, top, sub, href, now }]
  garland: (items, label, slim) => `<div class="garland${slim ? " garland-slim" : ""}"><svg class="string" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q50 44 100 4"/></svg><ul aria-label="${label}">${items.map((d, i) => { const inner = `<i></i>${d.art}<span>${d.top}</span>${d.sub ? `<span>${d.sub}</span>` : ""}`; return `<li style="--t:${((i + 0.5) / items.length).toFixed(3)}"${d.now ? ' class="now"' : ""}>${d.href ? `<a href="${d.href}">${inner}</a>` : inner}</li>`; }).join("")}</ul></div>`,
  // Folds a quote longer than about three lines behind a button. Print always shows all of it.
  fold: (text, after = "") => text.length > 180 ? `<div class="fold"><p>${text}</p>${after}<button type="button" class="btn btn-quiet small no-print" aria-expanded="false" onclick="const open = this.parentElement.classList.toggle('open'); this.setAttribute('aria-expanded', open); this.textContent = open ? 'Show less' : 'Show all'">Show all</button></div>` : `<p>${text}</p>${after}`,
  answers: (small) => `<div class="answers${small ? " answers-small" : ""}" role="group" aria-label="Your answer">${Object.keys(WORDS).map((t) => `<button type="button" class="answer" data-do="save" data-mood="${t}">${Art.star(t)}<span>${WORDS[t]}</span></button>`).join("")}</div>`,
  hotline: () => `<p class="hotline">${Art.icon("phone")}<span>Need to talk to someone now?</span> <a href="tel:1553">Call NCMH 1553</a></p>`,
  nav: (current = 0) => `<nav class="nav" aria-label="Main">${[["check", "Check-in"], ["notes", "My notes"], ["eye", "AI view"], ["leaf", "Learned"]].map(([i, l], n) => `<a href="#"${n === current ? ' aria-current="page"' : ""}>${Art.icon(i)}<span>${l}</span></a>`).join("")}</nav>`,
  doctor: () => `<button class="linked" type="button">${Art.icon("person")}<span>Connected to Dr. Lim</span></button>`,
};
const LOGO = `<path class="string" d="M14 10Q100 42 186 10M100 26V38"/><path class="tassel" d="M100 153V173M100 175L89 204.6M100 175L100 209M100 175L111 204.6"/><path class="fold-light" d="M100 38L121.7 82.1L170.4 89.1L135.2 123.4L143.5 171.9L100 149L56.5 171.9L64.8 123.4L29.6 89.1L78.3 82.1z"/><path class="fold-dark" d="M100 112L100 38L121.7 82.1zM100 112L170.4 89.1L135.2 123.4zM100 112L143.5 171.9L100 149zM100 112L56.5 171.9L64.8 123.4zM100 112L29.6 89.1L78.3 82.1z"/><circle cx="100" cy="112" r="21" class="light"/>`;
