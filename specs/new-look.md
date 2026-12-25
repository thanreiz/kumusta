# New look (Frontend 1)

Status: mockups approved by Ethan on 2026-12-25. Pictures: a phone side for the patient, a computer side for the doctor.

## Goal

The app stops being plain text. Patient side: friendly, few words, big faces and icons, with a parol (star lantern) as its own character. Doctor side: a calm workspace that can be read in 30 seconds. No behaviour from earlier rounds is lost.

## Patient flow

1. Opener, before consent, on every first visit: parol, "Kumusta?", "One tap about your day. You decide what your doctor sees.", button "Start", hotline.
2. Consent, same words as before.
3. One setup question: "If I don't hear from you, what should I do?" Choices "Nothing, that's okay" and "One gentle hello", link "Skip", note "You can change this anytime." Skip means nothing. It can be changed on the Learned page.
4. Home: parol and "Kumusta", chip "Connected to Dr. Lim" (opens the leave dialog), week strip, event icon, question, three faces with words, "Add a line", "Don't bring this up again", hotline, bottom navigation with icons.
5. After a tap: "Saved." with the lit parol, eyes closed and calm, button "Done". The check-in is already saved, so Done is optional. No praise.
6. My notes: event icon, mood face, star on the marked topic, Edit, Remove, and "Approve and show my doctor" always in reach.

Week strip: Monday to Sunday in Manila time. A day with a check-in shows the face and word of its latest one. Other days are plain outlines: no red, no counts, no streaks.

Gentle hello: only if chosen, only inside the app, once per quiet spell. When the last check-in is two or more days old: "Hello again. No need to catch up." Button "Okay". No phone notifications.

## Doctor

- Computer layout: slim sidebar (logo, Patients, Ana with her status, Staff log, Dr. Lim "Demo data"). Below 768 px it becomes a top bar.
- Invite: big QR code, the approved text, "Open demo inbox", "Copy link", "Cancel invite", steps Invited, Connected, Notes ready.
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

- [ ] All earlier end-to-end tests pass with the new opening steps.
- [ ] Opener, then consent, then the setup question; a reload never repeats an answered step.
- [ ] Week strip and gentle hello follow the rules above (unit tests).
- [ ] No sideways scroll at 360 px on any screen; doctor page fits 1280 by 800 and prints one page.
- [ ] No console errors.
