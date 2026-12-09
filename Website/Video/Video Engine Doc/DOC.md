# M Sharing Video Engine — Documentation

## Cross-engine architecture contract — approved 2026-12-06

Video Engine is a downstream consumer of Notation Engine. For Drum Video, the selected MusicXML must be interpreted by Notation Engine. Notation Engine output provides the notation shown in the reserved Video Area and the score/timing meaning that Sound Engine uses to produce audio.

```text
MusicXML → Notation Engine → notation in Video Area
                         └→ score/timing → Sound Engine → audio
```

Video Engine owns composition, frame timing, preview/export, encoding, and download. Web owns the user-facing Create Video controls and orchestration. Writer Engine owns authoring UI in Notation Lab. No downstream component should implement a parallel MusicXML parser, score model, notation renderer, or conflicting timing policy.

The Web Create Video preview now renders MusicXML through the canonical Notation Engine (`readMusicFile` → `layoutScore` → `renderPageSvg`) and displays the resulting Engine SVG inside the reserved Video Area. The legacy Web parser remains only for the document shape used by the existing Sound Engine playback path. Generated export is currently a bounded 1920×1080 WebM preview recorded from a canvas; the full Video Engine composition, animation timeline, and Sound Engine audio track remain follow-up work.

## 2026-12-07 — Phase 8 Notation video adapter and pure rasterizer

**Status:** Implemented as the Video Engine's first downstream adapter.

`notation-video-adapter.js` consumes a Notation Engine `RenderResult` (`svg` + `sourceMap`) or a `LayoutResult` JSON. It preserves the source IDs, page dimensions, and layout data for composition. `createNotationVideoSource()` reports `MISSING_RENDER_SOURCE` for empty input, `INVALID_LAYOUT_JSON` for malformed layout, and `LAYOUT_RASTER_NEEDS_SVG` when only layout JSON is available.

`rasterizeSvg()` is a bounded pure rasterizer for the engine's SVG subset: staff lines, barlines, stems, rects, and Bravura paths, with nested translate/scale transforms. It uses no DOM, network, audio, or another notation engine. Text marks remain in the SVG and are reported as `TEXT_NOT_RASTERIZED` rather than silently disappearing.

Verification: 5 Video adapter tests pass; `node --check` and `git diff --check` pass. The adapter remains the pure composition/rasterization contract; the Web preview now obtains its SVG from the canonical Notation Engine directly.


## 2026-12-07 — Web Create Video preview and bounded export connected

`Website/Web/Web/notation-preview.js` now reads MusicXML with
`MSharingNotationEngine.readMusicFile()`, lays it out with `layoutScore()`, and
renders each page with `renderPageSvg()`. Horizontal view uses a wide
one-system page; Page view uses the Engine's normal page layout and returns one
SVG per page. The Engine ink color follows the preview foreground, so notation
is visible on both black and white video backgrounds.

The preview passes `includeHeader: false` to `layoutScore()`, so the sheet's
title and composer do not appear inside the video; the video's own title band
remains separate. Tempo and the drum notation itself stay in the preview.

`Website/Web/Web/drum-studio.js` draws the first Engine page into a
ratio-sized canvas (1920×1080, 1080×1920, or 1080×1080), records a 2.5-second
WebM with `MediaRecorder`, and enables `Download video`. The pure
`notation-video-adapter.js` remains the downstream composition/rasterization
contract; the Web export is a bounded preview until the full Video Engine
timeline is wired.

## 2026-12-06 — Deterministic page timeline

`createNotationVideoTimeline()` turns an ordered page list into a pure timeline. Each page gets `startSeconds`/`endSeconds`, width, height and source IDs; the last frame extends to the requested total duration. `secondsPerPage` defaults to 2.5 s, and `durationSeconds` fits all pages evenly when the host knows the target clip length. An empty source list returns `durationSeconds: 0` plus the `MISSING_RENDER_SOURCE` diagnostic.

This is the timing half of the Video Engine composition contract. It has no DOM, canvas, timer, audio or network dependency. The Web Create Video export now uses these frames to switch notation pages while recording.

Verification: **7/7** Video adapter tests pass.

## 2026-12-06 — Web export uses the page timeline

`Website/Web/Web/drum-studio.js` imports the published `notation-video-adapter.js` and builds one `createNotationVideoSource()` per Notation page. `createNotationVideoTimeline()` gives each page two seconds, with a 2.5-second floor and a 30-second ceiling. The canvas is redrawn every animation frame from the active page, and a small `page / total` label appears when there is more than one page.

The exported WebM therefore advances through the whole score instead of holding page 1. The Video Engine adapter has no duplicate parser or renderer; the Web host only selects a page and draws its engine SVG.

The Web copy is guarded by a Video adapter test that compares it byte-for-byte with `Website/Video/Video Engine/notation-video-adapter.js`. Verification: **8/8** Video adapter tests pass; `node --check` passes for `drum-studio.js`.

## 2026-12-06 — Web export includes the Sound Engine track

The Web host now records the Sound Engine output with the page timeline. A `MediaStreamAudioDestinationNode` is added to the canvas capture stream, and the selected model starts with the recorder. The page timeline still decides which Notation page is visible, so the Video composition and the audio share the same score and start time.

Checked end-to-end with `Website/Web/test-create-video-browser.mjs`: 2 pages, a video/webm;codecs=vp9 blob, `A_OPUS` and `V_VP9` tracks present, and status `Video ready with audio`. Drum visuals and a dedicated Video Engine encoder remain outside this slice.

Verification: Video adapter **8/8**, Web export browser check **pass**, Sound Engine **56/56**, Notation Engine **179/179**.

## 2026-12-06 — Drum hits are part of the Web composition

The Video Engine now owns the frame composition. `video-composition.js` draws the title, metadata, notation image, page label and seven-pad drum row; `drum-visuals.js` maps 35–81 to Kick, Snare, Hi-Hat, Tom, Crash, Ride and Perc and fades a hit over 280 ms. Web passes the score, images and hit list in, and the same hit list drives its DOM preview.

The browser check reads the exported frame back at 0.1 s and finds more than 180 red pixels from the struck pad, alongside the VP9 and Opus tracks. The Web host no longer owns the drawing or recording loop: `video-encoder.js` captures the canvas stream, adds the audio track, drives `requestAnimationFrame`, and returns the WebM blob. Real-device audio measurements remain open.

Verification: Video Engine **11/11**, Web drum map **3/3**, Web export browser check **pass**.
