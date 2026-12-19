# Engraving geometry facts

`Notation Engine/test/engraving-quality.test.mjs` is the deterministic
harness. It has 41 fixtures; each asserts a measured fact instead of only a
snapshot hash. Facts below are read from the assertions.

| Area | Fact |
| --- | --- |
| Accidentals | Two accidental boxes need a vertical gap ≥ 1.6 spaces or a horizontal gap ≥ 0.9 spaces; a natural cancels a previous sharp. |
| Lyrics/dynamics | Lyric and dynamic text boxes do not overlap; two verses occupy separate lines; above and below bands stay separate. |
| Articulations | Stacked articulation marks are at least 1.1 staff spaces apart; a forced `below` mark on a stem-down note shifts sideways rather than crossing the stem. |
| Beams | A beam's `y1`/`y2` slope is at most `|x2 − x1| / 3`; each stem ends on its own notehead; cross-staff beams carry both staff numbers; a beam starts and ends on its first and last stem and never crosses a barline. |
| Slurs | An endpoint-only slur has a positive height of 1.4–3.6 spaces; a below slur has a negative height; endpoints sit just outside the noteheads; the curve clears every notehead and stem it spans, growing past 3.6 spaces when needed. |
| Ties | A tie has a positive height; a stem-up tie is below, a stem-down tie is above; endpoints sit just outside the noteheads. |
| Wide chord | C4–C6 keeps one x and a vertical separation ≥ 6 staff spaces. |
| Close notes | Chromatic neighbours keep ≥ 3 staff spaces horizontally and separate accidental columns. |
| Ledger-heavy | C3 draws four ledger lines and C6 two; all ledger y values are finite. |
| Dotted values | A dotted note and a dotted rest each draw one augmentation dot; the rest dot sits right of the rest glyph. |
| Grace notes | A grace note sits at least 0.8 staff spaces before its main note. |
| Tuplets | A 3:2 tuplet keeps equal event gaps (difference < 0.5 space) and finite bracket geometry; a beamed bracket clears the beam by at least 1 staff space and its number sits above an up-stem bracket. |
| Clefs | A G2 clef sits on the second line from the bottom, clamped to the staff's own line count (one-line staff: the only line). |
| Hairpins | A crescendo opens to the right and a diminuendo closes; the default is below the staff, and `placement="above"` puts the wedge above it. |
| Spacing | Sixteenth-note gaps are ≥ 2 staff spaces; long lyrics and many accidentals widen the measure; two voices at one onset clear the notehead width. |

The dotted-rest fact required a code fix: the rest branch previously emitted
`dots: []`. It now places `augmentationDot` from the rest glyph's advance width.
