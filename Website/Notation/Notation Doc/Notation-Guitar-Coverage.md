# Notation guitar and glyph coverage

Work record for the pass that regenerated the stale guitar sheet, gave guitar
marks one lane grid, sized glyph marks from Bravura, added a clear TAB time
signature row gap, aligned chord diagrams, generated one sheet per glyph family
and refreshed the corpus baselines. Every item has a test that fails on the
previous commit.

## A. Stale guitar sheet

`test/fixtures/glyph-sheets/guitar-techniques.svg` was older than the code that
drew the marks. The sheet showed the old single baseline and the old `B +2`
bend label, so a reviewer could not see the lane work or the glyph sizing.

Measured before and after, with `npm run guitar:sheet`:

| Measurement | Old sheet (`70326e7`) | Current sheet |
| --- | --- | --- |
| Text mark baseline | `y = 2.4` for every label | `y = 11.75`, `10.85`, `9.95`, ... (lanes of `0.9`) |
| Bend label | `B +2` at `y = 0.95` | `full` at `y = 12.5`, beside the bend path |
| Glyph marks | none | vibrato and tap, each `1.1` high |
| Sheet marks | one flat row | 10 layout marks: 7 text, 2 glyph, 1 bend path |

`npm run guitar:sheet` now rewrites the sheet from the current layout, so the
fixture cannot silently lag again.

## B. Guitar marks in lanes and on note anchors

`src/layout/guitar-marks.ts` owns the lane rule:

- `GUITAR_MARK_BASE = 2.4`, `GUITAR_MARK_LANE_GAP = 0.9`,
  `GUITAR_MARK_MAX_LANES = 5`.
- `GUITAR_MARK_LANE_ORDER` fixes the order: vibrato, tap, pick-up, pick-down,
  bend, whammy-bar, harmonic, rasgueado, palm-mute, let-ring, slide, hammer-on,
  pull-off. Source order breaks ties within one kind.
- `guitarMarkLaneY(topY, lane, lineSpacing)` is the only lane-to-y rule.
- A mark beyond lane 5 emits `GUITAR_MARK_LANE_OVERFLOW`; it is not silently
  stacked on the fifth lane.
- A bend or whammy mark keeps its note anchor (`x`, `y`) and draws a path to
  `x2`/`y2`; its label is placed beside the target, not at the note.
- A below-placement mark uses the mirrored `bottomY + (2.4 + lane * 0.9)`
  baseline.

Measured with a rasgueado and a harmonic on one note: `natural` occupies
`x = 7.73 .. 12.50`, `Rasg.` starts at `x = 12.71`, and their baselines are
`11.75` and `10.85` (one lane apart). No overlap.

Tests: `test/guitar-mark-overlap.test.mjs`, `test/guitar-corpus-overlap.test.mjs`,
`test/guitar-mark-collision.test.mjs`.

## C. Glyph sizing from Bravura

`guitarGlyphScale(bBox)` returns `GUITAR_GLYPH_HEIGHT / bBoxHeight`, so a glyph
mark is `1.1` staff spaces high whatever its own bBox is. Measured:

| Glyph | Bravura bBox height | Scale | Drawn height |
| --- | --- | --- | --- |
| `guitarVibratoStroke` | 0.476 | 2.311 | 1.1 |
| `guitarRightHandTapping` | 1.008 | 1.091 | 1.1 |

`GUITAR_TEXT_SIZE` is also `1.1`, so a text mark and a glyph mark share one
height. Test: `test/guitar-glyph-scale.test.mjs`.

## D. Guitar glyph and mark coverage

The declared `GuitarTechniqueKind` union has 15 members. All 15 are drawn:

| Kind | Representation | Test |
| --- | --- | --- |
| bend | path plus a `1/4`..`2` label | `guitar-mark-overlap`, `guitar-corpus-overlap` |
| whammy-bar | path plus `whammy` label | `guitar-mark-overlap` |
| vibrato | `guitarVibratoStroke` glyph, or a wavy span | `guitar-glyph-scale`, `guitar-mark-overlap` |
| tap | `guitarLeftHandTapping` / `guitarRightHandTapping` glyph | `guitar-glyph-scale` |
| hammer-on | `H` text or span | `guitar-mark-overlap` |
| pull-off | `P` text or span | `guitar-mark-overlap` |
| slide | `sl.` text or span | `guitar-mark-overlap` |
| harmonic | `harm.` or file text | `guitar-mark-collision` |
| palm-mute | `P.M.` text or span | `guitar-mark-collision` |
| let-ring | `let ring` text or span | `guitar-mark-collision` |
| dead-note | `x` notehead | `guitar-glyph-sheet` |
| ghost-note | `( )` notehead | `guitar-glyph-sheet` |
| pick-up | `∨` text | `guitar-glyph-sheet` |
| pick-down | `∧` text | `guitar-glyph-sheet` |
| rasgueado | `Rasg.` text | `guitar-glyph-sheet` |

The sheet `test/fixtures/glyph-sheets/guitar-techniques.svg` shows the 10
layout marks the fixture carries; the table above is the declared-set audit,
not a claim that every score uses every mark.

## E. TAB time signatures

A TAB time signature is two glyph rows, each `2` staff spaces high, centred on
the staff, with a clear row gap. Measured for 4-, 5-, 6- and 7-string TAB at
`4/4`, `12/8` and `3/4`:

| Strings | Rows | Digit height | Row gap |
| --- | --- | --- | --- |
| 4 | 2 | 2 | 0.25 |
| 5 | 2 | 2 | 0.25 |
| 6 | 2 | 2 | 0.25 |
| 7 | 2 | 2 | 0.25 |

The pair centre equals the staff centre within `0.05`. Test:
`test/tab-time-signature-gap.test.mjs`.

## F. Chord diagrams

`src/chord-frame.ts` owns the frame constants:

- `CHORD_NAME_GAP = 0.4`: the gap between the name box and the grid.
- `CHORD_MARKER_ROW = 0.9`: the row reserved for open/muted markers.
- `CHORD_FRAME_SPACING = 0.9`: the grid row and string spacing.
- `CHORD_NAME_ASCENT = 1.4`, `CHORD_NAME_DESCENT = 0.35`.

Measured on the 8 chord symbols in `test/corpus/guitarpro/chords.gp5`: the name
baseline is `15.55`, the grid top is `17.20`, and the name-to-grid gap is
`1.30` (`0.9` marker row + `0.4` gap). Every diagram in the corpus shares a grid
top and a name baseline per system. Test: `test/chord-diagram-guard.test.mjs`.

## G. Glyph sheets

`npm run glyph:sheets` writes 23 family sheets and `glyph-sheets.json`.
`npm run glyph:check` runs `test/glyph-sheets.test.mjs`. The family table and
the limits of each sheet are in [`GLYPH_AUDIT.md`](GLYPH_AUDIT.md).

## H. Corpus baseline

Re-rendering the 32-file corpus changed 8 files. Changed element kinds:
`symbol` (TAB time-signature glyphs), `system`, `staff`, `measure`, `event` and
`chordSymbol` (chord-diagram alignment). Element counts are unchanged; positions
moved. `test/corpus/expected.json` and `test/corpus/geometry-baseline.json` were
regenerated with `npm run corpus:update` and `npm run corpus:geometry`.

## I. What is still not verified

The Plan's "Still not verified" section lists the items with no test. For this
work specifically:

- The sheets show glyph presence and shape, not musical correctness.
- The key-signature sheet shows accidental sequences, not staff positions.
- Full-score mixed standard+TAB page and system breaks are not audited.
- Arbitrary guitar technique text outside the declared set is diagnosed, not
  drawn.
- The owner-reviewed musical expectation set remains open.
