# Kumusta brand guide

The idea: two hands that reach for each other. They are apart while nothing was shared, and they meet when the patient sends her notes.

- Values: [tokens.css](tokens.css). The app in `src/` uses the same ones in `src/app/globals.css`; `tests/look.test.ts` fails if the two differ, so change both.
- Parts: `src/components/ui.tsx`, `art.tsx`, `icon.tsx`, `day-strip.tsx`. See them at `/styleguide`.
- Before you finish any screen, run `node brand/check.mjs`. It fails on raw colours and on contrast that is too low.
- The earlier lantern look is in [archive/lantern](archive/lantern). It is history, not a reference.

## The rules that matter most

1. One question or one main thing per patient screen.
2. A day without a check-in is left out. Never draw a gap, an empty ring, a count or a streak.
3. A mood is always a face and a word. Colour only helps.
4. The hotline is on every patient screen, right above the tab bar, and never the loudest thing.
5. The safety screen has no hands, no gold lines and no motion. Numbers first.
6. No diagnosis, no severity label, no praise for answering.

## Colour

| Use | Token |
|---|---|
| Page, tiles and fields | `bg`, `surface` |
| Cards | `card`, with no shadow and no border |
| Text, quieter text | `ink`, `muted` |
| The main action, links, what is picked | `accent`; hover `accent-strong`; second button `accent-soft` |
| Green screens, the header, the tab bar, the doctor's panel | `deep`, with `on-deep` text |
| Bright green for shapes: tick boxes, the edge of the header curve, water. White on it only at 24 px or as an icon | `leaf` |
| Thin lines, one marked word or block | `gold`, `gold-soft` |
| The patient's initial | `peach`, `on-peach` |
| Moods | `good`, `okay`, `hard` |
| Hotline and errors | `danger`, `danger-soft` |
| Edges of fields and choices | `field`. `line` is for dividers only |

Gold is never text and never a button. Red is for the hotline, errors and the one button that deletes everything, never for "Hard". Text needs 4.5:1; large text, icons and edges need 3:1. A new pair goes into `check.mjs` first.

## Type

DM Sans for everything: 500 for headings, 600 for labels and buttons, 400 for text. Nothing is smaller than 13 px, and fields are 16 px or more, so phones do not zoom in.

## Shape

Radius: 14 for fields, 18 for cards, full for buttons and the tab bar. Spacing goes in steps of 4. Tap targets are at least 44 px. White tiles sit inside a card only for answers and for what the AI sees.

## The hands and the lines

Use `Stage` for a whole green screen and `HandsBadge` for a small panel. `reach` is apart, `meet` is for notes that were sent, `wave` is for a finished consult. The two skin tones are fixed. The hands never point, judge or celebrate, and they are never the only sign of a state.

## Motion

| What | How |
|---|---|
| Cards and list rows | `slides`: in from the right, one after another |
| Words on a green screen | `rises`: up from below |
| Tags | `pops` |
| Something that opens or shuts | `.fold`, 300 ms |
| A press | 150 ms, a little smaller |

Things that arrive use `ease-out`; things that travel use `ease-move`. Nothing loops, nothing makes the person wait, and reduced motion turns all of it off.

## Icons

Phosphor, through `Icon` in `src/components/icon.tsx`. Outline by default; filled only for something that is on, such as the current page. Use one to help find an action, a section or a state. Leave it out on answers, "Cancel", "Skip" and "Not now". An icon never stands in for a word, except on a small button with an `aria-label`. Headings lose theirs on paper. Do not draw new ones by hand.

## Words

Short, kind, plain. Say what happened and what to do: "That didn't save. Please tap your answer again." Offer a way to skip wherever an answer is not needed. Do not write "great job", "you missed" or "you should", and use no exclamation marks.

## Logo

A heart made of two arms, on a green tile. `logo/mark.svg` is the drawing; the icons are made from it. Keep the tile, keep the two skin tones, and leave a quarter of its width free around it. Do not tilt, outline or recolour it.
