# M Sharing Video Engine — Plan

## Architecture contract — downstream of Notation Engine — approved 2026-12-06

Video Engine owns video composition, frame timing, preview composition, encoding/export, and download output. It does not own MusicXML interpretation, semantic score meaning, notation layout, or a second notation renderer.

The required Drum Video direction is:

```text
Drum Studio MusicXML file
          ▼
Notation Engine — parse, normalize, time, layout, and render notation
       ┌──────────────────────┴──────────────────────┐
       ▼                                             ▼
Notation view in reserved Video Area              Sound Engine
       ▼                                             ▼
Video composition and export                    audio from same timing
```

### Responsibilities

- **Notation Engine:** Read MusicXML, provide the public score and timing contract, and produce notation/layout/rendering data.
- **Sound Engine:** Consume the Notation Engine-derived score/timing contract and produce audio; it has no standalone playback UI.
- **Video Engine:** Compose the Notation Engine notation output, drum visuals, titles, logos, and audio into preview/export frames. It owns neither a second MusicXML parser nor a conflicting timing policy.
- **Web:** Own Create Video routes, forms, selectors, reserved Video Area layout, and workflow orchestration while calling the documented engine APIs.

### Drum Video acceptance direction

The final Drum Video workflow must read the selected MusicXML through Notation Engine. The notation shown in the reserved Video Area must be derived from Notation Engine output. The generated drum audio must follow the same score meaning and timing rather than a Web-local approximation. The current Web MusicXML metadata reader and empty preview scaffold are transitional and do not satisfy this contract by themselves.

### Not in scope for this plan

- A standalone Video Engine notation model or MusicXML parser.
- Sound Engine user-facing Play/Pause/Stop controls.
- Moving Writer Engine editor behavior into Video Engine.
- Claiming final video rendering/export until an actual composition and encoding path is implemented and verified.


## Phase 8 status — Notation video adapter (2026-12-07)

**Implemented.** The Video Engine now has a downstream `notation-video-adapter.js` that accepts the Notation Engine `RenderResult` SVG/source map or `LayoutResult` JSON and a bounded pure SVG rasterizer for the engine's line/rect/path output. It has no DOM or network dependency and does not own a second notation model. Text marks are preserved in SVG and reported as `TEXT_NOT_RASTERIZED` when rasterized.

The Web Create Video preview/export is still the transitional scaffold; wiring this adapter into that workflow is the next Video integration slice.
