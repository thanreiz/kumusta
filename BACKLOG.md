# Backlog

- should-fix before real use: risk phrase lists need review by a clinician; keyword rules miss indirect wording.
- should-fix before real use: clinic alerts and reach-out requests need a real server, staff sign-in and agreed on-duty hours.
- nice-to-have: consent screen has no explicit "not now" button.
- should-fix before real use: de-identification is rule-based; a lowercase unknown name with no marker (si, ni, kay) can slip through, as can indirect identifiers ("my boss at the bank").

## Doctor page
- Starters route needs sign-in and rate limits before it gets a real key.
- "Why this?" lists are left off the printed page to keep it to one sheet.

## From the full QA pass
- Doctor page does not flag that a safety screen was shown; a risky line appears only as an ordinary check-in. Ask a clinician what they need.
- The 404 page is the framework default.
- Muting matches the exact event title only ("Commute pauwi" and "Commute to work" are separate).

## Two sides
- should-fix before real use: expired rows are deleted only when a new invite is made. Add a scheduled cleanup.
- nice-to-have: if the reply to an accepted invite is lost, the patient sees "didn't work" while the doctor sees "Connected". A new invite fixes it.
- nice-to-have: rate limits are kept per server instance.
