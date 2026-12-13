# M Sharing Sound Engine

The Sound Engine is an audio-side consumer of the Notation Engine. It does not parse MusicXML, edit scores, or import the Notation Engine back into its core. Hosts pass a public `ScoreDocument` to `buildPlaybackEvents()` and provide a synthesizer backend for scheduled note events.

## R2 models

- Model 1: `MuseScore General SF2` — `SoundEngine/Model 1/MuseScore_General.sf2`
- Model 2: `FluidR3 GM` — `SoundEngine/Model 2/FluidR3_GM.sf2`
- Model 3: `MuseScore MS Basic` — `SoundEngine/Model 3/MS Basic.sf3`

The default public asset base is the managed R2 domain. Runtime clients only receive public object URLs; no R2 credentials are bundled.

The model list is published as JSON at `SoundEngine/manifest.json`. The
repository source is `r2/SoundEngine/manifest.json`; regenerate it with
`npm run manifest:write`. `loadSoundFontManifest()` reads and validates it,
`soundFontModelsFromManifest()` turns it into the loader's model table, and
`R2SoundFontLoader(fetchImpl, models, urlFor)` can resolve either the direct
R2 URL or a Worker asset route. The Worker in `../../Worker/worker.js` serves
`/api/sound-engine`, `/api/sound-engine/asset/{id}`, and
`/api/sound-engine/inventory`; it reads the manifest from R2 rather than
keeping a second table in code.

## Playback scope

The v0.1 adapter supports note/chord playback with exact rational onset positions, tuplets, measure tempos, instrument-family program defaults, General MIDI program selection, one melodic channel per part, percussion channel routing, transposition, ties, grace notes, forward/backward repeats with numbered endings, segno/coda navigation, and standard dynamic-to-velocity rendering. Events without `onsetPosition` are rejected rather than silently guessed.

MIDI note velocity is preserved from the file through the notation timeline and used as the note's playback velocity; a MusicXML `<volume>`/`<pan>` pair becomes part volume (CC7) and pan (CC10); and pedal directions, including MIDI CC64, become CC64 events. Pitch bend (14-bit wheel) and modulation (CC1) are forwarded as pitch-wheel and controller events, and `SoundEngine` provides mute/solo filtering per part. Guitar technique marks on `PlaybackTimeline.techniqueEvents` are consumed too: a bend or whammy bar becomes a pitch-bend ramp, vibrato becomes CC1, and dead/ghost/palm-muted notes, let-ring and hammer-on/pull-off/slide/tap stops adjust the scheduled note's duration or velocity. What remains outside the adapter: complex repeat graphs beyond the common ending form remain host work.

## Phase 2 browser backend

`SpessaSynthBrowserBackend` uses `spessasynth_lib`'s AudioWorklet-based `WorkletSynthesizer` to load the R2 SF2/SF3 bytes and schedule program/note events on the audio clock. The browser host must serve `spessasynth_processor.min.js` from `node_modules/spessasynth_lib/dist/` and pass that URL to the constructor. `DeterministicToneBackend` is available for offline CI and does not decode or download SoundFonts.

See [`Sound Doc/Phase-2-Backend.md`](../Sound%20Doc/Phase-2-Backend.md) for the decision, measurements, alternatives, and browser/R2 limitations.

Phase 3 verifies multi-voice and chord playback, cumulative measure timing across tempo changes, tuplets, per-tone ties, and deterministic unsupported-feature diagnostics. Phase 4 adds repeat traversal and dynamics. Phase 5 adds offline loader/error-boundary tests; `npm run smoke:r2` is the separate opt-in live-bank parser check. See the documents under [`Sound Doc/`](../Sound%20Doc/) for the phase evidence.
