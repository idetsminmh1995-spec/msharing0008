# Engraving audit and upgrade plan

What the engine has today, what it is missing, and the order the missing
pieces get filled in. Every claim here is checked against the source tree
and against a real test run, not against the plan's aspirations.

Baseline at the time of writing: `main` = the merge of the engraving branch
(#51), `npm run build` clean, `node --test` **1770 pass / 62 fail**. The 62
are the subject of Phase 0: the branch and `main` grew different features
while the branch was open, and the merge kept both sides' tests while only
one side's implementation of each.

---

## 1. What is already there

| Layer | Module | State |
| --- | --- | --- |
| Parse | `src/parser/musicxml/` (read, write, model) | Complete for the fixture matrix; round-trip writer exists |
| Model | `src/model/` | Notes, chords, voices, measures, parts, spans, directions |
| Layout | `src/layout/`, `src/geometry/system.ts`, `page-*.ts` | Systems, page stacking, skyline, spacing law, measure justification |
| Render | `src/render/*` (38 modules) | One module per engraving object, all returning SVG strings |
| Style | `src/notation-defaults/engraving-style.ts` + `src/config/` | One resolved table (MuseScore's `style.cpp` vocabulary), `config` overrides, diagnostics on bad input |
| Playback | `src/playback/`, `dist/sound-engine.js` | Timing from the same tick model the layout uses |
| Tests | `test/unit` (≈290 suites), `test/visual` (snapshots), `test/fixtures` | Unit, snapshot, and MusicXML parity fixtures |

Two structural decisions worth keeping:

- **One style table.** Every engraving number is a leaf of
  `ENGRAVING_STYLE`, resolved once per render, overridable from `config`,
  and validated (`engraving-style-single-source`, `style-coverage`).
  New numbers go in the table; they do not appear as literals in a render
  module.
- **One shape per object.** A slur and a tie are one `ArcShape`
  (`geometry/arc.ts`); a beam is one `BeamShape` (`geometry/beam-shape.ts`)
  that the renderer only strokes. Geometry decides, render draws.

## 2. What the merge exposed

The 62 failures are not random. They fall into five kinds, and each kind
tells you what is missing:

### 2.1 A module API that exists on one side only (12 tests)

- `renderBracket(shape, options)` — `main` draws a group bracket as a spine
  plus two hooks (`computeBracketShape` already exists in
  `geometry/system.ts`). The branch only has `bracketLines()`, which draws
  the spine. Tests: `part-group.test.js` (8).
- The stroke-key list the style test walks (`style.test.js:84`,
  `TypeError: Cannot convert undefined or null to object`).
- `LineInkOptions` — `render/wavy-line.ts` still declares its own
  `{ color, thickness }` pair instead of using the shared line ink
  (`line-ink-options.test.js`).

### 2.2 A style leaf that is in the table but read by nothing (≈30 tests)

The unioned table is a superset of both sides. These leaves have no reader
on the merged tree:

| Leaf | Should move | Tests |
| --- | --- | --- |
| `staff.braceDistance`, `bracketDistance`, `bracketHook`, `bracketNestGap` | `render/bracket.ts`, part-group pass | part-group, style-coverage |
| `staff.maxSystemDistance`, `minSystemDistance` | page stacking | page-vertical-spacing |
| `stroke.staff`, `beam`, `stem`, `leger`, `hBar`, `bracket`, `slurMiddle`, `tieMiddle`, `thinBarline`, `thickBarline`, `barlineSeparation` | the call sites that draw those lines | style.test (11) |
| `stem.length` | `geometry/stem.ts` | style.test (2) |
| `slur.shoulderBase`, `slur.*Width` | `geometry/arc.ts` | style.test (1) |
| `articulation.distanceFromHead`, `mag` | `render/mark.ts` | style.test (1) |
| `spans.slurGap`, `spans.arpeggioGap` | `layout/` leading room | style.test (2) |
| `marks.textMarkGap` | `layout/` staff push-down | style.test (1) |
| `note.dotMag`, `dotDistance`, `dot*` | `render/augmentation-dot.ts` | style.test, augmentation-dot-size |
| `note.graceNoteMag`, `cueNoteMag`, `smallNoteMag` | grace/cue note pass | grace-note-size (6) |
| `rest.multiVoiceOffset` | `render/rest.ts` | style.test (1) |
| `ornament.wavyAmplitude`, `wavyWavelength`, `wavyLineWidth` | `render/wavy-line.ts` | wavy-line (1) |
| `barline.tickLength`, `doubleWidth`, `endDistance` | `render/barline.ts` | barline-styles (6) |

### 2.3 A feature with a renderer but no placement pass (7 tests)

- **Wavy lines** (trill / vibrato extensions): `geometry/wavy-line.ts` and
  `render/wavy-line.ts` exist, but `render-from-musicxml.ts` never walks the
  span list to place them. Tests: `wavy-line.test.js` (5), `style.test.js`
  `ornament.wavyAmplitude`.
- **Grace and cue notes**: the glyph size pass does not apply
  `note.graceNoteMag` / `note.cueNoteMag`, and the spacing law does not
  reserve a smaller width for them. Tests: `grace-note-size.test.js` (6).

### 2.4 A geometry parameter that is declared but not used (2 tests)

- **Wide beams**: `beam.useWideBeams` and `beam.wideDistance` are in the
  table and exported from `geometry/beam-shape.ts`, but the beam shape does
  not widen a short beam to `wideDistance` and grow the hooks with it.
  Tests: `wide-beams.test.js` (2).

### 2.5 Visual snapshots that moved (5 tests)

`accidental-variants`, `render-from-musicxml-v2-elements`,
`render-from-musicxml-page-mode`, `render-from-musicxml-piano-grand-staff`,
plus one `rendering.test.js` case. These are not to be re-recorded until the
cause of each pixel change is named in the commit that re-records it.

## 3. Where this leaves us against MuseScore

Working and matching MuseScore's *rules* (not just its look):

- One arc for slurs and ties, drawn from the same shoulder law.
- Brace on a grand staff with its own left band, so the brace never sits on
  the staff lines.
- Marks (tempo, words, rehearsal, chord symbols) anchored on their event's x.
- Skyline collision avoidance and a spacing law driven by the style table.
- One resolved style surface with diagnostics.

Missing, in MuseScore's own priority order:

1. Group brackets and braces as *first-class objects* (spine, hooks, nesting
   gap, group barline), which is what part-group tests describe.
2. Grace/cue note scaling and the smaller advance that follows from it.
3. Trill/vibrato wavy-line placement.
4. Wide-beam widening and hook growth.
5. Every style leaf read by the module that owns it (the table is currently
   wider than the renderer).

## 4. Plan

Each phase is a commit that leaves the suite no worse, with new tests for
the behaviour it adds. Order is by "how many failures it removes per unit of
risk", then by engraving impact.

### Phase 0 — Restore green (must come first)

0.1 Module APIs: `renderBracket`, the stroke-key list, `LineInkOptions` in
    `render/wavy-line.ts`. → 12 tests.
0.2 Bracket/brace as objects: group spine + hooks + nesting, group barline,
    page-mode brackets, `staff.bracket*` and `staff.braceDistance` read.
    → part-group (8), style-coverage, brace-band.
0.3 Wavy-line placement pass in `render-from-musicxml.ts`, including the
    "stop with no start" diagnostics. → wavy-line (5).
0.4 Grace/cue note size: glyph scale about the notehead, smaller advance.
    → grace-note-size (6), line-ink-options (1).
0.5 Barline styles: double/tick/dashed/dotted/none/short. → (6).
0.6 Wide beams. → (2).
0.7 Page system distances. → page-vertical-spacing (2), page-layout-wiring.
0.8 Style wiring sweep: stroke.\*, stem.length, slur.shoulderBase,
    articulation.\*, spans.\*, marks.textMarkGap, note.dot\*, rest.\*.
    → style.test (14).
0.9 Snapshots: name the cause of each diff, then re-record. → (5).

### Phase 1 — Horizontal metrics

Measure width from content (not fixed spacing), justification, accidental
columns, chord spacing, multi-voice collision. Tests: `accidental-column-*`,
`spacing-*`.

### Phase 2 — Vertical metrics

Dynamic system height from skyline, multi-staff instrument spacing,
cross-staff positioning, staff margins from `staff.*`.

### Phase 3 — MusicXML coverage

Walk `PLAN.md` Part L for features still parsed-but-not-drawn, in the order
they change a printed page: articulations, ornaments, dynamics placement,
repeats/endings, tablature.

### Phase 4 — Font metrics

Verify Bravura advances and bounding boxes for every glyph the renderer
places by number, and make a glyph without metrics a diagnostic rather than
a silent guess.

### Phase 5 — MuseScore comparison

For each fixture in `test/fixtures`, compare against a MuseScore render at
the same spatium: staff line positions, note x, beam slope, slur extents.
Record the deltas in the fixture matrix, not in prose.

## 5. Verification

`npm run verify` (typecheck + lint + format + docs + fixtures + tests) is the
gate for every phase. Snapshots move only with a stated cause.
