# Notation percussion lane inference — 2026-12-06

## Problem

A percussion event from the Writer can carry only a written step and octave.
The layout drew a normal notehead and chose a stem from the note's height,
because it read only `event.notehead` and `event.stem`.

## Fix

- `percussionNotehead()` reads the lane table through
  `drumDisplayForPitch()` when a percussion note or chord tone has no stated
  notehead. An explicit notehead still wins.
- `percussionStem()` reads the lane's stem when the event has no stated stem.
  An explicit stem still wins.
- The width pass uses the same resolved notehead, so an x head reserves its
  own width instead of the normal head's.
- Chord tones resolve individually: G5 draws x and C5 draws normal in the
  same chord.

Examples from the table: G5 → x up, C5 → normal up, D4 → x down,
F4 → normal down.

## Tests

`test/drum-render-audit.test.mjs` now covers:

- every GM key 35-81 with notehead and stem removed takes both from its lane;
- explicit notehead and stem win over the lane;
- chord tones infer their own noteheads and a voice 2 kick keeps its down stem;
- a dedicated G5+C5 chord with no noteheads draws exactly
  `G5:noteheadXBlack` and `C5:noteheadBlack`.

## Verification

- Before/after sample: four notes (G5, C5, D4, F4) with no notehead or stem,
  plus a G5+C5 chord and F4 kick in voice 2. Before drew four normal heads and
  auto stems; after draws x/normal/x/normal with up/up/down/down stems, and
  the chord draws x+normal with the kick down.
- `npm run verify` passes **536/536** tests.
- No corpus baseline changed: the inference matches the lane table that MIDI
  and MusicXML already use.
