# Decisions

The build plan asks for an owner approval before each design and merge. The first build ran unattended, so these were decided during the build and are open to change.

| Decision | Choice | Why |
|---|---|---|
| Accent colour | Deep teal `#1F6F6A` | Calmer than the shop blue; a darker shade of a teal already used on the owner's portfolio, readable on white. |
| Stack | Next.js, TypeScript, Tailwind, browser storage, plus Supabase for the doctor connection (see 2026-12-25: Two sides) | As suggested in the build plan, extended so the doctor can use another device. |
| AI service | Claude API behind one route; mock mode by default | Mock needs no key or network. Zero data retention must be arranged on the account before a pilot. |
| Depression check | PHQ-2 weekly by default, PHQ-9 as a setting | Plan default until a doctor confirms. |
| Demo clock | Starts Sun 27 Dec 2026, 7:45 PM Manila; consult Tue 29 Dec | One event has just ended and the consult is two days away. |
| Clinic alerts | Shown on `/staff`; event and time only, no answer text. Copied to the server when a doctor is connected | Nothing is really sent to a clinic. |
| Explicit suicide statements | Most serious tier, not just risky | More cautious than the C-SSRS screener (see data/RESEARCH.md). |
| Patient approval | Doctor page stays closed until the patient taps send; any later change closes it again | The patient must approve exactly what the doctor sees. |

## 2026-12-25: AI route

- Model `claude-opus-5-5` (override with `KUMUSTA_MODEL`): it can run under zero data retention, which a pilot needs. Zero retention is an account setting, not something this code turns on.
- Server-side refusal fallback is on (`fallbacks: "default"`). Any fallback model is under the same API account.
- Any failure returns fixed-rule starters. The live AI path has not been run: no API key was available.
- A public deployment should have no API key. The route has no sign-in or rate limit, so a key there could be spent by anyone.

## 2026-12-25: PHQ

- PHQ-2 weekly by default; PHQ-9 every two weeks as a setting.
- PHQ-9 item 9: "Several days" opens the safety screen; "More than half the days" or "Nearly every day" also alerts the clinic. This split is our own and needs a clinician's review.

## 2026-12-26: English for now

- All screen text and the demo check-ins are in full English. This departs from the PRD's Taglish prompts (FR02.02, NF08) until decided otherwise.
- The safety rules and name removal still read Taglish and English, since a patient may type either.
- The browser storage key changed to `kumusta:v2` so returning visitors get the English demo data.
- Added English risk phrases ("don't want to live", "can't do this anymore", "feel worthless") to the risky tier. Like the rest of the list, they need a clinician's review.

## 2026-12-25: Two sides

- One made-up doctor (Dr. Lim) invites one made-up patient (Ana), who accepts from a demo inbox. No real email is sent and there are no accounts.
- Check-ins stay in the patient's browser. The server gets only the approved notes, plus the event and time of safety alerts and reach-out requests.
- Supabase holds one table, reached only by the server. Tokens are stored as hashes. Sessions stop working after 24 hours, and expired rows are deleted when the next invite is made and once a day.
- The doctor gets questionnaire totals only, never single answers.
- The browser storage key changed to `kumusta:v3`, so everyone sees the new consent text about the server.
- The doctor page checks for changes every 3 seconds instead of using a live connection: simpler, and enough for a demo.
- Server code runs in Singapore, next to the database.

## 2026-12-25: New look and the E-Konsulta handoff

- People arrive after booking a consult with E-Konsulta, so the doctor and consult already exist. The handoff is simulated: no E-Konsulta system is connected.
- Kumusta never asks for or shows a diagnosis. The patient may add something in their own words, which the doctor sees as a quote, only after approval and with names replaced. It never goes to the AI.
- Silence means different things for different people, so the patient chooses: nothing, or one gentle hello inside the app. No phone notifications.
- Invitations, never tasks: no "do this today" reminders.
- The mascot is a parol, and it stays off the crisis screen.

## 2026-12-25: Safe live AI and deleting data

- Live AI needs both an API key and `KUMUSTA_LIVE_AI=on`, and works only for a connected patient: 5 calls per connection and 100 per Manila day, counted in the database before each call. Anything else gets the fixed-rule starters.
- "Delete my data" clears the browser at once and deletes the server copy, retrying while offline.

## 2026-12-27: Hackathon polish

Ethan asked for this to be finished and merged unattended, so these were not shown first.

- The public line is "More than “I'm okay”." It is on the demo page and the shared picture.
- Consent went from about 150 words to about 90. Every fact in the old text about data, alerts and the demo is still there, so nobody is asked again.
- My notes shows a face instead of an event icon, like the doctor page. Every check-in stays visible, because the patient approves exactly what is sent.
- With very large text the approve button sits at the end of the page instead of floating.
- The two-device flow is now on the demo page. It existed but could only be found from the doctor page.

## 2026-12-27: One connected story

- The patient can check in any time with "Check in anyway", not only after a calendar event.
- "Finish consult" deletes the shared notes from the server. The patient keeps every check-in.
- "Talked about" stays in the doctor's browser. It is never sent.
- No messages from doctor to patient: that needs a database change.

## Care look (2026-12-27)

- Ethan moved the app away from the parol theme, because it did not look medical enough, and chose a care look after a reference video: deep green, gold lines, two hands. This replaces "The mascot is a parol". The spec is `specs/care-look.md`.
- The hands are drawn for Kumusta and not taken from the video. The patient has an initial, not a photo, because Ana is made up.
- The lantern reference pages moved to `brand/archive/lantern`.
- Screens no longer say "demo", and the tour moved from `/demo` to `/tour` (the old address redirects). What stays in plain words: use made-up details, no clinic is connected yet, nobody will contact you from here, and nothing was emailed. The site is public, so nobody may think that help is on its way.
- The small screens use hand-drawn people from Open Doodles by Pablo Stanley, recoloured, in place of the hands on a green panel. Ethan found that flat drawings looked machine-made. The set is CC0, so it can be in this public repo. Canva elements were left out, because their licence does not clearly allow that. The green screens use the same set in the same shades, filled with the page colour. The two hands stay in the logo.
- 2026-12-27: The clock is no longer on patient screens. Moving it is a step on How it works, so Ana only sees what a patient would see.
- 2026-12-27: My notes is a list of short rows that open, with the starred note on top. Every check-in is still listed, because the patient approves what is sent. The questions there are written to Ana, and "Exact words Dr. Lim gets" shows the text that is really sent. A draft the AI rewrote is shown word for word. The spec is `specs/my-notes.md`.
- 2026-12-27: Learned puts good moments first and shows the check-ins behind every point, so the patient can judge it. Harder days are one card, so they are edited or forgotten together. An unmarked day is a plain dot and never reads as a missed day.
- 2026-12-27: Dr. Lim's side has the same green top and cards as My notes, and no side panel. The question to ask is now darker and larger than the text around it; it is the last sentence of the approved text, never reworded. Gold means only what Ana starred, so words that differ from the tap are marked in green. "Finish consult" is always last. The staff log still holds only a time and a source, and an empty list says that Kumusta can miss things. The spec is `specs/doctor-look.md`.
- 2026-12-27: The hotline bar is only on the check-in, not on the opener, the setup questions or the other tabs. Ethan found it repeated too often. Any risky line, on any page, still opens the safety screen with the numbers, and after that the bar stays on every page.

## Break test (2026-12-28)

Five testers tried to break the live version. The fixes are in `specs/demo-safe.md`.

- Safety: more spellings and close wordings of phrases already on the list are caught, such as "i wanna die", "kill my self" and "diko na kaya". "Papatayin ko sarili ko" is the most serious tier, because it is a direct translation of a listed phrase. No tier changed for a phrase that was already caught. We chose more false alarms over a miss: "I'd rather die than eat ampalaya" now shows the hotline. The list still needs a clinician's review.
- The hotline bar stays after a risky answer, also after a reload. "Start as Ana" and "Delete my data" clear it.
- A button that takes the place of the one just tapped does not react for half a second. The hotline numbers always do.
- Names: a capitalised word that starts a sentence is replaced only when something a person does follows it ("yelled at me", "texted me"). Other names there can still be missed, so the patient still checks every line.
- After a doctor is no longer connected, a new approval says "Not sent. No doctor is connected." until there is a new invite.
- Dr. Lim's first card shows the starred check-in once: the star and "Ana wants to talk about this", the quote, its day and event, and the question. The sentence "They marked this as what they most want to talk about" is no longer on the screen there, because the star says it; Ana still approves it and it is still printed. "Why this?" is left out when it would open only the check-in already shown in full.
