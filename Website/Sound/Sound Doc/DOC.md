# Sound Engine implementation record

The Sound Engine v0.1 implementation is a one-way consumer of the Notation Engine package. It imports only the public `m-sharing-notation-engine` types, turns exact `ScoreDocument` timing into deterministic `PlaybackEvent` records, and leaves SF2 decoding to an injected `SoundBackend`.

The R2 asset registry contains three verified models: MuseScore General SF2, FluidR3 GM, and MuseScore MS Basic SF3. `R2SoundFontLoader` uses only the managed public R2 base URL and validates the expected byte count; it never contains an R2 credential. Hosts can select a model with `SoundEngine.load()` and call `play()` after loading.

The adapter intentionally emits `MISSING_EVENT_ONSET` instead of guessing timing. Linear playback is supported; repeat/navigation traversal, dynamic interpretation, grace-note timing, and a concrete WebAudio/WASM SF2 decoder remain backend/host responsibilities. Offline tests use a fake loader/backend and never download the large assets.
