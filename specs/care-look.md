# Care look

Replaces `specs/lantern-look.md`. The approved design is the mockup "Kumusta care look" (2026-12-27): deep green, thin gold lines, two hands that reach for each other, soft grey cards, DM Sans, and motion on every screen. What the app does, says and stores does not change, except where listed here.

## Design

- **Green screens** (`Stage`): the opener, "Sent" and "Consult finished". Gold lines draw themselves, then one hand-drawn picture rises in (see `brand/brand-guide.md`).
- **Every other screen** is white with grey cards (`bg-card`). A card has no shadow and no border. White tiles sit inside a card only for answers.
- **Check-in**: green curved header, greeting, day strip, then one card with the question and three faces. A tap marks the face, and it pops up on today in the strip. A day in the strip opens what was said that day right under it, in the same card. The question stays. The day again, or the X, closes it.
- **Tab bar**: a floating green pill that fills like water once. The rectangle behind the current tab slides to the next one. The hotline row sits right above it on the check-in.
- **Doctor page**: a green side panel with the patient and "What came up" on a computer; one column on a phone.
- **Small states** (waiting, empty, error, setup): `Doodle`, a hand-drawn picture (see `brand/brand-guide.md`).

## Motion

- Entering: a page fades in, its blocks slide in from the right one after another (420 ms, ease-out). Green screens open as a growing circle.
- Moving things ease in and out (`ease-move`). Nothing loops.
- The safety screen never animates.
- Reduced motion turns all of it off.

## Acceptance

1. `src/app/globals.css` and `brand/tokens.css` hold the same values, and `node brand/check.mjs` passes.
2. No lantern, parol or garland is left in `src/`.
3. The day strip leaves out quiet days, shows today, and shows today's answer after a tap.
4. The hotline is in view on the check-in, and on any patient screen once something risky was heard, and the navigation never covers an answer.
5. The safety screen has no running animation, and its numbers are in view at once.
6. With reduced motion nothing runs, and every screen is complete.
7. No sideways scroll at 360 px, also while things move. Tap targets are at least 44 px.
8. The printed doctor page is still one page, without hands, lines or colour bands.
9. Every existing test on behaviour, privacy and safety still passes.
