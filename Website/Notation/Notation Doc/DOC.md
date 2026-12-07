# M Sharing Notation Engine — Work Record

## Phase 0 — Folders and baseline (2026-12-07)

**Status:** Complete.

### Technology

- Runtime: Node.js 24.22.3 (non-UI).
- Language: TypeScript 5.7.2, `strict`, `NodeNext`.
- Dev dependencies: `typescript` 5.7.2 and `@types/node` 22.10.2 (development only).
- Build: `tsc` to `dist/`.
- Test runner: Node's built-in `node --test`.
- Verification: `npm run verify` = typecheck + build + test.

### Folders

- `Website/Notation/Notation Engine/` — code, tests, fixtures, and `third_party/` (added in Phase 6).
- `Website/Notation/Notation Doc/` — this record and future evidence.
- `Website/Notation/Notation Plan/` — `NOTATION_ENGINE_PLAN.md`.

### Baseline

- The earlier Notation Engine files are removed from the working tree. They remain in git history (`4569873` and earlier) as reference only.
- The public entry point is `src/index.ts` and is intentionally empty; the public API is added in Phase 3.
- `npm install` was run once; `npm run verify` passes from a clean install.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 2 passed, 0 failed
```

### Next step

Phase 1 (music model, timing, validation) starts only after the owner says it is ready, per Section 11 of the plan.

## Phase 1 — Music model, timing, and validation (2026-12-07)

**Status:** Complete.

### Files

- `src/fraction.ts` — exact reduced fractions and arithmetic.
- `src/pitch.ts` — written/sounding pitch and deterministic transposition.
- `src/duration.ts` — written duration, dots, tuplets, and whole-note conversion.
- `src/model.ts` — `ScoreDocument`, parts, instruments, staves, measures, voices, events, marks, and diagnostics.
- `src/build.ts` — hand-authored fixture builders that compute durations and sounding pitches.
- `src/validate.ts` — stable diagnostics, exact timing checks, tie/ending/repeat/navigation checks.
- `src/serialize.ts` — deterministic, versioned JSON serialization and parsing.
- `src/index.ts` — the Phase 1 public surface (the formal public API contract is Phase 3).
- `test/fraction.test.mjs`, `test/timing.test.mjs`, `test/transposition.test.mjs`, `test/validation.test.mjs`, `test/serialization.test.mjs`, `test/helpers/fixture.mjs`.

### Implemented subset

- Score, parts, instruments, staves, measures, voices.
- Notes, rests, chords, and unpitched percussion events with stable IDs.
- Written pitch, sounding pitch, and transposing instruments.
- Exact whole-note fractions; dots; tuplets; written and effective duration.
- Ties, grace notes, dynamics, articulations, ornaments, lyrics, chord symbols.
- Clefs, key signatures, time signatures, tempo.
- Repeats, endings, segno/coda, D.C./D.S./Fine.
- Validation for duplicate/missing IDs, broken instrument and navigation references, bad or mismatched durations, measure overflow, voice overlap, invalid pitch/time/key/clef/tempo/tuplet/transposition/grace, unmatched ties, and ending/repeat relationships.
- Versioned JSON (`schemaVersion: 1`) with deterministic key order and a round-trip test.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 29 passed, 0 failed
```

The valid fixture covers a piano grand staff, a Bb clarinet (written C4 -> sounding Bb3), a percussion part, a tie, a quarter-note triplet, a chord, dynamics, lyrics, a chord symbol, a forward/backward repeat, and a D.S. navigation target. Validation returns no diagnostics for it. The same score serializes deterministically and round-trips.

### Limitations recorded for this phase

- File readers, the playback timeline, and rendering are not part of Phase 1.
- Grace notes are validated but excluded from measure overflow; their playback duration policy belongs to Phase 4.
- Ties are matched per staff and voice number across measures; chord-tone ties are matched by pitch.
- Time signatures are inherited per staff; a missing time signature uses 4/4 with a `MISSING_TIME_SIGNATURE` warning.
- Ending and repeat validation is structural; traversal order is Phase 4.
- `deserializeScore` catches top-level shape errors; typed semantic errors are reported by `validateScore`.

### Next step

Phase 2 (file-reading framework and MusicXML) starts only after the owner says it is ready, per Section 11 of the plan.

## Phase 2 — File-reading framework and MusicXML (2026-12-07)

**Status:** Complete.

### Files

- `src/read/types.ts` — `ReadResult`, `LossReport`, read limits, and stable diagnostic helpers.
- `src/read/xml.ts` — bounded XML parser (no DOM, no network) with entity, comment, CDATA, depth, node, and text limits.
- `src/read/zip.ts` — bounded ZIP reader for stored and deflated entries, unsafe paths, ZIP64, entry count, expansion size, and compression-ratio checks.
- `src/read/detect.ts` — content-based MusicXML / ZIP detection and `FORMAT_DETECTION_AMBIGUOUS`.
- `src/read/musicxml.ts` — MusicXML to `ScoreDocument` reader for the declared subset.
- `src/read/index.ts` — `readMusicFile`, `readMusicXml`, `readMxl`, and the read-result shape.
- `test/read-musicxml.test.mjs` and `test/fixtures/phase2.musicxml` — owned fixture and tests; `test/helpers/zip.mjs` builds `.mxl` archives for tests.

### Supported MusicXML subset

- Content detection for plain XML and `.mxl` ZIP archives; `META-INF/container.xml` rootfile; single-entry fallback with a warning.
- Safe intake: input size, XML depth/nodes/text, ZIP entry count/uncompressed size/compression ratio, unsafe archive paths, ZIP64 and unsupported methods.
- `score-partwise`; work/movement title; composer; part-list, part names, score instruments.
- Measures, divisions, key, time, clef per staff, `staves`, `transpose`, tempo.
- Notes, rests, chords, unpitched percussion; pitch; duration/type/dots; `time-modification`; ties; grace notes; stem, notehead, beam; lyrics; articulations; ornaments; unpitched instrument identity.
- Directions: dynamics, words, metronome, segno/coda, pedal, octave-shift, wedge, rehearsal; `sound` tempo, da-capo, dal-segno, to-coda, fine; harmony.
- Barlines: style, repeat, ending.
- Multi-voice measures with `backup`/`forward`; grand staff with per-staff clefs and measures.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 43 passed, 0 failed
```

The owned fixture covers a piano grand staff, a Bb clarinet (`<transpose>` written C4 -> sounding Bb3), percussion, ties, grace notes, a quarter-note triplet, chords, dynamics, words, metronome, segno/coda, pedal, octave-shift, wedge, rehearsal, harmony, lyrics, articulations, repeats, endings, and D.C./D.S./Fine controls. The same score read from `.xml` and from a deflated `.mxl` is deep-equal, with the same diagnostics and losses. Malformed XML, unsafe archive paths, over-nested XML, oversized input, ambiguous/missing roots, unsupported ZIP methods, and reader limits are covered by tests; the input bytes are checked to be unmodified.

### Limitations recorded for this phase

- `score-timewise` is detected but not read; it returns `UNSUPPORTED_MUSICXML_ROOT`.
- `<print>`, layout, measure-style, figured-bass, slurs, fermatas, part groups, and display-only details are loss-reported, not represented.
- A mid-part `<transpose>` change uses the first transposition and is loss-reported; a later `staves` increase is loss-reported.
- Attributes after notes are applied to the whole measure and loss-reported.
- ZIP64 and encrypted archives are not supported.
- MIDI, MuseScore, ABC, and MEI are Phase 5/8 work; the playback timeline is Phase 4.
- Grace-note playback duration and the display-sound consistency check are Phase 4/7 work.

### Next step

Phase 3 (public API) starts only after the owner says it is ready, per Section 11 of the plan.

## Phase 3 — Public API (2026-12-07)

**Status:** Complete.

### Files

- `src/index.ts` — the single public entry point and `PUBLIC_API_VERSION` /
  `SCORE_SCHEMA_VERSION` constants.
- `scripts/build-browser.mjs` — esbuild IIFE browser bundle.
- `Website/Notation/Notation Doc/API.md` — the public contract, versioning
  rules, and dependency/license record.
- `test/public-api.test.mjs` and `test/browser-build.test.mjs`.

### Public contract

- The package `exports` map contains only `"."`; tests and helpers import only
  `dist/index.js`.
- The documented root exports cover reading, the score model and builders,
  validation, serialization, and the read-result types.
- Public results are plain data. There is no permission, login, or caller
  check anywhere in the API.
- `PUBLIC_API_VERSION` is `0.3.0` and matches the package version;
  `SCORE_SCHEMA_VERSION` and `SCHEMA_VERSION` are `1`; `READER_VERSION` is
  `0.1.0`.
- `serializeScore` writes `schemaVersion: 1`; `deserializeScore` rejects any
  other version with `UNSUPPORTED_SCHEMA_VERSION`.
- `npm run build:browser` produces `dist/browser/notation-engine.js`, an IIFE
  bundle assigning `MSharingNotationEngine`. The browser test runs it in a VM
  with no `document` or `window`, reads plain MusicXML and `.mxl`, validates,
  serializes, and round-trips.

### Dependencies and licenses

- `fflate` `0.8.3` — MIT; runtime raw-DEFLATE decoder for `.mxl`.
- `esbuild` `0.28.2` — MIT; development-only browser bundler.

The core still has no DOM, window, network, audio, or UI dependency.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 48 passed, 0 failed
```

The suite now includes the Phase 1 model tests, Phase 2 reader tests, the
public-entry/import-contract tests, and the browser-bundle test. The browser
bundle is generated during `npm run test` and is not committed.

### Limitations recorded for this phase

- The playback timeline and rendering APIs are Phase 4/6/7 work; Phase 3
  exposes only the reading, model, validation, and serialization surface.
- The public API is versioned as `0.3.0`; it is not a production-stability
  claim for formats or engraving.
- The browser bundle is an IIFE global, not a package-manager browser build.

### Next step

Phase 4 (playback timeline and Sound Engine contract) starts only after the
owner says it is ready, per Section 11 of the plan.

## Phase 4 — Playback timeline (Sound Engine contract) (2026-12-07)

**Status:** Complete.

### Files

- `src/timeline/types.ts` — `PlaybackTimeline`, `TimelineEvent`,
  `TempoMapPoint`, `BuildTimelineOptions`, `TIMELINE_VERSION`.
- `src/timeline/build.ts` — traversal, tie merging, tempo map, and diagnostics.
- `src/timeline/index.ts` — timeline exports.
- `test/timeline.test.mjs` and `test/helpers/timeline.mjs`.
- `Website/Notation/Notation Doc/SOUND_ENGINE_CONTRACT.md`.

### Implemented

- Ordered `TimelineEvent`s with `sourceId`/`sourceIds`, `eventId`,
  `measureIndex`/`measureNumber`, exact `offset`/`scorePosition`, rounded
  `time`/`duration`, written and sounding pitch, part/staff/voice, iteration,
  marks, and `percussionIdentity`.
- Chords emit one event per tone; rests consume time but emit no event.
- Exact fractions for score positions and written durations; seconds rounded to
  9 decimal places.
- Tempo map from measure attributes and tempo directions; default 120
  quarter-note BPM with `DEFAULT_TEMPO` when no tempo is written.
- Tie chains merge into one event with summed sounding seconds and `sourceIds`.
- Repeats, first/second endings, D.C., D.S., To Coda, and Fine traversal from
  the first part's first staff, with hard visit and jump limits.
- Grace-note duration policy (`makeTime`/`stealTime*`, else 1/16 whole note).
- Transposing instruments keep written and sounding pitch; unpitched events
  keep a stable instrument identity and no guessed MIDI key.
- Dynamics, articulations, and ornaments are passed as data. The model and
  MusicXML reader gained optional `ornaments` arrays for this.
- No Sound Engine, WebAudio, audio, DOM, or network import exists in the
  timeline module.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 62 passed, 0 failed
```

Owned fixtures cover a tied note, a transposing instrument, a tuplet, a grace
note, a tempo change, a rest, a percussion part, a chord, repeats with
first/second endings, D.S./To Coda/Fine, a missing navigation target, an
unbounded traversal, default tempo, and determinism/input immutability. The
timeline is checked to be plain data and the timeline source is checked to have
no audio or Sound Engine import.

### Limitations recorded for this phase

- Navigation is read from the first part's first staff; all parts follow the
  same measure sequence by index.
- The supported repeat/ending shape is a repeat with a first ending that
  contains the backward repeat and a later ending after it. Nested repeats are
  loss-reported.
- A tie open at a repeat or navigation jump is cleared and reported as
  `TIE_ACROSS_NAVIGATION`.
- A note that spans a tempo change uses the tempo at its start; tie segments add
  their own sounding seconds.
- A score with validation errors returns an empty timeline.
- The timeline is data only; the Sound Engine owns synthesis, samples,
  articulation choice, velocity, humanization, effects, and audio scheduling.

### Next step

Phase 5 (MIDI reading) starts only after the owner says it is ready, per Section
11 of the plan.

## Phase 5 — MIDI reading (2026-12-07)

**Status:** Complete.

### Files

- `src/midi/types.ts` — `MidiFile`, tracks, notes, tempo/time/key events,
  controllers, program changes, markers.
- `src/midi/read.ts` — Standard MIDI File reader, tempo map, note pairing, and
  bounded diagnostics.
- `src/midi/index.ts` — MIDI exports.
- `test/midi.test.mjs` and `test/helpers/midi.mjs`.
- `Website/Notation/Notation Doc/MIDI_SCOPE.md`.

### Implemented

- Standard MIDI File formats 0 and 1; ticks-per-quarter division; track chunks.
- Variable-length delta times and running status.
- Tempo, time-signature, key-signature, track-name, and marker meta events.
- Note on/off pairing with FIFO handling of overlapping notes; note-on velocity
  0 as note off.
- Program changes, bank select (CC 0/32), controller data, and all-notes-off.
- Notes with stable IDs, ticks, absolute start/end times, duration,
  program/bank identity, velocity, and release velocity.
- Tempo map with absolute seconds; tempo changes integrated across note spans.
- Bounded input/track/event/tick limits and stable diagnostics/loss reports.
- `readMidiFile`, `readMusicFile` content detection, and `ReadResult.midi`.
- MIDI never becomes a `Score`; the result has no score and the reader imports
  nothing from the Sound Engine, WebAudio, audio, DOM, or network.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 72 passed, 0 failed
```

Owned fixtures cover format 0, format 1, tempo/time/key changes, running status,
program changes, bank select, controller changes, overlapping notes, unmatched
note offs, unterminated notes, malformed/truncated input, format 2, SMPTE
division, reader limits, SysEx, pitch bend, aftertouch, determinism, and input
immutability.

### Limitations recorded for this phase

- MIDI format 2 and SMPTE division are rejected.
- SysEx content, pitch bend, aftertouch, and text/lyric/instrument-name meta
  events are reported as losses, not represented.
- Sustain (CC 64) is recorded but not applied to note lengths.
- Note pairing is FIFO for overlapping notes on the same track/channel/pitch.
- MIDI is never converted to notation; spelling, voices, clefs, beaming, and
  quantization remain host decisions.
- Controllers are data; the host decides how they affect playback.

### Next step

Phase 6 (notation geometry with SMuFL and Bravura) starts only after the owner
says it is ready, per Section 11 of the plan.

## 2026-12-07 — Existing Editor import connection (connection-only slice)

**Status:** Implemented without adding a new notation parser or renderer.

The deployed Writer Notation Editor now exposes an **Open local music file** control. It routes the selected browser `File` to the existing Web host `openLocalFile()` flow, which already calls the existing host-side Notation Engine `parseMusicXml()` function and the existing engraving/layout/SVG path. Files remain local to the browser; no upload request was added.

Raw `.xml` and `.musicxml` are accepted by the existing Editor importer. The standalone engine now also has a completed Phase 5 MIDI reader on current `main`, but MIDI is intentionally a data-only reader result and is not converted to a Score or notation by the existing Editor; no new conversion or rendering implementation was added in this slice. `.mxl` and `.mid`/`.midi` therefore continue to receive the existing Editor diagnostics until an existing host connection for those formats is available.

### Verification

- Current remote-main Notation Engine evidence: `npm run verify` **72 passed, 0 failed**.
- `node --check` passed for the changed Editor and Writer workspace modules.
- The Writer workspace source and Web-root mirror were synchronized for the new picker connection.
- The standalone rendering replacement remains intentionally pending; this record does not claim that the standalone Phase 6/7 renderer is now used by the Editor.

## Phase 6 — Notation geometry with SMuFL and Bravura (2026-12-07)

**Status:** Complete.

### Files

- `third_party/bravura/` — pinned Bravura 1.482 OTF, SMuFL metadata, license,
  font log, notice, and `SOURCE.json` with SHA-256 checksums.
- `scripts/convert-bravura.mjs` — deterministic local conversion of selected
  outlines to SVG path data.
- `scripts/check-bravura.mjs` — checksum, license-file, conversion, and
  no-remote-reference verification.
- `src/geometry/bravura-data.ts` — generated glyph data (committed).
- `src/geometry/glyphs.ts`, `staff.ts`, `note.ts`, `beam.ts`, `curve.ts`,
  `marks.ts`, `lyrics.ts`, `build.ts`, `index.ts`.
- `test/geometry.test.mjs`.
- `Website/Notation/Notation Doc/BRAVURA_LICENSE.md` and the exact
  `BRAVURA-OFL-1.1.txt` / `BRAVURA-FONTLOG.txt` copies.

### Acquisition and verification

- Bravura 1.482 was downloaded once from the official release, and the SMuFL
  `glyphnames.json` from commit `7704220a5ff4c06d9a487994a552ddb5acfbf145`.
- The original files, license text, copyright and Reserved Font Name notice, and
  SHA-256 checksums are committed.
- `npm run glyphs:check` verifies checksums, required license files, the
  committed generated data against a fresh conversion, and that `src/` has no
  remote reference.
- `npm run verify` includes `glyphs:check`; build, tests, and verification need
  no network.

### Implemented

- SMuFL-name glyph access with codepoint lookup, advances, bounding boxes,
  anchors, engraving defaults, and SVG paths in staff spaces.
- Staff coordinate conventions: y-up, one staff space per unit, five lines from
  y=2 to y=-2; clef placement and pitch-to-staff-position for G, F, C,
  percussion, and TAB clefs.
- Noteheads, stems (SMuFL anchors), flags, augmentation dots, accidentals,
  rests, and ledger lines.
- Beam segments, tie/slur curve geometry, articulation/dynamic/ornament/fermata
  glyphs, and lyric placement.
- `buildNotationGeometry` for single staff, grand staff, multiple voices,
  beams, rests, accidentals, ties, dynamics, articulations, and lyrics.
- Bounded diagnostics: `MISSING_GLYPH`, `MISSING_STEM_ANCHOR`,
  `UNSUPPORTED_NOTEHEAD`, `UNSUPPORTED_ACCIDENTAL`, `UNSUPPORTED_FLAG`,
  `UNSUPPORTED_REST`, `UNSUPPORTED_ARTICULATION`, `UNSUPPORTED_DYNAMIC`,
  `UNSUPPORTED_ORNAMENT`, `BEAM_INSUFFICIENT_STEMS`, `BEAM_ZERO_WIDTH`,
  `CURVE_ZERO_WIDTH`, `ACCIDENTAL_COLLISION`, and `LEDGER_LINE_OVERFLOW`.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  glyphs:check -> pass
  test -> 82 passed, 0 failed
```

Owned tests cover glyph data and anchors, staff placement, noteheads, stems,
flags, dots, accidentals, rests, ledgers, beams, ties, slurs, articulations,
dynamics, ornaments, fermatas, lyrics, a single staff, a grand staff with two
voices, accidental collisions, ledger overflow, unsupported symbols,
determinism, and the no-DOM/no-network/no-Sound-Engine boundary.

### Limitations recorded for this phase

- The glyph set is a bounded Phase 6 subset, not the full Bravura font. A
  requested glyph outside it gives `MISSING_GLYPH`.
- Horizontal positions in `buildNotationGeometry` are inspection placeholders;
  measure and system spacing is Phase 7.
- The score model has no slur element, so the builder returns no slurs;
  `slurGeometry` is implemented and tested for Phase 7.
- Time and key signature glyphs are available in the data, but the Phase 6
  builder does not yet compose key/time signature blocks.
- Collision and overflow checks cover the tested accidental and ledger cases
  only; no broader collision or clipping claim is made.
- Lyrics use a text placement; the text font policy remains open.
- The original Bravura font is retained; generated paths are attributed to
  Bravura 1.482 under the recorded SIL OFL 1.1 provenance.

### Next step

Phase 7 (layout, SVG, and display-sound consistency) starts only after the owner
says it is ready, per Section 11 of the plan.

## 2026-12-07 — Canvas ownership correction

The Editor-local picker added in the previous connection slice was removed after tracing the existing flow. `notation-lab.js` already accepts MusicXML/MXL/MIDI extensions, stores the selected local `File` in the existing IndexedDB handoff, and navigates to `notation-editor.html`; the Editor consumes and deletes that handoff. A second picker inside the Editor was duplicate UI and was not part of the Notation Engine boundary.

The Editor workspace now leaves the score-page region as the notation canvas. The title/empty-placeholder panel and duplicate file action are not used as canvas content. This is a UI ownership correction only; no new parser, renderer, or file transport was added.

## Phase 7 — Layout, SVG, and display-sound consistency (2026-12-07)

**Status:** Complete.

### Files

- `src/layout/types.ts`, `src/layout/layout.ts`, `src/layout/index.ts` —
  `LayoutOptions`, pages, systems, staff placements, measure coordinates, and
  justified/non-justified layout.
- `src/svg/render.ts`, `src/svg/index.ts` — deterministic SVG with page frames,
  staff lines, glyphs, source references, semantic labels, and text fallback.
- `src/consistency.ts` — display-sound consistency check.
- `test/layout-svg.test.mjs`.

### Implemented

- Deterministic measure widths from event duration and marks.
- System breaking, page breaking, page margins, staff groups (including grand
  staff), and multi-part systems.
- Justified and non-justified horizontal placement.
- Overflow diagnostics: `MEASURE_OVERFLOW`, `SYSTEM_OVERFLOW`,
  `PAGE_OVERFLOW`, plus `MEASURE_COUNT_MISMATCH` and `EMPTY_SCORE`.
- SVG output with `data-page`, `data-system`, `data-source-id`, `data-glyph`,
  semantic `<title>` labels, and `data-text-fallback` lyrics.
- `checkDisplaySoundConsistency` by written source ID; a tie is one timeline
  event with both source IDs, and rests produce no timeline event.
- A fixture with 12 measures, a piano grand staff, a second violin part, two or
  more systems, and two or more pages; each measure appears once and in order.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  glyphs:check -> pass
  test -> 87 passed, 0 failed
```

Owned tests cover multi-system/multi-page layout, measure order, page bounds and
margins, staff groups, justified and non-justified placement, overflow
diagnostics, deterministic SVG, source references, text fallback, and the
display-sound consistency check with a tie and a rest.

### Limitations recorded for this phase

- Page size is fixed by the options; an oversized system is reported rather
  than growing the page.
- Measure widths use a deterministic duration/mark heuristic, not a full
  engraving collision solver.
- The SVG text fallback is a plain text family (`serif` by default); the final
  text-font policy remains a host decision.
- The score model still has no slur element, so slurs are not emitted by the
  score renderer; `slurGeometry` remains available for a future model extension.
- Display-sound consistency compares written source IDs; repeated performances
  reuse the same written source ID.
- No broader collision or clipping claim is made beyond the tested fixtures.

### Next step

Phase 8 (MuseScore, ABC, and MEI readers) starts only after the owner says it is
ready, per Section 11 of the plan.

## Phase 8 — More formats: MuseScore, ABC, and MEI (2026-12-07)

**Status:** Complete.

### Files

- `src/read/reader-score.ts` — shared canonical-score construction for the
  bounded reader subsets. It builds model objects; it is not a format parser.
- `src/read/musescore.ts` — `.mscx` XML and `.mscz` archive reader.
- `src/read/abc.ts` — ABC text reader.
- `src/read/mei.ts` — MEI XML reader.
- `src/read/detect.ts`, `src/read/index.ts`, `src/read/types.ts` — content
  detection, dispatch, format/container types, and ABC intake limits.
- `test/fixtures/phase8/shared.{mscx,abc,mei}`.
- `test/read-phase8.test.mjs`.

### Supported subsets

- **MuseScore:** one part, one staff, one voice; `Chord`/`Rest`,
  `durationType` and `dots`, MIDI `<pitch>`, `KeySig`, `TimeSig`, `Clef`,
  `Tempo`, lyrics, and articulations. Multi-part, multi-staff, multi-voice, and
  unsupported elements are reported as losses. `.mscz` reads one `.mscx` entry
  selected by sorted name.
- **ABC:** `X/T/C/M/L/Q/K` headers; notes, rests, chords, accidentals, octave
  marks, and common duration suffixes. Voices, lyrics, repeats, decorations,
  and unsupported durations are reported as losses. One voice is read.
- **MEI:** one score/section/staff/layer; `note`, `rest`, `mRest`, `space`, and
  `chord`; `pname`, `oct`, `accid`, `dur`, `dots`, `tie`, and articulation;
  `scoreDef` key/meter/clef/tempo. Multi-staff and grouping constructs are
  reported as losses.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  glyphs:check -> pass
  test -> 97 passed, 0 failed
```

The Phase 8 fixtures use the same musical content in all three formats. Their
scores compare equal for the shared fields: title, instrument/part/staff,
clef/key/time/tempo, measures, notes, rests, chords, written durations, and
positions. The `.mscz` fixture and its extracted `.mscx` produce the same score,
diagnostics, and losses; changing archive entry order does not change the
result. Detection is by content, including when the filename extension is wrong.
Malformed input, XML depth/node limits, input size, ABC line limits, and reader
measure/event limits are covered.

### Limitations recorded for this phase

- These are bounded subsets, not full-format support. Unsupported constructs
  are reported in `losses`; they are not silently converted.
- MuseScore/MEI multi-part, multi-staff, and multi-voice content is reduced to
  the first supported part/staff/voice with a loss.
- ABC reads one voice; lyrics, repeats, decorations, and tuplets are losses.
- MuseScore pitch spelling comes from MIDI pitch, so enharmonic spelling is
  approximate for accidentals.
- `.mscz` style files and other archive entries are ignored.
- No MuseScore source code, tests, or fixtures were copied. The reader parses
  the file format directly.
- Transposition, grace notes, tuplets, and full notation semantics remain
  outside these readers until their own reviewed scope.

### Next step

Phase 9 (quality hardening and release) starts only after the owner says it is
ready, per Section 11 of the plan.

## Phase 9 — Quality hardening and release (2026-12-07)

**Status:** Complete.

### Files

- `scripts/check-style.mjs` — LF/UTF-8/final-newline/trailing-whitespace/tab
  policy and a no-console-output check for `src/`.
- `scripts/release-check.mjs` — root export, `dist/` artifacts, npm pack
  contents, public API version, runtime dependency list, and remote-reference
  check.
- `scripts/benchmark.mjs` — measured small/medium/large performance budgets.
- `test/property.test.mjs` — exact fraction arithmetic, deterministic
  serialization/round-trip, timeline/geometry/layout/SVG determinism.
- `test/golden.test.mjs` and `test/fixtures/golden/phase2.json` — golden hashes
  for the canonical fixture.
- `test/fuzz.test.mjs` — random/malformed input and resource-limit checks.
- `test/a11y.test.mjs` — labelled SVG, description, text fallback, and reading
  order.
- `Website/Notation/Notation Doc/FORMAT_SUPPORT.md`,
  `PERFORMANCE.md`, and `DEPENDENCIES.md`.

### Verification

```text
npm run verify
  lint/style -> pass
  typecheck -> pass
  build -> pass
  glyphs:check -> pass
  test -> 104 passed, 0 failed
  release:check -> pass
```

Measured performance is recorded in `PERFORMANCE.md`; the benchmark command
fails if any operation exceeds its published budget. Small/medium/large scores
are measured for serialization, timeline, geometry, layout, SVG, and
display-sound consistency. No performance compliance is claimed without those
measurements.

The SVG now carries `role="img"`, an `aria-label`, a `<title>`, a `<desc>`,
`focusable="false"`, per-note/rest `role="group"` and `aria-label`, and a
monotonic `data-reading-order`.

### Format matrix and limitations

`FORMAT_SUPPORT.md` lists each format's direction, fidelity, supported fields,
known losses, fixtures, and verification command. `DEPENDENCIES.md` records
runtime/development dependencies and provenance. The release remains a bounded
engine: no writing/export, PDF, audio, video, or full-format guarantee is
claimed. The reader subsets and their losses are documented in the matrix and
in the Phase 8 record.

### Release state

- Package version and public API version: `1.0.0`.
- Package export: one root entry point; npm package contains `dist/` only.
- Reproducible install command: `npm ci`, then `npm run verify`.
- Working tree and release commands pass as recorded above.

### Next step

Release review and owner acceptance. Further formats or programmatic score
changes require a new scoped phase and gate.

## 2026-12-07 — Standalone browser bundle published for the Editor Open flow

**Status:** Implemented and verified. The canonical browser build now has an explicit Web-root sync step: `npm run web:sync` runs `build:browser` and copies `dist/browser/notation-engine.js` to `Website/Web/Web/notation-engine-public.js`. The IIFE exposes `MSharingNotationEngine`; the Editor uses its file reader, validator, SVG renderer, and display/sound consistency check for local file imports. `test/web-bundle-parity.test.mjs` fails if the Web-root runtime differs byte-for-byte from the canonical generated bundle.

The browser-build regression proves that a MusicXML file can be read and rendered with stable note `data-source-id` references and that a known-valid MusicXML fixture passes display/sound consistency through the browser API. A complex legacy fixture with repeat/navigation jumps is intentionally not used to assert consistency success because the timeline correctly reports its traversal-limit diagnostic; production Open still renders the notation and presents consistency diagnostics rather than silently claiming agreement.

### Verification

- `npm run verify`: **105 passed / 0 failed**, including Phase 9 quality, accessibility, property, fuzz, release checks, browser build and Web-root parity.
- Chromium confirmed MusicXML, ABC, MEI, MuseScore `.mscx`, and archived `.mscz` local files reach the Editor Canvas through the 1.0.0 standalone bundle; the IndexedDB handoff is consumed, accessible source-addressed notation renders, and no file is uploaded.


## 2026-12-07 — Standalone Engine source removed at owner's request

**Status:** The standalone package is removed; only the Bravura/SMuFL source assets and their notices remain in `Notation Engine/third_party/bravura/`.

At the owner's direction, the Engine source, package metadata, build scripts, tests, fixtures, generated TypeScript glyph data, and standalone Web bundle were removed. The original Bravura font, SMuFL metadata, OFL license, notice, font log, and provenance record were retained. The earlier Phase 0–9 and browser-integration entries are historical records of code that has since been removed; the package cannot currently be built or verified. The Web Editor has returned to its separate legacy host-side renderer. The previously reported blank-canvas case remains an import rejection when MIDI is selected, not a failure to draw an accepted score.
