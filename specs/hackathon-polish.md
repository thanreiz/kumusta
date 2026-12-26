# Hackathon polish

Makes the app ready to show in public. Same brand, same data, same safety rules. Covers NF04, NF08, NF09 and NF10.

## Screens

**Demo (`/demo`)**, the public link. Night header with the logo and the lantern. Title: "More than “I’m okay”". Text: "One tap about your day. One page for your doctor, approved by you." Then three numbered steps and "Try it on two devices", which opens the doctor's invite. Only step 1 is a main button.

**Consent.** Title: "Before we start". Four short promises, each with an icon, and the button in view at 360 x 740. It still says what is read, that only approved notes reach the doctor with names replaced, that serious answers alert staff without asking, that this is a demo with a server copy open for up to 24 hours, and that it does not diagnose.

**My notes.** Each check-in shows its face, title, time and line, with "Let's talk about this", Edit and Remove on one row at 360 px. All check-ins stay visible, because the patient approves exactly what is sent. With 200% text the approve button no longer floats.

**AI view.** A check-in with nothing replaced is shown once, not twice.

**Learned.** Text, count, Edit and Forget in a smaller card. "1 check-in", "2 check-ins".

**Not found, error, inbox, invitation.** Logo header on each. Not found and error show the hotline.

**Shared links.** Title, description and a 1200 x 630 picture. The app can be added to a home screen.

## Server

- Every response has `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, a `Permissions-Policy` that turns off camera, microphone and location, and cannot be put in a frame.
- `/api/starters` has the same per-address limit as the other routes. Over the limit it answers 429, and the browser uses its fixed rules.
- The browser waits at most 15 seconds for starters, checks the reply, and otherwise uses its fixed rules.

## Acceptance

1. At 360 x 740 the consent button is in the window before scrolling, above the hotline.
2. At 360 px the three actions of a check-in share one row, each at least 44 px high and wide.
3. At 360 x 740 with 200% text the approve button is not sticky, and can still be reached and used.
4. `/demo` works in any order from a fresh browser. "Try it on two devices" reaches the invite form.
5. An unknown address shows the logo, the hotline and a way home, with status 404.
6. The home page HTML has `og:image` with a full address, and that image is a 1200 x 630 PNG.
7. The headers above are on a page and on an API reply.
8. A hanging or malformed starters reply falls back to fixed rules.
9. Nothing scrolls sideways at 360 px. No console errors.
