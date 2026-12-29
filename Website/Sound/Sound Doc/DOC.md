# Sound Engine implementation record

## Cross-engine architecture contract — approved 2026-12-06

Sound Engine is permanently downstream of Notation Engine. Notation Engine owns MusicXML interpretation, semantic notation, exact score timing, and the notation-derived meaning that audio must follow. Sound Engine only adapts that public contract to SoundFont/backend output.

This package has no standalone Play/Pause/Stop UI. Its lifecycle methods are host-invoked APIs for Web, Writer, or Video integration. For Drum Video, Notation Engine supplies the meaning/timing used both by the notation displayed in the reserved Video Area and by Sound Engine audio scheduling. The Sound Engine must not become a second MusicXML parser or independent notation/timing authority.

The Sound Engine v0.1 implementation is a one-way consumer of the Notation Engine package. It imports only the public `m-sharing-notation-engine` types, turns exact `ScoreDocument` timing into deterministic `PlaybackEvent` records, and leaves SF2 decoding to an injected `SoundBackend`.

The R2 asset registry contains three verified models: MuseScore General SF2, FluidR3 GM, and MuseScore MS Basic SF3. `R2SoundFontLoader` uses only the managed public R2 base URL and validates the expected byte count; it never contains an R2 credential. Hosts can select a model with `SoundEngine.load()` and call `play()` after loading.

The adapter intentionally emits `MISSING_EVENT_ONSET` instead of guessing timing. Repeat forward/backward traversal, standard dynamic interpretation, and injected host lifecycle controls are now supported in the current subset; navigation targets such as segno/coda, grace-note timing, and browser-specific audio lifecycle remain outside this release subset.

Phase 2 adds `SpessaSynthBrowserBackend`, a browser-first `SoundBackend` implementation using `spessasynth_lib` 4.4.12 and its `WorkletSynthesizer`. The host supplies the served `spessasynth_processor.min.js` URL, while the backend owns SoundFont loading, audio-clock scheduling, program changes, voice-cap configuration, stop, and destruction. `DeterministicToneBackend` provides an offline gate fixture without decoding or downloading the R2 assets. The Phase 2 measurements and limitations are recorded in `Phase-2-Backend.md`; browser/R2 performance measurements remain opt-in.

Phase 3 completes the linear score-to-playback adapter subset. It now accumulates measure elapsed seconds using `beats / beatUnit`, so later tempo changes do not rescale earlier measures. It covers multi-voice/chord mapping, tuplets, per-tone ties, program/channel mapping, and explicit diagnostics for navigation/repeat marks and unpitched events. The owned Phase 3 fixtures bring the Sound Engine suite to 13/13 passing tests; detailed behavior and limits are recorded in `Phase-3-Playback-Adapter.md`.

Phase 4 begins navigation and expression work. The adapter materializes forward/backward repeat barlines, honors explicit repeat counts (defaulting to two passes), and supports the common numbered-ending subset. Repeated measures receive fresh cumulative playback time while retaining deterministic source event identifiers. Standard dynamic marks (`ppp` through `fff`, `sfz`, `fz`, and related values) map to deterministic normalized note-on velocities and persist until the next dynamic mark; unknown values produce `UNSUPPORTED_DYNAMIC` and retain the previous velocity. The new repeat and dynamics fixtures pass as part of the 15-test Sound Engine suite. Segno/coda traversal, nested/complex repeat graphs, crescendo hairpins, articulation shaping, and browser-specific audio lifecycle remain future work.

Phase 5 verification adds offline contract fixtures for R2 HTTP failure, byte-size mismatch, abort-signal forwarding, credential-free request URLs, and backend-load failure state. These tests never download a SoundFont and remain suitable for normal CI. The opt-in `smoke:r2` path continues to fetch and parse all three public R2 banks with `spessasynth_core` and reports model id, byte count, preset count, and elapsed load time; it is deliberately separate from the offline gate. The deterministic backend tests continue to cover cleanup, scheduling, and the 64-voice limit. Phase 5 does not convert these Node fixture measurements into browser/device performance claims.

The live R2 smoke gate was run successfully on 2026-12-05 with `SOUND_ENGINE_R2_SMOKE=1`. `muse-score-general` loaded 215,614,036 bytes, exposed 309 presets, and parsed in 5,952.7 ms; `fluid-r3-gm` loaded 148,398,306 bytes, exposed 189 presets, and parsed in 6,085.0 ms; `ms-basic` loaded 51,278,610 bytes, exposed 309 presets, and parsed in 6,349.9 ms. The run used `sampleData: false`, so these are R2 transfer plus metadata-parse measurements, not decoded sample-memory or first-audio latency claims.

## 14. Remaining work register — checked against GitHub `main` — 2026-12-05

The following list is the current source-of-truth backlog after checking `origin/main` at `fd754bc9` and implementing the generic lifecycle slice in the Sound Engine package:

- **Completed:** R2 registry and three-model delivery, offline backend fixture, score-to-event mapping, tuplets/tempo/transposition/ties, forward/backward repeats with common numbered endings, standard dynamic velocity mapping, deterministic diagnostics, loader failure/cancellation boundaries, deterministic General MIDI mapping for supported Notation Engine unpitched percussion events, and injected `ready/playing/paused/stopped/error` lifecycle state.
- **Still remaining — navigation:** interleaved repeat/navigation cycles beyond the `maxMeasures` guard, and a file that puts more than one navigation control on the same measure (the first is used). Multiple da-capo/dal-segno marks on different measures are now each followed once; common segno/coda targets, D.S./D.C. al Fine and al Coda, nested repeats and numbered endings remain implemented.
- **Still remaining — expression:** none in the current scope. Crescendo/diminuendo hairpins, grace-note stolen-time scheduling, per-position dynamics, arpeggio playback, single/double tremolo repetition, and glissando pitch travel are implemented; see the 2026-12-06 sections below.
- **Instrument catalog:** each loaded bank now exposes its complete preset list through `SoundEngine.presets` / `SoundBackend.listPresets()` (name, program, bank MSB/LSB, drum flag). Explicit program/bank metadata is in the Notation public model, and unpitched playback resolves the full General MIDI percussion name set (notes 35-81) as well as `<midi-unpitched>`.
- **Still remaining — browser host:** physical-device audio-route and battery validation only. Headless-Chromium AudioContext/AudioWorklet startup, load cancellation, first audible note, end-of-timeline status, a sustained 48-note chord, and pause/resume/seek are measured with `npm run smoke:browser`.
- **Still remaining — release evidence:** physical-target-device validation only. The headless-Chromium results below are real Web Audio/AudioWorklet measurements, but they are not a phone or a user device; Node and `sampleData: false` results are still not substitutes. Decoded PCM size is calculated from the bank's own sample headers, not read from the worklet heap.

## 15. Drum Video Preview audio connection — 2026-12-06

The Web Drum Studio now uses the Notation Engine-produced `ScoreDocument` as the input to Sound Engine playback. `drum-studio.js` lazily creates an `AudioContext`, loads the selected SoundFont from the public R2 registry, registers the served `spessasynth_processor.min.js` AudioWorklet, and routes the existing Preview Play/Pause and timeline seek controls to the host-consumable `SoundEngine` lifecycle API. No Sound Engine UI was added.

The Sound Engine now maps supported unpitched events to General MIDI drum keys using declared MusicXML percussion instrument names, with standard display-position fallbacks. This allows Drum MusicXML to produce audible channel-10 events while the Notation Engine SVG remains visible in the same Preview Video stage.

### Verification

- Sound Engine `npm test`: 20 passed, 0 failed.
- Sound Engine browser bundle exports `R2SoundFontLoader`, `SoundEngine`, and `SpessaSynthBrowserBackend`.
- Web asset-root checks returned HTTP 200 for `sound-engine.js`, `spessasynth_processor.min.js`, `drum-studio.js`, `notation-preview.js`, and `notation-engine.js`.
- The MS Basic R2 object returned HTTP 200 with the expected 51,278,610-byte content length and permissive CORS headers.
- Final encoded video generation/download and target-browser audio latency/end-of-timeline measurements remain open.


## 2026-12-06 — Public Web browser runtime for Writer Editor

**Status:** Browser bundle and worklet mirror are built, served from the static Web root and covered by tests. Actual SoundFont fetch/decode and audible browser playback remain opt-in and were not executed during this verification.

The Web host imports the public browser exports from the flat static bundle `Website/Web/Web/sound-engine.js`: the registered models, `R2SoundFontLoader`, `SpessaSynthBrowserBackend`, and `SoundEngine`. The verified `web:sync` command bundles the public Engine entry with esbuild, copies the pinned `spessasynth_processor.min.js` worklet, and writes `sound-engine-manifest.json` containing its SHA-256. No credentials or SoundFont bytes are checked in. The host initializes the backend/model loader only from its explicit **Load Sound** action; the Editor discloses that MuseScore General SF2 is 215,614,036 bytes.

### Verification

- `npm test` ran build, `web:sync`, and all **22 tests passed**.
- Browser bundle test confirms expected public host exports and no unresolved imports.
- Browser worklet test confirms exact package-byte parity and manifest SHA-256.
- The earlier Chromium check verified controls initially unloaded without an automatic sound request, before the final flat-bundle path adaptation. After that adaptation, Node build/runtime tests and bundle/worklet parity passed, but Chromium was not rerun against the final paths. Actual SoundFont network, AudioWorklet, decoder/memory and audible playback behavior were not smoke-tested.

## 2026-12-08 — Notation timeline connection

Sound Engine now consumes Notation Engine `buildPlaybackTimeline()` for real
scores, resolving instruments and MIDI program/bank/channel from the public
score model. Articulations, dynamics, navigation and grace-note lead-in are
applied during the timeline-to-note-event conversion. Legacy synthetic
fixtures remain on the adapter path.

Verification: Sound Engine **26/26**, Notation Engine **118/118**.

## 2026-12-06 — Writer drum notes play the drum lane

A Writer/Notation Editor drum note used to reach the legacy adapter as a
pitched `kind: "note"`, so its written display pitch became the MIDI key:
snare C5 played 72 (Long Whistle), F4 played 65 (High Timbale), and G5 played
79 (Open Cuica). The legacy path now calls the Notation Engine's
`percussionKeyForNote()` for a percussion part. An explicit sounding key wins,
then the written lane table (`drumKeyForPitch()`), and a lane miss is silent
with `UNSUPPORTED_PERCUSSION_MAPPING`. The Sound Engine no longer owns a
second display-to-key table, and unpitched events without a declaration use
the same lane table.

Verification: Sound Engine **76/76**, Notation Engine **549/549**. The
published browser bundle is `sound-engine.js?v=bfd90942fe43`.

## 2026-12-08 — Hairpins and MIDI banks

Sound Engine interpolates crescendo/diminuendo hairpins across the Notation
timeline and carries `PlaybackEvent.bank` into CC 0/32 before the program
change.

Verification: Sound Engine **28/28**, Notation Engine **119/119**.

## 2026-12-08 — End status and full GM name catalog

`SoundEngine` now reaches an explicit `ended` state and exposes
`onStatusChange` / `onEnded`. Instrument names fall back to the complete
General MIDI name catalog from the Notation Engine.

Verification: Sound Engine **30/30**, Notation Engine **119/119**.

## 2026-12-08 — Load cancellation and host end-of-score

`SoundEngine.load()` accepts an `AbortSignal` and returns to `idle` when
cancelled. The Drum Video host uses `onEnded` to reset the Preview controls
and timeline at the end of the score.

Verification: Sound Engine **31/31**, Notation Engine **119/119**.

## 2026-12-08 — Repeat endings from the Notation timeline

The Notation Engine now filters first/second repeat endings by pass before
Sound Engine receives the timeline. Sound Engine tests are **31/31** and
Notation Engine tests are **128/128**.

## 2026-12-08 — Navigation marks from the Notation timeline

Segno/coda/D.C./D.S./Fine/To Coda navigation is parsed and expanded by the
Notation Engine before Sound Engine receives the timeline. Sound Engine tests
are **31/31** and Notation Engine tests are **132/132**.

## 2026-12-08 — Browser fetch binding for the Notation Editor transport

`R2SoundFontLoader` now stores a wrapper that calls the browser `fetch`
instead of keeping `fetch` as an unbound method value. The previous form
threw `Illegal invocation` before the request left the page. The
Notation Editor also passes `onEnded` to `SoundEngine`, so Pause/Resume
still reaches "Playback complete" and clears the cursor.

Verification: Sound Engine **31/31**, Notation Engine **169/169**,
Writer workspace **19/19**, `release:check` green.


## 2026-12-06 — Host preload and gesture-safe resume

The Notation Editor now preloads `ms-basic` 1.2 s after a score with notes renders, so the first Play does not wait for the 51 MB bank. `loadSound()` shares one load promise, so a Play pressed during the preload waits for the same load instead of reporting "not loaded".

The host also creates and resumes its `AudioContext` inside the Play click, before awaiting the bank. `playScore()` no longer waits without a bound on a suspended context; the host reports the blocked state and keeps the cursor moving.

The browser backend now calls `synth.connect(this.context.destination)` after the worklet reports ready. Without that call the synthesizer rendered internally but reached no output, so the cursor moved in silence. An isolated Chromium probe scheduled one C4 and measured a time-domain peak of **0.01685** after the fix.

Verification: Sound Engine **32/32**; Notation Engine `npm run verify` **169/169**; Writer workspace **19/19**.

## 2026-12-06 — Drum and guitar programs, one channel per part

Sound Engine now resolves a General MIDI program in a fixed order:
percussion returns program 0, an explicit `midiProgram` wins, then an exact
General MIDI name, then the specific guitar aliases, then the broad aliases,
then a partial name, then the instrument family. The exact-name step stops
`Electric Guitar (clean)` from being collapsed to program 24, and the
percussion guard stops a drum kit named `Drums` from matching the pitched
`Steel Drums` program 114.

`channelRouting()` gives every pitched part its own melodic channel
(0-8, 10-15). A declared `midiChannel` is kept when it is free; it is shared
only by parts with the same program and bank. Percussion is pinned to channel
9. Without this, two parts on channel 0 sent a program change before every
note, so one part could retune the other part's simultaneous notes.

Measured with a three-part score (guitar, piano, drums):
`[["p1", 0, 24], ["p2", 1, 0], ["p3", 9, 0]]` for part, channel, program.

Verification: Sound Engine **36/36**, Notation Engine **170/170**.

## 2026-12-06 — Velocity, sustain pedal and part volume/pan

- **File velocity wins.** `buildPlaybackEventsFromTimeline()` uses `PlaybackNote.velocity` when `velocityExplicit` is true, which is how an imported MIDI note keeps its own loudness. Notes from MusicXML keep the dynamic/hairpin path.
- **Pedal directions become CC64.** Every `pedal` direction with `start` or `stop` emits a `controller-change` event with controller 64 and value 127/0 at the measure position. `continue` emits nothing, and a percussion part is skipped.
- **Part volume and pan become CC7/CC10.** A note-on carries the instrument's `midiVolume` and `midiPan`; the browser backend sends controller 7 and controller 10 before bank select and program change. Values are clamped to 0-1 and -1 to 1.
- `PlaybackEvent` now has the `controller-change` type, optional `controller`/`value`, and optional `volume`/`pan`. `SpessaSynthBrowserBackend` and `DeterministicToneBackend` both handle the controller type; the deterministic fixture does not count it as a note-off.

Measured: a score with `velocity: 0.4` produces a note-on at 0.4 instead of the mf default; pedal start/stop at 0 s and 1 s produces `[64,127]` and `[64,0]`; `midiVolume: 0.8`, `midiPan: -0.5` reach the note-on event unchanged.

Verification: Sound Engine **41/41**, Notation Engine **173/173**.

## 2026-12-06 — Pitch bend and modulation

- `buildPlaybackEventsFromTimeline()` reads `PlaybackTimeline.performanceEvents`. A `pitch-bend` becomes a `pitch-bend` playback event with a -1..1 value; a `modulation` becomes controller 1 with a 0-127 value.
- `SpessaSynthBrowserBackend` maps the bend to `synth.pitchWheel(channel, 8192 + value * 8191)`. `DeterministicToneBackend` records both non-note event types without touching active notes.
- Seeking restores the last controller and pitch-bend values before the seek point, so a held bend or modulation does not reset to centre.
- Percussion parts skip performance events.
- Event ordering at one timestamp is: note-off, controller change, pitch bend, note-on.

Measured: `{kind: "pitch-bend", value: 0.5}` at tick 0 produces a pitch-bend event at 0 s with value 0.5; `{kind: "modulation", value: 0.5}` at tick 480 produces controller 1, value 64, at 0.25 s.

Verification: Sound Engine **42/42**, Notation Engine **174/174**.

## 2026-12-06 — Mute and solo

- `SoundEngine.setMuted(partId, muted)` and `setSoloed(partId, soloed)` filter scheduled events by part. A mute always wins; when at least one part is soloed, only soloed parts are audible.
- A change while playing stops the backend, reschedules from the current position, and keeps the clock position, so a note does not restart from the beginning.
- `clearMixer()`, `isMuted(partId)` and `isSoloed(partId)` expose the current state. The mixer survives `play()` and is cleared by `unload()`.

Measured with a two-part score (p1 guitar, p2 flute): muting p1 leaves only p2 note-ons; clearing and soloing p2 leaves only p2 note-ons.

Verification: Sound Engine **43/43**, Notation Engine **174/174**.

## 2026-12-06 — Per-position dynamics and arpeggio playback

- **Dynamics follow their mark, not the measure start.** The Notation timeline now stamps each note with the latest dynamic at or before its position and marks it explicit. A `p` at the start and an `f` at the half of the same measure therefore play `0.42` then `0.8`, instead of the whole measure taking the last dynamic.
- **A note-attached dynamic wins for that note.** `pp` on one note inside an `f` passage plays `0.32`; later notes keep the direction's level.
- **Arpeggiated chords roll.** `buildPlaybackEventsFromTimeline()` reads `arpeggio` from the source chord and offsets each tone by `0.04 s` per position. An upward roll plays the tones in order; a downward roll reverses them. Each tone keeps its note-off at the chord's end, so the roll shortens the first tones' sounding length rather than moving the release.
- **The expression backlog is narrower.** Hairpins, grace-note timing, and arpeggio playback are implemented and measured; tremolo repetition and glissando pitch travel remain the expression items without a playback implementation.

Measured: a 3-note C-E-G chord with `arpeggio: {direction: "up"}` produces note-ons `[0 s, 0.04 s, 0.08 s]` at MIDI `[60, 64, 67]`; `direction: "down"` produces `[0 s, 0.04 s, 0.08 s]` at `[67, 64, 60]`. A `p`/`f` pair in one measure produces velocities `[0.42, 0.8]`.

Verification: Sound Engine **45/45**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Single tremolo playback

- A `tremolo` with `type: "single"` now repeats its note or chord inside the written duration. The stroke grid is `ticksPerQuarter / 2^marks`, so one slash on a quarter note gives two eighth-note strokes and two slashes give four sixteenth-note strokes.
- Each stroke uses the source articulation shaping and the hairpin velocity at its own onset. A tremolo is capped at 128 attacks so a malformed long note cannot explode the schedule.
- Double tremolo (`type: "start"` / `"stop"`) is not yet paired for playback; it remains listed below with glissando.

Measured at 120 BPM, a quarter note with `marks: 1` produces note-ons at `0 s` and `0.25 s`; `marks: 2` produces `0, 0.125, 0.25, 0.375 s`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Double tremolo playback

- `tremolo: { type: "start" }` now pairs with the next `type: "stop"` event in the same voice and alternates the two notes or chords across the written span.
- Both sides use the start mark's stroke grid, so the alternation is even for the whole span. The stop event is consumed by the pair rather than sounding an extra note.
- Each side keeps its own articulations and dynamic/hairpin level. Chords alternate tone by tone, matching the written pair.

Measured at 120 BPM with two half notes C4 then D4 and `marks: 1`: eight note-ons at `0, 0.25, ... 1.75 s` alternating MIDI `60, 62`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Glissando pitch travel

- A `glissando` start event now pairs with the following `glissando` stop event in the same voice. For a single-note pair, the start note glides toward the stop pitch with 16 pitch-bend steps across the interval.
- The channel's pitch-bend range is set with RPN 0 (CC101/CC100/CC6) before the note-on, so intervals larger than two semitones reach the target instead of clipping.
- At the stop position the bend resets to centre and the range returns to two semitones, so a later performance bend is not widened by the glissando. The stop note still sounds at its written pitch.
- Chord-to-chord glissandos are not bent, because one channel bend cannot move independent chord tones; they keep their written notes.

Measured for C4 to G4 (7 semitones): RPN `[[101,0],[100,0],[6,7],[38,0],[101,127],[100,127]]`, 16 rising pitch bends, then a reset to 0 and range 2 at the stop position.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Segno/coda, D.S./D.C. and nested repeats

- A `fine` mark now stops only after a da-capo/dal-segno return, or when the score has no return at all. A fine passed on the first traversal no longer cuts the piece short.
- `to-coda` is ignored before the return and taken once after it, which is the D.S. al Coda order. A missing target still reports `UNSUPPORTED_NAVIGATION`.
- A da-capo/dal-segno return is taken once per mark, so the old "jump again forever" path is gone.
- Forward/backward repeats use a stack. An inner repeat returns to its own start and, when exhausted, the outer repeat resumes at the outer start. The final pass is kept for the second ending instead of resetting to pass 1.

Measured: C-D-E-F-G-A-B with segno on 2, to-coda on 4, D.S. on 5 and coda on 6 plays `60,62,64,65,67,62,64,65,69,71`. D.S. al Fine plays `60,62,64,65,67,62,64`; D.C. al Fine plays `60,62,64,65,67,60,62`. Nested repeats play `60,62,64,62,64,65` twice.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Headless-Chromium Web Audio measurements and full GM percussion names

`npm run smoke:browser` launches the installed Chromium with remote debugging, serves `Website/Web/Web/`, imports the production `sound-engine.js`, creates an `AudioContext`, loads `MS Basic.sf3` from R2, and measures the real browser path. It does not use a mock backend or `sampleData: false`.

Measured on HeadlessChrome 156, Linux x86_64, 4 logical cores, 44,100 Hz, `baseLatency` 0.01 s. Repeated runs loaded the same bank in 1,500.8-2,339.6 ms, depending on network; the latest run was 2,339.6 ms.

- MS Basic 51,278,610 bytes loaded in **1,500.8-2,339.6 ms** including fetch, worklet registration, SoundFont decode and bank add.
- First audible sample after `play()`: **178-190 ms** across runs (analyser peak above 0.001).
- The loaded MS Basic bank exposes **311 presets**, **39 drum presets** and **16 banks** through `SoundEngine.presets`; the first melodic entries are Grand Piano, Mellow Grand Piano and Bright Grand Piano.
- Load cancellation: `AbortController` at 25 ms produced `AbortError`; status returned to `idle`; the cancelled load did not leave a loaded bank.
- A one-whole-note score ended at **2,006-2,012 ms** and reported status `ended`, matching its 120 BPM whole-note duration.
- `outputLatency` reported 0 in headless mode, so it is not usable as a device-latency claim.

These numbers are real Web Audio/AudioWorklet measurements for one headless environment. They are not physical-phone or sustained-polyphony claims. Decoded sample memory cannot be read reliably from the worklet heap through the page.

The same pass expands legacy unpitched name resolution to the full General MIDI percussion set: notes 35-81, including acoustic/electric bass drum, side stick, all tom and cymbal variants, bongos, congas, timbales, agogo, cabasa, maracas, whistles, guiro, claves, wood blocks, cuica and triangles. `instrumentDeclarations` names are matched longest-first, so `Low-Mid Tom` is 47 and `Ride Cymbal 2` is 59 rather than the generic tom or ride key. MusicXML `<midi-unpitched>` remains the first authority.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Complete preset catalog for the loaded bank

`SpessaSynthBrowserBackend.listPresets()` now maps the synthesizer's own `presetList` to a stable `SoundFontPreset` record: `name`, `program`, `bankMSB`, `bankLSB` and `isDrum`. `SoundEngine.presets` exposes the same list, and a backend without a catalog returns an empty list instead of throwing.

Measured with MS Basic in HeadlessChrome 156: **311 presets**, **39 drum presets**, **16 distinct banks**. Examples: `Grand Piano` (program 0, bank 0:0), `Mellow Grand Piano` (program 0, bank 8:0), `Bright Grand Piano` (program 1, bank 0:0).

This is a data API, not a new selector UI. A host can build a complete instrument list from `engine.presets` after `load()` resolves.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Sustained 48-note chord in the browser

The smoke tool now plays a 48-note chromatic chord through the production backend after the single-note test. At 1.1 s the analyser peak was **0.039**, and at 1.75 s it was still **0.023**, with the whole-note duration set to 2 s. This is direct audio output, not a voice-counter claim: the synthesizer's exposed `voiceCount` reports its allocated capacity, so it was not used as evidence.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Decoded PCM footprint of MS Basic

The smoke tool now parses the `pdta`/`shdr` chunk of the exact bytes fetched from R2 and sums `(end - start) * 2` over every sample record. MS Basic reports:

- File size: **51,278,610 bytes**.
- Decoded 16-bit PCM footprint: **102,004,432 bytes** (about 97.3 MiB), a **1.99x** expansion.
- Presets: **311**, drum presets: **39**, banks: **16**.
- The 48-note chord remained audible at 1.1 s (peak 0.039) and 1.75 s (peak 0.021) of a 2 s whole note.

This is an exact size calculation from the SoundFont's sample headers, not a worklet-heap reading. A page cannot read worklet memory directly. Physical-device memory and latency remain open.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Pause, resume and seek in the browser

The smoke tool now drives the full playback lifecycle against a 60 BPM whole note:

- `play()` → `playing`; peak 0.175; position 0.401 s.
- `pause()` → `paused`; position stayed exactly **0.401 s** after a further 400 ms; output peak fell to 0.007 (release tail only).
- `resume()` → `playing`; position advanced to **0.701 s**; peak 0.004.
- Pause → `seek(1.5)` → resume: position **1.5 s**, then **1.651 s** after 150 ms.
- `seek(999)` clamped to the **4 s** duration; `seek(-1)` threw `INVALID_SEEK_POSITION`.
- `stop()` → `stopped`; position **0**.

A repeat with CDP `Emulation.setCPUThrottlingRate` at **4x** passed the same lifecycle checks. Load was 1,742.4 ms, first sound 74.9 ms, end status 2,019.6 ms, and the 48-note chord still peaked at 0.018 / 0.009 at 1.1 s / 1.75 s. This is browser emulation, not physical-device evidence.

Run it with:

```sh
SOUND_ENGINE_BROWSER_CPU_THROTTLE=4 npm run smoke:browser
```

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Multiple D.S. marks in legacy and modern playback

The modern path gets the multi-mark traversal through the Notation timeline. The legacy path already keeps a `takenNavigation` set keyed by measure and kind, so each mark on a different measure is followed once; the new legacy fixture confirms it.

Both paths now play `a1 segno → a2 → a3 D.S. a1 → b1 segno → b2 → b3 D.S. b1 → c1` as note-ons `[60,62,64,60,62,64,65,67,69,65,67,69,71]`, with no navigation diagnostic. A second navigation control on the same measure is still ignored by design; interleaved repeat/navigation cycles remain bounded by `maxMeasures`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Sound output can feed MediaRecorder

`SoundEngine.connectOutput(node)` forwards to `SoundBackend.connectOutput?.(node)`. The browser backend keeps a set of output nodes, connects each one to the synthesizer after `loadSoundFont()`, reconnects them if a later load replaces the worklet, and clears the set on `unload()`. Connecting the same node twice is a no-op.

This is the audio half of the Create Video export: the Web host creates a `MediaStreamAudioDestinationNode`, adds its audio track to the canvas stream, and records both with `MediaRecorder`. The new unit test forwards a node through the engine and checks the backend received it.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Real-device measurement path

`Website/Web/Web/device-audio-check.html` loads the production Sound Engine, the MS Basic bank and a two-second whole note. It reports context latency, load time, first sound, sustained peak, pause freeze, resume and seek. The page is the path for measuring a physical phone or tablet, which headless Chromium cannot replace.

The harness passes under 390×844 mobile emulation at DPR 3: load **1531 ms**, first sound **104 ms**, peak **0.078**, paused position frozen, seek **0.25**, stopped. Run `node Website/Web/test-device-audio-check-browser.mjs` to repeat the emulated check.


## 2026-12-06 — Drum sound from notation-only MusicXML

The Sound Engine was already sending unpitched notes to channel 9 with program
0, and the loaded bank selected its Standard drum kit (`isDrum: true`,
`isGMGSDrum: true`). The wrong drum sound came from the Notation side: a note
with no `<midi-unpitched>` was shifted one semitone down before it reached
`PlaybackNote.midiNote`. The Sound Engine faithfully played the wrong key.

`noteToEvent` now passes the inferred GM key to `midiPitchFromNumber` without
the extra `- 1`. Files with `<midi-unpitched>` keep the correct 1-based
conversion. A browser check of the MS Basic and MuseScore General banks
confirmed channel 9 selects the Standard drum kit; a spectrum check measured
kick 36, snare 38 and closed hi-hat 42 with distinct low/high energy rather
than one melodic timbre.

Verification: Sound Engine **57/57**, Notation Engine **180/180**, Writer
workspace **20/20**. Production pages load
`notation-engine-public.js?v=4e4e0b550d94`.

## 2026-12-10 — Sound Engine R2 data is JSON-first

The SoundFont model registry is now published as
`Website/Sound/Sound Engine/r2/SoundEngine/manifest.json`, the same JSON that
belongs at the R2 key `SoundEngine/manifest.json`. The manifest carries each
model's `id`, display name, format, object key, byte size, SHA-256, source and
content type; it is the authority for the R2 data, not a second table hidden in
the browser.

The public API adds:

- `SOUND_ENGINE_MANIFEST_URL` and `loadSoundFontManifest(url, fetchImpl?)`.
- `parseSoundFontManifest()` and `soundFontModelsFromManifest()`.
- `soundFontAssetUrl(id, workerBase)` for a Worker-hosted asset.
- `R2SoundFontLoader(fetchImpl?, models?, urlFor?)`, so a host can pass the
  models from the JSON manifest and resolve `/api/sound-engine/asset/{id}`.

`npm run manifest:write` regenerates the JSON from the exported registry, and
`test/r2-manifest.test.mjs` keeps the committed file and the registry in step.
`test/worker-sound-engine.test.mjs` exercises the Worker manifest, asset,
inventory and named-error routes with an in-memory R2 bucket. Sound Engine
tests pass 66/66. The browser bundle key is
`sound-engine.js?v=7446ce886993`.

The R2 object `SoundEngine/manifest.json` still needs to be uploaded once; the
public URL answers 404 until it is. The loader keeps the exported registry as
an offline fallback, so existing pages do not break before that upload.


## 2026-12-10 — articulation timing reaches Sound Engine

The Notation timeline now shortens `staccato` and `staccatissimo` notes and
raises velocity for `accent` and `marcato`. Sound Engine consumes the same
note-on/note-off schedule, so `buildPlaybackEvents` releases a staccato
quarter at 0.125 s at 120 BPM instead of 0.25 s. The modern integration test
asserts that release time.

## 2026-12-12 — Delayed score start for a Count Voice bar

`SoundEngine.play()` now accepts `startDelaySeconds`. It offsets every
scheduled event, including active controller state, by that amount and sets the
playback clock to the future, so the host can play a count-in before the score
without racing a `setTimeout`. Existing callers are unchanged; the option
defaults to zero. The Sound Engine suite is **68/68**; the Web bundle cache key
is `sound-engine.js?v=253a8a8458ce`.


## 2026-12-06 — Guitar technique marks reach the scheduler

The Notation timeline now publishes `techniqueEvents` for every guitar
technique. Sound Engine reads them in `buildPlaybackEventsFromTimeline()`:
a `bend` or `whammy-bar` schedules pitch-bend 0 -> `alter / 2` -> 0 across the
note, and `vibrato` schedules controller 1 (64 -> 0). The note scheduler also
applies the articulation-like marks: `dead-note` caps the note at 80 ms and
lowers velocity, `ghost-note` and `palm-mute` lower velocity, `let-ring`
extends the release, and a `hammer-on`/`pull-off`/`slide`/`tap` stop is softer
than its start. A chord receives the mark once per tone, so each tone keeps
its own string and fret.

Verification: Sound Engine **71/71**, including
`test/guitar-techniques.test.mjs`; Notation Engine **287/287**. The published
browser bundle is `sound-engine.js?v=8eb004f34951`.


## Current authoritative status — 2026-12-29

The sections above preserve historical implementation evidence. The current delivery path supersedes the earlier R2 loader and three-model registry:

- `RepoSoundFontLoader` loads the repository manifest at `Website/Sound/Sound Engine/assets/soundfonts/manifest.json` and resolves same-origin relative asset paths.
- The current registry contains only the acquired and license-verified MuseScore General SF2 asset. FluidR3 GM and MS Basic are not active models because their binaries and repository license evidence were not added.
- Loader verification includes HTTP status, exact byte count, SHA-256, streamed progress, and `AbortSignal` propagation. No SoundFont fetch starts on page render; browser hosts request it only from an explicit load/playback action.
- The browser consumers use `RepoSoundFontLoader`; the generated public bundle is `Website/Web/Web/sound-engine.js`.
- Stage 3 end-to-end evidence is recorded in [`Phase-3-End-to-End-Playback.md`](Phase-3-End-to-End-Playback.md). The full suite passed 81/81 using a generated small fixture for deterministic CI.
- The 215.6 MB production asset still exceeds the 25 MiB Cloudflare Pages/Workers static-asset limit. Production deployment therefore requires an approved same-origin large-file delivery architecture; the repository migration does not delete or modify historical R2 objects.
