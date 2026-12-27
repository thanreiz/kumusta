# Lantern look

> Replaced by `specs/care-look.md` on 2026-12-27.

Moves the approved look in `brand/` into the app. Layouts come from `brand/screens/checkin.html`, `form.html` and `doctor.html`. No change to data, server routes, safety rules or what is shared. Covers NF04 (one tap), NF07 (hotline), NF08 (kind copy), NF09 (one-page doctor view).

## Patient

- A dark header with the logo and "Connected to Dr. Lim" is on every page after setup. On Check-in it also holds the week as a string of lanterns.
- The string shows only days with a check-in, plus Today. A day without one is left out, never drawn as a gap. After an answer, Today shows that answer's face and word.
- The question comes first, then three lantern answers with the words Good, Okay and Hard. One tap saves.
- "Add a line" opens a note box above smaller lanterns. The string goes away and the navigation stops floating while it is open.
- After an answer: "Saved.", "Today: <word>" and Done. The lantern smiles only after Good.
- After Done or skipping, focus goes to the next question. It went to the app name before.
- The weekly short check is offered after an answer, or when there is nothing to ask. Never under a question.
- The hotline is in view on every patient screen, without scrolling, and only once. The safety screen keeps its own larger numbers.

## Doctor

- Dark sidebar (a top bar when narrow) and a dark page heading.
- The first conversation starter stands out.
- One "Shared check-ins" card replaces "What the patient wants to talk about" and "Tap and words". It lists every approved check-in, newest first, and marks those two kinds with "The patient wants to talk about this" and "Tap and words differ".
- On paper only the marked check-ins are listed, so ordinary notes stay on one page. The page says so.

## Acceptance

1. `src/app/globals.css` has the same colours, sizes, radii and shadow as `brand/tokens.css` (`tests/look.test.ts`).
2. The string has no "no check-in" item except Today.
3. Saved shows the word that was tapped, and the string shows it for Today.
4. "Answer" is absent under a question and present after an answer.
5. The hotline link is inside the window at 360 px on the opener, consent, both setup questions, all four tabs and the questionnaire, before scrolling.
6. With a note open at 360 x 640, the three answers are not covered by the navigation.
7. The doctor card marks the topic and the mismatches. The demo data prints on one A4 page.
8. Nothing scrolls sideways at 360 px, also at 200% text. No console errors.
- A text field opens in place with a short, soft drop. The greeting, the question and the faces stand still; only the cards below ease down or up. Nothing is hidden while typing, but on a touch screen the menu waits at the end of the page. With less motion set on the phone it is there at once.
- After any answer the three faces stay. The chosen one has a line around it in its own colour and the other two fade. Only after risky words is the chosen face alone.
- On every screen, words that change ease in (`src/components/text-motion.tsx`). Words that stay the same stand still. With less motion set on the phone nothing moves.
