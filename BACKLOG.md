# Backlog

- should-fix before real use: risk phrase lists need review by a clinician; keyword rules miss indirect wording.
- should-fix before real use: clinic alerts and reach-out requests need a real server, staff sign-in and agreed on-duty hours.
- nice-to-have: consent screen has no explicit "not now" button.
- should-fix before real use: de-identification is rule-based; a lowercase unknown name with no marker (si, ni, kay) can slip through, as can indirect identifiers ("my boss at the bank").

## Doctor page
- "Why this?" lists are left off the printed page to keep it to one sheet.

## From the full QA pass
- Doctor page does not flag that a safety screen was shown; a risky line appears only as an ordinary check-in. Ask a clinician what they need.
- The 404 page is the framework default.
- Muting matches the exact event title only ("Commute pauwi" and "Commute to work" are separate).

## Two sides
- nice-to-have: if the reply to an accepted invite is lost, the patient sees "didn't work" while the doctor sees "Connected". A new invite fixes it.
- nice-to-have: rate limits are kept per server instance.

## Backend 2
- should-fix before real use: anyone can create demo invites, so strangers could use up the 100 AI calls of a day. The app then falls back to fixed rules.

## Lantern look
- should-fix: on My notes at 200% text, the approve button, hotline and navigation cover most of a 360 x 740 screen.
- nice-to-have: with 200% text the string of lanterns takes two rows, and the second row hangs from nothing.
