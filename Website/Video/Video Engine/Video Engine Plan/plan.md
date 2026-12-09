# M Sharing Video Engine — Plan

## Repository layout

All three halves of the Video Engine live under `Website/Video/Video Engine/`:

- `Video Engine/` — code and tests
- `Video Engine Doc/` — this documentation
- `Video Engine Plan/` — the plan

Status: active. Audited 2026-12-06 against the code in
`Website/Video/Video Engine/Video Engine/` and the Web Create Video host.

## 1. Architecture contract

Video Engine is downstream of Notation Engine and Sound Engine. It owns frame
composition, frame timing, the recording loop and the exported blob. It does
not own MusicXML interpretation, score semantics, notation layout or a second
notation renderer.

```text
MusicXML
   │
   ▼
Notation Engine ── canonical Score + page SVG ──► Video Engine
   │                                                   │
   └── canonical Score + timing ──► Sound Engine ──────┤
                                                       ▼
                                      composeVideoFrame → recordCanvasVideo
                                                       ▼
                                                preview / WebM
```

The canonical Notation Engine `Score` is the only score input for both the
drum hit list and Sound Engine playback. The Web legacy parser is not a
playback source.

## 2. Module map

| File | Owns | Must not own |
| --- | --- | --- |
| `notation-video-adapter.js` | Render/layout source adapter, bounded pure SVG rasterizer, page timeline | MusicXML parsing, notation layout |
| `drum-visuals.js` | General MIDI drum map, hit extraction, 280 ms pad fade | Audio, score timing |
| `video-composition.js` | Title strip, logo, TIME/BPM/COUNTS cards and notation image on a canvas | Notation rendering, recording |
| `video-encoder.js` | Canvas capture, audio track attachment, frame loop, WebM blob | Composition, audio synthesis |
| `test/notation-video-adapter.test.mjs` | Adapter, composition, encoder and publication-copy contracts | — |

The browser copies in `Website/Web/Web/` are published artifacts. A Video test
compares each copy byte-for-byte with its Video Engine source. Cache keys are
content hashes in the Web HTML and imports.

## 3. Production flow

1. `notation-preview.js` reads MusicXML with the Notation Engine and returns
   the canonical `score` plus one SVG per page.
2. `drum-studio.js` calls `buildPlaybackEvents(canonicalScore)` once. That
   result supplies the drum hit list and the score duration.
3. `createNotationVideoTimeline({ pages, durationSeconds: scoreDuration })`
   distributes the pages across the exported clip.
4. `composeVideoFrame()` draws the title strip, metadata cards and notation
   image for the current time. The preview and the export share this call.
5. `recordCanvasVideo()` records the canvas and the Sound Engine audio track,
   then returns the WebM blob.
6. Sound Engine starts from the same canonical score and the same tempo.

## 4. Audit findings and required corrections

### V1 — canonical score playback (fixed 2026-12-06)

Before V1, `drum-studio.js` passed `result.document` (the Web legacy parser
shape) to `buildPlaybackEvents()` and `SoundEngine.play()`. That violated the
contract even though the notation itself came from Notation Engine.

Implemented: `notation-preview.js` returns the canonical `score`; `drum-studio.js` uses it for `buildPlaybackEvents()` and `SoundEngine.play()`. The legacy parse is removed from the preview and metadata path.

### V2 — export duration follows the score (fixed 2026-12-06)

Before V2, the export duration was `pages.length * 2` seconds, capped at 30 s.
The audio could be longer, so the recorded video cut the performance.

Implemented: `resolveVideoDuration()` returns the score duration, a 2.5 s floor, a 60 s cap and a `capped` flag. The timeline and encoder use that one duration; the UI states a cap when it applies.

### V3 — stale documentation (fixed 2026-12-06)

The Doc used to say the adapter was not wired, the export was 2.5 s, and the
composition/audio were follow-ups. It now records the current module map and
measured results.

### V4 — optional rasterizer boundary (labelled)

`rasterizeSvg()` is a pure fallback for headless composition. The production
Web path uses the browser's SVG image decoder. The Plan and Doc must not claim
the rasterizer is the production renderer.

### V5 — real-device measurements (external, harness ready)

The device harness exists at `Website/Web/Web/device-audio-check.html`. A
physical phone/tablet run is still required for audio route, latency, battery
and memory. Headless mobile emulation validates the harness, not the device.

### V7 — preview and export must be the same picture (fixed 2026-12-06)

The DOM preview used CSS sizes while the export used `composeVideoFrame()`,
so the notation was a different size in the video. The preview stage is now a
1920×1080 (or 1080×1920 / 1080×1080) canvas drawn by the same
`composeVideoFrame()` call as the export. Play advances the same page timeline,
drum hits and count label on that canvas, so what is seen is what is recorded.
Title size and color controls feed the same composition call.

### V8 — keep the earlier title-strip design, without the red-circled parts (fixed 2026-12-06)

The video preview must keep the earlier title-strip design: red logo square,
title and subtitle, and the TIME / BPM / COUNTS boxes. The browser scrollbar
and the seven-pad drum row inside the preview are not part of the video and
are not drawn. The preview canvas is CSS-scaled into its stage, so it cannot
push the page or the stage wider than the layout.

### V6 — Count Voice controls (open)

`create-video.html` has Count Voice 1/2, On/Off and a volume slider, but the
engine does not play the R2 count recordings. The COUNT box itself is now
drawn from `currentCountLabel()`. Decide whether Count Voice 1/2 map to
distinct R2 folders or to one recording, then wire the chosen recordings into
preview and export. If no product mapping exists, remove the unused controls
rather than leaving them inert.

## 5. Acceptance criteria

- The selected MusicXML reaches the video through Notation Engine only.
- Drum hits and Sound Engine events come from the same canonical score.
- Video duration and audio duration start and end together, or the cap is
  visible in the UI.
- The preview and the exported frame use the same `composeVideoFrame()`.
- `node --test` in the Video Engine passes, the Web browser checks pass, and
  the published copies match their sources.
- No stale claim remains in this Plan or the Video Doc.

## 6. Not in scope

- A Video Engine MusicXML parser or notation model.
- A custom video codec. The encoder is a browser `MediaRecorder` wrapper.
- Writer Engine authoring behavior.
- Sound Engine user-facing playback controls.
