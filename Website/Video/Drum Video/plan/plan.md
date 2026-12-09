# M Sharing Drum Video — Plan

Status: draft. Owner decisions recorded 2026-12-09.

## 1. Purpose and output format

Drum Video turns a music-note file into a finished drum performance video. The
video is one composed frame, not a screen recording of the editor:

```text
┌──────────────────────────────────────────────────────────────┐
│ logo   Drum Performance / title        TIME   BPM   COUNT   │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│        notation band (score follows the music timeline)      │
│                                                              │
│        human drummer / drumstick layer                       │
│        drum-kit animation layer                              │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

- The title strip carries the logo, title, and the TIME / BPM / COUNT cards.
- The notation band shows the canonical score from Notation Engine.
- The human drummer and drumsticks animate from the same drum-hit timeline.
- The drum kit animates from the same hits, with the active pad highlighted.
- The ending is a Thank You clip, not a frozen final frame.

## 2. Engine ownership

| Engine | Owns | Must not own |
| --- | --- | --- |
| Notation Engine | Reading every supported note file, the canonical `Score`, timing, layout, notation SVG, drum-note mapping | Video frames, UI, drum-kit artwork |
| Video Engine | Frame composition, frame timing, transitions, recording, export quality, audio/video sync | A second MusicXML/MIDI parser, notation layout |
| Human Drumstick Engine | Human arm/stick pose and motion driven by drum hits | Score reading, notation drawing |
| Drum Animation Engine | Drum-kit and pad animation driven by drum hits | Score reading, video encoding |
| 3D Model (future) | 3D model asset and 3D scene surface | MVP frame composition until the 3D phase starts |

The MVP depends on **Notation, Video, Human Drumstick and Drum Animation**.
3D Model is a later output path. When it starts, add only the engine surface it
needs; do not fork the four MVP engines.

## 3. Input contract

Drum Video must not ask the user to choose a music-file format first.

- A MusicXML file, a MIDI file, or another music-note file type is handed
  directly to Notation Engine.
- Notation Engine detects the file type, reads it, and returns a canonical
  `Score` plus diagnostics.
- Drum Video consumes only the canonical `Score` and its timing. It never
  parses the file a second time.
- A file that cannot be read returns a named diagnostic and a clear status
  message; it must not produce a silent or empty video.

This keeps the format surface in one place. Adding a new note-file type is a
Notation Engine change, not a Drum Video change.

## 4. Data flow

```text
music-note file
      │
      ▼
Notation Engine ── canonical Score + timing ──┬──► Video Preview
      │                                       │
      │                                       └──► Drum Video export
      │
      ├── drum hits ──► Human Drumstick Engine ──┐
      ├── drum hits ──► Drum Animation Engine ───┤
      │                                          ▼
      └── score timing ─────────────────────► Video Engine
                                               compose → record → WebM
```

The preview and the export use the same composition function at the export's
own canvas size. A smaller preview canvas is not a different picture.

## 5. Video timeline

The video has five parts, in this order:

1. **Lead-in — 3 seconds.** The opening frame, title strip and first notation
   view are visible.
2. **Count Voice — one bar.** After the 3-second lead-in, play the count for
   exactly one bar at the score's BPM and metre.
3. **Performance.** Notation, human drummer/drumsticks and drum-kit animation
   follow the score timeline. The video is as long as the music here.
4. **Tail — 1 second.** After the music ends, hold the final musical frame for
   one second before the ending.
5. **Thank You.** Play the Thank You clip after the 1-second tail.

Total duration:

```text
3 s + one bar at score BPM + score duration + 1 s + Thank You duration
```

A 4/4 bar at 120 BPM is 2 seconds. A 6/8 bar at 120 BPM (dotted-quarter beat)
is 3 seconds. The count-in length must come from the score's own metre and BPM,
not from a fixed 4/4 assumption.

### Count Voice source

- Count Voice comes from the R2 bucket, not from a synthesized click.
- Use one recording per beat number under the `Counts vocal/` prefix
  (`M1`…`M7` in the current bucket layout).
- `4/4` counts `1, 2, 3, 4`; `6/8` counts `1…6`. Meters above 7 remain open
  until matching recordings exist.
- If the preferred folder is unavailable, fall back to the other count folder
  rather than silencing the count.
- The count must follow the score BPM; each beat number starts on its beat.

## 6. Video Engine quality rules

- Preview and export share `composeVideoFrame()` and the same notation page
  geometry.
- Frame timing is driven by the canonical score timeline, not by wall-clock
  guesses.
- The transition from lead-in to count, count to performance, performance to
  tail, and tail to Thank You must be smooth: no black frame, no frozen frame,
  no audio/video drift.
- The notation must stay fully visible; a note must not be cut at a band edge.
- Export keeps the chosen ratio and resolution, and reports the codec and
  duration in the UI.
- If sound cannot be prepared, the export says so instead of recording a
  silently broken file.

## 7. Human Drumstick Engine — MVP

Input: drum hits with time, pad and velocity from the canonical score.

Output: a deterministic frame state for the human drummer and the two sticks.

MVP behaviour:

- left/right stick assignment by drum role,
- idle pose between hits,
- strike and rebound pose on a hit,
- smooth interpolation, no random motion,
- same hit timeline as the audio and the drum animation.

The engine does not own a notation model, a score parser or video encoding.

## 8. Drum Animation Engine — MVP

Input: the same drum hits and the same time cursor.

Output: the drum-kit state for the current frame.

MVP behaviour:

- a hit lights and moves its pad or cymbal,
- the active pad is highlighted in the video,
- decay returns the pad to rest,
- animation is deterministic and frame-rate independent,
- the drum kit and the human sticks agree on which pad was struck.

## 9. 3D Model — later phase

3D Model is not part of the first Drum Video release. It will be added when the
3D output path is approved. At that point:

- keep the canonical `Score` and drum-hit timeline as the only inputs,
- add a 3D scene surface beside the current 2D composition,
- do not duplicate Notation Engine parsing or Video Engine timing,
- keep the existing 2D preview/export working.

## 10. Acceptance criteria

- Any supported note file can be selected without choosing a format first.
- An unsupported file produces a named error, not an empty video.
- The preview shows the same notation, drummer, drum kit and cards as the
  export.
- The timeline is exactly: 3 s lead-in + one bar count + score + 1 s tail +
  Thank You.
- Count Voice is the R2 recording and follows the score BPM and metre.
- The Thank You clip starts one second after the music ends.
- Transitions are smooth and audio stays in sync.
- The Video Engine, Human Drumstick Engine and Drum Animation Engine have
  tests that read the same hit timeline.

## 11. Open questions

- What exactly is shown during the 3-second lead-in: title only, first score
  page, or a short drummer intro?
- Which Thank You clip is selected for each ratio, instrument and colour?
- What count recording should be used for metres above 7?
- Which 3D model format and renderer will the 3D phase use?
