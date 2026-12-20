# Notation geometry, guitar and mark coverage
The date was removed from this record's name and heading: `2026-12-06` was copied from the Plan's cleanup label, not the work date.


Work record for the pass that closed the slur regression, added whole-corpus
geometry guards, and verified the guitar-technique, chord-diagram, mark and
time-signature coverage the Plan asks for. Every item below was measured; the
test named in the table is the proof.

## A. Slur regression and corpus slur guard

`beach-o-mistress-mine.musicxml` rendered page 18 at **703078.316217922** units
against the nominal 112. The cause was a split-system slur: its target was on a
later system, the horizontal span was reversed, and an intervening note drove
the quadratic height to **703022**. The fix is in `src/layout/layout.ts`:

- each split half computes its height from the notes inside that system;
- endpoint-adjacent notes are left to the endpoint edge;
- the height is clamped to `MAX_SLUR_HEIGHT = 12` staff spaces and reports
  `SLUR_HEIGHT_CLAMPED` with the source path.

`test/slur-split-system.test.mjs` fails on the previous main with page 18
height `703078.316217922` and passes after the fix.
`test/corpus-slur-height.test.mjs` covers the seven corpus files that exceeded
30 staff spaces before the change (bantock-under, bantock-old,
wolf-verschwiegene, beach-fairy, beethoven-bitten, wolf-das-staendchen,
wolf-der-schreckenberger).

## B. Whole-corpus geometry guard

`test/corpus-geometry.test.mjs` renders every renderable file in `test/corpus/`
and `test/fixtures/` (MIDI is skipped because the Plan has no MIDI-to-notation
renderer) and checks:

- every page is within `[0.5, 3] ×` the nominal page size;
- every coordinate is finite;
- every element box is inside its page (4-space tolerance);
- every element with a system is inside that system (16-space margin);
- the document `viewBox` equals the summed page boxes;
- slurs ≤ 12, ties ≤ 6 and hairpin spreads ≤ 2 staff spaces.

The guard fails on the previous main at `bantock-under-the-moon.mscx` page 4
(height 3012 against 112). It also caught a second defect: a direction span
(pedal) that crossed a page break kept its source-page y on the next page.
Split spans without a note endpoint now shift by the difference between the
current and source system y, so the pedal half on page 4 sits at 39.9 instead
of 149.9.

## C. Coverage verified in this pass

| Item | Result | Test |
| --- | --- | --- |
| Time-signature digits | 1- and 2-digit numerators are 2 staff spaces tall with a 0.15-space row gap on 5-line, percussion and 4/5/6/7-string TAB staves. | `time-signature-digit-geometry.test.mjs`, `tab-time-signature.test.mjs` |
| Guitar techniques | Palm mute, let ring, tap, wide vibrato, natural/artificial/pinch harmonic, slide in/out/legato/shift/release, hammer-on, pull-off, bend, whammy, dead note, trill, tremolo picking, staccato and accent are read, laid out and drawn; an unknown label reports `UNSUPPORTED_GUITAR_TECHNIQUE`. | `guitar-technique-rendering.test.mjs` |
| Chord diagrams | A diagram keeps its band above a standard staff and above a combined standard+TAB staff, clear of standard noteheads and TAB text. | `chord-diagram-combined.test.mjs` (with the existing `chord-text-collision` and `guitar-combined-display` tests) |
| Ornament, fermata, breath, pedal, ottava, arpeggio, tremolo, repeat, segno, coda | Each names a glyph with Bravura ink, a placement where the model states one, and ink clear of the staff. | `mark-placement-coverage.test.mjs` |

The guitar pass found one real reader gap: MusicXML
`<other-technical>in</other-technical>`, `out`, `legato` and `release` were
reported as unsupported although `FORMAT_SUPPORT.md` says those slide labels
are preserved. `src/read/musicxml.ts` now maps them to a slide and keeps the
label. The guitar test fails on the previous main at `'in'`.

## D. Plan/API consistency audit

- **D1 (API/docs)**: `DOC.md` and `API.md` already state that export and
  history are host-owned; `exportScore()` is a data dispatcher, and there is no
  `ScoreHistory` or editor undo stack in the engine. No code/doc mismatch was
  found, so nothing was removed.
- **D2 (`UNWIRED_STYLE_PATHS`)**: this engine snapshot has no
  `src/config/style.ts`, no `ENGRAVING_STYLE` table and no
  `UNWIRED_STYLE_PATHS` list. The item describes a different engine revision
  and is not applicable here; no dead style table was present to delete.

## Verification

`npm run typecheck`, `npm run build` and `npm test` are green with **836/836** tests. `build:browser` was not run because it writes `Website/Web/Web/notation-engine-public.js`, which is outside this pass. The corpus
expectations were regenerated with `npm run corpus:update`; the diagnostic
catalogue was regenerated with `npm run diagnostics:update`.

Commits in this pass:

- `e728423` — keep a split-system slur finite
- `72dc71f` — guard corpus slur heights
- `4476f01` — guard every corpus page geometry
- `39cf5f5` — guard time-signature digit geometry
- `d791fdd` — guard mark geometry
- `2d5aff6` — read every named guitar technique
- `49395e5` — guard chord diagrams on standard and combined staves
- `357391e` — keep an unset ornament placement unset

No change was made to `Website/Plan/README.md` or the Notation Plan; the Plan
remains Claude's file.
