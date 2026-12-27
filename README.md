# Kumusta

**More than "I'm okay".** One tap about your day. One page for your doctor, approved by you.

![The check-in, the notes the patient approves, and the page the doctor gets](docs/screens.png)

Built for E-Konsulta Medical Clinic's Christmas Hackathon '26.

**All data in this repo and demo is synthetic.** Ana, their calendar and their check-ins are made up. This is a prototype, not a medical device, and it does not diagnose.

**Demo:** <https://kumusta-eight.vercel.app/tour> (mock mode, synthetic data only).

## What it does

- **One-tap check-in** after a calendar event: good, okay or hard, with an optional line. X skips. "Check in anyway" adds one any time. No streaks or scores.
- **One gentle question at 8 PM** about events skipped that day. "Don't bring this up again" keeps a topic out for good.
- **Safety rules in plain code:** a risky answer shows the NCMH crisis hotline at once and offers a reach-out. The most serious answers also alert clinic staff (simulated in this demo).
- **The patient is in charge:** see, edit and remove anything before the doctor sees it, see exactly what the AI would see, and edit or delete what the app learned.
- **One page for the doctor:** three conversation starters with "why this?", taps shown next to heavy words, the PHQ total, and how many check-ins were withheld.
- **A consult that ends:** "Talked about" ticks, then "Finish consult" deletes the shared notes from the server. The patient keeps every check-in.

## Run it

Needs Node 24.

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:3000/tour> to walk the demo from check-in to finished consult, or to try it on two devices. Check-ins stay in your browser; approved notes are copied to the server, where they can be opened for up to 24 hours, once a doctor is connected. `/doctor` is the doctor page and `/staff` the clinic log.

## Tests

```bash
npm test
```

```bash
npx playwright install chromium webkit
```

```bash
npm run e2e
```

## AI

The app runs without a key: starters then come from fixed rules (mock mode), and any AI error falls back to the same rules.

To use Claude, set `ANTHROPIC_API_KEY` and `KUMUSTA_LIVE_AI=on` in `.env.local` (`KUMUSTA_MODEL` overrides the model, default `claude-opus-5-5`). Only the check-ins the patient approves are sent, with names and places swapped, from one server route. **The live AI path has not been run yet.**

## Before this could be used with real patients

- Risk phrases and the PHQ-9 item 9 thresholds need a clinician's review.
- Name and place removal is rule-based and can miss things.
- The AI account needs a zero data retention setting.
- Clinic alerts need a real server, staff sign-in and agreed response hours.
- The AI route needs real sign-in. Today it allows 5 calls per connected patient and 100 per day.
- There are no accounts. The doctor opens `/doctor` and invites the patient, whose invitation appears in a made-up inbox at `/inbox`. Without `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the server (or `KUMUSTA_STORE=memory` for local use), all views share one browser.

More in [BACKLOG.md](BACKLOG.md), [DECISIONS.md](DECISIONS.md), [QA-REPORT.md](QA-REPORT.md) and [data/RESEARCH.md](data/RESEARCH.md).

## Deploy

Merging to `main` updates the public site through Vercel.

Live AI stays off unless both `ANTHROPIC_API_KEY` and `KUMUSTA_LIVE_AI=on` are set. Leave them out of a public demo: anyone can create an invite and use up the day's calls.

## Licence

MIT
