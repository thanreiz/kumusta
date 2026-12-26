# Delete my data

The patient can delete everything Kumusta holds about them. The logic is `deleteMyData()` in `src/lib/sync.ts` (see `backend-2.md`). Design approved by the owner on 2026-12-26.

## Screens and copy

1. **Learned page**, last card before the hotline. Heading "Delete my data". Text "Deletes your check-ins, notes and answers from this device, and what you shared from our server." Plain (secondary) button "Delete my data".
2. **Dialog**, same style as the Leave dialog. Heading "Delete everything?". Text "Your check-ins, notes and answers will be deleted." and, only when connected, "Dr. Lim will no longer see your notes." (the connected doctor's name). Then "You can't undo this." Buttons, stacked: "Keep my data" (plain, focused first) and "Delete everything" (danger colour, white text). Escape keeps the data.
3. **Deleting**: "Deleting…" while the server is asked, with the hotline, since this can take some seconds. The device's copy is already gone.
4. **Done**: heading "Your data is deleted.", text "It is gone from this device and from our server.", button "Start again", hotline.
5. **Server not reached**: heading "Deleted from this device.", text "We can't reach our server yet. Keep Kumusta open and we'll keep trying. Your doctor can't open that copy after 24 hours.", button "Start again", hotline. Changes to the Done screen by itself once the server copy is gone.

Which of screens 3 to 5 is showing is kept in memory only. A reload forgets it and shows the opener; the pending server delete is stored and is still retried.

"Start again" goes to the opener. The made-up sample check-ins are there again, as in every new demo.

## Acceptance criteria

- [x] Nothing is deleted until "Delete everything". "Keep my data" and Escape change nothing and return focus to the button.
- [x] The doctor line shows only when connected.
- [x] Afterwards no patient key is left in browser storage, the doctor's own session in the same browser stays, and the doctor's page shows the connection has ended.
- [x] A patient who never connected sees Done, with no failed request.
- [x] Offline or with a failing server: screen 5 shows, never screen 4. It turns into screen 4 after the connection returns, without a reload.
- [x] "Start again" before the server copy is gone still lets the delete finish in the background.
- [x] A reload after deleting shows the opener, never old data.
- [x] The new heading takes focus, the change is announced, targets are at least 44 px, and nothing scrolls sideways at 360 px or at 200% text.
- [x] The hotline is on the Learned page and on screens 4 and 5.
- [x] No console errors. (With the server blocked or offline, the browser itself may log the failed request.)
