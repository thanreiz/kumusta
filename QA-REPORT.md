# Full QA pass, 2026-12-25

Checked with: 137 unit tests, 30 browser tests (Android Chrome and iOS Safari profiles at 360 px, run three times in a row), lint, type check, the CI secret scan, and screenshots of each screen at 360 px and 1280 px. The browser profiles are emulated; no physical phone was used.

## Must-have functional requirements

| ID | Result | How it was checked / what is not covered |
|---|---|---|
| FR01.01 consent | Pass | e2e/consent; also names the PHQ questions |
| FR02.01 synthetic calendar | Pass | tests/seed |
| FR02.02 prompt after an event | Pass | tests/checkin, e2e/checkin. Uses a demo clock, not push notifications |
| FR02.03 optional 280-character line | Pass | tests/checkin |
| FR02.04 X, no streaks or scores | Pass | e2e/checkin |
| FR03.01 notes the evening before | Pass | e2e/notes. The draft shown is made on the device |
| FR03.02 remove, left out everywhere | Pass | tests/notes, e2e/privacy checks the request body |
| FR03.03 names and places swapped | Pass for the seed data | Rule-based. Unknown lowercase names without a marker, and indirect details, can slip through |
| FR03.04 "what the AI sees" | Pass | e2e/ai-view; lists only what would be sent |
| FR04.01 one page, three starters | Pass in mock mode | **Live AI path untested: no API key.** Its request and reply handling are tested with a faked network |
| FR04.02 tap and words side by side | Pass | e2e/doctor |
| FR04.03 "why this?" | Pass | e2e/doctor |
| FR05.01 hotline on a risky answer | Pass for the listed phrases | **Phrase lists are not clinically validated** |
| FR05.02 reach-out only on yes | Pass | tests/safety, e2e/safety |
| FR05.03 clinic alert for most serious | **Simulated** | Logged in this browser and shown on `/staff`. Nobody is actually notified |

## Non-functional requirements

| ID | Result | Note |
|---|---|---|
| NF01 synthetic data, no credentials | Pass | CI secret scan; repo search in the submission step |
| NF02 no names or places in AI requests | Pass for the demo data | tests/starters-route, e2e/privacy |
| NF03 no data retention | **Not met by code** | Needs a zero-retention setting on the AI account before a pilot |
| NF04 one tap, under 10 s | Pass | One tap saves; not timed with real users |
| NF05 one page, under 2 minutes | Pass for one page | Seed data prints on one A4 page; reading time not tested with a doctor |
| NF06 360 px, no download | Pass | Emulated browsers |
| NF07 hotline within 1 s | Pass | e2e/safety |
| NF08 kind language, no judging | **Partly changed** | Kind and non-judging by review. The PRD asks for Taglish; the app is English for now by the owner's choice |
| NF09 doctor page under 15 s | Pass in mock mode | Live call has a 12 s limit, then falls back |
| NF10 demo three times in a row | Pass | |
| NF11 public, MIT | Pass | |

## Strict critique: found and fixed

Blockers: the AI route was called before the patient approved; a name behind two markers ("kasama si ...") reached the AI (and the first fix for it then swapped "kung" after "ni Tita", now covered by exact-output tests); "ayoko na magpapakamatay" was not treated as most serious; text rewritten on the learned screen skipped the safety check; the PHQ-9 restarted after the safety screen.

Should-fix: highlighted cards lost their highlight; "what the AI sees" listed removed entries; muted entries were not counted as withheld; a new check-in did not withdraw an approval; two questionnaires at the same demo time were deleted together; consent did not mention the PHQ.

Leftovers are in BACKLOG.md.

After deploying to https://kumusta-eight.vercel.app, the three demo moments ran there in an emulated 360 px Chrome with no console errors.

## 2026-12-27: Hackathon polish

- 274 unit tests, type check and lint pass. 134 end-to-end tests pass on emulated Android and iPhone at 360 px, 2 are skipped on Safari as before.
- Every item in `specs/hackathon-polish.md` has a test. The error page and its "Try again" were checked by hand with a page made to fail.
- Not checked: a real phone, live AI, and the public site, which is deployed by hand.

## 2026-12-27: One connected story

- On a production build: 337 unit tests, type check and lint pass. 206 end-to-end tests pass on emulated Android and iPhone at 360 px, 2 are skipped on Safari as before.
- `/demo` to "Consult finished" and back was walked with on-screen buttons only, at 360, 1280 and 1920 px, and with a doctor and a patient in separate browsers. No console errors and no sideways scroll. The printed page fits one A4 sheet.
- The first full run failed 7 tests: both emulated phones shared one address and went over the limit of 60 requests a minute. Each phone now has its own address in the tests. The limit itself is unchanged.
- Found in the last review and fixed: an invite or a tick left from a rehearsal in the same browser broke the next run. "Start as Ana" and "Reset the demo" now clear both.
- Risk rules, server routes and the database are unchanged.
- Not checked: a real phone, live AI, and the public site, which still has the version before this.

## 2026-12-28: Break test

- Five testers tried to break the live version (730e0dd): the demo path, safety, privacy, two devices, and the screens and claims. What they found and what was fixed is in `specs/demo-safe.md`; what is left is in BACKLOG.md.
- On a production build: 898 unit tests, type check and lint pass. Of 370 end-to-end tests on emulated Android and iPhone at 360 px, 368 passed and 2 are skipped on Safari as before. The Learned test, which also failed now and then on the live version, now waits for a row to unfold.
- The code review then found three mistakes in the fixes themselves: "take my life savings" raised an alert, "Movies made me cry" became "a friend made me cry", and "si lolo namatay" lost its verb. All three are fixed, and the numbers above are from after that.
- Dr. Lim's first card was then redrawn so that nothing on it is said twice. It was looked at in Chromium at 1280 and 360 px with a short, a long, a missing and an unstarred note. The numbers above include it.
- The demo path was walked at 360 px in Chromium and 1280 px in WebKit, with no console errors.
- Not checked: a real phone, live AI, and the public site, which still has the version before this.
