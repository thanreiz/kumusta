# Overall look

Replaces the check-in, colour and doctor page parts of `specs/care-look.md`. The approved design is the mockup "Kumusta overall look" (2026-12-27): a darker green, white cards on a soft green page, and one clear main thing on each screen.

## Design

- **Colour**: page `bg` soft green, cards white with a soft shadow, `deep` dark green, `leaf` for what is picked on dark green.
- **Check-in home**: the question is the largest text, on the dark green. Three large white answers overlap its lower edge. Under them: "Tell me more" and "Don't bring this up again", then "Your week", then the consult.
- **After a tap**: the heading says what was saved, the picked answer turns green, and its face flies to Today. "Tell me more" becomes a question about that answer: "What made it good?", "What kind of okay?", "What made it hard?". Ana can write one line, change the answer, or be done.
- **Doctor page**: the first starter is large, with the face she tapped. The sentence that differs from the tap is marked. "Two weeks" shows each day with a check-in in its row, Good, Okay or Hard. All shared check-ins are in one card.

## Acceptance

1. `globals.css` and `tokens.css` hold the same values, and `node brand/check.mjs` passes.
2. The question, its answers and the two small buttons are above the hotline at 360 x 740.
3. A line written after the tap is saved with that check-in, keeps the tap and its time, and takes back an earlier approval.
4. A line written after the tap goes through the same safety check as one written before it.
5. "Change" brings the answers back. The new answer replaces the old one and keeps the line.
6. After a hard answer only that face stays.
7. "Your week" and "Two weeks" leave out days without a check-in. Each face has its word for screen readers.
8. Only the sentence that differs is marked, and the reason is also there as text.
9. The printed doctor page is still one page.
10. Every existing test on behaviour, privacy and safety still passes.
