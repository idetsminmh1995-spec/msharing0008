# P0 accuracy benchmark

`Notation Engine/test/p0-accuracy-benchmark.test.mjs` builds a small score for
each case, states the expected semantic or geometric result in the assertion,
and records the observed value. A failure is the discrepancy report.

| # | Case | Input | Expected | Observed |
| --- | --- | --- | --- | --- |
| 1 | Pitch / staff placement | Treble C4 quarter | One ledger line below the staff; `y = staff.y + 5 × lineSpacing` | Same y and one ledger line |
| 2 | Rhythmic values | Quarter, eighth, dotted quarter | `1/4`, `1/8`, `3/8` exact fractions | Exact fractions |
| 3 | Accidentals | F♯ then F♮ then G | Sharp, natural, no accidental | `accidentalSharp`, `accidentalNatural`, none |
| 4 | Rests | Whole-measure rest | `restWhole` inside the five staff lines | `restWhole`, y on the staff |
| 5 | Chords | C4–E4–G4 | One x, three y positions in pitch order | Same x; C4 below E4 below G4 |
| 6 | Beams | Four eighths | One beam covering the group | One beam, `x1 ≤ min(x)`, `x2 ≥ max(x)` |
| 7 | Ties and slurs | C5 tied to C5, slurred | Tie and slur from source `a` to `b` | Both spans, `x1 < x2` |
| 8 | Tuplets | Three eighth triplet | Three `1/12` events, one 3:2 tuplet | Exact fractions, one tuplet |
| 9 | Dynamics | `p` below | Dynamic mark below the staff | `kind: dynamic`, `placement: below`, y below staff |
| 10 | Lyrics | Verse 1 "la" | Lyric below the staff | One lyric, text/verse preserved, y below staff |
| 11 | Repeats | First ending + backward repeat | Ending bracket and backward repeat | Ending `"1"`, repeat direction `backward` |
| 12 | Multi-voice/staff | Two voices on staff 1, one on staff 2 | Two staves; voice numbers 1/1/2/2 and 1 | Same |
| 13 | Page break | Break on the second measure | Two pages, two systems | Page 0 then page 1 |
| 14 | TAB | Four fretted notes on a TAB staff | `tablature: true`; fret texts `0,3,0,0` | Same |

## Known discrepancy

A chord built from adjacent seconds currently shares one x. The harness does
not claim it is correct; it is listed in Plan §6.2 and `AUDITS.md` as open.
