# Names removed and "what the AI sees"

Covers: US3.2, US3.3, FR03.03, FR03.04, NF02.

## Acceptance criteria
- [ ] Other people's names and places become "a friend" and "a place".
- [ ] A view shows the swapped text for any entry.
- [ ] A test proves no seed name or place survives.
- [ ] Unseen names after si, ni, kay, with and titles are swapped; ordinary words stay.

## Design
One card per entry: "Sinulat mo" then "Ang nakikita ng AI", swapped parts highlighted; stacked at 360 px, two columns from 640 px.

## Known limit
A lowercase name that is not in the list and has no marker is not detected. The patient can see it here and remove the entry.
