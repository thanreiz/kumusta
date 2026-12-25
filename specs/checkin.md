# Check-in

Covers: US2.1 to US2.3, FR02.01 to FR02.04, NF04, NF08.

## Acceptance criteria
- [ ] Events come from data/calendar.json with time and title only.
- [ ] After an event ends: "Kumusta yung <title>?" with Good, Okay, Hard.
- [ ] One tap saves; optional line up to 280 characters.
- [ ] X dismisses. No streaks, scores or missed-day counts.
- [ ] Demo clock jumps to the end of any event.
- [ ] Empty state names the next event. Only events from the past 24 hours are asked about.

## Design
One card: time, question, quiet X (44 px) top right, three large chips, "Dagdagan ng isang linya" link. Hotline below. Demo clock collapsed at the bottom.
