# Data research

Checked on 2026-12-25. Everything in the app's seed data is made up. No dataset of real people's posts or health records was downloaded or committed.

"Unconfirmed" means no official source was found; treat it as a working assumption.

## 1. Crisis hotline

| Number | Note | Source |
|---|---|---|
| 1553 | NCMH Crisis Hotline, 24/7, toll-free from landlines | [NCMH](https://ncmh.gov.ph/world-suicide-prevention-day/), [DOH Cagayan Valley](https://ro2.doh.gov.ph/mental-health-program/) |
| 1800-1888-1553 | toll-free | [DOH Cagayan Valley](https://ro2.doh.gov.ph/mental-health-program/) |
| 0919-057-1553 | Smart / TNT | [DOH Cagayan Valley](https://ro2.doh.gov.ph/mental-health-program/) |
| 0917-899-8727 | Globe / TM | [DOH Cagayan Valley](https://ro2.doh.gov.ph/mental-health-program/), [NCMH](https://ncmh.gov.ph/world-suicide-prevention-day/) |
| 911 | national emergency line | [DOH Cagayan Valley](https://ro2.doh.gov.ph/mental-health-program/) |

Numbers change. Re-check them before any real use.

## 2. Risk tiers

Checked against the Columbia Suicide Severity Rating Scale (C-SSRS) screen version:
[screen version](https://www.cms.gov/files/document/cssrs-screen-version-instrument.pdf),
[triage form](https://cssrs.columbia.edu/wp-content/uploads/C-SSRS-Hospital-Screening-Triage.pdf).

In that screener, items 1 (wish to be dead) and 2 (non-specific suicidal thoughts) lead to a referral; items 3 to 6 (method, intent, plan, behaviour) get higher-level care.

Kumusta's mapping is deliberately more cautious than the screener:

- **Risky:** passive wish to be dead or not to wake up (item 1), hopelessness, urges to hurt oneself.
- **Most serious:** any explicit statement about killing oneself or ending one's life (item 2 and above), method, plan, preparation, a past attempt, or self-injury already done.

Keyword rules are a safety net, not a screening instrument. They miss things and they over-trigger. They are **not clinically validated**; a clinician must review the lists before real use. The lists live in `src/lib/safety.ts`, all written for this project.

## 3. PHQ-2 and PHQ-9

- Items and answer options: [APA copy of the PHQ-9](https://www.apa.org/depression-guideline/patient-health-questionnaire.pdf). The PHQ-2 is items 1 and 2.
- Answers score 0 to 3. PHQ-9 totals 0 to 27; 5, 10, 15, 20 are the lower bounds of mild, moderate, moderately severe and severe ([Kroenke 2001](https://pmc.ncbi.nlm.nih.gov/articles/PMC1495268/)).
- PHQ-2 totals 0 to 6; 3 or more is the usual cut-off ([Kroenke 2003](https://pubmed.ncbi.nlm.nih.gov/14583691/), [meta-analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC2219806/)).
- Terms: developed by Spitzer, Williams, Kroenke and colleagues with a Pfizer grant; no permission needed to reproduce, translate, display or distribute ([footer on this copy](https://med.stanford.edu/content/dam/sm/ppc/documents/DBP/PHQ-9_bilingual.pdf)).
- **Filipino version: unconfirmed.** No validation study of a Filipino PHQ-9 was found in this search. Kumusta shows the official English items with a Taglish introduction and does not translate the items.
- The app shows the raw total and no severity label.
- PHQ-9 item 9 asks about thoughts of death or self-harm. Any answer above "Not at all" starts the safety flow.

## 4. Doctor page fields

Measurement-based care uses patient-reported data to inform clinical decisions ([review](https://pmc.ncbi.nlm.nih.gov/articles/PMC6584602/)). **The exact field list is unconfirmed** by published guidance and by an E-Konsulta doctor. Working set: what the patient most wants to talk about, three conversation starters with sources, tap-versus-words mismatches, latest and previous depression score, number of check-ins shared, number removed, date range.

## 5. Names and places (for de-identification tests)

- Common baby names and top surnames: [PSA 2022 infographic](https://psa.gov.ph/sites/default/files/infographics/1_Infographics_2022%20Most%20Common%20Baby%20Names_ONS-signed.pdf), [PSA 2024](https://psa.gov.ph/sites/default/files/infographics/Infographics_2024%20Most%20Common%20Baby%20Names-signed.pdf).
- Those are newborns. **Common names and nicknames of adults are unconfirmed**; the list in the code is compiled from general knowledge and is not exhaustive.
- Places: the 16 cities and one municipality of Metro Manila, plus well-known districts and malls (general knowledge).

A name list can never be complete. The app also uses Filipino name markers (`si`, `ni`, `kay`, `sina`) and kinship titles (`Tita`, `Kuya`), and the patient sees the swapped text before anything is shared.

## 6. Calendar and check-in text

Ana is a made-up working woman around 30 in Metro Manila. `calendar.json` holds two weeks of made-up events (time and title only). `checkins.json` holds Taglish lines written for this project, including "okay" taps next to heavy words. No real person's words were copied.

## 7. Mismatch words

"Heavy" words (tired, can't sleep, alone, crying, overwhelmed and similar) flag an okay or good tap for side-by-side display. They are kept in `src/lib/mismatch.ts`, separate from the risk phrases, and never start the safety flow.

## 8. AI data retention

Zero data retention is an arrangement on the AI provider account, not a setting in this code. A pilot must confirm it with the provider before any patient data is sent. The demo sends synthetic data only, and by default runs in mock mode with no AI call at all.
