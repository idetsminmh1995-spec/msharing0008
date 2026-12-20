# Layout visual review by family

The engine draws Bravura outlines, so shape differences inside a glyph are
zero by construction (`bravura-engraving-conformance.test.mjs` checks the bBox
and advance of every drawn notehead). What differs between the engine and a
reference engraving is placement. This table lists the differences family by
family, and whether the difference is fixed, deliberate, or still open.

| Family | Difference from a reference engraving | Status |
| --- | --- | --- |
| Staff and ledger | Staff line 0.13, ledger 0.16 spaces; the engine previously used 0.08 for both | fixed |
| Stems | 0.12 spaces, cue/grace scaled; direction is computed, not copied from `<StemDirection>` | deliberate |
| Beams | 0.5 spaces; slope capped at one third of the run; wide beams are not drawn | deliberate / open |
| Clefs | G2, F4, C3 defaults; a C clef line chooses the voice; percussion clef is its own sign | fixed |
| Key signatures | Every standard key; no microtonal or non-standard key | open by scope |
| Time signatures | Simple and compound; additive `3+2+2` is read as one display string | deliberate |
| Noteheads | Standard set plus GM percussion mapping; chord seconds share one x | fixed for standard / open for seconds |
| Accidentals | First accidental clears the header by 0.5 spaces; columns split at 2.8 spaces | fixed |
| Dots | One augmentation dot per dotted note or rest; a rest dot sits right of the rest | fixed |
| Flags | Bravura bBox includes the stem-side hook, so the box guard is approximate | documented |
| Articulations | Stacked marks are at least 1.1 spaces apart; a forced below mark on a stem-down note shifts sideways | fixed |
| Ornaments | `delayed-turn` draws after the note; `inverted-mordent` uses the short-trill shape | fixed |
| Fermatas and breaths | Above and below placement; caesura is a text-scale mark | fixed |
| Dynamics | Letter shapes compose `ppp` from `p`, so `p` and `ppp` agree; placement follows the note band | fixed |
| Repeats and navigation | Repeat barlines, endings, segno and coda; no playback jump UI | fixed / open |
| Ottava lines | 8va and 8vb hooks; line thickness now 0.16 | fixed |
| Arpeggio and pedal | Hook directions and pedal line; pedal start/stop becomes one span | fixed |
| Tuplets | Bracket and number; bracket clears the beam by at least 1 space | fixed |
| Ties and slurs | One tapered lens; heights stay per-caller; endpoints sit outside noteheads | fixed |
| Hairpins | Wedge opens right for crescendo; default below, `placement="above"` above | fixed |
| Lyrics | Verse lines, hyphens and extenders; two voices can still place lyrics on the same x | fixed / open |
| Chord symbols | Letters and figures at text scale; diagrams are drawn from the same font | fixed |
| Percussion | GM drum noteheads; unpitched notes without `<midi-unpitched>` stay silent | fixed |
| TAB techniques | Bend, slide, hammer and pull; position follows the string/fret grid | fixed |

## Still open

- chord tones a second apart share one x;
- a flag's Bravura bBox includes the stem-side hook, so the box guard cannot
  distinguish a real flag/notehead collision from the box approximation;
- simultaneous voices place their own dots, flags and accidentals on the same
  x even when the noteheads are offset;
- two direction texts at one position are not stacked;
- wide beams (`beam.useWideBeams`) and some `<offset>`/`<placement>`/
  `<autoplace>` hints are not applied;
- multi-measure rests are read and drawn, but an orchestra part's bracket
  grouping is not yet condensed.
