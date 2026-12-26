# Brand decisions

Log for the brand and UI foundation. Status: foundation finished, except the logo, which failed its review. Moved into the app on 2026-12-27 (see below).

## Assumptions, because the MY APP fields were blank

| Blank | Assumed | Reason | Rejected option | Undo |
|---|---|---|---|---|
| Which app | Kumusta, this repository | The brief was sent from this folder and nothing else was named | A different, unnamed new app | Send the filled fields; delete `brand/` |
| What it does | Asks how a calendar event went; the patient approves what the doctor sees | `README.md`, `specs/` | | Correct this row |
| Who and what device | Patient on a phone, evening; doctor on a computer | `specs/new-look.md` | Designing for the doctor first | Correct this row |
| Task to finish fast | One-tap check-in in under 10 seconds | NF04 in `CLAUDE.md` | Approving the notes | Correct this row |
| Apps you like | None. The critic's "matches the references" check is recorded as not applicable, never as a pass | Inventing your taste would steer the design falsely | Guessing references | Name them; the check is then run |
| What you hate | Streaks, scores, guilt, diagnosis | NF08 and `DECISIONS.md` | | Correct this row |
| Name and stack | Kumusta; Next.js and Tailwind | Already in use, so step 4 needs a logo but no new name | Renaming | Ask for a name search |

## Choices

| Choice | Reason | Rejected option | Undo |
|---|---|---|---|
| Most-used screen is the patient's home screen with one question waiting | It is the daily screen and holds the fast task | Doctor page, used once per consult | Rebuild the directions on another screen |
| Direction 1 evolves the look approved on 2026-12-25 (parol, teal, same fonts) | Keeping what you approved should be a real option | Three unrelated new looks | Delete `brand/directions/1.html` |
| Mockups are plain HTML outside `src/` | No feature code yet; the app stays as it was | Building inside the app | Delete `brand/directions/` |
| Wording and controls match the running app | You compare design, not copy | New copy per direction | Not needed |
| Direction 3 shows event titles beside earlier days at desktop width | They exist in the synthetic calendar and there is room | Faces only | Remove `d.title` in `3.html` |
| Days without a check-in are not drawn at all | Every round 1 critic read the empty rings as missed days, which breaks the no-guilt rule. The running app still draws them | Empty rings, as in the app | Drop the `filter` in each file |
| The note box sits above the answers and says "One line, if you like. Then tap an answer to save it." | The tap that saves comes last, after typing. This is the one wording change from the app | "Tap an answer above to save." | Swap `K.note()` and `K.answers()` |
| The hotline stays fixed above the navigation on phones | In the app it is cut off at 390 by 844 | At the end of the page | Move `K.hotline()` out of `.dock` |

## Critic results, step 1

Each round used new reviewers who saw only the brief and the screenshots. Directions 2 and 3 failed after round 3, so each got its one different layout; direction 1 got small fixes. The last column is the final review. "Matches the references" was not applicable throughout, because no references were given.

| Check | 1 Lanterns | 2 Woven mat | 3 Tear-off calendar |
|---|---|---|---|
| Task obvious in 3 seconds | Pass | Pass | Pass |
| One focal point | Pass | **Fail** | Pass |
| Would not fit another app | Pass | Pass | Pass |
| Long text and empty data | **Fail** | **Fail** | Pass |
| Matches references | Not applicable | Not applicable | Not applicable |

Still open:

- 1: the note box shows three lines of a full 280-character note. With a very long question and the note open, the fixed bars cover 50 px of the answers at 360 by 740 until you scroll.
- 2: the two bright bands compete with the answers. The first-day screen looks bare. The bars cover 31 px of the answers in the same case.
- 3: the first-day message is too large. Earlier days are bright and can read as a mood log. The short check looks like loose text.
- All: the note box scrolls after three lines.

Measured: no sideways scroll at 360, 390 or 1280; every control at least 44 px; no console errors; text pairs checked at 4.5:1 or more. Checked in Chromium only, not Safari, a real phone or a screen reader.

The mechanical design check gives one warning, on the shadow under the calendar page in direction 3. It is an offset shadow, not a glow, so it stays.

## Choices, steps 2 to 5

You chose direction 1, the lanterns, on 2026-12-26.

| Choice | Reason | Rejected option | Undo |
|---|---|---|---|
| Colour names in `tokens.css` match `src/app/globals.css` | Moving the app over is then mostly a swap of values | New names | Rename in `tokens.css` |
| Foundation is plain CSS and HTML in `brand/` | "No feature code yet"; it opens without a build | React components in `src/` | Delete `brand/` and the line in `CLAUDE.md` |
| `check.mjs` fails on raw values and low contrast | A rule that runs is kept longer than a rule that is written | Only a note in the guide | Delete the file |
| The weekly short check moved from under the question to after "Saved." and the empty screen | Critics found two questions on one screen. This changes the app's current order | Keep both on the home screen | Call `short()` when `view.step === "ask"` in `checkin.html` |
| The string stays on the check-in although critics twice asked to shrink or move it | It is the direction you picked | Move it to My notes | Remove `garland()` in `checkin.html` |
| Navigation moves to the end of the page while a note is open; the hotline stays fixed | On a 360 by 740 phone the bars covered the answers | Hide the navigation | Remove `.writing .dock` |
| Today's place on the string shows the saved answer | A mis-tap between neighbours is then visible | A lantern with closed eyes only | Edit `garland()` |
| After "Okay" or "Hard", the saved screen shows a lantern without a face | A contented face above "Today: Hard" is wrong | The same face for every answer | Use `"content"` in `saved` in `checkin.html` |
| Form lanterns light without a face | A smile beside an answer about feeling hopeless is wrong | Smiling lanterns | Use `"awake"` in `form.html` |
| The stress form puts the setup questions and the PHQ-2 on one page | It has to stress the tokens. The app asks them one at a time and should keep doing so | | It is only a test page |
| Doctor page: the "wants to talk about" and "Tap and words" boxes became starter 1 and tags on the check-ins | The same quotes appeared three times | Separate boxes, as in the app | Restore the sections |
| Doctor page: a full list of shared check-ins was added | A data-heavy screen was needed. The app shows only the entries behind each starter | | Remove the `.shared` card |
| PHQ-2 totals are body size | Big numbers read as a score | Large numerals | Edit `.totals dd` |
| Name kept: Kumusta | It is the product's name already | | |
| Logo is a folded paper parol with a light, hanging from the app's string. It joins the idea of Canva candidate 4 with the drawing of candidate 1 | It hangs, so it reads as a lantern, and the string is already in the app | A star in a ring: reviewers read it as a medal. A smiling star: close to the Carl's Jr. and Hardee's trademark | Copy the six `logo/runners-up/ring-*.svg` files over the logo files, remake the PNG icons, paste the paths of `ring-mark-dark.svg` into `LOGO` in `art.js` with its `viewBox` (18 10 164 200), and give the ring a stroke in the `.logo` rules of `components.css` |
| Runners-up kept: the parol in a ring, and the letter K with a star | The two clearest other ideas | Star as speech bubble, for the smiling-star problem | `logo/runners-up/`, `logo/candidates/3-letter-k.png` |
| Small icon drops the folds and the tassel | They blur at 16 px | One drawing for every size | Use `icon.svg` |

Canva: four images were made. Canva says they count toward the plan's monthly allowance, not as a separate charge. Nothing was bought, published or registered.

## Critic results, steps 2 to 4

Three rounds each, new reviewers every round. "Matches the references" was not applicable throughout, because no references were given.

| Check | Check-in | Form | Doctor page |
|---|---|---|---|
| Task obvious in 3 seconds | Pass, pass, pass | Pass, pass, pass | Pass, pass, pass |
| One focal point | Pass, pass, pass | Fail, fail, **pass** | Fail, fail, **pass** |
| Would not fit another app | Pass, pass, pass | Pass, pass, pass | Pass, pass, pass |
| Long text and empty data | Fail, fail, **pass** | Pass, pass, pass | Fail, fail, **pass** |

After round 3 a few remarks were still fixed: the saved answer is shown, the note box grows, newest check-in first, smaller PHQ-2 numbers, clearer unlit lanterns, and readable print. Those last fixes were checked by script and by eye, not by a new reviewer.

| Logo check | Round 1: smiling star in a ring | Round 2: folded star in a ring | Round 3: same, softer | New layout: star on a string (used now) |
|---|---|---|---|---|
| Reads as a parol | Pass (weak) | Pass | **Fail** | **Fail** |
| One focal point | Fail | Pass | Pass | Pass |
| Would not fit another app | Fail | Fail | Fail | **Fail** |
| Works at 16 px, on light and dark | Fail | Fail | Fail | **Fail** |

## Still failing

- **The logo.** It did not pass in three rounds and one new layout. Reviewers read the ring as a medal and the string version as a plain star. The string version is used because a prize is the worse message for this app, and because the string is already on the screens. Its score is lower than the best ring version: 1 of 4 against 2 of 4 in round 2. It was chosen for its meaning, not its score. It is a working logo, not a finished one. The golds are 2.0:1 and 2.69:1 on white, below 3:1. Logos are exempt, and `check.mjs` prints this as an exception.

## Remarks left open

These did not fail a check, but reviewers raised them in round 3.

- Check-in: the string is tall and comes before the question.
- Form: "Skip for now" appears twice, and "Over the last 2 weeks" is not visibly grouped with questions 3 and 4.
- Doctor page: the faces on the string repeat the list below, and starter 3 has no date or event.

## Moving into the app (2026-12-27)

Branch `feat/lantern-look`; the spec is `specs/lantern-look.md`. Before this, nothing in `src/` had changed. The logo went in as it is, by the owner's choice, although it failed its review.

- The weekly short check moved from under the question to after an answer.
- The doctor's "What the patient wants to talk about" and "Tap and words" sections became tags in one list of shared check-ins. The doctor now reads every approved check-in in full on screen; before, only the topic, the mismatches and the sources under "Why this?". Nothing more is sent. Paper lists only the tagged ones, so ordinary notes stay on one page.
- After Done or skipping, focus goes to the next question. It went to the app name before.
- A phone held sideways keeps the hotline in view, but not the navigation.

## Not verified

- A real iPhone or Android phone, a screen reader, and paper printing. Checks ran in Chromium and in Playwright's WebKit, and print was only viewed on screen.
- Real users. All "critics" were AI reviewers looking at screenshots.
- Trademarks. Only web searches were done, for a smiling star, a star in a ring, a parol, and a star on a string.
- **The name.** "Kumusta, Kabayan" was a 2020 mental-health app for Filipino workers in Macau. Whether it still exists was not confirmed.

