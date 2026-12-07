# M Sharing Video Engine — Documentation

## Cross-engine architecture contract — approved 2026-12-06

Video Engine is a downstream consumer of Notation Engine. For Drum Video, the selected MusicXML must be interpreted by Notation Engine. Notation Engine output provides the notation shown in the reserved Video Area and the score/timing meaning that Sound Engine uses to produce audio.

```text
MusicXML → Notation Engine → notation in Video Area
                         └→ score/timing → Sound Engine → audio
```

Video Engine owns composition, frame timing, preview/export, encoding, and download. Web owns the user-facing Create Video controls and orchestration. Writer Engine owns authoring UI in Notation Lab. No downstream component should implement a parallel MusicXML parser, score model, notation renderer, or conflicting timing policy.

The current Web Drum Studio metadata parser and visual preview scaffold are transitional. They do not yet implement the final Notation Engine-driven notation overlay, Sound Engine-driven audio, or generated video export. Those remain the next integration work.

## 2026-12-07 — Phase 8 Notation video adapter and pure rasterizer

**Status:** Implemented as the Video Engine's first downstream adapter.

`notation-video-adapter.js` consumes a Notation Engine `RenderResult` (`svg` + `sourceMap`) or a `LayoutResult` JSON. It preserves the source IDs, page dimensions, and layout data for composition. `createNotationVideoSource()` reports `MISSING_RENDER_SOURCE` for empty input, `INVALID_LAYOUT_JSON` for malformed layout, and `LAYOUT_RASTER_NEEDS_SVG` when only layout JSON is available.

`rasterizeSvg()` is a bounded pure rasterizer for the engine's SVG subset: staff lines, barlines, stems, rects, and Bravura paths, with nested translate/scale transforms. It uses no DOM, network, audio, or another notation engine. Text marks remain in the SVG and are reported as `TEXT_NOT_RASTERIZED` rather than silently disappearing.

Verification: 5 Video adapter tests pass; `node --check` and `git diff --check` pass. The adapter is not yet wired into the Web Create Video preview/export scaffold.
