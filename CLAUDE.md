@AGENTS.md

# Kumusta rules

- Synthetic data only. No real patient data, no real credentials, anywhere.
- Never add a Co-Authored-By line or any Claude credit to commits, pushes, merges or PRs.
- One feature per branch. Tests before code. Mobile first at 360 px.
- Use existing tokens and components. Follow brand/brand-guide.md.

## The cycle for every feature

1. Plan: start in plan mode. Claude Code reads the spec and the code, then proposes the files it will touch. You approve or correct.
2. UI/UX design: before any code, Claude Code describes each screen: layout at 360 px, the states (empty, loading, error, done), the English copy word for word and the tap path. You approve or correct.
3. Spec: it writes specs/<feature>.md with the PRD stories and FRs it covers, the approved design and checkable acceptance criteria.
4. Tests first: it writes tests from the acceptance criteria and shows them failing.
5. Build the backend: logic, data and server routes first, smallest change that passes the tests.
6. Build the frontend: the screens from the approved design, using the shared design tokens and components.
7. QA: tests, type check and lint pass, then it checks every item on the UI/UX, frontend and backend QA checklists below and reports pass or fail for each.
8. Critique: it reviews its own work as a strict reviewer and lists findings as blocker, should-fix or nice-to-have. Then run /code-review and look at the screens yourself, adding anything it missed.
9. Loop: fix every blocker and should-fix, then repeat steps 7 and 8. Nice-to-haves go to BACKLOG.md.
10. Merge: commit, open a PR, and merge it yourself. Commit messages stay plain, with no Claude credit.
11. Demo check: click through the feature as Ana, the made-up patient. If it breaks the demo, fix it before moving on.

## When the loop stops

- Stop when QA passes and the critique finds no blocker or should-fix.
- Or stop after 2 loops per feature. Anything left goes to BACKLOG.md with its severity, and blockers are fixed before merging.
- A blocker is anything that breaks a demo moment, the safety flow, privacy (names, synthetic data, secrets) or a must-have FR. A should-fix is a real but non-breaking problem. A nice-to-have is polish.

## UI/UX QA

- Works at 360 px wide with no sideways scroll; tap targets at least 44 px.
- A check-in takes one tap and under 10 seconds (NF04).
- Copy is English for now (see DECISIONS.md), kind, and never judges or diagnoses (NF08). No streaks, scores or guilt.
- Every screen has its empty, loading and error state.
- Text contrast is readable, buttons have labels a screen reader can read, and the safety hotline is easy to see.
- The screens match the design approved in step 2 and use the tokens from your products.

## Frontend QA

- No console errors or warnings in a mobile browser.
- Routes are guarded (nothing before consent) and data survives a page reload.
- Works in mobile Chrome and Safari; the Playwright test for the feature passes.
- No real names, keys or other secrets in the bundle.

## Backend QA

- Routes check their input and handle bad input without crashing.
- Only de-identified, approved text reaches the AI route (NF02), and mock mode works with no key.
- Unit tests cover the logic, including edge cases.
- Timing: hotline within 1 second (NF07); doctor page under 15 seconds (NF09).
- Secret scan is clean.
