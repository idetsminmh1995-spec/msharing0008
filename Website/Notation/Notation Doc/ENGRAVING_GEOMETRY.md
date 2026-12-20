# Engraving rule table

This table is the single place for the numbers the engine engraves with. A
rule is only listed here when a test measures it. Sources are external to the
engine: Bravura 1.482 metadata (`engravingDefaults`, `glyphBBoxes`), the W3C
MusicXML 4.0 specification, the SMuFL 1.4 specification, and the MuseScore file
format documentation. House rules are marked `houseStyle` and are deliberate
choices, not claims about another program.

Tests: `bravura-engraving-conformance.test.mjs`, `engraving-rule-table.test.mjs`,
`corpus-accidental-header-gap.test.mjs`, `corpus-ink-overlap.test.mjs`,
`musescore-initial-clef-ledger.test.mjs`, `engraving-quality.test.mjs`.

| Area | Rule | Source | Test |
| --- | --- | --- | --- |
| Staff line | 0.13 staff spaces | Bravura `engravingDefaults.staffLineThickness` | Bravura conformance |
| Ledger line | 0.16 staff spaces | Bravura `legerLineThickness` | Bravura conformance |
| Stem | 0.12 staff spaces, scaled by cue/grace size | Bravura `stemThickness` | Bravura conformance |
| Beam | 0.5 staff spaces, slope ≤ one third of the run | Bravura `beamThickness`; houseStyle slope (Ross, beam chapter) | Bravura conformance; rule table |
| Thin barline | 0.16 staff spaces | Bravura `thinBarlineThickness` | Bravura conformance |
| Hairpin | 0.16 staff spaces | Bravura `hairpinThickness` | Bravura conformance |
| Tuplet bracket | 0.16 staff spaces | Bravura `tupletBracketThickness` | Bravura conformance |
| Ending line | 0.16 staff spaces | Bravura `repeatEndingLineThickness` | Bravura conformance |
| Octave/pedal line | 0.16 staff spaces | Bravura `octaveLineThickness`, `pedalLineThickness` | Bravura conformance |
| Header clearance | The first event keeps ≥ 0.5 staff spaces from clef, key and time ink; a first accidental adds its own column width | W3C MusicXML 4.0 `<attributes>` order (clef, key, time before notes); houseStyle clearance | Corpus header-gap test |
| Accidental columns | Two accidentals whose ink would overlap use separate columns; 2.8-space vertical threshold | houseStyle, derived from Bravura accidental ink heights | Rule table; engraving quality |
| Accidental before notehead | The accidental column is 0.3 spaces plus its own width left of the notehead | houseStyle | Rule table |
| Measure number | Placed 3.6 staff spaces above the staff top, clear of the clef | houseStyle | Rule table |
| Notehead bBox | Every drawn notehead uses Bravura's own `glyphBBoxes` entry | Bravura `glyphBBoxes` | Bravura conformance |
| Clef | G2, F4, C3 default; C clef line chooses soprano/mezzo/alto/tenor/baritone | W3C MusicXML 4.0 `<clef>`; SMuFL clef glyphs | MuseScore clef oracle; engraving quality |
| MuseScore initial clef | A staff with no bar-1 `<Clef>` uses `<defaultClef>`, then `<Instrument><clef staff="N">`; the staff number alone is not the rule | MuseScore file format documentation, `Staff`/`Instrument` clef fields | MuseScore initial-clef test |
| Excessive ledger | A first system where most events need more than 2 ledger lines emits `EXCESSIVE_LEDGER_LINES` | houseStyle diagnostic | MuseScore initial-clef test |
| Lyrics/dynamics | Lyric and dynamic boxes do not overlap; verses occupy separate lines; above/below bands stay separate | houseStyle | Engraving quality |
| Articulations | Stacked marks are ≥ 1.1 staff spaces apart; a forced below mark on a stem-down note shifts sideways | houseStyle | Engraving quality |
| Slurs | Positive height 1.4–3.6 spaces; below slur is negative; endpoints sit outside noteheads; curve clears ink | houseStyle | Engraving quality |
| Ties | Positive height; stem-up tie below, stem-down tie above; endpoints outside noteheads | houseStyle | Engraving quality |
| Wide chord | C4–C6 keeps one x and ≥ 6 staff spaces vertical separation | houseStyle | Engraving quality |
| Close notes | Chromatic neighbours keep ≥ 3 staff spaces horizontally and separate accidental columns | houseStyle | Engraving quality |
| Ledger-heavy | C3 draws four ledger lines, C6 two; all y finite | houseStyle | Engraving quality |
| Dotted values | A dotted note and rest each draw one augmentation dot; rest dot sits right of the rest | houseStyle | Engraving quality |
| Grace notes | A grace note sits 1.1 staff spaces before its main note; the main note moves right if the header floor would close that gap | houseStyle | Engraving quality |
| Tuplets | 3:2 keeps equal event gaps (< 0.5 space); beamed bracket clears the beam by ≥ 1 space | houseStyle | Engraving quality |
| Hairpins | Crescendo opens right, diminuendo closes; default below, `placement="above"` above | W3C MusicXML 4.0 `<wedge>`; houseStyle default | Engraving quality |
| Spacing | Sixteenth gaps ≥ 2 spaces; long lyrics and many accidentals widen the measure | houseStyle | Engraving quality |
| Voice clearance | A lower voice at one onset starts ≥ 0.3 spaces right of the upper voice's notehead or stem ink; percussion noteheads keep one x because their lanes separate them | houseStyle | Guitar corpus overlap; percussion layout |
| Chord seconds | Two chord tones a second apart put the lower head one head width to the right; the stem follows the rightmost head edge | houseStyle, derived from Bravura notehead width | Chord seconds test |

## Known open rules

These are measured as allow-listed overlaps in `corpus-ink-overlap.test.mjs`,
not as correct engraving. They stay visible so a later pass can fix them:

- a flag's Bravura bBox includes the stem-side hook, so the box guard cannot
  distinguish a real flag/notehead collision from the box approximation;
- simultaneous voices place their own dots, flags and accidentals on the same
  x even when the noteheads are offset;
- two direction texts at one position are not stacked.
