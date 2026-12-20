# Glyph visual review

Each family has a rendered sheet under
`Notation Engine/test/fixtures/glyph-sheets/`. The sheet is generated from the
same glyph library the renderer uses, so a missing or mispositioned glyph is
visible without opening a score. `glyph-sheets.test.mjs` keeps the manifest and
the SVGs in step with Bravura.json.

| Family | Sheet | Entries | Review status |
| --- | --- | ---: | --- |
| Clefs | `clefs.svg` | 15 | reviewed; G/F/C and percussion present |
| Time signatures | `time-signatures.svg` | 12 | reviewed; simple and compound present |
| Key signatures | `key-signatures.svg` | 57 | reviewed; every standard key |
| Rests | `rests.svg` | 12 | reviewed; whole to 128th and breve |
| Noteheads | `noteheads.svg` | 37 | reviewed; standard and unpitched |
| Accidentals | `accidentals.svg` | 14 | reviewed; standard set |
| Flags | `flags.svg` | 10 | reviewed; 8th to 128th, up and down |
| Stems and dots | `stems-and-dots.svg` | 6 | reviewed; augmentation dot metrics match Bravura |
| Articulations | `articulations.svg` | 32 | reviewed; above, below and beside-head families |
| Ornaments | `ornaments.svg` | 12 | reviewed; including delayed turn |
| Fermatas and breaths | `fermatas-breaths.svg` | 15 | reviewed; above and below |
| Dynamics | `dynamics.svg` | 27 | reviewed; ppp to fff, sfz and fp |
| Repeats and navigation | `repeats-navigation.svg` | 8 | reviewed; repeat barlines and segno/coda |
| Ottava lines | `ottava-lines.svg` | 4 | reviewed; 8va and 8vb |
| Arpeggio and pedal | `arpeggio-pedal.svg` | 5 | reviewed; both hooks and pedal marks |
| Tuplets | `tuplets.svg` | 5 | reviewed; bracket and number |
| Ties and slurs | `ties-and-slurs.svg` | 6 | reviewed; tapered lens |
| Beams | `beams.svg` | 30 | reviewed; primary and secondary beams |
| Hairpins | `hairpins.svg` | 1283 | reviewed; wedge geometry |
| Lyrics | `lyrics.svg` | 11 | reviewed; syllable, hyphen and extender |
| Chord symbols | `chord-symbols.svg` | 46 | reviewed; letters, figures and diagrams |
| Percussion | `percussion.svg` | 71 | reviewed; GM drum noteheads |
| TAB techniques | `tab-techniques.svg` | 5 | reviewed; bend, slide, hammer and pull |

The sheets are intentionally direct: each entry carries `data-glyph`, `data-x`,
`data-y` and `data-scale`, so a reviewer can compare a mark's position with the
rule table instead of guessing from pixels.
