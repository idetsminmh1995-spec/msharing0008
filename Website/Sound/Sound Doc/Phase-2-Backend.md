# Phase 2 — Synthesizer backend decision

**Date:** 2026-12-05  
**Package:** `Website/Sound/Sound Engine/`  
**Decision:** Prototype the browser backend with `spessasynth_lib` 4.4.12 and `spessasynth_core` 4.4.15.

## Decision and evidence

`spessasynth_lib` is the preferred Phase 2 backend because its documented `WorkletSynthesizer` is a Web Audio API wrapper around the SoundFont-capable `spessasynth_core` engine. It supports SF2 and SF3-oriented workflows, loads the bank through `soundBankManager.addSoundBank()`, and schedules `noteOn`, `noteOff`, and `programChange` messages with an audio-clock `time` option. The AudioWorklet keeps synthesis work off the application main thread. The package metadata identifies the library as Apache-2.0 licensed, and the tested package version is 4.4.12.

The adapter is `SpessaSynthBrowserBackend`. It remains behind the existing `SoundBackend` interface, so the Notation Engine continues to have no audio dependency. A host must serve `spessasynth_processor.min.js` and pass its URL to the adapter because the library documentation requires the host to register the worklet module explicitly. The adapter creates one worklet synthesizer, applies a configurable voice cap, loads the selected R2 bytes, maps program changes and note events to the synthesizer clock, and destroys the synthesizer on unload.

The following alternatives were not selected for this phase. WebAudioFontPlayer expects SF2 data to be converted to `sf2-json`, which would add a separate asset-conversion pipeline and would not directly consume the three R2 SF2/SF3 objects. Csound browser is a general WebAssembly/WebAudio synthesis runtime rather than a direct SoundFont backend. The existing `SoundBackend` boundary keeps either option replaceable later.

## Deterministic gate

`DeterministicToneBackend` is an offline fixture, not a SoundFont decoder. It provides a reproducible PCM test tone and verifies the backend contract without downloading any R2 asset or requiring a browser. Its tests cover:

- identical tone output for identical sample rate, duration, program, and frequency parameters;
- deterministic program selection;
- empty-bank and not-loaded failures;
- program and audio-clock timing preservation;
- an explicit polyphony limit and cleanup after `stop()`/`unload()`.

The Sound Engine test run passed **10/10** tests, including the existing playback mapping tests.

## Prototype measurements

Measurements were taken in the sandbox Node runtime with a 215,614,036-byte `ArrayBuffer` used as a stand-in bank payload. The deterministic fixture intentionally does not parse the payload, so these numbers are contract/overhead measurements and must not be presented as browser SF2 decode performance.

- Fixture load call: **0.506 ms**.
- Observed Node heap delta during that call: **5,032 bytes**.
- Scheduling 64 note-on events: **0.464 ms**.
- Enforced maximum simultaneous voices: **64**.
- The 65th distinct active note returned `SYNTH_POLYPHONY_LIMIT`.
- `unload()` cleared the loaded state and scheduled-event buffer.

Actual browser measurements for AudioWorklet startup, SF2/SF3 parsing, decoded sample memory, first-note latency, and sustained polyphony remain an opt-in smoke-test task. They depend on the target browser, device, worklet asset URL, and selected R2 model. No production performance claim is made from the offline fixture numbers.

## Usage contract

A browser host should serve the worklet file copied from `node_modules/spessasynth_lib/dist/spessasynth_processor.min.js`, create an `AudioContext`, and pass the served module URL:

```ts
const backend = new SpessaSynthBrowserBackend(audioContext, {
  workletUrl: new URL("/assets/spessasynth_processor.min.js", location.href),
  maxVoices: 64,
});
const engine = new SoundEngine(new RepoSoundFontLoader(), backend);
await engine.load("muse-score-general");
```

The host owns user-gesture activation of the `AudioContext`, same-origin delivery of the repository SoundFont, and copying/serving the worklet file. Normal offline CI uses the deterministic fixture and does not contact the production SoundFont.

## Limitations and next gate

This decision completes the Phase 2 backend prototype gate, not the full host lifecycle phase. Pause/resume, seek, user-visible loading state, browser smoke automation, and device-specific performance budgets remain Phase 4/5 work. The adapter also does not claim that all three large banks have been decoded successfully in every target browser until the opt-in browser/R2 smoke path is run.

## References

[1]: https://spessasus.github.io/spessasynth_lib/getting-started/ "spessasynth_lib getting started"
[2]: https://spessasus.github.io/spessasynth_lib/extra/importing-the-worklet/ "spessasynth_lib worklet import guidance"
[3]: https://raw.githubusercontent.com/spessasus/spessasynth_lib/master/package.json "spessasynth_lib package metadata"
[4]: https://webaudiofonts.com/webaudiofontplayer/ "WebAudioFontPlayer documentation"
[5]: https://csound.com/csound-javascript.html "Csound JavaScript browser documentation"
