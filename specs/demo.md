# Demo mode

Covers NF10. `/demo` walks the three moments with Ana's made-up data:

1. Check-in: resets to the seed and opens the app (consent first).
2. Notes for the consult: moves the clock to the evening before and opens the notes.
3. Doctor page.

`e2e/demo.spec.ts` runs all three and must pass three times in a row.
