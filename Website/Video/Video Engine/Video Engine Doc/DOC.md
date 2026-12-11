# M Sharing Video Engine — Documentation

## Repository layout

All three halves of the Video Engine live under `Website/Video/Video Engine/`:

- `Video Engine/` — code and tests
- `Video Engine Doc/` — this documentation
- `Video Engine Plan/` — the plan

## Architecture

Video Engine is downstream of Notation Engine and Sound Engine. It owns frame
composition, frame timing, the recording loop and the exported WebM. It does
not parse MusicXML, lay out notation or synthesize audio.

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

The canonical Notation Engine `Score` is the only score input for the drum hit
list and Sound Engine playback.

## Modules

### `notation-video-adapter.js`

- `createNotationVideoSource({ render, layout })` accepts a Notation Engine
  `RenderResult` or `LayoutResult`, keeps `sourceIds`, page width/height and
  diagnostics. Layout JSON alone is a composition source and reports
  `LAYOUT_RASTER_NEEDS_SVG`.
- `rasterizeSvg(svg, options)` is a bounded pure rasterizer for the engine's
  line/rect/path subset. It is a fallback for headless use, not the production
  Web renderer. Text marks report `TEXT_NOT_RASTERIZED`.
- `createNotationVideoTimeline({ pages, events }, { secondsPerPage, durationSeconds })`
  uses score event times (`sourceId`/`eventId`) to place page changes when
  they exist, and falls back to equal page slices otherwise. An empty page
  list returns `durationSeconds: 0` and `MISSING_RENDER_SOURCE`.
- `frameAtTime(timeline, seconds)` returns the frame that owns a time.

### `drum-visuals.js`

`DRUM_PADS` maps General MIDI notes 35–81 to Kick, Snare, Hi-Hat, Tom, Crash,
Ride and Perc. `drumHitsFromEvents()` keeps drum `note-on` events.
`activeDrumPads(hits, time, 0.28)` returns a 0–1 intensity per pad and keeps
the strongest overlapping hit.

### `video-composition.js`

`composeVideoFrame(context, options)` draws:

- background and ink colors,
- title one and title two at the host-selected size and color,
- an uploaded logo to the left of the titles,
- a title strip with the logo, title and subtitle,
- TIME, BPM and COUNTS cards with red borders,
- the notation image centred below the title strip.

Web preview and export call this same function at the export's own canvas
size, so the notation is not scaled differently between them.

### `video-session.js`

`createExportSnapshot(options)` freezes the score pages, images, title,
colors, meter/BPM, count mode, timeline, cursor events, duration and audio
policy at the moment export starts. `composeSnapshotFrame(context, snapshot,
seconds)` draws from that frozen object, so changing a form during an export
cannot change the later frames. The snapshot also carries the shared start
clock supplied by `recordCanvasVideo` and the audio mode (`required` or
`optional`).

### `video-encoder.js`

`recordCanvasVideo({ canvas, durationSeconds, drawAt, audioTrack, audioMode,
signal, ... })` captures the canvas stream, adds the audio track, drives
`requestAnimationFrame`, calls `onStart` with the shared start clock
(`startedAt`, `audioContextTime`, `mimeType`) and returns a `Blob`.
`supportedVideoMimeType()` tries VP9, then VP8, then plain WebM. A required
audio track that is missing rejects with `AUDIO_TRACK_REQUIRED`; recorder
errors, draw errors, constructor errors and `AbortSignal` cancellation reject
the promise and stop engine-owned tracks and frame handles.

## Production flow

1. `notation-preview.js` reads MusicXML with Notation Engine and returns the
   canonical score plus page SVGs.
2. `drum-studio.js` builds playback events from the canonical score.
3. The event list supplies the drum hits and the score duration.
4. `createNotationVideoTimeline()` fits the pages into that duration.
5. `composeVideoFrame()` draws each frame.
6. `recordCanvasVideo()` records picture and Sound Engine audio together.

## Verification

```sh
cd "Website/Video/Video Engine/Video Engine" && npm test
node --test Website/Web/test-drum-visuals.test.mjs
node Website/Web/test-create-video-browser.mjs
node Website/Web/test-device-audio-check-browser.mjs
```

Current results: Video Engine **21/21**, Web drum map **3/3**, Create Video
browser check pass, device harness pass. The Create Video check records two
pages with VP9 and Opus, a 54-second score-length clip, the red metadata
borders and an uploaded blue logo read back from the exported frame.

## Limits and preview contract

- Export duration follows the canonical score; a score longer than 60 s is capped and the UI states the cap.
- The preview is a canvas at the export size, drawn by the same
  `composeVideoFrame()` call as the recording. Preview and export therefore
  share notation size, placement, logo, count and title-strip geometry.
- `rasterizeSvg()` is a pure fallback; production uses the browser SVG decoder.
- Real-device audio route, latency, battery and memory still require a
  physical device run of `Website/Web/Web/device-audio-check.html`.
- Count Voice 1/2 and its volume controls are not wired to R2 yet. The Plan
  says a feature must not be shown before its mapping is confirmed, so the
  non-functional Count Voice controls were removed; the COUNT display remains.

## 2026-12-06 — Video Preview notation is large enough to read

The Drum Studio preview was fitting a 24-measure score as one long system, so
the staff occupied only about 25 px of a 1080 px frame. The video preview now
wraps Horizontal notation at six measures per system and trims the page to the
last system's bottom plus 6 units. The four resulting systems fill the notation
band, and the page image no longer carries hundreds of empty vertical units.

Measured on `drum-44-30.musicxml` at 1920×1080: notation ink rose from
**11,780** sampled pixels to **34,997**, and the preview shows four readable
systems (measures 1, 7, 13 and 19 start each row). Page view keeps its
four-measure systems and page breaks.

The notation engine still owns layout and rendering; `notation-preview.js`
only chooses the video layout options and crops the rendered page.
`drum-studio.js` passes `trimPage: true`. Cache keys:
`notation-preview.js?v=8b60a5eb7c5c`, `drum-studio.js?v=fa62ad329afc`.

## 2026-12-06 — Drum beams follow the voices and the tempo is visible

Drum notes in the preview now beam per voice: a hi-hat voice gets its own
four-note beams and a kick voice keeps its own downward stems instead of being
folded into the hi-hat beam. Eighth-note groups span two beats; sixteenth-note
groups span one beat.

The initial tempo mark is no longer drawn above the page. The first system
reserves six extra top units when its first measure carries a tempo, placing
`♩ = 100` at the page's top margin (y = 4) with the first staff at y = 10.

The browser preview on `drum-44-30.musicxml` still reports `previewInk: 34487`
at 1920×1080. Cache key: `notation-engine-public.js?v=83dd2ff26e4a`.


## 2026-12-06 — Export snapshot, score-timed pages and encoder hardening

This pass started the Video Engine work from `Video Engine Plan/plan.md`.

- **Immutable export snapshot.** `video-session.js` captures pages, images,
  title/colors, meter/BPM, count mode, timeline, cursor events, duration and
  audio policy when export begins. The Drum Studio export draws every frame
  from that snapshot, so editing a form during recording cannot change the
  clip.
- **Score-driven page timing.** `createNotationVideoTimeline()` accepts the
  Sound Engine event list and places a page change at the first event of that
  page. A page with no event keeps the equal-page fallback. `frameAtTime()`
  is the single time-to-frame lookup.
- **Shared start clock.** `recordCanvasVideo()` calls `onStart` with
  `startedAt`, `audioContextTime` and `mimeType`; the host passes the
  `AudioContext` and starts Sound playback in that callback. A required audio
  track that cannot be prepared now stops the export instead of silently
  producing a silent clip.
- **Encoder failure and cancellation.** VP9 → VP8 → WebM MIME fallback,
  constructor/recorder/draw errors, `AbortSignal`, frame cancellation and
  engine-track cleanup are covered. The Studio Cancel button aborts an
  in-flight export without creating a download.
- **Count Voice.** The Plan leaves the R2 voice mapping unconfirmed, so the
  unwired Count Voice controls were removed rather than shown as a working
  feature. The COUNT card is unchanged.
- **Tests and setup.** Engine tests are **21/21**; Web drum map **3/3**; the
  Create Video browser test passes with a 54-second VP9/Opus WebM at
  1920×1080. Clean setup:
  `cd Website/Notation/Notation Engine && npm ci && npm run build`,
  `cd Website/Sound/Sound Engine && npm ci && npm run build`, then
  `cd Website/Video/Video Engine/Video Engine && npm test`.
  Cache keys: `drum-studio.js?v=893eff58e583`,
  `notation-video-adapter.js?v=a02d8b6bc914`,
  `video-encoder.js?v=23427023a4ed`,
  `video-session.js?v=f8f08456fe16`.
- **Still open:** physical Android/Chrome and iPhone/Safari export, audio
  route/latency/battery/memory, and measured <100 ms A/V drift on real
  devices.
