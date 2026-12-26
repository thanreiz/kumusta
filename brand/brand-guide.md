# Kumusta brand guide

The idea: a string of lanterns in the evening. Each answer hangs one up. Nothing counts them.

- Values: [tokens.css](tokens.css). Parts: [components.css](components.css) and [art.js](art.js). Every state: open [gallery.html](gallery.html).
- Examples: [check-in](screens/checkin.html), [form](screens/form.html), [doctor page](screens/doctor.html). Add `?state=long` or `?state=empty` to stress them.
- Before you finish any screen, run `node brand/check.mjs`. It fails on raw values and on contrast that is too low.

These files are the reference, and the app in `src/` follows them. Its values are in `src/app/globals.css`; `tests/look.test.ts` fails if the two differ, so change both.

## The rules that matter most

1. One question or one main thing per patient screen. The lanterns are the loudest thing on the check-in screen.
2. A day without a check-in is left out. Never draw a gap, an empty ring, a count or a streak.
3. A mood is always a face and a word. Colour only helps.
4. The hotline is on every patient screen, fixed at the bottom, and never the loudest thing.
5. A lantern smiles only when nobody has just told us something hard. While waiting or on a form it has no face. After an answer, today's place on the string shows the answer given.
6. No diagnosis, no severity label, no praise for answering.

## Colour

| Use | Token |
|---|---|
| Page, surface | `bg`, `surface` |
| Text, quieter text | `ink`, `muted` |
| The main action, links | `accent`; hover `accent-strong`; picked `accent-soft` |
| Header, and only the header or the doctor's sidebar | `night`, with `on-night` text |
| The string, the parol, one highlighted block | `parol`, `parol-soft` |
| Moods | `good`, `okay`, `hard` |
| Hotline and errors | `danger`, `danger-soft` |
| Edges of fields and choices | `field`. `line` is for dividers only |

Gold is never text and never a button. Red is for the hotline, errors and the one button that deletes everything, never for "Hard". Text needs 4.5:1; large text, icons and edges need 3:1. A new pair goes into `check.mjs` first.

## Type

Montserrat 800 for headings and the lantern words. Poppins 400 for text, 600 for labels and buttons. Eight sizes, `text-xs` (13 px) to `text-4xl` (48 px). Fields are 16 px or more, so phones do not zoom in. The check-in question is 36 px on a phone and 48 px on a computer; past 40 characters it drops to 22 px (28 px on a computer).

## Space, shape, motion

- Spacing steps are 4, 8, 12, 16, 20, 24, 32, 40, 48 and 64 px. More space above a heading than below it.
- Radius: 12 for fields, 14 for buttons, 16 for cards. A card has a shadow or a border, never both. No card inside a card.
- Use a card only for a record that should stand apart. Most sections need only space.
- Motion is short: 150 ms for colour, 250 ms for a lantern lifting. Nothing loops except the saving spinner. Reduced motion turns it all off.

## Components

| Component | Use it for | Keep in mind |
|---|---|---|
| `Art.garland` | Answered days, or the questions on a form | Up to 6 items on a phone and 10 on a computer. Say so when more exist |
| `Art.answers` | The three answers | The small version is for when a note is open |
| `.btn-primary` | The one thing that saves | At most one per screen. The check-in has none, because the lanterns are the action |
| `.btn-secondary`, `.btn-quiet`, `.btn-icon` | Other actions; skipping; closing | An icon button needs an `aria-label` |
| `.input`, `.choice` | Text; picking one | Label always visible. The error goes right under the question, and a way to skip goes under the answers |
| `Art.fold` | Quotes that may run long | Folds the quote after three lines, never the question that follows it. Print shows everything |
| `.starters`, `.entries`, `.totals`, `.tag` | The doctor page | Totals show "3 of 6", never a colour or a word for how bad |
| `.notice`, `.empty`, `.skeleton`, `.spinner` | Saved or failed; nothing yet; loading; saving | Every screen has its empty, loading and error state |

Keyboard: everything works with Tab, Enter, Space and the arrow keys, with a 3 px focus ring. After a view changes, move focus to its heading (`Heading` in `src/components/focus.tsx`), or to the field when a note opens. Tap targets are at least 44 px.

## Icons

Phosphor, through `Icon` in `src/components/icon.tsx`. Outline by default; filled only for something that is on, such as the current page. Use one to help find an action, a section or a state. Leave it out on answers, "Cancel", "Skip" and "Not now". An icon never stands in for a word, except on a small button with an `aria-label`. Headings lose theirs on paper. Do not draw new ones by hand.

## Words

Short, kind, plain. Say what happened and what to do: "That didn't save. Please tap your answer again." Offer a way to skip wherever an answer is not needed. Do not write "great job", "you missed" or "you should", and use no exclamation marks.

## Logo

| File in `logo/` | Use |
|---|---|
| `lockup-light.svg`, `lockup-dark.svg` | On light and on night. The word is outlines, so no font is needed |
| `mark-light.svg`, `mark-dark.svg` | The lantern alone, 24 px and up |
| `icon.svg` | App icon |
| `favicon.svg` | 16 to 32 px. Star, light and string; no folds or tassel, because they blur at that size. PNG copies sit beside it |

The logo is a folded paper parol with a light inside, hanging from the same string as the check-ins. It has no face. The lantern with a face is an illustration for screens, not the logo.

Leave free space around it equal to the length of the tassel. Always keep the string: a star alone looks like a rating or a favourite. Do not put the star in a ring, which reads as a medal. Do not recolour, tilt, or add snow, lights or other holiday decoration. `parol-deep` is for the logo's folds only.
