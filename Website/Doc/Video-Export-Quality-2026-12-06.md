# Video export quality and format controls — 2026-12-06

## Question

Can the Video Engine actually produce a finished video today?

Yes. The Drum Studio export produced a **62-second, 1920×1080, VP9 WebM with
Opus audio** in headless Chromium. The file was **20.8 MB** and the exported
frame carried the red metadata border, the uploaded blue logo and the R2 drum
kit. This pass upgraded the export from a fixed 30 fps / 6 Mbps path to a
selectable quality and format path.

## What changed

- `video-encoder.js` now exposes `VIDEO_QUALITY_PRESETS`:
  - `best` — 1080p60, 12 Mbps video, 192 kbps audio
  - `high` — 1080p30, 8 Mbps video, 160 kbps audio
  - `light` — 1080p30, 4 Mbps video, 128 kbps audio
- `supportedVideoMimeType()` accepts a preference. `auto` keeps WebM VP9
  first (the Plan's V1 contract), then VP8/WebM, then MP4. `mp4` prefers
  `video/mp4;codecs=avc1` and falls back to WebM when the browser cannot
  record MP4. `webm` stays WebM-only.
- `recordCanvasVideo()` now passes frame rate, video bitrate and audio bitrate
  to `captureStream()` / `MediaRecorder`, reports `onProgress`, and stamps
  `videoFrameRate` / `videoBitsPerSecond` on the returned Blob.
- Drum Studio added **Export Format** and **Export Quality** selects, a
  determinate export progress bar, a status line with format/quality/file
  size, and a download extension derived from the recorded MIME type.
- The download name is now `.mp4` when MP4 was recorded and `.webm` otherwise.

## Measured results

- Video Engine unit tests: **31/31**.
- `test-create-video-browser.mjs`: pass.
  - `status`: `Video ready with audio (VP9 WebM · 1080p60 · 12 Mbps · 19.9 MB).`
  - blob: `video/webm;codecs=vp9`, Opus present, VP9 present, 62 s,
    20,893,663 bytes.
  - progress bar: 100%; download name ends in `.webm`;
    `videoFrameRate` is `60`.
  - MP4 smoke export through the same `recordCanvasVideo()` path:
    `video/mp4;codecs=avc1`, audio present, 1 s, 18,233 bytes.
- Frame check on the exported file: 1920×1080; red pixels 14,943; blue logo
  pixels 4,392; R2 drum-kit ink 58,578 pixels.

## Decision

The Plan's V1 remains WebM/MediaRecorder. MP4 is an optional compatibility
choice, not the default; the default `auto` still selects WebM VP9 first so
the tested Plan path is unchanged. A browser without MP4 recording falls back
to WebM instead of failing.

## Cache keys

- `video-encoder.js` hash is re-derived in `drum-studio.js`.
- `drum-studio.js` hash is re-derived in `create-video.html`.
- `styles.css` key moved to `2026-12-06a`.
