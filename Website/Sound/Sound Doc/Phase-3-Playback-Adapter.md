# Phase 3 — Score-to-playback event adapter

**Date:** 2026-12-05  
**Gate status:** Complete for the v0.1 linear playback subset.

## Implemented behavior

The public `ScoreDocument` boundary remains the only Notation Engine dependency. `buildPlaybackEvents()` converts note and chord events into immutable playback records and ignores rests. It maps pitch to MIDI, maps instrument families to the current General MIDI program defaults, routes percussion parts to MIDI channel 10, applies written-to-concert transposition by default, and supports multiple voices and chord tones.

Rational onset positions and durations are converted using the measure tempo. Measure duration follows the Notation Engine meter contract, `beats / beatUnit`, expressed in whole-note units. Elapsed time is accumulated across measures, so a tempo change in a later measure does not incorrectly rescale earlier measures. Tuplets scale duration by `normal / actual`. Ties suppress the repeated note-on or intermediate note-off on a per-note or per-chord-tone basis.

Events are sorted deterministically by audio-clock time. When events share a time, note-off is ordered before note-on, followed by MIDI note number. The input score is never modified.

## Diagnostics

The adapter emits `MISSING_EVENT_ONSET` as an error and never guesses an onset. It emits `INVALID_TEMPO` for non-positive or malformed tempo values and uses the documented 120 BPM fallback for that measure. Grace notes emit `UNSUPPORTED_GRACE_NOTES` because their stolen-time rendering is not yet part of the linear subset. Navigation directions and repeat/ending barlines emit `UNSUPPORTED_NAVIGATION`; they are retained in the score but are not traversed. Unpitched events emit `UNSUPPORTED_UNPITCHED_EVENT` because the current public score model has no deterministic drum-key mapping from `displayStep`/`displayOctave` and `instrumentId`.

## Owned fixtures and result

The Phase 3 fixture suite covers:

- simultaneous voices, chord tones, and rests;
- measure-to-measure tempo changes with exact expected seconds;
- tuplets and per-event tie continuation across a measure boundary;
- navigation and repeat diagnostics;
- unpitched-event diagnostics;
- score immutability after mapping.

The complete Sound Engine suite passes **13/13 tests**. The Notation Engine remains independent and requires no Sound Engine import.

## Deliberate limits

The adapter is linear. It does not expand repeats, endings, segno/coda navigation, dynamics, articulations, grace-note timing, or unpitched percussion into playback events. Instrument families use deterministic default programs rather than a complete per-instrument SoundFont preset catalog. Lifecycle controls and host status integration remain Phase 4 work.
