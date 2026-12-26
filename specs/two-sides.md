# Two sides: one patient, one doctor (Backend 1)

Status: approved by Ethan on 2026-12-25, with Supabase as the database.

## Goal

One made-up doctor and one made-up patient (Ana), each on their own device, in one web app. The doctor invites the patient, and the patient accepts, like joining a class in an LMS. When Ana approves her notes, the doctor's screen fills in within a few seconds.

The doctor side is designed for a computer and the patient side for a phone. Both must still be readable at 360 px. Finer device design comes in Frontend 1.

Fixed demo identities, no password. Every doctor who opens the demo gets a private space, so two judges never see each other's data.

## Invite flow

1. Doctor opens `/doctor` and taps "Invite patient". Ana's made-up address, `ana@example.com`, is already filled in and cannot be changed.
2. The invitation appears in a demo inbox at `/inbox`, drawn like a phone mail app. No real email is ever sent. To put the inbox on a real phone, the doctor's page also shows a link and a QR code.
3. Patient opens the email and taps "Approve connection". That opens `/join`, which names the doctor and offers "Accept" or "Not now".
4. Accept leads to the consent screen. Nothing is sent until the patient agrees there.
5. The doctor's list changes from "Invited" to "Connected".
6. Patient checks in, reviews and approves. The doctor's list changes to "Notes ready".

One doctor and one patient in this round. An invite works once and ends after 24 hours. The patient can leave at any time, which closes the doctor's view.

In the demo, the audience sees the patient's phone first, opening on the email. The invite is prepared just before.

## Who sees what

| | Patient (Ana), shown first | Doctor |
|---|---|---|
| Opens | `/inbox`, then `/join`, then `/` | `/doctor` |
| Sees | Check-ins, all her notes, mood questions, learned patterns, AI view | Only what Ana approved: starters, marked topic, tap and words, PHQ totals (never single answers), number withheld |
| Before approval | Can edit, remove, mute | "Waiting for the patient" |
| Can change | Everything of hers, and can leave | Can only create or cancel an invite |
| Never sees | - | Removed notes, original names, learned patterns |

The staff log (`/staff`) uses the doctor's session: alerts and reach-out requests, event and time only.

## How it works

- Check-ins stay in the patient's browser. Only the approved snapshot and the alert log are copied to the server.
- A session starts when the doctor creates an invite. The doctor gets a token that can read and manage the invite, but never write notes.
- Accepting swaps the one-time invite code for a patient token, the only one that can send notes. The patient's browser makes the token, so a join whose reply was lost can be repeated (see `backend-2.md`).
- Codes in links sit after `#`, so they never reach server logs. Wrong codes are rate limited.
- Sessions stop working 24 hours after they start, by real time, not the demo clock.
- Every copy carries a revision number. An older one can never overwrite a newer one.
- Any change after approval closes the doctor page again, on every device.
- "Start over" on the patient side leaves the doctor and deletes what was sent.
- Without an invite, the patient side still works alone on one device, as today.
- The doctor and staff pages check for updates every 3 seconds while visible.
- The hotline never waits for the network. A failed alert copy is retried.
- If the server is down, the patient side and the same-device doctor page still work.

## Storage

Supabase Postgres, one table (`sessions`), in a project used only by Kumusta. Only the server reads or writes it: row level security is on with no public policies. Tokens are stored as hashes. Expired rows are never returned, and are deleted whenever a new invite is made and once a day. Tests and CI use an in-memory store, switched on only by `KUMUSTA_STORE=memory`.

## Routes

| Route | Token | Does |
|---|---|---|
| `POST /api/invite` | none, rate limited | Creates the session and code, returns the doctor token |
| `DELETE /api/invite` | doctor | Cancels the invite or ends the session |
| `POST /api/join/preview` | code, rate limited | Returns the doctor's display name, or ended |
| `POST /api/join` | code, rate limited | Uses up the code and stores the hash of the patient token. The same code and token may repeat it |
| `PUT /api/session` | patient | Saves revision, approved snapshot or none, alerts, requests |
| `DELETE /api/session` | patient | Leaves the doctor and deletes what was sent |
| `GET /api/care` | doctor | Returns invited, connected, ready or ended, plus the approved snapshot and logs |

Input is size limited and checked. Names and places in check-ins are swapped again on the server. Starters are stored exactly as the patient confirmed them. Expected outcomes such as ended or unavailable return 200 with a `status`; bad input returns 400.

## Copy to approve

- Consent, "What reaches your doctor": "Only what you approve. You can remove anything before it is sent. Other people's names and places are replaced first."
- Consent, new card "This is a demo": "Please don't enter real names, health details or feelings you want kept private. What you approve, plus the time of any safety alert, is copied to our server. It can be opened for up to 24 hours and is deleted within a day after that. Nobody is watching it."
- Doctor, no patient yet: "No patient yet. Invite your patient to connect." Button: "Invite patient".
- Doctor, invite open: "Invitation sent to Ana's demo inbox. No real email was sent. It works once and ends in 24 hours." Buttons: "Copy link", "Cancel invite". After copying: "Link copied."
- Doctor, patient status: "Invited", "Connected, no notes yet", "Notes ready".
- Patient, invitation: "Dr. Lim invited you to Kumusta. If you accept, you can share check-ins before your consult. Dr. Lim only sees what you approve." Buttons: "Accept", "Not now".
- Patient, declined: "Okay. Nothing was shared."
- Inbox banner: "Demo inbox. No real email was sent."
- Inbox, empty: "No messages yet. Your doctor's invitation will show up here."
- Email, from: "Kumusta (demo)". Subject: "Dr. Lim wants to connect with you".
- Email, body: "Hi Ana, Dr. Lim added you as a patient on Kumusta. Approve the connection to share check-ins before your consult. Dr. Lim only sees what you approve. If you don't know Dr. Lim, ignore this message." Button: "Approve connection".
- Patient, bad code: "That invite didn't work. It may have ended or been used. Ask your doctor for a new one."
- Patient, connected: "Connected to Dr. Lim". Button: "Leave". Confirm: "Leave Dr. Lim? They will no longer see your notes."
- Could not copy to the server: "Saved on this device. We'll keep trying to send it to the doctor page."
- Doctor, expired: "This demo session has ended. Invite your patient again."
- Doctor, connection lost: "Can't refresh right now. Showing the last version received."
- Crisis screen, serious: "As I said at the start, this also goes to the clinic staff log. (This is only a demo: nobody is really contacted, so please call the hotline.)"
- `/demo` intro: "Three moments. All data is made up. What the patient approves can be opened on your doctor's device for up to 24 hours."
- `/staff` intro: "Demo view. Ana is made up, and nobody is contacted."

## Work split

The main session writes the shared types and failing tests first, reviews all work, and runs the full checks. Three agents (Sonnet 5.6, low effort) each keep one area for the whole project and never edit the same files.

| Agent | Area | Files in this round |
|---|---|---|
| 1. Server | Store, routes, limits | `src/lib/server/*`, `src/app/api/*` |
| 2. Patient | Patient screens and copying to the server | `src/lib/store.ts`, `src/lib/sync.ts`, `src/app/(patient)/*`, `src/app/join/*`, `src/app/inbox/*`, consent, crisis and demo components, `/demo` |
| 3. Doctor | Doctor and staff screens | `src/app/doctor/*`, `src/app/staff/*`, `src/lib/care.ts` |

## Done when

- [ ] Two separate browsers: patient approves, doctor sees it within 5 seconds.
- [ ] Patient edits a note, and the doctor's screen returns to waiting within 5 seconds.
- [ ] Removed notes, original names and raw check-ins never appear in any request.
- [ ] Doctor invites, patient accepts, and the doctor sees "Connected" within 5 seconds.
- [ ] The invitation shows in the demo inbox, its button opens the right doctor's invitation, and no real email is sent.
- [ ] Nothing is sent if the patient declines, or before consent.
- [ ] A used, cancelled, wrong or expired code shows the "didn't work" message.
- [ ] The doctor token cannot write or change notes.
- [ ] Leaving closes the doctor's view within 5 seconds.
- [ ] A late older copy never replaces a newer one.
- [ ] A serious answer appears in the staff log on another device, with no answer text.
- [ ] The hotline shows within 1 second with the network off.
- [ ] Everything on the patient side works with the server down.
- [ ] Bad input gets 400 and never crashes a route.
- [ ] Works at 360 px. All existing tests, lint, type check and secret scan pass.
- [ ] DECISIONS.md and README.md no longer say there is no database.

## Not in this round

Visual redesign, icons and opener (Frontend 1). Live AI and delete button (Backend 2). Accounts and real calendars.
