# Kumusta brand guide

The idea: two hands that reach for each other, in the logo. The drawings show people in everyday moments.

- Values: [tokens.css](tokens.css). The app in `src/` uses the same ones in `src/app/globals.css`; `tests/look.test.ts` fails if the two differ, so change both.
- Parts: `src/components/ui.tsx`, `art.tsx`, `icon.tsx`, `week-strip.tsx`. See them at `/styleguide`.
- Before you finish any screen, run `node brand/check.mjs`. It fails on raw colours and on contrast that is too low.
- The earlier lantern look is in [archive/lantern](archive/lantern). It is history, not a reference.

## The rules that matter most

1. One question or one main thing per patient screen.
2. A day without a check-in is left out. Never draw a gap, an empty ring, a count or a streak.
3. A mood is always a face and a word. Colour only helps.
4. The hotline is on the check-in, right above the tab bar, and never the loudest thing. On other patient screens it shows once something risky was heard, and it stays on the pages with no way back to the check-in (deleted, invitation, not found, error).
5. The safety screen has no drawings, no gold lines and no motion. Numbers first.
6. No diagnosis, no severity label, no praise for answering.

## Colour

| Use | Token |
|---|---|
| Page, tiles and fields | `bg`, `surface` |
| Cards | `card` (white) on the soft green `bg`, with `shadow-soft` and no border |
| Text, quieter text | `ink`, `muted` |
| The main action, links, what is picked | `accent`; hover `accent-strong`; second button `accent-soft` |
| Green screens, the header, the tab bar, the doctor's panel | `deep`, with `on-deep` text |
| Lighter green for what is picked: the tapped answer, the current tab, tick boxes | `leaf` |
| Thin lines, one marked word or block | `gold`, `gold-soft` |
| The patient's initial | `peach`, `on-peach` |
| Moods | `good`, `okay`, `hard` |
| Hotline and errors | `danger`, `danger-soft` |
| Edges of fields and choices | `field`. `line` is for dividers only |

The green behind the check-in has a fine paper grain (`.grain`) and, on a computer, gold lines beside the words, never behind them. Gold is never text and never a button. Red is for the hotline, errors and the one button that deletes everything, never for "Hard". The one other use is the "Please read this first" card on Dr. Lim's page: a line that sounds serious is a warning, not a mood, so its title and the underline under the found words are red (`danger` on `danger-soft`, edge `danger-line`). Text needs 4.5:1; large text, icons and edges need 3:1. A new pair goes into `check.mjs` first.

## Type

DM Sans for everything: four weights, so the eye lands in order:

- 700: the title or question of a screen, card headings, and the one quote or number that matters most.
- 600: buttons, answers, names of list rows, and a key fact inside a sentence.
- 500: quotes and small actions beside something bolder.
- 400: everything else. Times, counts and help text are also `muted`.

One 700 title for each screen or card. If two things next to each other are bold, one of them should not be. Nothing is smaller than 13 px, and fields are 16 px or more, so phones do not zoom in.

## Shape

Radius: 14 for fields, 20 for cards and the tab bar, full for buttons. Spacing goes in steps of 4. Tap targets are at least 44 px. White tiles sit inside a card only for answers and for what the AI sees.

## The drawings and the lines

Use `Stage` for a whole green screen. It has one drawing: a dog on the opener, someone waiting while notes are on their way, a heart once they are sent, a hello for a finished consult. A drawing is never the only sign of a state.

All drawings use `Doodle`: hand-drawn people from Open Doodles by Pablo Stanley (CC0, opendoodles.com). They are in `ink` and `good` everywhere. On dark green the figure is also filled with `bg` and has a thin `bg` edge, and its file starts with `green-`. The files are in `src/art`. One picture per screen, straight on the page, and never on the safety screen. Do not draw new ones in another style.

## Motion

| What | How |
|---|---|
| One tab to another | The old page melts into the new one, so the green never blinks (`src/lib/use-melt.ts`) |
| Cards and list rows | `slides`: in from the right, one after another, fading in |
| Words on a green screen | `rises`: up from below |
| Tags | `pops` |
| Gold lines | Drawn from one end to the other when a page opens, once |
| Something that opens or shuts | `.fold`, 300 ms |
| A press | 150 ms, a little smaller |

Things that arrive use `ease-out`; things that travel use `ease-move`. Nothing loops, nothing makes the person wait, and reduced motion turns all of it off.

## Icons

Phosphor, through `Icon` in `src/components/icon.tsx`. Outline by default; filled only for something that is on, such as the picked topic. The tabs stay outlined. Use one to help find an action, a section or a state. Leave it out on answers, "Cancel", "Skip" and "Not now". An icon never stands in for a word, except on a small button with an `aria-label`. Headings lose theirs on paper. Do not draw new ones by hand.

## Words

Short, kind, plain. Say what happened and what to do: "That didn't save. Please tap your answer again." Offer a way to skip wherever an answer is not needed. Do not write "great job", "you missed" or "you should", and use no exclamation marks.

## Logo

A heart made of two arms, on a green tile. `logo/mark.svg` is the drawing; the icons are made from it. Keep the tile, keep the two skin tones, and leave a quarter of its width free around it. Do not tilt, outline or recolour it.
