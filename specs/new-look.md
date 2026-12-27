# New look (Frontend 1)

Status: mockups approved by Ethan on 2026-12-25. Pictures: a phone side for the patient, a computer side for the doctor.

## Goal

The app stops being plain text. Patient side: friendly, few words, big faces and icons, with a parol (star lantern) as its own character. Doctor side: a calm workspace that can be read in 30 seconds. No behaviour from earlier rounds is lost.

## Patient flow

1. Opener, before consent, on every first visit: parol, "Kumusta?", "One tap about your day. You decide what your doctor sees.", button "Start", hotline.
2. Consent, same words as before.
3. Two setup questions. First: "If I don't hear from you, tell me what you'd like" Choices "Nothing, that's okay" and "One gentle hello", link "Skip", note "You can change this anytime." Skip means nothing. It can be changed on the Learned page. Second: "Anything you want Dr. Lim to know first?", a short text box with "In your own words. Dr. Lim sees it only when you approve your notes.", buttons "Save" and "Skip". It shows in My notes as "In your own words" and can be edited there.
4. Home: parol and "Kumusta", chip "Connected to Dr. Lim" (opens the leave dialog), week strip, event icon, question, three faces with words, "Add a line", "Don't bring this up again", hotline, bottom navigation with icons.
5. After a tap: "Saved." with the lit parol, eyes closed and calm, button "Done". The check-in is already saved, so Done is optional. No praise.
6. My notes: event icon, mood face, star on the marked topic, Edit, Remove, and "Approve and show my doctor" always in reach.

Week strip: Monday to Sunday in Manila time. A day with a check-in shows the face and word of its latest one. Other days are plain outlines: no red, no counts, no streaks.

Gentle hello: only if chosen, only inside the app, once per quiet spell. When the last check-in is two or more days old: "Hello again. No need to catch up." Button "Okay". No phone notifications.

## How patients arrive

People come to Kumusta after booking a consult with E-Konsulta, so the doctor and the consult already exist. Kumusta never asks for a condition and never shows one: a diagnosis is the doctor's to make and stays in the clinic's own records. In the demo this handoff is made up; no E-Konsulta system is connected.

- Email subject stays. Body: "Hi Ana, you have an E-Konsulta consult with Dr. Lim on Tue, Dec 29, 10:00 AM. Dr. Lim invites you to Kumusta, to share how your days are going before you meet. Dr. Lim only sees what you approve. If you don't know Dr. Lim, ignore this message." Button: "Open Kumusta".
- There is one confirmation only: "Accept" on the invitation page.

## Doctor

- Computer layout: slim sidebar (logo, Patients, Ana with her status, Staff log, Dr. Lim "Demo data"). Below 768 px it becomes a top bar.
- Invite: big QR code, the approved text, "Open demo inbox", "Copy link", "Cancel invite", steps Invited, Connected, Notes ready.
- "In the patient's own words" shows what the patient wrote at the start, as a quote, never as a diagnosis. Hidden when empty.
- Staff log: a serious answer there reads "their own words at the start".
- Notes ready: conversation starters largest; at the side what the patient most wants to talk about, tap and words with faces, questionnaire totals without a severity. Printing still gives one page without the sidebar.

## Rules

Invitations, never tasks ("do this today"). Never predicts or diagnoses. Mood is always a face and a word, not colour alone. Targets at least 44 px, text contrast at least 4.5:1, works at 360 px, respects reduced motion.

## Work split

| Who | Files |
|---|---|
| Lead | tokens in `globals.css`, `art.tsx`, `ui.tsx`, state fields, tests |
| Patient agent | `src/app/(patient)/*`, `/join`, `/inbox`, `/demo`, patient components, `src/lib/week.ts`, `src/lib/hello.ts` |
| Doctor agent | `src/app/doctor/*`, `src/app/staff/*`, `src/components/doctor/*` |

## Done when

- [x] All earlier end-to-end tests pass with the new opening steps.
- [x] Opener, then consent, then the setup question; a reload never repeats an answered step.
- [x] Week strip and gentle hello follow the rules above (unit tests).
- [ ] No sideways scroll at 360 px on any screen; doctor page fits 1280 by 800 and prints one page. (True with the demo data. With 19 check-ins of 280 characters it prints two pages.)
- [x] No console errors.

## Front-end round: to fix before merging

From a tester's pass on 2026-12-25. No blockers.

- [x] Keyboard focus is lost when a screen changes. Screen and step headings take focus (never on first load), and when a focused control disappears the nearest heading or control takes over (`src/components/focus.tsx`).
- [x] A 280-character text without spaces makes My notes scroll sideways. It now wraps on My notes, AI view, Learned, the doctor page and in print.
- [x] Very long notes print on 3 to 4 pages. Printing keeps each item on one page. Nothing is shortened or hidden, unlike the one page with shortened text first noted here. Long notes print in one column with the words in two and slightly smaller text. The demo data and a few 280-character notes print one page; 19 check-ins of 280 characters run on to two.
- [x] At 200% text size home scrolls sideways and labels collide. The week strip, navigation and answer buttons now wrap onto more rows; checked by setting the root font size to 200%.
- [x] Field borders too faint. New `--color-field` token, over 3:1 against the field and the page; card borders unchanged.
- [x] "Saved." may not be announced. A live region is on the page before its text changes (home and questionnaire).

Not checked yet: a real screen reader, a real phone, Safari by hand, and the "still trying to send" line while offline.
