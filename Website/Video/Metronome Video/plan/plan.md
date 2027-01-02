# M Sharing Metronome Video - Plan

Status: Stage 4 score-driven duration work implemented. Design frames added 2026-12-30.

## 1. Purpose
A practice-metronome video: a big BPM numeral, a beat light, the time signature and an
accent on beat 1. It is rendered by the Video Engine like Drum Video.

## 2. Frame elements (every design)
- BPM numeral and time signature from the selected score, four beat indicators, beat 1 distinct ("ACCENT ON 1").
- Logo slot at the bottom (see Section 3).

## 3. Design frames (done)
Location: `Website/Video/Metronome Video/design/` (30 files, see its README).

| # | Design | 16:9 (960×540) | 1:1 (540×540) | 9:16 (304×540) |
| --- | --- | --- | --- | --- |
| 01 | pulse-ring | `D01-pulse-ring-16x9.dc.html` | `D01-pulse-ring-1x1.dc.html` | `D01-pulse-ring-9x16.dc.html` |
| 02 | beat-bars | `D02-beat-bars-16x9.dc.html` | `D02-beat-bars-1x1.dc.html` | `D02-beat-bars-9x16.dc.html` |
| 03 | pendulum | `D03-pendulum-16x9.dc.html` | `D03-pendulum-1x1.dc.html` | `D03-pendulum-9x16.dc.html` |
| 04 | neon-grid | `D04-neon-grid-16x9.dc.html` | `D04-neon-grid-1x1.dc.html` | `D04-neon-grid-9x16.dc.html` |
| 05 | minimal-dots | `D05-minimal-dots-16x9.dc.html` | `D05-minimal-dots-1x1.dc.html` | `D05-minimal-dots-9x16.dc.html` |
| 06 | sweep-arc | `D06-sweep-arc-16x9.dc.html` | `D06-sweep-arc-1x1.dc.html` | `D06-sweep-arc-9x16.dc.html` |
| 07 | stage-lights | `D07-stage-lights-16x9.dc.html` | `D07-stage-lights-1x1.dc.html` | `D07-stage-lights-9x16.dc.html` |
| 08 | staff-sheet | `D08-staff-sheet-16x9.dc.html` | `D08-staff-sheet-1x1.dc.html` | `D08-staff-sheet-9x16.dc.html` |
| 09 | lcd-panel | `D09-lcd-panel-16x9.dc.html` | `D09-lcd-panel-1x1.dc.html` | `D09-lcd-panel-9x16.dc.html` |
| 10 | color-blocks | `D10-color-blocks-16x9.dc.html` | `D10-color-blocks-1x1.dc.html` | `D10-color-blocks-9x16.dc.html` |

Logo slot: dashed placeholder, about 3.2:1, 40 / 36 / 32 px high (16:9 / 1:1 / 9:16), centred in the
info area. The Studio Logo input (Section 4) supplies the real image.
Open owner decisions: logo format (SVG or PNG), safe margins, light/dark logo variants.

## 4. Metronome Studio (Stage 3 route, preview and recording implemented)
A web page with the same layout as Drum Studio: a settings panel on the left, Preview Video on the
right (Play, seek bar, Full screen, Generate Video, Download video, Cancel).

Planned controls (to be confirmed with the owner before any build):
- Logo (file), Title 1, Title 2 (each with size slider)
- Design (1-10), Video Ratio (16:9 / 1:1 / 9:16), Video Color
- Count (for example 1 2 3 4), Accent on beat 1 (on/off); BPM and time signature are read from the score.
- Click sound model and volume

Rules carried over from Drum Video: one Video Engine renders and exports; no second parser;
a failure returns a named diagnostic, never a silent or empty video.

Stage 1 uses the `#metronome` route in `create-video.html` and a separate `metronome-studio.js`
controller. It reuses the Drum Studio control pattern for Logo, Score file, Design 1–10, Count
Voice, Count and Video Ratio. BPM and time signature are not separate Metronome controls: they are
read from the score file so the preview follows the selected score.

State model: `{ design, ratio, bpm, beatCount, countVoice, countMode, logoImage, scoreDuration, thankYouDuration }`. Ratio maps to
the design canvas sizes 960×540, 540×540 and 304×540. The pure `metronome-animation.js` module
owns the deterministic timeline (`beatDuration = 60 / bpm`), beat index, bar index, phase and
beat-1 accent flag. `composeMetronomeFrame()` owns the ten design hooks and the 3.2:1 logo slot.
The browser preview calls this module through the same Canvas surface and snapshot API that the
shared Video Engine receives during export.

## 5. Animation (Stage 2 snapshot handoff implemented)
BPM 120 = 0.5 s per beat, 2 s per 4/4 bar. Beat 1 is visually distinct. Each design has its own motion
(rings, bars, swing, needle, playhead, or beat lights stepping 1-4).

Stage 1 includes deterministic timeline tests and preview hooks for all ten designs. Stage 2 now
stores an optional immutable `snapshot.metronome` state and routes `composeSnapshotFrame()` to the
same `composeMetronomeFrame()` implementation used by the preview. It returns the resolved beat,
bar, phase, design and beat-1 accent state to the caller. No second recorder or parser was added.
Stage 3 now connects `recordCanvasVideo()` with the Metronome snapshot frame callback. Generate
Video records the selected design/ratio and Download video receives the generated MP4 when the
browser supports it, otherwise the encoder's WebM fallback. Export progress and cancellation
follow the existing Drum Studio pattern. Sound Engine click/count audio remains a separate,
explicit next stage; this export currently records the animation video track only.

Stage 4 starts with live-route reliability: clicking Metronome opens the Metronome Studio, the
first frame is scheduled after route/layout initialization, and preview render failures are shown
in the Studio status instead of leaving a transparent canvas. Canvas dimensions are only changed
when the selected ratio changes so animation ticks do not clear the frame unexpectedly.

Stage 4 duration flow now reads BPM and time signature from the selected score. The final video
duration is exactly `Count Voice duration + Score duration + Thank You Video duration`; no fixed
eight-second preview and no hidden tail padding are used. The Thank You clip duration is read from
the selected ratio/color clip before export.

Next Stage 4 feature work:
- Add a compact preview diagnostics state for route, selected design, ratio, BPM, beat and accent.
- Add editable logo-slot behavior and validate logo readability for black and white video colors.
- Add deterministic controls for beat accent and count-in behavior before Sound Engine audio work.
- Keep `recordCanvasVideo()` on the shared snapshot/composition path and add export smoke coverage for
  all three ratios and representative designs.

## 6. Output (Stage 3 recording implemented; audio follow-up pending)
Each selected design and ratio will produce one MP4 output through the Video
Engine: 10 designs × 3 ratios = up to 30 outputs. Whether the Video Engine
renders from these HTML design frames or uses another composition path is an
open decision. The current Stage 3 records the shared snapshot/export frame handoff. Generate
Video and Download video are enabled; Sound Engine audio and final MP4 production decisions remain
open.

## 7. Open decisions
- Logo asset and variants.
- Which designs go to production.
- Score metadata fallback behavior when BPM or time signature is missing.
- Click track: Sound Engine sound model.
- Render path: HTML frames to MP4 through Video Engine, or another route.
