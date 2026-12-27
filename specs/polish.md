# Polish: what the check-in taught us, on every screen

Ethan polished the check-in tweak by tweak. These are the rules behind those tweaks. Nothing here adds a feature.

The patient side is shown on a phone and on a computer. The doctor side is shown on a computer only: its phone layout stays as it is.

## Rules

1. **Changed words ease in.** `TextMotion` does it for every `h1`, `h2`, `h3` and `p`, and it is already in the layout. A text that changes is one of those. Words that stay the same stand still.
2. **Nothing jumps.** A part that changes size eases to it, and what is below follows. Content that is swapped goes in `Ease`. A part that opens and shuts uses `.fold`, or `unfold` on a `<details>`. Never one inside the other.
3. **Changing a choice moves nothing below it.** Sets that take each other's place share one height, as tall as the tallest: a grid with every set in the same cell, the others `invisible` and `aria-hidden`. Only when the gap it leaves is small.
4. **One way to write.** Every text field on a page that is already open is a `WriteField`: it drops in softly, and has Back at the left, the count, and Save at the right. No Cancel.
5. **One way to pick a face.** `FaceChoice` in `faceGrid`: the chosen one has a line in its own colour, the others fade, all stay buttons.
6. **One row for a check-in.** The face, then `EntryText`: the title with the day at its right, then the words.
7. **Tap the thing itself.** No extra button for what a tap on the thing can do.
8. **Kind words, not a quiz.** What Kumusta says to Ana is a kind sentence or an invitation. Not for the PHQ questions, whose wording is fixed, and not for what the doctor may ask.
9. **Even spacing.** Steps of 4 px. The space above a text is the space below it. No card with one stray line: say it in the card it belongs to.

With less motion set on the device, nothing moves. A button never still moves when someone wants to press it.

## Acceptance

- On each screen, opening, closing, editing and removing never makes the page jump.
- Every row, field and face picker is the shared one.
- No sideways scroll at 360 px on the patient side, also with 200% text.
- The safety facts and the hotline stay as they are.

## Between tabs (2026-12-28)

- The old page melts into the new one (`src/lib/use-melt.ts`). The green never blinks, and the navigation stands still while its rectangle slides.
- Cards that come any other way fade in as they slide. Never on the safety screen: the hotline is there at once.
- The gold lines draw themselves once when a page opens, at the same place on every tab.
- However a text field goes away (Back, another tab, another question), new words in it are checked for risk.
