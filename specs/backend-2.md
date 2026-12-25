# Backend 2: safe live AI starters and "delete my data"

Covers NF02 (only approved, de-identified text reaches the AI) and the patient's right to delete. Logic only: any button or screen text needs the owner's design approval first.

## Live AI

`POST /api/starters` calls the model only when every one of these holds: `ANTHROPIC_API_KEY` is set, `KUMUSTA_LIVE_AI` is exactly `on`, there are entries to send, the request carries the patient token of a live session, and a call can be claimed. Otherwise the reply is the fixed-rule starters (200, `mode: "mock"`), with no error and no reason.

Limits, held in the database: 5 calls per session and 100 per day for the whole app (Manila day). A claim is atomic and happens before the model call, so a failed call still counts. No store, or a failing one, means no call.

Sent to the model: at most 30 entries and 8,000 characters, the marked topic first and then the newest. Only id, tap, time, title and line, with names replaced again on the server.

## Delete my data

`deleteMyData()` in `src/lib/sync.ts` clears every patient key in the browser at once and deletes the server row with the patient token. A delete that cannot reach the server stays in the `leaving` list and is retried. The doctor's own session in the same browser is kept.

## Acceptance criteria

- [x] With the switch off, no token, a wrong, doctor or expired token, or no store: mock reply, no model call, nothing claimed.
- [x] The sixth call of a session and the 101st call of a day are mock. The day count resets at Manila midnight.
- [x] Calls made at the same moment never pass a limit.
- [x] A failed model call still counts.
- [x] A failing Supabase claim gives mock, and the token reaches Supabase only as a hash.
- [x] The model request holds no names, no `about`, no unknown fields, and stays within the caps.
- [x] Cleanup removes usage rows from before today. It still removes sessions if the usage table is missing.
- [x] The patient side sends its token only when it has a link.
- [x] After `deleteMyData()` no patient key is left, the state is fresh and the doctor key is untouched.
- [x] Offline, local data goes at once and the server delete is retried, also after a reload.

Checked with the memory store and a stubbed model. The migration was applied to the hosted project on 2026-12-25, and the limits, expiry and access rules were tested there in a block that undid itself. Not yet checked: claims at the same moment on the real database, and a real model call.
