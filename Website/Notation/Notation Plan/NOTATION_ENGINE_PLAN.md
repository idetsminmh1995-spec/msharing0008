# M Sharing Notation Engine — Plan

**Product:** M Sharing Notation Engine
**Owner:** M Sharing
**Plan date:** 2026-12-07
**Status:** Phases 0-9 complete.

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
glyph(name): Glyph
glyphSvg(name, options): string
```

`RenderResult` contains `svg`, `layout`, `sourceMap`, `diagnostics`, and
`version`. `LayoutResult` is JSON serializable and contains pages, systems,
measures, staves, and events with stable `sourceId` values.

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

### Phase 4 — SVG renderer

Deterministic SVG with `data-source-id`, semantic labels, reading order, text
fallback, and no DOM dependency.

**Gate:** same score/options/version gives byte-identical SVG; source IDs map
back to score events.

### Phase 5 — Readers

**5a and 5b complete:** MusicXML/MXL, MuseScore `.mscx/.mscz`, ABC, MEI, and
MIDI event reading, each with a declared subset, fixtures, losses, and
safe-intake limits. MIDI returns an event timeline, not a `ScoreDocument`.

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

### Phase 8 — Video integration

Video consumes `RenderResult.svg` or `LayoutResult` JSON. No video code enters
Notation.

**8 complete:** `Website/Video/Video Engine/notation-video-adapter.js`
consumes `RenderResult` SVG/source map or `LayoutResult` JSON and rasterizes
the engine's line/rect/path output without DOM or network dependencies. Text
marks are reported as `TEXT_NOT_RASTERIZED`.

### Phase 9 — Release hardening

Unit, integration, property, golden, fuzz, resource-limit, accessibility, and
performance tests; format support matrix; dependency provenance; release check.

**9 complete:** `RELEASE.md` documents `npm run verify` and
`npm run release:check`; `test/performance.test.mjs` asserts the published
budgets; golden, property, fuzz, resource, accessibility, provenance, and
format-matrix checks are in the suite.

## 5. Working rules

- One canonical score model.
- Deterministic output.
- No silent loss: every unsupported or approximated path has a diagnostic.
- Claims match fixtures and measurements.
- Tests run without UI, DOM, network, audio, or another engine.
- No MuseScore source code, tests, templates, or score fixtures are copied.
- Docs are updated only after the work they describe is verified.
