# One connected story

Kumusta can be used from the first tap to the end of the consult without a dead end. Approved mockup: six screens, 2026-12-27. No database change. No change to the risk rules or to who gets an alert.

## Screens

**1. Saved (`/`).** As before, "Done" is now a secondary button. Under it, the demo strip: "Demo. Skip ahead to the evening before the consult." and the button "Next: Ana's notes". It moves the demo clock to the evening before and opens `/notes`. The strip is not shown when an approval is in place.

**2. Nothing due (`/`).** "Nothing to ask right now. I'm here.", the next event, and "Check in anyway". It asks "How are you right now?" with the same three answers and optional line. It can be closed with nothing saved, and it has no "Don't bring this up again". It can be used as often as wanted.

**3. Sent (`/notes`).** After approving, the page shows "Sent to Dr. Lim." at the top, in view, with "12 check-ins, with names and places replaced. Change anything and it comes back to you.", "Back to my notes" and the demo strip "Demo. Now be the doctor." with "Next: Dr. Lim's page". Reopening My notes later shows the notes, with a short "Sent to Dr. Lim." line at the top.

**4. Doctor page on a phone.** One row holds the logo mark, Ana with the status, and Staff log. A smaller title and one short line follow. The first conversation starter begins above y = 260 at 360 x 740.

**5. Doctor page.** Each starter has "Talked about", a toggle kept in this browser until the consult is finished. From 900 px, the patient's own words, the PHQ totals and "After the consult" are cards in the side column. Totals are large and side by side, with no colour and no word for how bad.

**6. Finish.** "After the consult" says "Deletes Ana's shared notes from our server." with "Finish consult". Then: "Consult finished.", "Ana's shared notes are deleted. Ana keeps every check-in.", "Back to the demo" and "Invite Ana again". If the server cannot be reached it says so and nothing is shown as deleted.

## Fixes

- "Invite patient" brings the QR code into view.
- While Ana is only invited, the doctor page does not show approved notes.
- A connected doctor can always end the session.
- When Ana changes sent notes, the doctor reads "Ana changed the notes. Waiting for a new OK.", not the text for "never sent".
- Opening a used invite on the connected device says "You're connected to Dr. Lim".
- The doctor's logo leads to `/demo`.
- Staff log shows how many entries it has.
- Tapping a hanging face does not add a Back step.
- My notes says one of: not sent yet, taken back, or not taken back yet because this device is offline.
- "Your request to be contacted is logged" goes away with the next action.
- Notes' Edit can also change the mood.
- The short check can be opened from My notes at any time.
- A demo clock jump lists only events that would ask something.
- The consent text matches the rules: the hotline shows for any answer that sounds risky, and only the most serious ones also reach the staff log.
- A starred note is not quoted again in another starter. A check-in with no line is not written "(no note)".
- Swapped places read as normal English, for example "friends somewhere", never "in a place". Names and places are still always replaced.
- `HANDOFF.md` and `README.md` say that merging to `main` updates the public site.

## Acceptance

1. From `/demo`, on one device, only on-screen main buttons lead through check-in, notes, approval, doctor page, finish and back to `/demo`.
2. After approving, "Sent to Dr. Lim." is inside the window without scrolling, at 360 x 740 and 1280 x 800.
3. A check-in made with "Check in anyway" shows in the week, in My notes and, once approved, on the doctor page. A risky line there shows the safety screen.
4. Finishing deletes the session on the server: the doctor's and the patient's tokens both answer "ended". Ana's own check-ins stay.
5. Each fix above has a check. Existing tests still pass, changed only where this spec changes the behaviour.
6. No sideways scroll at 360 px or with 200% text. Tap targets are 44 px. No console errors.
