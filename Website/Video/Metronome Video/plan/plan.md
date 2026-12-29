# M Sharing Metronome Video - Plan

Status: draft. Design frames added 2026-12-30. Nothing below Section 4 is built yet.

## 1. Purpose
A practice-metronome video: a big BPM numeral, a beat light, the time signature and an
accent on beat 1. It is rendered by the Video Engine like Drum Video.

## 2. Frame elements (every design)
- BPM numeral (big), time signature (4/4), four beat indicators, beat 1 distinct ("ACCENT ON 1").
- Logo slot at the bottom (see Section 3).

## 3. Design frames (done)
Location: `Website/Video/Metronome Video/design/` (30 files, see its README).
10 designs (pulse-ring, beat-bars, pendulum, neon-grid, minimal-dots, sweep-arc, stage-lights,
staff-sheet, lcd-panel, color-blocks) x 3 ratios (16:9, 1:1, 9:16).

Logo slot: dashed placeholder, about 3.2:1, 40 / 36 / 32 px high (16:9 / 1:1 / 9:16), centred in the
info area. The Studio Logo input (Section 4) supplies the real image.
Open owner decisions: logo format (SVG or PNG), safe margins, light/dark logo variants.

## 4. Metronome Studio (planned, same pattern as Drum Studio)
A web page with the same layout as Drum Studio: a settings panel on the left, Preview Video on the
right (Play, seek bar, Full screen, Generate Video, Download video, Cancel).

Planned controls (to be confirmed with the owner before any build):
- Logo (file), Title 1, Title 2 (each with size slider)
- Design (1-10), Video Ratio (16:9 / 1:1 / 9:16), Video Color
- BPM, Time signature, Count (for example 1 2 3 4), Accent on beat 1 (on/off)
- Click sound model and volume

Rules carried over from Drum Video: one Video Engine renders and exports; no second parser;
a failure returns a named diagnostic, never a silent or empty video.

## 5. Animation (planned)
BPM 120 = 0.5 s per beat, 2 s per 4/4 bar. Beat 1 is visually distinct. Each design has its own motion
(rings, bars, swing, needle, playhead, or beat lights stepping 1-4).

## 6. Open decisions
- Logo asset and variants.
- Which designs go to production.
- BPM range and time signatures beyond 4/4.
- Click track: Sound Engine sound model.
- Render path: HTML frames to MP4 through Video Engine, or another route.
