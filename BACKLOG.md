# Backlog

- should-fix before real use: risk phrase lists need review by a clinician; keyword rules miss indirect wording.
- should-fix before real use: clinic alerts and reach-out requests need a real server, staff sign-in and agreed on-duty hours.
- nice-to-have: consent screen has no explicit "not now" button.
- should-fix before real use: de-identification is rule-based; a lowercase unknown name with no marker (si, ni, kay) can slip through, as can indirect identifiers ("my boss at the bank").

## Doctor page
- "Why this?" lists are left off the printed page to keep it to one sheet.

## From the full QA pass
- Doctor page does not flag that a safety screen was shown; a risky line appears only as an ordinary check-in. Ask a clinician what they need.
- Muting matches the exact event title only ("Commute pauwi" and "Commute to work" are separate).

## Two sides
- nice-to-have: rate limits are kept per server instance.

## Backend 2
- should-fix before real use: anyone can create demo invites, so strangers could use up the 100 AI calls of a day. The app then falls back to fixed rules.

## Lantern look
- nice-to-have: with 200% text the string of lanterns takes two rows, and the second row hangs from nothing.

## One connected story
- nice-to-have: the doctor cannot send the patient a message. It needs a database change.
- nice-to-have: "go home to Pasig" becomes "go home somewhere". The place is hidden, but it reads oddly.
- needs a clinician: a line from the safety screen can appear in the second starter, under one where tap and words differ. Decide whether it should come first.

## Hackathon polish
- nice-to-have: no script rule in the Content-Security-Policy, because Next.js uses inline scripts. It needs a nonce per request.

## Design critique of the patient pages (2026-12-27)
- nice-to-have: 12 px text on Learned and My notes. The rule is 13 px.
- nice-to-have: on a phone, the hotline, the menu and "Approve and send" cover about 150 of 740 px while scrolling My notes.
- nice-to-have: inbox and join still have the old look.

## Review before the release of 2026-12-28
- should-fix: the short check shows no hotline until something risky was heard. Ethan asked for the hotline bar only on the check-in, so this needs a decision.
- nice-to-have: after the short check, the browser's own Back button returns to it.
- nice-to-have: a check-in Ana starts herself asks "How are you right now?" and then says "Your day was good."
- nice-to-have: on paper, a check-in tapped "hard" with ordinary words is only counted, not listed.
- nice-to-have: the PHQ line in the doctor's summary shows its dates only when opened.
- nice-to-have: the summary also counts "I wasn't alone" as being alone.
- nice-to-have: notes opened after a session ended do not print.

## Break test (2026-12-28)
- nice-to-have: with 200% text at 360 px, the hotline and tabs take half the screen.
- nice-to-have: `/api/cleanup` answers anyone. It only deletes expired rows.
- should-fix: a double tap on "Skip" skips both setup questions.
- should-fix: words left in a note row that was folded shut are checked only when leaving the page.
- should-fix: text with a null character is refused by the live database and retried forever.
- needs a clinician: "I took all my pills this week", "I cut myself shaving" and "I can't go on Friday" set off the safety flow.
- needs a clinician: "why not kill myself" counts as risky, not serious.
- needs a clinician: words such as "unalive" are not on the list.
- should-fix before real use: some names and details still reach the doctor: a name that starts a sentence in other wordings ("Jenrose is so mean"), a landline with no area code, and places that are not on the list. The patient sees every line first.

## Roadmap
- Voice notes in "Anything else you want Dr. Lim to know?": the patient records instead of typing, and gets the text and a short summary to edit before anything is shared. To settle first:
  - Where the voice is turned into text. A recording cannot have names replaced, so on the device is best; a service needs its own consent and no stored audio.
  - The safety check runs on the full text, never only on the summary, and the patient can still reach the hotline if the words were misheard.
  - Accuracy on real Taglish speech, which has not been measured.
  - Today's limits: 280 characters, own words never go to the AI, and the site's headers turn the microphone off.
