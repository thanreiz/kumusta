# Doctor page

Covers US4.1, US4.2, US4.3, US4.5, FR04.01-FR04.03, FR04.05, NF03, NF05, NF09.

## Screen (`/doctor`, English, laptop first, readable at 360 px)

- Header: patient (made-up), consult time, "Approved by the patient" time, date range.
- Waiting state: "Waiting for the patient" when there is no approval. Nothing else is shown.
- Three conversation starters, each with a "Why this?" disclosure listing the source check-ins.
- What they most want to talk about, when marked.
- "Tap and words": okay or good taps next to heavy words, side by side, no labels.
- Number of entries the patient removed.
- Print button. Fits one printed page.

## Server (`POST /api/starters`)

- Input `{ entries: Shared[], topicId }`. At most 100 entries; bad input gets 400.
- Names and places are swapped again on the server.
- No key, an error, a timeout, a refusal or output that fails validation: fixed-rule starters.
- Output is valid only with exactly three starters that cite ids from the input.
- Request bodies are not logged.

## Patient side

The notes screen shows a draft made on the device. The route is called only when the patient taps OK.
If the reply differs from the draft, the patient reads it and confirms before it is sent.
