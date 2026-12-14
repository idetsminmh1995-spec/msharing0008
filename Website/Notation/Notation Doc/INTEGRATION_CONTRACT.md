# Integration contract

## Writer Engine

Writer owns its UI, editor state, toolbar, selection, and undo history. It calls
the Notation Engine public API; it does not import internal modules.

- Score data crossing the boundary is a `ScoreDocument`.
- Writer opens files with `readMusicFile(bytes, options)` or
  `readScore(input, options)`.
- Writer saves/export a score with `exportMusicXml(score, options)` or
  `exportMidi(score, options)`; `exportScore(score, format, options)` is the
  dispatcher. The engine validates first and returns diagnostics instead of a
  malformed file.
- Writer renders with `renderScore(score, options)`.
- Writer maps a selected SVG `data-source-id` through `RenderResult.sourceMap`.
- Writer toolbar icons use `createGlyphLibrary(bytes).glyphSvg(name, options)`.
- Writer must not draw its own note, rest, clef, accidental, flag, or
  articulation SVG.

## Sound Engine

The Sound Engine is `Website/Sound`.

- Notation produces `PlaybackTimeline` from `buildPlaybackTimeline()`.
- Timeline events carry stable source IDs, written/sounding pitch, tick
  positions (`startTick`/`durationTicks`/`endTick`), dynamics marks,
  part/staff/voice, and percussion identity. The host converts ticks to
  seconds with `ticksPerQuarter` and `tempoEvents`; the timeline itself does
  not carry seconds.
- Sound owns synthesis, samples, articulation, velocity, humanization, effects,
  and audio scheduling.
- Notation contains no WebAudio or SoundFont code.

## Video Engine

Video may consume either output:

1. `RenderResult.svg` — deterministic, self-contained SVG.
2. `LayoutResult` — JSON pages, systems, measures, staves, and event geometry.

Both come from the Notation Engine. Video owns rasterization, frame timing,
encoding, and video composition. Notation contains no canvas, ffmpeg, or video
code.
