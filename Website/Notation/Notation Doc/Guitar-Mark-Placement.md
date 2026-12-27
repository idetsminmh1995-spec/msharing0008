# Guitar mark placement and TAB time signatures
The date was removed from this record's name and heading: `2026-12-06` was copied from the Plan's cleanup label, not the work date.


Work record for the pass that replaced per-event guitar-mark offsets with one
lane grid, anchored bends and spans on the notes they belong to, and restored
a normal two-space TAB time signature. Every item has a test that fails on the
previous main.

## B. Guitar marks

### B1 — one vertical lane grid

`src/layout/guitar-marks.ts` now owns the geometry:

| Constant | Value (staff spaces) |
| --- | --- |
| `GUITAR_TEXT_SIZE` | 1.1 |
| `GUITAR_MARK_BASE` | 2.4 above the staff top |
| `GUITAR_MARK_LANE_GAP` | 0.9 |
| `GUITAR_MARK_MAX_LANES` | 5 |
| `GUITAR_MARK_MAX_ABOVE` | 6.0 |

A fingering takes lane 0. Techniques take the remaining lanes in the fixed
order `vibrato`, `tap`, `pick-up`, `pick-down`, `bend`, `whammy-bar`,
`harmonic`, `rasgueado`, `palm-mute`, `let-ring`, `slide`, `hammer-on`,
`pull-off`, with source order breaking ties inside a kind. A lane beyond the
limit reports `GUITAR_MARK_LANE_OVERFLOW` instead of floating silently.
Bends and whammies keep their lane number but start on the note (B3), so they
are the documented exception to the lane's y coordinate.

Proof: `test/guitar-mark-placement.test.mjs`.

### B2 — one text size, real Bravura metrics

Text marks use `GUITAR_TEXT_SIZE`. Vibrato and tap keep
`glyphScale = 1` and are centred on the note using Bravura's `bBoxSW`/`bBoxNE`
midpoint. The old 2.4/3.6/1.6 scales were guesses and were removed.

### B3 — bends and whammies start on the note

A bend or whammy path starts at the note's anchor (`x`, `y`), ends at an arrow
`1.6` spaces to the right, and its height is the parsed semitone distance.
The label is placed beside the arrowhead on its left, so a bend at one note
cannot run into the next note's text. The label is `full`, `1/2`, `1/4`, `1½`
or `2`; the arrow alone carries the direction. `pre-bend`, `release` and
`pre-bend-release` keep their parsed `bendType`, and a release draws the
second return stroke.

### B4 — spans end on note anchors

Hammer-on, pull-off, slide and tap spans use the source and target anchors
directly: `x1/y1` is the source note and `x2/y2` is the target note. A TAB
staff uses its fret text as the anchor; a standard staff uses the notehead.
The old `layout.x + 0.8` start and `target.x - 0.4` end are gone, as is the
0.55-space TAB slide offset that hid the stroke above the string instead of
joining the two frets.

### B5 — overlap guard

`test/guitar-mark-overlap.test.mjs` builds mark boxes (text, glyph bbox, bend
path and label, span stroke and label) and checks every corpus file plus the
guitar technique fixture against noteheads, fret text, stems, ties, slurs,
tempo/words/part text and chord diagrams. The only allowed contact is a bend
or span touching its own endpoint anchor, and each allowance names that
reason in `ALLOWED`. The guard found the bend label overlapping the next
note's text; the label moved to the left of the arrowhead.

### B6 — symbol-kind contract

The engine deliberately uses the following representation contract. Text is
used where the technique is a readable instruction or has no dedicated SMuFL
shape; Bravura glyphs are used where the notation has a stable symbol; bends
and whammy bars remain paths because their height and release shape carry
source-specific data.

| Technique | Layout kind | Value / glyph | Reason |
| --- | --- | --- | --- |
| bend, whammy bar | shape mark | bend / whammy path | Variable pitch travel cannot be represented by one fixed glyph. |
| vibrato | glyph mark | `guitarVibratoStroke` | Bravura provides the conventional wavy stroke. |
| tap | glyph mark | `guitarLeftHandTapping` or `guitarRightHandTapping` | Handed tapping has dedicated SMuFL symbols. |
| hammer-on, pull-off, slide | text/span | `H`, `P`, `sl.` | The label belongs to a span and remains readable at small TAB sizes. |
| palm mute, let ring, harmonic | text | `P.M.`, `let ring`, `harm.` | These are technique instructions rather than fixed notehead symbols. |
| dead note, ghost note | text | `x`, `( )` | The source semantics are carried as readable TAB text in this layout layer. |
| pick up/down, rasgueado | text | `∨`, `∧`, `Rasg.` | Direction and Spanish technique labels are clearest as compact text. |

`test/guitar-mark-placement.test.mjs` and `test/guitar-specific-marks.test.mjs`
lock these kinds: paths for bend/whammy, glyphs for vibrato/tap, and text for
the remaining labels. All glyphs come from the bundled Bravura/SMuFL mapping;
no third-party font glyphs are introduced.

## C. TAB time signatures

The previous code shrank TAB digits to fit the staff height:

```
target = max(1.2, min(2, staffHeight / 2 - 0.1))
rowOffset = target / 2 + 0.05
```

A 4-string staff therefore drew 1.4-space digits with a 0.1-space gap, while a
5/6/7-string staff drew 1.9-space digits. Both are visibly smaller than a
normal time signature. The code now uses:

```
target = 2 * lineSpacing
rowOffset = 1 * lineSpacing + TAB_TIME_ROW_GAP / 2
TAB_TIME_ROW_GAP = 0.15
```

The pair is centred on the staff for 4, 5, 6 and 7 strings, 1- and 2-digit
numerators and 12/8. `test/tab-time-signature.test.mjs` checks each digit's
Bravura box, the row gap and the pair centre. `test/tab-staff-geometry.test.mjs`
was restated to the same rule instead of asserting that the digits stay
inside the staff.

## D. Documentation honesty

- `test/corpus/README.md` said 31 expected entries; the corpus has 32.
- `DOC.md` and `Notation-Geometry-Guitar-Coverage.md` still said
  814/791 tests and described TAB digits as fitting inside the staff. Both
  now state 836 tests and the two-space rule.
- `Guitar-TAB-Layout.md` described the removed 1.4/1.9-space TAB
  sizing; it now describes the 2-space rule and the 0.15-space gap.
- Corpus sources stay as recorded: OpenScore Lieder under CC0 1.0 and
  alphaTab test data under MPL-2.0, used as reader fixtures only. No GPL,
  AGPL or LGPL source is present.

## Verification

- `npm run typecheck` and `npm run build` are clean.
- clean verification reports **964/964** tests passed, 0 failures.
- `npm run corpus:update` wrote 32 expectations; `npm run corpus:geometry`
  wrote 32 geometry baselines.
- `npm run diagnostics:update` wrote 149 codes, including
  `GUITAR_MARK_LANE_OVERFLOW`.
- `npm run api:surface` wrote 338 public exports, including the new
  `guitar-marks` helpers.
- `build:browser` was not run: it writes
  `Website/Web/Web/notation-engine-public.js`, which is outside this pass's
  `Website/Notation/` scope and needs the owner's approval.
