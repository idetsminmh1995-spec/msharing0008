# Sound Engine contract

The Notation Engine produces a playback timeline. The Sound Engine consumes it.
The Notation Engine makes no audio decisions: it does not choose a synthesizer,
sample, articulation, velocity, humanization, effect, or audio clock. The Sound
Engine owns those decisions and schedules sound from the data below.

## Entry point

```ts
buildPlaybackTimeline(score: ScoreDocument, options?: BuildTimelineOptions): PlaybackTimeline
```

`BuildTimelineOptions`:

```ts
interface BuildTimelineOptions {
  maxMeasureVisits?: number; // default 10000
  maxJumps?: number;         // default 1000
  defaultTempo?: Tempo;      // default 120 quarter-note BPM
}
```

The result is plain data:

```ts
interface PlaybackTimeline {
  timelineVersion: string; // "0.1.0"
  events: readonly TimelineEvent[];
  tempoMap: readonly TempoMapPoint[];
  totalDuration: number;
  diagnostics: readonly Diagnostic[];
}
```

## Event fields

```ts
interface TimelineEvent {
  sourceId: string;          // the note or chord-tone ID shown in the score
  sourceIds: readonly string[]; // every written source merged by a tie
  eventId: string;           // the note or chord event that owns the source
  measureIndex: number;      // written measure index (repeats reuse it)
  measureNumber: string;     // the written measure number
  offset: Fraction;          // exact whole-note offset in the measure
  scorePosition: Fraction;   // exact written position in the whole score
  time: number;              // absolute seconds from the start
  duration: number;          // sounding seconds
  writtenPitch?: Pitch;
  soundingPitch?: Pitch;
  partId: string;
  staffNumber: number;
  voiceNumber: number;
  percussionIdentity?: string; // instrumentId for an unpitched event
  iteration: number;          // performance pass (1 first; later passes increment)
  marks: {
    dynamics: readonly DynamicMark[];
    articulations: readonly string[];
    ornaments: readonly string[];
  };
}
```

- A chord produces one event per tone, all at the same `time` and `offset`.
- A rest produces no event; its time is still part of `totalDuration`.
- An unpitched event has `percussionIdentity` and no written or sounding pitch.
  The Notation Engine guesses no MIDI key.
- `marks` are data. The Sound Engine decides how to sound them.

## Ordering

Events are ordered by `time`; events at the same time keep score order
(part, staff, voice, written event order). Chord tones share their time.
`tempoMap` is ordered by `time`. The same score and options always produce the
same arrays.

## Timing policy

- Score positions and written durations are exact reduced fractions of a whole
  note. `time` and `duration` are seconds rounded to 9 decimal places.
- A tempo is beats per minute for its beat unit. The seconds in one whole note
  are:

  ```text
  beatUnit / (2 - 2^(-dots)) * 60 / beatsPerMinute
  ```

  So a quarter-note beat at 120 BPM gives 2 seconds per whole note, and a
  quarter note lasts 0.5 seconds.
- A note uses the tempo in effect at its start. A tie merges the written
  segments and adds their sounding seconds, so a tie that crosses a tempo change
  keeps the correct total duration.
- A grace note uses `grace.makeTime`, `stealTimePrevious`, or
  `stealTimeFollowing` when present; otherwise it uses 1/16 of a whole note.
  It does not advance the measure.
- A score with no tempo uses 120 quarter-note BPM and reports `DEFAULT_TEMPO`.
- `totalDuration` is the end of the performed music, including trailing rests.

## Navigation

Navigation is read from the first part's first staff. Other parts follow the
same measure sequence by measure index. This is the single documented policy for
Phase 4.

- Repeats play a section `times` times (default 2).
- First/second endings play only on their numbered pass. The supported shape is
  a repeat whose first ending contains the backward repeat and whose later
  ending follows it.
- D.C., D.S., To Coda, and Fine are followed in performance order. Fine is
  ignored before a D.C./D.S. jump and stops playback after one. To Coda is
  ignored before a D.C./D.S. jump.
- `iteration` is the performance pass. A repeated section increments it; a
  D.C./D.S./coda jump starts a new navigation pass.
- The traversal has hard visit and jump limits. Exceeding one returns
  `NAVIGATION_LIMIT_EXCEEDED`.
- Missing targets are reported by validation (`BROKEN_NAVIGATION_TARGET`); the
  traversal also has `MISSING_NAVIGATION_TARGET` for a target it cannot resolve.

## Tie merging

- A tie chain becomes one event. `sourceIds` lists every written source in
  order; `duration` is the sum of the sounding segments.
- An unmatched tie stop is reported as `UNMATCHED_TIE_STOP_TIMELINE`.
- A tie that is still open when the traversal jumps is cleared and reported as
  `TIE_ACROSS_NAVIGATION`; it is not merged across a repeat or navigation jump.

## Diagnostics

Stable timeline codes include:

`DEFAULT_TEMPO`, `INVALID_DEFAULT_TEMPO`, `INVALID_TEMPO`,
`EMPTY_SCORE`, `MEASURE_COUNT_MISMATCH`, `REPEAT_WITHOUT_START`,
`REPEAT_WITHOUT_END`, `INVALID_REPEAT_RANGE`, `NESTED_REPEAT_NOT_SUPPORTED`,
`DUPLICATE_REPEAT_END`, `ENDING_WITHOUT_START`, `ENDING_WITHOUT_STOP`,
`INVALID_ENDING_RANGE`, `ENDING_OVERLAP`, `ENDING_START_DUPLICATE`,
`ENDING_STOP_DUPLICATE`, `DUPLICATE_NAVIGATION_TARGET`,
`DUPLICATE_NAVIGATION_CONTROL`, `MISSING_NAVIGATION_TARGET`,
`NAVIGATION_REPEATED`, `NAVIGATION_LIMIT_EXCEEDED`, `FINE_BEFORE_NAVIGATION`,
`TO_CODA_BEFORE_NAVIGATION`, `TIE_ALREADY_OPEN`, `UNMATCHED_TIE_STOP_TIMELINE`,
`TIE_ACROSS_NAVIGATION`.

Validation errors return an empty timeline. Warnings do not stop the timeline.

## Boundary

The Notation Engine imports nothing from the Sound Engine and contains no
WebAudio, audio, DOM, or network dependency. The Sound Engine should treat this
document as the complete timing and identity contract for Phase 4.
