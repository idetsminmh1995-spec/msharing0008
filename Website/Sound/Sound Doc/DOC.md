# Sound Engine implementation record

The Sound Engine v0.1 implementation is a one-way consumer of the Notation Engine package. It imports only the public `m-sharing-notation-engine` types, turns exact `ScoreDocument` timing into deterministic `PlaybackEvent` records, and leaves SF2 decoding to an injected `SoundBackend`.

The R2 asset registry contains three verified models: MuseScore General SF2, FluidR3 GM, and MuseScore MS Basic SF3. `R2SoundFontLoader` uses only the managed public R2 base URL and validates the expected byte count; it never contains an R2 credential. Hosts can select a model with `SoundEngine.load()` and call `play()` after loading.

The adapter intentionally emits `MISSING_EVENT_ONSET` instead of guessing timing. Linear playback is supported; repeat/navigation traversal, dynamic interpretation, grace-note timing, and host lifecycle remain outside this release subset.

Phase 2 adds `SpessaSynthBrowserBackend`, a browser-first `SoundBackend` implementation using `spessasynth_lib` 4.4.12 and its `WorkletSynthesizer`. The host supplies the served `spessasynth_processor.min.js` URL, while the backend owns SoundFont loading, audio-clock scheduling, program changes, voice-cap configuration, stop, and destruction. `DeterministicToneBackend` provides an offline gate fixture without decoding or downloading the R2 assets. The Phase 2 measurements and limitations are recorded in `Phase-2-Backend.md`; browser/R2 performance measurements remain opt-in.

Phase 3 completes the linear score-to-playback adapter subset. It now accumulates measure elapsed seconds using `beats / beatUnit`, so later tempo changes do not rescale earlier measures. It covers multi-voice/chord mapping, tuplets, per-tone ties, program/channel mapping, and explicit diagnostics for navigation/repeat marks and unpitched events. The owned Phase 3 fixtures bring the Sound Engine suite to 13/13 passing tests; detailed behavior and limits are recorded in `Phase-3-Playback-Adapter.md`.
