# Notation drum playback — 2026-12-06

## Problem

A drum note written in the Writer/Notation Editor reached playback as a
pitched note. Its written display pitch became the MIDI key:

- snare C5 → 72 (Long Whistle);
- kick F4 → 65 (High Timbale);
- hi-hat G5 → 79 (Open Cuica).

The written lane and the sounding instrument were two separate decisions, so
the picture could be right while the audio was wrong.

## Fix

- `percussionKeyForNote()` is the one playback decision. An explicit sounding
  pitch that differs from the written pitch wins (MusicXML
  `<midi-unpitched>`, MIDI, Guitar Pro, or the editor's resolved key); then
  the written position + notehead + stem goes through `drumKeyForPitch()`;
  otherwise the note is silent and `UNSUPPORTED_PERCUSSION_MAPPING` is
  reported. There is no pitched fallback.
- `drumKeyForPitch()` now honors a stated notehead and stem exactly. A
  notehead that is not on that pitch's lane has no key, instead of silently
  choosing another instrument.
- `drumDisplayForPitch()` keeps the layout's lane fallback for an explicit
  notehead that is not in the lane table, so drawing still finds the lane's
  stem.
- The Notation timeline resolves `midiNote` from that rule and no longer
  copies the sounding pitch through `midiNoteOf()`.
- The Sound Engine's legacy Writer path calls the same resolver. Its private
  `PERCUSSION_MIDI_BY_DISPLAY` table is deleted.
- The editor records the resolved key as `soundingPitch` on the inserted
  event, so the explicit key travels with the score.

## Tests

- `test/playback.test.mjs` covers Writer-style kick 36, snare 38, closed
  hi-hat 42, open hi-hat 46, pedal hi-hat 44, the toms, crash 49 and ride 51;
  chords; an explicit sounding key; an unsupported lane; every lane's
  key/display round trip; and MusicXML `<midi-unpitched>`.
- Sound Engine `test/playback.test.mjs` covers the same Writer path plus an
  explicit key and an unsupported lane.
- `test-notation-open-browser.mjs` reads the saved editor draft and asserts
  snare C5 → D2 (38), kick F4 → C2 (36), and hi-hat G5 → F#2 (42).

## Verification

- Notation Engine `npm run verify`: **549/549**.
- Sound Engine `npm test`: **76/76**.
- `test-notation-open-browser.mjs`: pass.
- Browser cache keys refreshed for `notation-engine-public.js`,
  `sound-engine.js`, `notation-editor.js`, `drum-studio.js` and
  `device-audio-check.js`.
