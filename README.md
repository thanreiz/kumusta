# Kumusta

<p align="center">
  <img src="brand/logo/mark.svg" alt="Kumusta logo" width="96" />
</p>

<p align="center">
  <img alt="E-Konsulta Christmas Hackathon '26" src="https://img.shields.io/badge/E--Konsulta-Christmas_Hackathon_'26-1F5E49?style=for-the-badge&labelColor=143C2F" />
  <img alt="The patient approves everything" src="https://img.shields.io/badge/Patient-Approves_everything-2F6D57?style=for-the-badge&labelColor=143C2F" />
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js_16-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" />
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React_19-TypeScript-61DAFB?style=flat-square&logo=react&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-Deployed-000000?style=flat-square&logo=vercel&logoColor=white" />
  <img alt="Vitest" src="https://img.shields.io/badge/Vitest-898_tests-6DA544?style=flat-square&logo=vitest&logoColor=white" />
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-185_e2e_in_2_browsers-2EAD33?style=flat-square&logo=playwright&logoColor=white" />
  <img alt="CI" src="https://github.com/thanreiz/kumusta/actions/workflows/ci.yml/badge.svg?branch=main" />
  <img alt="Timezone" src="https://img.shields.io/badge/Timezone-Asia%2FManila-B4D3C4?style=flat-square&labelColor=143C2F" />
  <img alt="Licence" src="https://img.shields.io/badge/Licence-MIT-C9AB78?style=flat-square&labelColor=143C2F" />
</p>

> **More than "I'm okay".** One tap about your day. One page for your doctor, approved by you.

**Live app:** https://kumusta-eight.vercel.app · **Guided tour:** https://kumusta-eight.vercel.app/tour · **Video:** https://youtu.be/IgWLXzSHyC0 · **Slides:** [PDF](docs/Kumusta-presentation.pdf)

<p align="center">
  <a href="https://youtu.be/IgWLXzSHyC0"><img src="docs/kumusta-cover.png" alt="Watch the Kumusta video on YouTube" width="720" /></a>
  <br />
  <a href="https://youtu.be/IgWLXzSHyC0">Watch the video</a> · <a href="docs/Kumusta-presentation.pdf">See the slides</a>
</p>

**Jump to:** [Screens](#screens) · [Architecture](#system-architecture) · [How it works](#how-it-works) · [Feature set](#current-feature-set) · [Rules](#rules) · [Tech stack](#tech-stack) · [Project map](#project-map) · [Run locally](#run-locally) · [Testing](#testing) · [Limits](#before-real-patients) · [Docs](#docs)

Kumusta asks one gentle question after something on your calendar. You tap a face: good, okay or hard. Before your consult you choose what your doctor may see, and they get one short page instead of "How have you been?" and "Okay lang."

**All data is synthetic.** Ana, Dr. Lim, their calendar and their check-ins are made up. This is a prototype, not a medical device, and it does not diagnose. No clinic is connected. If you need to talk to someone, call the NCMH Crisis Hotline at 1553.

## Team

Built for E-Konsulta Medical Clinic's Christmas Hackathon '26.

| Member | Role |
| --- | --- |
| Ethan Dreiz Baltazar | Design and development |

## Problem

A consult is short, and weeks have passed since the last one. The patient tries to remember, and "I'm okay" is the easiest thing to say. The day that was hard never comes up, and the doctor has no way to know it happened.

## Solution

Catch the moment while it is fresh, and make it cost one tap. Kumusta keeps those moments on the patient's own device, shows them exactly what would be shared, and sends the doctor no note until they approve it. The doctor's page then counts and quotes what the patient wrote, by fixed rules, and suggests what to ask first.

## Screens

| Check-in | After a tap | My notes |
| --- | --- | --- |
| ![One question and three faces](docs/screenshots/check-in.png) | ![A follow-up question with ready answers](docs/screenshots/answered.png) | ![What the doctor will see, with a button to approve](docs/screenshots/my-notes.png) |

| AI view | Learned | Safety screen |
| --- | --- | --- |
| ![Names and places replaced before the AI reads anything](docs/screenshots/ai-view.png) | ![Patterns from the patient's own check-ins](docs/screenshots/learned.png) | ![Crisis hotline numbers](docs/screenshots/safety.png) |

**The doctor's page**

![A summary of the approved check-ins, and in gold, what Ana wants to talk about](docs/screenshots/doctor.png)

## Patient and Doctor Promise

- **No note is shared without approval.** Changing anything afterwards takes the approval back. The one exception is safety: a serious answer puts the event and time, never the words, in the staff log.
- **Names and places are replaced** before a note reaches the doctor or the AI, and the patient can check every one.
- **Some things are never shared.** What Kumusta learned stays with the patient. The doctor gets the total of the mood questions, never single answers.
- **No streaks, scores or guilt.** Skipping is fine, and "Don't bring this up again" keeps a topic away.
- **Safety never waits for AI.** Risky words are caught by plain code on the device, and the hotline shows at once.
- **A consult ends.** "Finish consult" deletes the shared notes from the server. The patient keeps every check-in.

## System Architecture

```mermaid
flowchart TB
  subgraph patient["Patient's browser"]
    CHECK["Check-in, My notes,<br/>AI view, Learned"]
    SAFE["lib/safety.ts<br/>risk check, no network"]
    LOCAL[("localStorage<br/>every check-in stays here")]
  end

  subgraph doctor["Doctor's browser"]
    PAGE["/doctor<br/>one page before the consult"]
    STAFF["/staff<br/>simulated clinic log"]
  end

  subgraph vercel["Vercel - Next.js 16, region sin1"]
    API["API routes<br/>invite, join, session, care"]
    AI["/api/starters<br/>fixed rules, or AI when switched on"]
    CRON["/api/cleanup<br/>daily"]
  end

  DB[("Supabase Postgres<br/>approved notes, up to 24 hours")]
  CLAUDE["Claude API<br/>off by default"]

  CHECK --> LOCAL
  CHECK --> SAFE
  CHECK -->|"approved, names replaced"| API
  API --> DB
  PAGE -->|"checks every 3 seconds"| API
  STAFF --> API
  CHECK --> AI
  AI -.-> CLAUDE
  CRON --> DB
```

### From a tap to the consult

```mermaid
sequenceDiagram
  participant P as Patient
  participant K as Kumusta (their device)
  participant S as Server
  participant D as Doctor

  D->>S: Create an invitation
  P->>S: Accept it
  K->>P: How was your dinner?
  P->>K: One tap, and a line if they like
  K->>K: Check the words for risk
  P->>K: Edit, remove, or mark what to talk about first
  P->>S: Approve and send (names and places replaced)
  D->>S: Open the page
  S-->>D: Summary, what to start with, check-ins
  D->>S: Finish consult
  S->>S: Delete the shared notes
```

### When the words sound risky

```mermaid
stateDiagram-v2
  [*] --> Checked: words are saved or left behind
  Checked --> [*]: nothing risky
  Checked --> Hotline: risky
  Checked --> HotlineAndAlert: serious
  Hotline --> ReachOut: shall someone reach out?
  HotlineAndAlert --> ReachOut: staff log gets the event and time, never the words
  ReachOut --> [*]: yes or not now
```

### Data model

The server holds two small tables. Only the app server can reach them.

| Table | Holds |
| --- | --- |
| `sessions` | One connection between a doctor and a patient: hashed tokens, the approved notes, alerts, reach-out requests, and when it expires |
| `ai_usage` | How many AI calls were made per Manila day. No patient data |

## How It Works

1. **Check in.** After a calendar event Kumusta asks one question. Tap a face, add a line, or skip. When there is nothing to ask, "Check in anyway" works too.
2. **Go a little deeper.** The follow-up depends on the event and the answer, with ready answers to tap or your own words.
3. **End of day.** At 8 PM it offers, once, to go back to events skipped that day.
4. **Review.** My notes shows what the doctor would see. Edit it, remove it, or mark what to talk about first.
5. **Check the AI's view.** See each line before and after names and places are replaced.
6. **Approve and send.** Only now do the notes leave the device.
7. **Consult.** The doctor reads the summary, starts with one thing, and ticks off what was talked about.
8. **Finish.** The shared notes are deleted from the server.

## Current Feature Set

### Patient side

- One-tap check-ins, with the rest of a busy day waiting under the question instead of queueing up.
- Follow-up questions about dinners, commutes, work and more, never a generic "tell me more".
- **My notes:** edit, remove with undo, a topic to talk about first, and a line in their own words for the doctor.
- **AI view:** what was written next to what the AI would read.
- **Learned:** patterns from their own check-ins, which they can reword or forget. Only they see it.
- **Short check:** PHQ-2 every week by default, or PHQ-9 every two weeks. It stands alone, with a way back on every question.
- Delete everything, on the device and on the server, at any time.

### Doctor side

- **In short:** how many check-ins felt hard and which, how often the tap and the words differ, what came up, and the PHQ total.
- **What to start with:** one quote with its day and event, and one question. What the patient starred is gold and says "Ana wants to talk about this". Serious lines still come first. "Why this?" opens the check-ins behind a question when there is more to see.
- Two more things to ask, every approved check-in, and how many were withheld.
- "Talked about" ticks that stay in the doctor's browser, and a paper version to print.

### Safety

- Words are checked in Taglish and English when they are saved, and also when they are left behind: Back, another tab, or Skip.
- The safety screen holds only the hotline numbers, what happens next and one question. No drawings and no motion.
- The hotline bar is on the check-in, and on every page once something risky was heard.

### Security and privacy

- Tokens are random, sent in a header and stored only as hashes.
- Sessions stop working after 24 hours, and a daily job removes expired rows.
- Row level security is on with no public policies.
- Security headers, input checks on every route, limits per address, and a secret scan on every push.

## Rules

| Rule | In short |
| --- | --- |
| Approval | The doctor's page stays closed until the patient sends. Any later change closes it again. |
| Risky words | Show the hotline and offer a reach-out. |
| Serious words | The same, and the staff log gets the event and time. Never the words. |
| PHQ-9, item 9 | "Several days" shows the hotline. More often than that also alerts the staff log. |
| Tap and words differ | A tap that is not "hard" next to words that sound heavy. Shown side by side, never judged. |
| Learned | Points something out only when it was seen before, and says it as a guess: "may be harder for you". |
| AI limits | 5 calls per connected patient, 100 per day. Any failure falls back to the fixed rules. |

The risk words and the item 9 split are our own and **need a clinician's review**.

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4, tokens in `brand/tokens.css`, DM Sans, Phosphor icons |
| Patient data | The browser's own storage |
| Shared notes | Supabase Postgres, reached only by the server |
| AI | Claude API behind one route, off by default |
| Hosting | Vercel, region `sin1`, with a daily cron job |
| Tests | Vitest, Playwright in Chromium and WebKit |

## Project Map

```text
src/
  app/
    (patient)/           check-in, notes, ai-view, learned, phq
    doctor/              the doctor's page
    staff/               simulated clinic log
    inbox/  join/        the made-up invitation
    tour/                walk through the whole story
    api/                 invite, join, session, care, starters, cleanup
  components/            shared UI, and doctor/
  lib/
    safety.ts            risk check
    deidentify.ts        names and places
    checkin.ts  notes.ts  follow-ups.ts  learned.ts  phq.ts
    summary.ts  starters.ts  read-first.ts    what the doctor gets
    server/              tokens, limits, storage
brand/                   logo, tokens, brand guide, contrast check
data/                    made-up seed data, and the research behind the rules
specs/                   one page per feature
supabase/                database migrations
tests/  e2e/             unit tests and browser tests
```

## Run Locally

Needs Node.js 24. No database and no keys.

```bash
npm install
```
```bash
KUMUSTA_STORE=memory npm run dev
```

- The whole story: http://localhost:3000/tour
- Patient: http://localhost:3000
- Doctor: http://localhost:3000/doctor

`KUMUSTA_STORE=memory` lets a doctor and a patient connect on two devices without a database. Without it, all pages share one browser.

## Environment Variables

All optional. Put them in `.env.local`, and never commit real values.

| Group | Variables |
| --- | --- |
| Database | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, or `KUMUSTA_STORE=memory` for local use |
| AI | `ANTHROPIC_API_KEY` and `KUMUSTA_LIVE_AI=on` (both are needed), `KUMUSTA_MODEL` |

Without the AI variables, what the doctor sees is written by fixed rules. **The live AI path has not been run yet.** Leave it off on a public site: anyone can create an invitation and use up the day's calls.

## Testing

```bash
npm test
```
```bash
npx playwright install chromium webkit
```
```bash
npm run e2e
```

- `npm test` runs the unit tests: risk words, name replacement, summaries, routes and storage.
- `npm run e2e` builds the app and walks through it at 360 px wide in Chromium and WebKit, the engines behind Chrome and Safari.
- `npm run typecheck`, `npm run lint` and `node brand/check.mjs` must stay clean.
- GitHub runs the tests, lint, types and a secret scan on every push.

## Deploy

Merging to `main` updates the live site through Vercel. Database setup is in [supabase/README.md](supabase/README.md).

## Before Real Patients

- A clinician must review the risk words, the item 9 split and every question.
- Name and place replacement follows rules and can miss things.
- There are no accounts. A real version needs sign-in for patients, doctors and staff.
- Alerts are simulated. A real clinic needs a staffed channel and agreed response hours.
- The AI account needs a zero data retention setting.

## Docs

- [specs/](specs/): one page per feature
- [DECISIONS.md](DECISIONS.md): what was decided, and why
- [BACKLOG.md](BACKLOG.md): known gaps
- [QA-REPORT.md](QA-REPORT.md): test results by requirement
- [data/RESEARCH.md](data/RESEARCH.md): sources for the safety rules and questions
- [brand/brand-guide.md](brand/brand-guide.md): logo, colour, type and voice

## Licence

[MIT](LICENSE)
