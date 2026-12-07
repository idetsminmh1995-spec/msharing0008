# M Sharing Notation Engine — Plan

**Product:** M Sharing Notation Engine
**Owner:** M Sharing
**Plan date:** 2026-12-07
**Status:** Phases 0-9 baseline complete; 2026-12-07 hardening pass closed the
reader, contract, and engraving gaps found by visual Editor verification. The
remaining bounded gaps are listed in section 6.

## 1. Decisions

- The Notation Engine is a standalone, pure library. It owns its score model,
  readers, SMuFL/Bravura glyph layer, engraving, layout, SVG/layout output, and
  playback timeline.
- The Writer Engine owns Writer UI, editor state, toolbar, selection, and undo.
  It uses the Notation Engine public API. It does not own or import Notation
  Engine internals.
- The Notation Engine does not contain DOM, audio, video, editor, toolbar, or
  network code.
- The Sound Engine remains `Website/Sound`. Notation supplies a
  `PlaybackTimeline`; Sound decides synthesis, articulation, velocity,
  humanization, and audio scheduling.
- The Video Engine consumes either the rendered SVG or the layout JSON. Both
  must be the Notation Engine's own output. Video code stays outside Notation.
- Bravura 1.482 and SMuFL are the only glyph source. No hand-drawn note, rest,
  clef, accidental, flag, or articulation artwork is used. Writer toolbar icons
  use the Notation Engine glyph API too.
- The pinned `third_party/bravura/` asset and its license/notice files are kept.
  Old engine code, tests, standalone generated copies, stale docs, and
  hand-drawn toolbar glyph code are removed. The legacy Web renderer stays
  temporarily until Writer integration in Phase 7.

## 2. Boundary

```text
Writer Engine
  editor UI / state / selection / undo
        │ ScoreDocument + public API
        ▼
Notation Engine
  model / readers / SMuFL+Bravura / engraving / layout / SVG / timeline
        │                         │
        ▼                         ▼
Sound Engine                 Video Engine
  PlaybackTimeline             SVG or layout JSON
```

The dependency direction is always host -> Notation. Notation imports no host.

## 3. Public API (target)

```ts
readScore(input, options): ReadResult
validateScore(score): Diagnostic[]
layoutScore(score, options): LayoutResult
renderScore(score, options): RenderResult
buildPlaybackTimeline(score, options): PlaybackTimeline
createGlyphLibrary(bytes): GlyphLibrary
library.glyph(name): Glyph
library.glyphSvg(name, options): string
```

`RenderResult` contains `svg`, `layout`, `sourceMap`, `diagnostics`, and
`version`. `LayoutResult` is JSON serializable and contains pages, systems,
measures, staves, events, symbols, beams, spans, marks, lyrics, and
diagnostics with stable `sourceId` values. `glyphSvg(font, name, options)`
remains the low-level form used inside the engine; hosts use the library form.

## 4. Phases

### Phase 0 — Reset

Delete the old engine code, tests, generated copies, stale Plan/Doc, and
hand-drawn Writer toolbar glyph code. Keep the pinned Bravura asset. Write the
new Plan, Architecture, Integration Contract, and baseline Doc.

**Gate:** the repository contains no old Notation Engine implementation; the
new folders and contracts are present.

### Phase 1 — Score core

Exact fractions, pitch, written duration, score model, builders, validation,
serialization, and public version.

**Gate:** typecheck/build/test pass; invalid scores produce stable diagnostics;
fraction arithmetic is exact.

### Phase 2 — SMuFL and Bravura

Pinned glyph table, Bravura metrics/anchors/bounding boxes, `glyph()` and
`glyphSvg()`, missing-glyph diagnostics, and no hand-drawn notation artwork.

**Gate:** every supported glyph comes from Bravura; a missing glyph is reported;
no remote font reference is needed at runtime.

### Phase 3 — Engraving and layout

Noteheads, stems, flags, beams, rests, clefs, key/time signatures, accidentals,
ties, slurs, articulations, dynamics, lyrics, spacing, systems, pages, and
layout JSON.

**Gate:** deterministic geometry/layout on single staff, grand staff, multiple
voices, and multi-part fixtures; page/system bounds are reported.

**2026-12-07 hardening:** systems now justify to the page width; grand staves
draw one system brace; tempo and text directions become symbols; left/right
repeat and final barlines render; voice 2+ is offset; custom staff line counts
are carried; `notehead` and `stem` overrides win over automatic engraving;
chord tone ties and chord slurs produce spans; part names and measure numbers
are labelled. Tests cover each point.

### Phase 4 — SVG renderer

Deterministic SVG with `data-source-id`, semantic labels, reading order, text
fallback, and no DOM dependency.

**Gate:** same score/options/version gives byte-identical SVG; source IDs map
back to score events.

**2026-12-07 hardening:** `RenderResult` now returns `layout`, `diagnostics`,
and `version` as well as `svg` and `sourceMap`. Grand-staff braces and styled
barlines are rendered without changing event source IDs.

### Phase 5 — Readers

**5a and 5b complete:** MusicXML/MXL, MuseScore `.mscx/.mscz`, ABC, MEI, and
MIDI event reading, each with a declared subset, fixtures, losses, and
safe-intake limits. MIDI returns an event timeline; `midiToScore()` converts
that timeline into a bounded, generated `ScoreDocument` preview when a host
asks for notation. `readScore(input, options)` is the text-or-bytes entry
point and dispatches through the same reader.

**2026-12-07 hardening:** MusicXML event IDs now include the staff number and
voices are grouped per staff, so a grand-staff note is assigned to its own
staff instead of being copied to both. Timewise MusicXML is converted to the
same partwise part model before parsing.

**Gate:** equivalent content in different formats gives the same canonical
score for shared fields; malformed input is bounded and never crashes.

### Phase 6 — Playback timeline and Sound contract

`buildPlaybackTimeline()` and the `PlaybackTimeline` contract consumed by
`Website/Sound`.

**Gate:** exact timing, ties, repeats/navigation, tempo changes, percussion
identity, and deterministic ordering are tested.

### Phase 7 — Writer integration

Writer toolbar uses `glyphSvg()`; score display uses `renderScore()`;
`sourceMap` drives selection. Remove all custom SVG note/accidental icons.

**7a and 7b complete:** Writer notation toolbar controls use generated Bravura
glyph paths; the Web host renders with `renderScore()` and consumes its
`sourceMap`. The legacy editing-command bundle remains, but its renderer is no
longer called by the Editor display.

**2026-12-07 hardening:** the Editor now opens files through
`MSharingNotationEngine.readMusicFile()` and converts the canonical score to
the Writer editing document with `toWriterDocument()`. MusicXML, MXL, MuseScore
`.mscx/.mscz`, ABC, and MEI are accepted. MIDI is accepted as a timeline and
converted with `midiToScore()` into a generated notation preview; the Editor
labels it as generated rather than original notation. Toolbar glyph SVGs now use
staff-space units, so the Bravura outlines are visible at icon size.

### Phase 8 — Video integration

Video consumes `RenderResult.svg` or `LayoutResult` JSON. No video code enters
Notation.

**8 complete:** `Website/Video/Video Engine/notation-video-adapter.js`
consumes `RenderResult` SVG/source map or `LayoutResult` JSON and rasterizes
the engine's line/rect/path output without DOM or network dependencies. Text
marks are reported as `TEXT_NOT_RASTERIZED`. The Web Create Video preview now
calls `readMusicFile()`, `layoutScore()`, and `renderPageSvg()` directly and
scales the Engine SVG inside the video stage; `Generate Video` records a
bounded 1920×1080 WebM preview from that Engine output.

### Phase 9 — Release hardening

Unit, integration, property, golden, fuzz, resource-limit, accessibility, and
performance tests; format support matrix; dependency provenance; release check.

**9 complete:** `RELEASE.md` documents `npm run verify` and
`npm run release:check`; `test/performance.test.mjs` asserts the published
budgets; golden, property, fuzz, resource, accessibility, provenance, and
format-matrix checks are in the suite.

## 5. 2026-12-07 hardening decision log

- **Glyph SVG units were four times too large.** `glyphSvg()` multiplied SMuFL
  staff-space bounding boxes by units-per-em instead of units-per-staff-space.
  The path was drawn outside the viewBox and the Editor toolbar looked blank.
  The fix uses `unitsPerEm / 4`; the toolbar asset is regenerated from the
  corrected API.
- **Unpitched drums lost their display pitch.** `textAt()` returns `""` for a
  missing child, so `??` never reached `<display-step>`/`<display-octave>`.
  Every `<unpitched>` note became `INVALID_PITCH` and was dropped. The parser
  now uses a non-empty fallback; the drum fixture keeps its G5/F4/C5 positions
  and its explicit `<notehead>x</notehead>` reaches `noteheadXBlack`.
- **Beam groups had to be explicit in the file.** Notes without a `<beam>`
  drew one flag each, so drum and MIDI previews looked ungrouped. The layout
  now falls back to beat-based beam groups for eighth and shorter notes
  (6/8 groups three eighths, 4/4 groups one quarter), suppresses individual
  flags, and draws secondary beams for sixteenth and shorter groups. An
  explicit `<beam>` still wins; rests and longer notes break a group. A
  percussion staff now groups by half measure in simple meters and shares one
  stem across simultaneous voices, so a kick joins the hi-hat beam.
- **Drum parts could inherit a treble clef.** A part named like a drum kit,
  carrying MIDI channel 10 or `<midi-unpitched>`, or containing an
  `<unpitched>` note now starts on the percussion clef; an explicit G/F/C
  clef in such a part is replaced. Drum notation therefore never shows a
  treble clef by default.
- **MIDI had no notation path.** The Notation Lab accepted `.mid/.midi`, but
  the Editor rejected them with an "event timeline, not a notation document"
  message, so the user saw no notes. `midiToScore()` now maps note timing and
  pitch to a bounded score: one part per track/channel, one measure grid from
  the first time signature, chords at shared onsets, and GM drum positions and
  x noteheads for channel 10. The preview is explicitly labeled as generated.
- **Timewise MusicXML was outside the reader.** `<score-timewise>` measures
  group `<part>` elements by measure; they are now folded into the same
  partwise part model before `parsePart()`.
- **Percussion clefs had an implicit line 0.** Missing `<line>` became `0`, so
  `clefBottomDiatonic()` shifted the reference two steps. Hi-hat G5 landed in
  the second space and kick F4 below the staff. `textAt()` now returns
  `undefined` for empty text, and a clef line of `0` takes the per-sign
  default; G5/F4/C5 sit above the staff, in the bottom space, and in the third
  space. Voices also share one onset x again -- the old 0.9-space voice offset
  split simultaneous drum hits apart.
- **Page height follows below-staff ink.** A page now grows when a stem, flag,
  ledger line, lyric, mark or span reaches past its nominal bottom, so
  low drum voices cannot draw into the next page.
- **Reader IDs must include the staff.** A grand-staff score produced duplicate
  `sourceId`s and validation errors. Event IDs are now
  `part-staff-measure-voice-event`, and voices are grouped by staff before
  measure assembly.
- **One canonical import path.** The Editor previously called the legacy
  `parseMusicXml`; it now calls the new `readMusicFile` and converts with
  `toWriterDocument`. The legacy engine remains only for edit commands.
- **Layout reads the model, not a parallel copy.** Staff line count, barlines,
  directions, notehead/stem overrides, chord tone ties, and chord slurs are read
  from the canonical model. A future layout change should extend these reads,
  not add another table.
- **The Plan's API target was corrected to the shipped surface.** The host-facing
  glyph form is `createGlyphLibrary(bytes).glyphSvg(name, options)`; the
  low-level `glyphSvg(font, name, options)` is an engine-internal/test form.

## 6. Known remaining gaps (bounded, not claimed complete)

- Chord accidental columns: one accidental is placed per event, not one column
  per chord tone.
- Tuplets are parsed into `writtenDuration.tuplet` but no bracket/number is
  drawn.
- Grace and cue notes are diagnosed/skipped or not represented.
- Ornaments and dynamics without a glyph fall back to text; they are not yet
  Bravura glyph runs.
- Ties/slurs that cross a system or page are not split at the break.
- Part-group brackets and percussion/TAB staff notation remain outside the
  current renderer. Score title/composer and metronome tempo marks are now
  drawn; single-part part names are suppressed and measure numbers appear at
  system starts after measure 1.
- MusicXML `<transpose>` is diagnosed but not applied to sounding pitch.
- MIDI notation is a generated preview: it does not recover original
  spelling, voices, beaming, rests, ties or score structure. Automatic beams
  are beat groups, not the source file's original grouping.
- Automatic beams use one beat group for pitched staves and a half-measure
  group for percussion in simple meters; cross-beat and tuplet-aware beaming
  is not modeled.

## 7. Working rules

- One canonical score model.
- Deterministic output.
- No silent loss: every unsupported or approximated path has a diagnostic.
- Claims match fixtures and measurements.
- Tests run without UI, DOM, network, audio, or another engine.
- No MuseScore source code, tests, templates, or score fixtures are copied.
- Docs are updated only after the work they describe is verified.
