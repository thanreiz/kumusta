# Demo safe

Five testers tried to break the live version (730e0dd) on 2026-12-28. This covers what they broke that touches the demo, the safety flow or privacy. The rest is in BACKLOG.md. No new screens.

## Design

| Fault | Where it starts | Fix |
| --- | --- | --- |
| The second tap of a double tap presses a button on the next screen: consent, "Not now" on the safety screen, "Yes, delete", "Back to my notes" | A new screen puts a live button where the old one was | One component, `Settle`, around those buttons: no taps for the first half second. Never around a hotline number |
| Risky words are missed when spelled another way | `normalize` does not bring spellings together, so each rule would need every variant | `normalize` does it once: contractions, "my self", "wanna", joined Taglish words, punctuation and hidden characters. `classify` takes the more serious of two readings, with and without sentence breaks, so "why not. kill myself" stays serious |
| Words typed and then reloaded away are not checked | Only taking the field off the page checks them | The same check also runs on `pagehide`, and on the setup question |
| The hotline bar is lost after a reload or a visit to the doctor's page | "Heard" lives in memory | It is part of the saved state, set by the answer on the safety screen |
| Phone numbers, handles and some names stay readable | Rules are too narrow | Wider rules in `deidentify`, and no swap for ordinary words in capitals |
| "Anything else" is shown only as typed | My notes never shows the replaced version | My notes shows what Dr. Lim gets when it differs |
| "Sent to Dr. Lim." with no doctor connected | A new approval clears the mark that the session ended, though nobody is connected | The lost connection is its own mark. Only a new connection or a fresh start clears it |
| "Next: Ana's notes" is gone after a reload | It hangs on what was tapped since the page opened | It hangs on the saved check-in |

## Done when

- A double tap (120 to 350 ms apart) on Start, Save, Finish consult and Approve never presses the next screen's button. The hotline numbers work at once.
- Every missed wording from the QA list is caught, at the tier of its listed sibling. Every existing safety test still passes.
- After a risky line, the bar shows on every patient page, also after a reload and after a visit to the doctor's page. "Start as Ana" clears it.
- Phone numbers in common Philippine formats, @handles and profile links never reach the doctor. The seed notes read exactly as before.
- With no doctor connected any more, no screen says "Sent". The one-browser demo still does.
- The demo path runs three times in a row in Chromium and WebKit.
