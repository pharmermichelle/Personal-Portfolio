# Trail audit

Reproduce the table with `node tools/focus-garden/audit.mjs`. The audit exhausts the finite paths from each new bed. Each step permanently consumes at least one square. Par comes from breadth-first search. The first shortest path has no redundant steps. Other finishes allow longer, exploratory routes without losing credit. Wrong turns count legal departures from that example path that leave no possible finish. This counts decisions, not people or observed mistakes.

Events show weeds (W), buds (B), acorn pushes (A), drops (D) and mushroom hops (M). Shape describes turns between inputs, normalized so the first quarter turn is right. F continues forward, R and L turn and U reverses after transport. All 40 example shapes differ. This does not rule out similar alternate solutions.

## Tuning from 5c30134d

- Bed 2 now has a four-step corner between the two-step tutorial and six-step Pebble pass. No adjacent increase exceeds two steps. New mechanics reset length at 11, 18 and 25.
- Bed 6 replaces another alternating weed/bud route with a double harvest. Wrong turns fell from five to two. Carry two compost to discover Full pockets.
- Bed 19 reduces early water traps from six to three. Bed 27 now takes eight steps instead of nine and has three losing choices instead of six.
- Bed 35 retains the 13-step three-pot push and mushroom combination but has three shortest routes instead of one, with six losing turns instead of ten. Beds 17, 31, 38 and 40 still need human difficulty feedback.
- Existing device saves keep the old board and par wherever a changed bed was attempted or solved. Daily layouts always use the original rotation. The first hint offers a concept or minimum rewind count. A second request reveals only one legal move. Compare completion time, undo count and whether the first clue helped in playtesting.

| Bed | Par | Shortest paths | All finishes | Wrong turns | Events | Shape |
|---|---:|---:|---:|---:|---|---|
| 1 First light | 2 | 1 | 7 | 0 | WB | F |
| 2 Daisy bend | 4 | 1 | 1 | 1 | WB | FRF |
| 3 Pebble pass | 6 | 1 | 1 | 3 | WB | RLFLR |
| 4 Honeycomb | 6 | 1 | 8 | 1 | WB | FFRFR |
| 5 Winding walk | 7 | 1 | 6 | 3 | WB | RRFRFR |
| 6 Twin shoots | 7 | 2 | 40 | 2 | WWBB | RFLFLR |
| 7 Pollinators | 8 | 3 | 9 | 3 | WBWB | RLFLFLR |
| 8 Rose arch | 9 | 1 | 4 | 6 | WBWB | RFRRLRFR |
| 9 Tea for two | 10 | 4 | 75 | 2 | WBWB | FFRLRFRFF |
| 10 Full basket | 11 | 1 | 6 | 4 | WBWB | RLFRFRFRLL |
| 11 Acorn alley | 5 | 1 | 8 | 2 | WAB | FRRF |
| 12 Rolling hills | 6 | 1 | 9 | 3 | WAAB | RLLFL |
| 13 Copper grove | 8 | 1 | 5 | 4 | WBWAB | FRLRRFR |
| 14 Foxglove | 9 | 1 | 20 | 6 | WAAWBB | RRFRLFLF |
| 15 A little push | 10 | 1 | 54 | 2 | WBWAB | RRLFFLLRF |
| 16 The orchard | 11 | 3 | 5 | 6 | WAWBB | RRLRFLLFRL |
| 17 Nutcracker | 12 | 5 | 32 | 9 | WWBAAB | RLLFLRLFLFR |
| 18 Dewdrop | 6 | 1 | 24 | 1 | DWB | RRFRF |
| 19 Thaw | 7 | 1 | 4 | 3 | WDB | FRRLFR |
| 20 Rain dance | 9 | 2 | 20 | 5 | DWBWB | FRFLLRLF |
| 21 Marsh marigold | 10 | 1 | 2 | 6 | WDBWB | FRRLRLRFR |
| 22 Rushes | 11 | 1 | 35 | 3 | DWBWB | FRFLLFFLRR |
| 23 Water garden | 12 | 5 | 88 | 2 | WDWBB | FRRFFFRFFRL |
| 24 After the rain | 13 | 2 | 4 | 6 | WDBWB | RLFLLRFFLFFL |
| 25 Fairy ring | 5 | 1 | 22 | 0 | WMB | RRLU |
| 26 Mushroom mail | 6 | 3 | 12 | 3 | WMB | FRFLF |
| 27 Moon gate | 8 | 1 | 19 | 3 | WBWMB | RFRRLFU |
| 28 Quiet crossing | 10 | 3 | 30 | 4 | WWBMB | RRFFFLFLF |
| 29 Wild thyme | 11 | 1 | 3 | 7 | MWWBB | RFFRRRFFLF |
| 30 Night flight | 12 | 3 | 18 | 6 | WMBWB | RFFLLRFRFRF |
| 31 Mist garden | 11 | 2 | 13 | 8 | DWBWMB | RLRRFLRRUF |
| 32 Lily pools | 12 | 4 | 14 | 5 | WDWMBB | RFFFRFRURFL |
| 33 Starlit pond | 13 | 5 | 12 | 7 | DWBMWB | FRFLRRFRUFFF |
| 34 A third wish | 12 | 3 | 41 | 3 | WMWWBBAB | FFFFRFRFFRR |
| 35 Briar patch | 13 | 3 | 15 | 6 | WBWWABMB | FRRLRRLFLURF |
| 36 Harvest moon | 14 | 1 | 5 | 4 | WWBAMWBB | FFRFRFFFFRRFF |
| 37 Secret spring | 13 | 1 | 32 | 5 | AAWWDBWBMB | FRLFRFRLRFFU |
| 38 Fern maze | 14 | 1 | 26 | 8 | DWWAMWBBB | RFFRLRFFLLRFR |
| 39 Solstice | 15 | 4 | 35 | 6 | MWDWAWABBAB | FURFRRLRLLRLLR |
| 40 The last lantern | 16 | 1 | 5 | 8 | DWBWBAAWMB | FRRLFRFFRFRLFLF |
