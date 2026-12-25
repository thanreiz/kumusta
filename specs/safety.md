# Safety flow

Covers: US5.1 to US5.3, FR05.01 to FR05.03, NF07.

## Acceptance criteria
- [ ] Rules are plain code in Taglish and English with two tiers: risky and most serious.
- [ ] A risky answer shows the crisis hotline within 1 second, with no AI call.
- [ ] Then asks "Want someone from E-Konsulta to reach out?" and logs a request only on yes.
- [ ] Most serious answers log a clinic alert whatever the answer.
- [ ] Tests cover both tiers, harmless phrases, negation and spelling variants.
- [ ] Words typed before pressing X are still checked.

## Design
Full screen: "Nandito ako. Hindi ka nag-iisa.", three large call buttons and 911, a red-tinted clinic note for the most serious tier, then two equal buttons "Oo, sige" and "Hindi muna". `/staff` lists alerts and requests.
