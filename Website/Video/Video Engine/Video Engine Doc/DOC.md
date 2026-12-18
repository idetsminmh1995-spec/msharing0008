# M Sharing Video Engine — Documentation

## Repository layout

All three halves of the Video Engine live under `Website/Video/Video Engine/`:

- `Video Engine/` — code and tests
- `Video Engine Doc/` — this documentation
- `Video Engine Plan/` — the plan

## Architecture

Video Engine is downstream of Notation Engine and Sound Engine. It owns frame
composition, frame timing, the recording loop and the exported MP4. It does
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

### `drum-kit.js`

`loadDrumKit({ brand, model, ratio, apiBase })` reads the Worker manifest at
`/api/drums/{brand}/{model}/{ratio}` first, then the R2 `manifest.json`, and
finally the checked-in catalog for the known `msdrums/ms1/16x9` kit. It loads
the body and every highlight as `crossOrigin="anonymous"` images. The catalog
holds the body and the three highlight photos the bucket actually serves:
`Drum Bg.png`, `35.png`, `36.png` and `44.png`. `activeDrumHighlights()` selects the photo for a hit
inside a 0.28 s window; `drumKitPlacement()` anchors the 16:9 artwork to the
bottom of any export ratio without stretching it.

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
5. `composeVideoFrame()` draws the R2 drum body, active highlight photos,
   the title strip, notation and cursor.
6. `recordCanvasVideo()` records picture and Sound Engine audio together.

## Verification

```sh
cd "Website/Video/Video Engine/Video Engine" && npm test
node --test Website/Web/test-drum-visuals.test.mjs
node Website/Web/test-create-video-browser.mjs
node Website/Web/test-device-audio-check-browser.mjs
```

Current results: Video Engine **37/37**, Web drum map **3/3**, Create Video
browser check pass, device harness pass. The Create Video check records two
pages with MP4 H.264 and AAC, a 69-second clip at 1080p60 (62 s score + 1 s
tail + 6 s Thank You), the red metadata borders and an uploaded blue logo read
back from the exported frame.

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


## 2026-12-11 — R2 drum photos are drawn in preview and export

The video now draws the R2 drum-kit photos instead of only the notation and
title strip.

- `drum-kit.js` loads the Worker manifest first, then the R2 manifest, then the
  checked-in `msdrums/ms1/16x9` catalog. The body is `Drum Bg.png`; the bucket
  currently serves `35.png`, `36.png` and `44.png` as highlights. Missing
  highlights are reported, not silently treated as a complete kit.
- `video-composition.js` draws the body at the bottom of the frame, keeps its
  16:9 aspect ratio in every export ratio, draws active highlights above it
  and reserves the notation band above the body's first ink row (y = 525 of
  1080 in the source photo).
- The export snapshot carries the loaded kit and the playback hits, so the
  same body and highlight state is used by the live preview and every recorded
  frame.
- The Drum Brand and Drum Model selects now expose only the R2-backed
  `msdrums` / `ms1` kit; the previous Yamaha/Pearl/Tama/Roland entries had no
  photos and could only produce an empty drum area.
- Browser measurement on `drum-44-30.musicxml` at 1920×1080: bottom-frame ink
  **230,981** pixels, so the drum body is present; the export remains a
  54-second VP9/Opus WebM. Video Engine **28/28**, Web drum map **3/3**.
- Cache keys: `drum-studio.js?v=d11aeec629e6`,
  `drum-kit.js?v=3cc29c0a53a1`,
  `video-composition.js?v=9fb42e07e74e`,
  `video-session.js?v=9cebac350c52`.

## 2026-12-11 — MIDI notation fills the band and the video drops score titles

A MIDI file has no written notation; `midiToScore()` generates one. Drum
Studio now renders that Horizontal preview on a 160-unit page and passes
`includeHeader: false`, so the trimmed one-system page fills the notation band
and the generated score title/composer are not drawn inside the video. The
`MIDI_NOTATION_PREVIEW` warning is filtered from the Drum Studio diagnostics
panel and status because it describes the expected MIDI conversion, not a
video failure. Real errors and other warnings still appear.

Verified with `simple.mid`: page `160 × 24`, one system, warning panel hidden;
`test-create-video-browser.mjs` still passes the 54-second VP9/Opus export.
Cache key: `drum-studio.js?v=d3252234fabd`.

## 2026-12-12 — Count-in is part of the export snapshot

`createExportSnapshot()` now accepts `countInSeconds`. `composeSnapshotFrame()`
holds the score at its first frame during the count-in, then offsets the cursor,
page and drum-hit clock by that amount. `countLabelAtTime()` runs the count
during the count-in and restarts at `1` when the score begins.

`SoundEngine.play()` accepts `startDelaySeconds` and offsets every scheduled
event, including active controllers, so the host can start the score after the
Count Voice bar without a `setTimeout` race. The Video Engine suite is **29/29**;
the Sound Engine suite is **68/68**. Cache keys:
`video-session.js?v=fc13a85b8beb`, `sound-engine.js?v=253a8a8458ce`.


## 2026-12-06 — The ending is the R2 Thank You clip

Drum Studio now appends the R2 Thank You clip after the score. The bucket
layout is one clip per ratio and colour:

```text
thankvideo/drum/16x9/16x9 Black.mp4
thankvideo/drum/16x9/16x9 White.mp4
thankvideo/drum/1x1/1x1 Black.mp4
thankvideo/drum/9x16/9x16 Black.mp4
```

`thank-you.js` owns the path rule, the metadata load and the frame draw. The
selected clip is the exact ratio and colour; the other colour is the fallback
when an upload is missing. A clip with no readable duration is rejected rather
than appended as an empty tail.

The export timeline is now:

```text
count-in + score + 1 s tail + Thank You clip duration
```

`video-session.js` stores `musicDurationSeconds`, `tailSeconds` and the loaded
clip in the export snapshot. `composeSnapshotFrame()` holds the last music
frame during the tail and switches to the clip at the exact tail boundary.
The clip's audio is routed through the same `MediaStreamDestination` as the
Sound Engine, so the recorded MP4 keeps both the score and the ending.

Measured on `drum-44-30.musicxml` at 1920×1080 in
`test-create-video-browser.mjs`: the 16:9 black export reports
`videoDuration = 69 s` (the 62 s score plus the 1 s tail and the 6 s clip),
the download carries `thankYouUrl` and `thankYouDuration = 6`, and the file
is an MP4 H.264. Video Engine **37/37**.


### End-to-end export verification

`test-create-video-browser.mjs` decodes the exported MP4 with WebAudio and
clicks the real Download button. On `drum-44-30.musicxml` at 1920×1080:

- file type **video/mp4;codecs=avc1**, 12,102,488 bytes
- decoded audio **68.92 s**
- score RMS **0.0236**, tail RMS **0.00023**, Thank You RMS **0.0838**
- final frame differs from the music-end frame by **135,416 pixels**
- Download click points at a `blob:` URL named `msharing-drum-16x9.mp4`
- R2 highlights `35.png`, `36.png` and `44.png` decode at 1920×1080 and
  change **18,017**, **18,017** and **2,813** pixels when their hit is active

This covers the actual file, not only the encoder metadata.

## 2026-12-06 — Selectable export quality and format

The export path is no longer fixed at 30 fps / 6 Mbps. `video-encoder.js`
exports `VIDEO_QUALITY_PRESETS`:

| Preset | Frame rate | Video bitrate | Audio bitrate |
| --- | --- | --- | --- |
| `best` | 60 fps | 12 Mbps | 192 kbps |
| `high` | 30 fps | 8 Mbps | 160 kbps |
| `light` | 30 fps | 4 Mbps | 128 kbps |

`supportedVideoMimeType(Recorder, preference)` keeps the Plan's WebM V1 path
first for `auto`: VP9, VP8, plain WebM, then MP4. Drum Studio asks for `mp4`,
which tries `video/mp4;codecs=avc1`, then `video/mp4`, and refuses to start
when neither is supported rather than silently producing WebM. `webm` stays
WebM-only.

`recordCanvasVideo()` accepts `quality`, `mimePreference`, `frameRate`,
`bitsPerSecond`, `audioBitsPerSecond` and `onProgress`; it passes the chosen
frame rate to `canvas.captureStream()` and both bitrates to `MediaRecorder`,
and stamps `videoFrameRate` / `videoBitsPerSecond` on the returned Blob.
Drum Studio keeps a determinate progress bar and uses the `best` preset with
`auto` MIME preference without showing format or quality controls. The
download extension comes from the recorded MIME type, so an MP4 recording is
saved as `.mp4` and a WebM recording as `.webm`.

Measured in headless Chromium on `drum-44-30.musicxml` with the default
`best` preset:

- 62-second 1920×1080 VP9 WebM with Opus audio, 20,893,663 bytes.
- Status: `Video ready with audio (VP9 WebM · 1080p60 · 12 Mbps · 19.9 MB).`
- Progress reaches 100%; `videoFrameRate` is 60; the download name ends in
  `.webm`.
- A 1-second MP4 smoke export through the same encoder produced
  `video/mp4;codecs=avc1` with audio (18,233 bytes).
- Video Engine **31/31**; `test-create-video-browser.mjs` pass.

## 2026-12-06 — `notationFit: "width"` in the composition contract

`composeVideoFrame()` accepts `notationFit`. The default `"fit"` keeps the
existing behaviour: scale the notation image so both its width and height fit
the band. `"width"` scales by width only and, when the image is taller than the
band, draws a source crop centred on the cursor's system. `createExportSnapshot()`
stores the value as `notationFit` and `composeSnapshotFrame()` forwards it, so
Preview and export place the page identically.

This is used by Drum Studio's Page notation view: the page stays at the same
staff size as Horizontal instead of being shrunk to fit a full A4 page.

Video Engine **32/32**; `test-create-video-browser.mjs` pass.
