# Sound Engine playback contract

**Producer:** `buildPlaybackTimeline(score, options?)` in the Notation Engine.
**Consumer:** `Website/Sound`.
**Timeline version:** `0.1.0`.
**Default grid:** 960 ticks per quarter note.

The Notation Engine owns the score, exact timing, ties, repeats, repeat endings, navigation,
tempo changes, and percussion identity. The Sound Engine owns synthesis,
instrument choice, articulation, velocity shaping, humanization, and audio
scheduling. The Sound Engine must not re-read the score to recover timing.

## Timeline

```ts
interface PlaybackTimeline {
  version: "0.1.0";
  ticksPerQuarter: number;
  durationTicks: number;
  tempoEvents: TempoEvent[];
  timeSignatureEvents: TimeSignatureEvent[];
  keySignatureEvents: KeySignatureEvent[];
  measures: PlaybackMeasure[];
  performanceEvents: PlaybackPerformanceEvent[];
  tracks: PlaybackTrack[];
  notes: PlaybackNote[];
  diagnostics: Diagnostic[];
}
```

`performanceEvents` carries tempo, time, key and navigation changes that the
Sound Engine must apply while scheduling. `PlaybackNote` carries:

- stable `sourceId` and an occurrence-unique `id`
- part, staff, voice, measure index/number, occurrence
- written `pitch` and `soundingPitch`
- exact `startTick`, `durationTicks`, `endTick`
- `velocity`, `channel`, `percussion`, `midiNote`
- optional `tieGroup` for a merged tie

`TempoEvent.microsecondsPerQuarter` is the Sound Engine's scheduling value.
`beatsPerMinute` and `beatUnit` are retained for display and verification.

## Timing rules

- A tick is `whole-note fraction × 4 × ticksPerQuarter`.
- A fraction that cannot land on the grid is rounded and reported as
  `NON_INTEGER_TICK`; it is never silently changed.
- Ties merge into one sounding note. A tie stop without a start reports
  `UNMATCHED_TIE_STOP`; a start without a stop reports `UNMATCHED_TIE_START`.
- Repeats expand measures before notes are emitted. Every occurrence has its
  own `PlaybackNote.id`, while `sourceId` remains the score event id.
- `fine`, `da-capo`, `dal-segno`, and `to-coda` are bounded; both the visible
  direction-type marks and the sound-only `<sound dacapo="yes">` form feed the
  same timeline controls. An unknown target or a self-loop reports a
  diagnostic and stops rather than hanging.
- Percussion is marked on the note and track and uses channel 9. Its
  `midiNote` is one GM drum key, never the written display pitch:
  an explicit sounding pitch that differs from the written pitch wins, then
  the written lane table (`drumKeyForPitch()`), and otherwise the note is
  omitted with `UNSUPPORTED_PERCUSSION_MAPPING`.
- Swing is a timing option, not a score edit: `swing.ratio` moves off-beat
  subdivisions and shortens them to the remaining pair. The default is
  straight. The Sound Engine forwards its own `swing` option to this timeline
  and does not re-time the notes.

## Determinism

Notes are sorted by start tick, part id, staff number, voice number, and
source id. The same score and options produce byte-identical JSON.
