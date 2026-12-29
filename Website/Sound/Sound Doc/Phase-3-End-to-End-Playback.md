# Stage 3 — Notation Engine to Sound Engine Playback Verification

**Date:** 2026-12-29
**Commit unit:** Stage 3 end-to-end verification

## Scope

This verification proves the one-way runtime path:

```text
Notation Engine ScoreDocument
        │
        ▼
Sound Engine buildPlaybackEvents()
        │
        ▼
SoundEngine backend.schedule()
```

The Notation Engine remains independent. The Sound Engine consumes the public score/timeline boundary and does not add editing, MusicXML parsing, or writer behavior to the Notation Engine.

## Automated evidence

The dedicated test is:

`Website/Sound/Sound Engine/test/notation-to-sound.e2e.test.mjs`

It uses a generated four-byte fixture bank through `RepoSoundFontLoader`, verifies the loader's SHA-256 and byte-count contract, passes the loaded bytes to a backend fixture, and then calls `SoundEngine.play()` with a public modern `ScoreDocument` containing a C-major chord.

The test verifies:

- the repository loader reaches the backend with the exact fixture bytes;
- `SoundEngine` reaches `ready` after loading;
- the Notation Engine timeline produces three note-on events for MIDI notes 60, 64, and 67;
- all three note-on events are scheduled at time `0` seconds;
- three corresponding note-off events are scheduled;
- the playback result has no diagnostics;
- the engine reaches `playing` after the score is submitted.

## Result

The full Sound Engine command passed:

```text
npm test
81 tests passed
0 failed
```

This includes the existing notation-timeline, timing, chord, percussion, lifecycle, repository-loader, browser-bundle, and R2-regression guard tests.

## Limits of this evidence

The end-to-end test intentionally uses a generated small fixture so it is deterministic and does not download the 215.6 MB production SoundFont in CI. It proves the data/control path and scheduling contract, not production SoundFont decoder performance, decoded sample memory, first-note latency, AudioWorklet startup latency, or device polyphony. Those require the opt-in browser smoke path and an approved deployment path for the large same-origin asset.
