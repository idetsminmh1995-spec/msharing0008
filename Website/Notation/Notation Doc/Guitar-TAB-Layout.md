# Guitar/TAB layout pass
The date was removed from this record's name and heading: `2026-12-06` was copied from the Plan's cleanup label, not the work date.


This pass fixes the guitar and TAB defects reproduced from the Guitar Pro
corpus on `9da4584`. Every item has a test that fails before the change.

## A. Chord names and diagrams

- A chord name is centred over its diagram. The name box is
  `max(2, 0.82 × characters)` wide and its baseline is
  `frameTop − 0.35 − 0.4`, so the name ink keeps a 0.4-space gap above the
  grid.
- The reserved slot is `max(name width, diagram width)`. A name wider than
  the grid widens the slot instead of running into the next diagram, and the
  grid is centred in that slot.
- The system's above-staff extent includes the name block, and the diagram is
  pushed down rather than clipped when the page's top margin is tight.
- Guitar Pro stores frets relative to `firstFret` when a diagram starts above
  the nut. The reader now converts them to absolute frets; a value that is
  already absolute is left alone. GP4/GP5 barres are read and normalised the
  same way, and a barre is drawn only when at least two notes share its fret.
- Frame dots map through `fret − firstFret + 1` and are clamped to
  `1..frets`. Open strings stay above the nut. A source fret outside the grid
  therefore cannot put a dot on the title or the staff.
- The old chord/text guard measured the name from its left edge at `chord.x`
  and never compared the name with its own frame. It now uses the centred
  `nameX`/`nameY` box and checks the name against the diagram as well as the
  surrounding text.

Tests: `test/chord-diagram-corpus.test.mjs`,
`test/chord-text-collision.test.mjs`.

## B. TAB staff

- B1: a TAB clef is scaled from the staff height using Bravura's own
  `bBoxNE`/`bBoxSW`, then centred on the staff. A 4-string staff uses the
  4-string clef; 5/6/7-string staves use the 6-string clef at their own
  height. The time signature keeps at least one staff space from the clef.
- Time-signature digits on TAB are centred as a pair and span exactly from the
  top line to the bottom line for 4-, 5- and 6-string staves. The fixed gap is
  0.15 staff spaces; each row scales deterministically from the available staff
  height, rather than clipping or extending past a line. The 7-string rule
  remains centred and unchanged. Non-TAB time signatures keep their previous
  geometry byte for byte.
- B3: TAB stems run 3.5 staff spaces down from the staff's bottom line. The
  system now reserves that stem extension, so a stem no longer leaves its
  system. Eighth/16th flags, dotted durations, tuplets, tied frets and rests
  keep their normal rhythm marks. A TAB augmentation dot is placed after the
  fret text on the string's own line, not above the staff.
- B4: combined standard + TAB shares one barline, one measure-number origin
  and one x for the notehead and its fret text.

Tests: `test/tab-staff-geometry.test.mjs`.

### B5. Rhythm-stem evidence

The intended default for a TAB-only staff is stems and beams below the TAB
staff when rhythm notation is enabled. alphaTab documents this as an explicit
tablature rhythm mode rather than copying standard notation above the staff:

- https://alphatab.net/docs/features/render/guitar-tablature
- https://alphatab.net/docs/reference/settings
- https://alphatab.net/docs/reference/types/tabrhythmmode/

MuseScore documents the same below-staff convention for tablature stems and
beams when that display option is selected:

- https://musescore.org/en/node/278564

This engine therefore keeps stems below the TAB staff, with a deterministic
3.5-staff-space stem length from the bottom line. The geometry test locks the
downward direction and the 3–3.5 staff-space range, including flags, dots,
ties and rests; no source code was copied from those references.

## C. Guitar-specific marks

Fingering, bend/release, hammer-on/pull-off, slide/shift/legato, harmonics,
palm mute, let ring, vibrato, tap, dead/ghost notes and whammy already drew.
This pass adds:

- `<arrow><arrow-direction>up|down</arrow-direction></arrow>` as `pick-up`
  (`∨`) and `pick-down` (`∧`);
- `<other-technical>rasgueado</other-technical>` as `Rasg.`;
- capo and tuning as setup text at the first measure of each system, for
  example `Capo 2 · E2 A2 D3 G3 B3 E4`.

An `<arrow>` without a direction emits `UNSUPPORTED_GUITAR_TECHNIQUE` instead
of disappearing. The human-review sheet is
`test/fixtures/glyph-sheets/guitar-techniques.svg`, regenerated with
`npm run guitar:sheet`.

Tests: `test/guitar-specific-marks.test.mjs`,
`test/guitar-glyph-sheet.test.mjs`.

## D. Geometry guards

- `test/corpus/geometry-baseline.json` records page, system, staff, measure
  and event counts plus the boxes and overall ink bbox for all 32 corpus
  files. `npm run corpus:geometry` regenerates it after an intentional layout
  change; `test/corpus-geometry-baseline.test.mjs` compares with a 0.01
  tolerance.
- `test/guitar-corpus-overlap.test.mjs` checks every Guitar Pro corpus file:
  event boxes do not collide within a staff or leave the page, marks do not
  cover noteheads or fret numbers, and diagrams do not overlap one another.

## E. Notes and options

- E1 (remaining corpus defects): the three ways to extend the reader are
  (1) read more of the source's spanner/effect data, (2) add a notation
  concept to the score model, or (3) report the loss as a diagnostic and keep
  the readable notes. This pass uses (3) for anything outside the model and
  does not silently drop a note.
- E2 (continuation outside the engine): no Writer/Sound/Video change was
  made. The engine exports the layout data and the SVG only.
- E3 (licence): no corpus file was added. The existing Guitar Pro files come
  from alphaTab's MPL-2.0 test data and are used as reader fixtures only; the
  source and licence are recorded in `test/corpus/README.md`.

## Verification

- `npm run build` is clean.
- clean verification reports **964/964** tests passed, 0 failures.
- `npm run corpus:update` regenerated 32 expectations; `npm run
  corpus:geometry` regenerated 32 geometry baselines.
- `npm run api:surface` and `npm run diagnostics:update` were regenerated.
- The browser bundle under `Website/Web/` was not rebuilt.
