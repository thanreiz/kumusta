# Icons

One icon set across the app, before the redesign. It must survive the redesign, so nothing here depends on the lantern look.

## What

- Every icon comes from Phosphor (MIT), through `Icon` in `src/components/icon.tsx`. No hand-drawn interface icons.
- Outline by default. Filled means "this is on": the picked topic.
- Icons help find an action, a section or a state. Plain text, answers on the questionnaire and "Cancel", "Skip" and "Not now" stay without one.
- Mood faces, the lantern and the logo are not part of this. The redesign replaces them.

## Acceptance

1. Every icon name renders one drawing that screen readers skip.
2. Every event in the demo calendar gets an icon of its own kind, not the plain calendar.
3. A tab keeps its outline icon when it is picked. Its colour eases with its label, and the rectangle behind it marks the current page.
4. A button that is only an icon has a name and is at least 44 px.
5. An icon never changes the name of the button, link or heading it sits in.
6. No sideways scroll at 360 px.
7. Headings on the printed doctor page have no icons.
