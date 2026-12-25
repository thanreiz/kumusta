# Decisions

The build plan asks for an owner approval before each design and merge. The first build ran unattended, so these were decided during the build and are open to change.

| Decision | Choice | Why |
|---|---|---|
| Accent colour | Deep teal `#1F6F6A` | Calmer than the shop blue; a darker shade of a teal already used on the owner's portfolio, readable on white. |
| Stack | Next.js, TypeScript, Tailwind, browser storage, no database | As suggested in the build plan. |
| AI service | Claude API behind one route; mock mode by default | Mock needs no key or network. Zero data retention must be arranged on the account before a pilot. |
| Depression check | PHQ-2 weekly by default, PHQ-9 as a setting | Plan default until a doctor confirms. |
| Demo clock | Starts Sun 27 Dec 2026, 7:45 PM Manila; consult Tue 29 Dec | One event has just ended and the consult is two days away. |
| Clinic alerts | Stored in the browser and shown on `/staff`; event and time only, no answer text | No backend. Nothing is really sent to a clinic. |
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
