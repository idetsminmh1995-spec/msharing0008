# Glyph sheet audit

Generated with `npm run glyph:sheets` from `Website/Notation/Notation Engine/`.
The sheets are review artifacts, not golden images. `test/glyph-sheets.test.mjs`
checks their structure against `third_party/bravura/Bravura.json`; a human still
has to look at them.

## What is generated

There are 23 family sheets under
`Notation Engine/test/fixtures/glyph-sheets/`, plus
`glyph-sheets.json`, the machine-readable index.

| Family | Sheet | Proves | Does not prove |
| --- | --- | --- | --- |
| Clefs | `clefs.svg` | G/F/C, octave and TAB/percussion glyphs are named and drawn | vertical clef placement |
| Time signatures | `time-signatures.svg` | every digit and common/cut glyph exists | meter-specific row spacing |
| Key signatures | `key-signatures.svg` | every key from 7 flats to 7 sharps uses the right accidental sequence | staff-position order per clef |
| Rests | `rests.svg` | whole to 128th and multi-bar rests exist | vertical centring in every staff |
| Noteheads | `noteheads.svg` | normal, X, plus, diamond, arrow, circled, triangle, slash, square, circle-x and null | stem anchor placement per glyph |
| Accidentals | `accidentals.svg` | standard, double, triple, quarter-tone and parenthesis glyphs | column collision handling |
| Flags | `flags.svg` | 8th to 128th up and down | beam hook geometry |
| Stems and dots | `stems-and-dots.svg` | augmentation, text, metronome, repeat and pedal dots | dot-to-note offset in every voice |
| Articulations | `articulations.svg` | every mapped above/below articulation | stack order in dense chords |
| Ornaments | `ornaments.svg` | every mapped ornament glyph | delayed-turn timing |
| Fermatas, breaths, caesura | `fermatas-breaths.svg` | every fermata length and breath mark | vertical clearance from dynamics |
| Dynamics | `dynamics.svg` | every mapped dynamic letter | hairpin pairing and playback |
| Repeats and navigation | `repeats-navigation.svg` | segno, coda, repeat dots and repeat-bar marks | repeat playback |
| Ottava lines | `ottava-lines.svg` | ottava glyphs | bracket length and continuation |
| Arpeggio and pedal | `arpeggio-pedal.svg` | arpeggio and pedal glyphs | span geometry |
| Tuplets | `tuplets.svg` | tuplet digits and brackets | bracket collision handling |
| Ties and slurs | `ties-and-slurs.svg` | a real tie and a real slur reach page 0 | curve shape and endpoint thickness |
| Beams | `beams.svg` | a beamed score reaches page 0 | beam angle, stem length and hook shape |
| Hairpins | `hairpins.svg` | a score page with a hairpin reaches the sheet | spread, aperture and dynamic pairing |
| Lyrics | `lyrics.svg` | a lyric reaches page 0 | syllable hyphenation and extender shape |
| Chord symbols | `chord-symbols.svg` | chord names and diagrams reach page 0 | diagram alignment and base-fret clearance (separate guard) |
| Percussion | `percussion.svg` | GM percussion noteheads reach page 0 | kit-specific mapping beyond the GM table |
| TAB techniques | `tab-techniques.svg` | guitar marks and TAB frets reach page 0 | technique completeness beyond the declared set |

## Structural checks

`test/glyph-sheets.test.mjs` asserts, for every sheet:

- the SVG exists, starts with a `viewBox`, and has at least one entry;
- every entry names a glyph with a Bravura bBox and advance width;
- the engine's glyph library reports the same bBox, advance width and anchors
  as `Bravura.json`;
- direct sheets carry `data-glyph`, `data-x`, `data-y` and `data-scale`, and the
  numbers match the report;
- score sheets contain the path of every glyph they report on the rendered
  page;
- the feature sheet really contains the feature it exists to review (tie,
  slur, beam, hairpin, lyric, chord symbol, event);
- `noteheadBlack`/`noteheadHalf` keep their `stemUpSE`/`stemDownNW` anchors,
  the hollow heads keep their `cutOut` anchors, and `augmentationDot` keeps its
  Bravura bBox and 0.4 advance width.

`noteheadNull` is a zero-ink glyph: Bravura gives it an advance width but no
outline or bBox. The sheet draws a dashed box using `noteheadBlack`'s bBox and
records `borrowedFrom: "noteheadBlack"`; the same borrowing is used by the
engine's `BORROWED_ANCHORS` rule.

## Limits

- The sheets show glyph shape and presence, not musical correctness. A sheet
  can be complete while a key signature is on the wrong line or a slur has the
  wrong height; those are covered by the layout and corpus tests.
- Key signatures are shown as accidental sequences per key, not as a
  four-clef staff. Staff-position order remains covered by the clef and key
  tests, not by this sheet.
- Score sheets render page 0 (or the first page with the feature, for
  hairpins). They are not a whole-score review.
- The reference is Bravura's own metadata. A different music font with
  Bravura-compatible metrics is not reviewed here.
