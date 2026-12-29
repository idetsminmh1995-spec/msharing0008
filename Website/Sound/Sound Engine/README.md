# M Sharing Sound Engine

The Sound Engine is an audio-side consumer of the Notation Engine. It does not parse MusicXML, edit scores, or import the Notation Engine back into its core. Hosts pass a public `ScoreDocument` to `buildPlaybackEvents()` and provide a synthesizer backend for scheduled note events.

## Repository SoundFont delivery

The repository currently contains one license-verified SoundFont model:

- `muse-score-general` — MuseScore General SF2
- Asset: `assets/soundfonts/MuseScore_General/MuseScore_General.sf2`
- License: MIT
- Size: `215,614,036` bytes
- SHA-256: `ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3`

The source-provided license, readme, changelog, sample-source attribution, and version marker are stored beside the binary. See [`../Sound Doc/SoundFont-Licenses.md`](../Sound%20Doc/SoundFont-Licenses.md).

`assets/soundfonts/manifest.json` is the committed repository manifest. It contains the model id, display name, format, relative asset path, exact byte count, SHA-256, license id, source URL, and content type. `loadSoundFontManifest()` reads and validates it, while `soundFontModelsFromManifest()` turns it into the loader's model table.

`RepoSoundFontLoader(fetchImpl, models, urlFor)` resolves a relative same-origin asset URL. It supports an `AbortSignal`, reports streamed byte progress, checks the exact byte count, and verifies the SHA-256 digest before returning bytes. HTTP failures, missing assets, size mismatches, hash mismatches, and unknown models have named deterministic errors.

Large SoundFonts are never fetched merely because a page renders. Web hosts create the loader and request a model only from an explicit load or playback action. Cloudflare Pages/Workers static-asset limits remain a deployment constraint for the 215.6 MB file and must be addressed by the selected same-origin hosting architecture.

## Playback scope

The adapter consumes Notation Engine playback timelines and supports note/chord playback with exact rational onset positions, tuplets, measure tempos, instrument-family program defaults, General MIDI program selection, one melodic channel per part, percussion channel routing, transposition, ties, grace notes, forward/backward repeats with numbered endings, segno/coda navigation, and standard dynamic-to-velocity rendering.

MIDI note velocity is preserved from the file through the notation timeline and used as the note's playback velocity; a MusicXML `<volume>`/`<pan>` pair becomes part volume (CC7) and pan (CC10); and pedal directions become CC64 events. Pitch bend and modulation are forwarded as pitch-wheel and controller events, and `SoundEngine` provides mute/solo filtering per part. Guitar technique marks on `PlaybackTimeline.techniqueEvents` are consumed too. Complex repeat graphs beyond the supported common forms remain host work.

## Browser backend

`SpessaSynthBrowserBackend` uses `spessasynth_lib`'s AudioWorklet-based `WorkletSynthesizer` to load the verified SoundFont bytes and schedule program/note events on the audio clock. The browser host must serve `spessasynth_processor.min.js` from the pinned dependency and pass that URL to the constructor. `DeterministicToneBackend` is available for offline CI and does not decode or download SoundFonts.

The normal `npm test` command builds the browser bundle and runs deterministic loader, manifest, playback, backend, and browser-runtime tests. `npm run smoke:repo` is the opt-in browser SoundFont parser check.
