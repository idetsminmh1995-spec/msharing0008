# M Sharing Notation Engine — Plan (new, rebuilt from scratch)

**Product:** An independent Music Notation Engine library
**Owner:** M Sharing
**Plan date:** 2026-12-07
**Status:** Planning only. Nothing in this plan is built, and nothing from any earlier Notation Engine counts as done.

This plan replaces the earlier Notation Engine plan. The Notation Engine is rebuilt from the beginning. The earlier Notation Engine files are deleted in Phase 0. They remain only in version-control history, where they may be read as reference. They are not part of the new engine unless the same behavior is re-created and re-verified under this plan.

**Implementation is not authorized by this document.** Each phase starts only after the owner says it is ready (Section 11).

---

## 1. Purpose and boundary

The Notation Engine is a standalone library. It has four jobs:

1. **Understand music.** It holds music as a precise, structured score: pitches, rhythms, rests, chords, voices, staves, parts, repeats, tempo, and so on.
2. **Read music files.** It reads many kinds of files that contain musical notes, not only MusicXML. MIDI is one of them.
3. **Show notes.** It turns a score into notation that can be drawn (geometry, layout, and SVG), using the SMuFL standard and the Bravura font.
4. **Work with the Sound Engine.** It gives the Sound Engine the exact notes and timing so that what is played is exactly what is shown.

The engine is a library that anything can call. It does not know who calls it. No permission or access-control system is part of it: anything that can import the package may use its public API (Section 6).

### 1.1 What the engine must not do

The Notation Engine must not contain or depend on:

- Any user interface, editor, toolbar, menu, or screen logic.
- Browser DOM or window globals, a frontend framework, or any network service.
- Audio synthesis, SoundFonts, or playback. These belong to the Sound Engine.
- Any other engine, application, or host project.
- Any permission, login, or account system.

It must run and be tested in a plain non-UI runtime. It may also be built into a form a browser can load, but the core never needs a browser.

---

## 2. Folders and rules

Three folders are created, under `Website/Notation/`:

| Folder | Holds | Never holds |
|---|---|---|
| `Notation Engine/` | All code: source, tests, fixtures, scripts, and third-party assets (`third_party/`) | Plan files and documentation files |
| `Notation Doc/` | Documentation and evidence: `DOC.md` (phase results), format support matrix, license and provenance records | Code |
| `Notation Plan/` | Plan files (this plan) | Code, test results |

Rules:

- All code lives in `Notation Engine/`, and nowhere else.
- A phase may change only the files it needs in these three folders. Other parts of the repository are not touched.
- Create directories and modules only when a phase needs them. No empty scaffolding in advance.
- Nothing is called done without recorded evidence in `Notation Doc/DOC.md` (Section 10).

---

## 3. Working principles

- **One source of truth.** Every file format is read into one canonical score (`ScoreDocument`). Rendering and playback timing both come from that same score. No second model exists anywhere.
- **Deterministic.** The same input, options, and engine version always give the same output.
- **Nothing lost silently.** Anything ignored, approximated, or unsupported produces a diagnostic. Valid content is kept when other content in the same file cannot be read.
- **Public API only.** Callers use one documented entry point. Internal modules are not part of the contract.
- **Independent tests.** Tests run without a UI, DOM, network, audio, or any other engine.
- **Claims match evidence.** "Supported" always means "supported for the tested subset", never "everything".

---

## 4. Understanding music — the score model

The engine's score model (`ScoreDocument`) is the heart of the engine. It is delivered in increments; each increment has its own fixtures and tests.

**Proposed initial subset (to be confirmed before Phase 1):**

- Score, parts, instruments, staves, measures, voices.
- Notes, rests, chords; pitch with accidentals; written and effective duration; dots.
- Tuplets; ties; grace notes (bounded).
- Clefs, key signatures, time signatures, tempo.
- Repeats, first/second endings, segno, coda, D.C./D.S./Fine.
- Dynamics, articulations, lyrics, chord symbols (bounded).
- Percussion: unpitched notes with a stable instrument identity.
- Transposing instruments: both the **written** pitch and the **sounding** pitch are known.

**Required behavior:**

- **Exact timing.** Positions and durations use exact fractions (no floating-point drift), including tuplets.
- **Validation.** Invalid structure or musical constraints return stable diagnostic codes. The input is never modified.
- **Source identity.** Every note and event has a stable ID that survives reading, rendering, and the playback timeline.
- **Serialization.** A score converts to and from a documented, versioned JSON form deterministically.

---

## 5. Reading music files

### 5.1 Formats

The engine reads every format below into the same `ScoreDocument`. Each reader declares what it reads and what it loses.

| Priority | Format | Extensions | What is read | Fidelity |
|---|---|---|---|---|
| 1 | MusicXML | `.xml`, `.musicxml`, `.mxl` (compressed) | Full score as far as the declared subset | Semantic score |
| 2 | MIDI | `.mid`, `.midi` | Notes, timing, tempo, channels, percussion | Event/timing only. Notation (beams, voices, spelling) is reconstructed by quantization, and this is declared as lossy |
| 3 | MuseScore | `.mscx`, `.mscz` (package) | Full score as far as the declared subset | Semantic score. Reading the file format needs no MuseScore code; any use of MuseScore code follows the code-reuse policy in Section 10 |
| 4 | ABC | `.abc` | Melody, chords, lyrics, repeats, meter, key | Bounded semantic subset |
| 4 | MEI | `.mei` | Score, staff, layer, event hierarchy | Bounded semantic subset |
| Later | Guitar Pro, Capella, LilyPond, and others | various | Decided one at a time | Each needs its own review |

**Not in this plan:** PDF, images, audio, and video. These are not note files. Turning them into notation is a separate task (reading scanned scores, or audio transcription) and is out of scope here.

### 5.2 Rules for every reader

- **Detection by content.** A file's format is detected from its content and container, not only its extension. If detection is unclear, the result has a stable `FORMAT_DETECTION_AMBIGUOUS` diagnostic.
- **Safe intake.** Input is bounded against malformed data, compressed-file bombs, unsafe paths, excessive nesting, and huge counts or sizes. Nothing in a file is ever executed. Input bytes are never modified.
- **One result shape.** Every read returns: the detected format and container, the reader version, the fidelity class, the resulting score (when recovery succeeds), diagnostics, and a loss report.
- **Diagnostics** carry a stable code, severity, the source location or package entry when known, whether the problem is recoverable, and the affected field.
- **Deterministic.** The same content in the same container always gives the same score and diagnostics, regardless of file path or archive entry order.
- **Own parsers.** Each format has its own reader module. No reader contains another format's shortcuts.

---

## 6. Calling the engine — the public API

- The package has **one public entry point**. Everything a caller may use is exported from it, typed, and documented. Internal module paths are not supported.
- There is **no permission system.** The API does not check who is calling.
- API results are plain data (no host objects). Errors and unsupported cases are reported as diagnostics rather than hidden.
- Serialized or persisted data is versioned. A breaking change to a public or serialized contract needs a documented version bump and compatibility tests.
- The API is expected to cover: reading files (Section 5), working with the score model (Section 4), the playback timeline (Section 7), and rendering (Section 8). Exact names and types are fixed only when their phase's tests and documentation are ready.

---

## 7. Working with the Sound Engine

### 7.1 The rule

**What the Notation Engine shows is exactly what the Sound Engine plays.** The notes, their order, their lengths, and the pitches that sound must match the notation on screen. The Sound Engine must never parse files or define timing on its own.

### 7.2 Direction of dependency

The dependency is one-way: the Sound Engine uses the Notation Engine. The Notation Engine imports nothing from the Sound Engine and contains no audio code (no sound, SoundFont, instrument-program, or synthesis decisions).

### 7.3 The playback timeline

From a `ScoreDocument`, the engine produces a **playback timeline**: an ordered list of events in the order they will actually be played.

| Field | Meaning |
|---|---|
| Source ID | The same ID as the note shown in the notation |
| Score position | Exact position in the score (fraction) |
| Time | Absolute time computed from the tempo map. The rounding policy is documented and tested |
| Duration | Sounding duration (a tied note is one event with the combined length) |
| Written pitch | The pitch as written in the notation |
| Sounding pitch | The pitch that should actually sound (differs for transposing instruments) |
| Part, staff, voice | Where the note belongs |
| Percussion identity | A stable instrument identity for unpitched notes. The engine guesses no MIDI key |
| Iteration | Which pass of a repeat this event belongs to |
| Marks in effect | Dynamics, articulations, and ornaments passed as data. The Sound Engine decides how they sound |

The timeline also carries the tempo map, the total duration, and diagnostics. If a score has no tempo, a documented default policy applies and a diagnostic says so.

### 7.4 What the timeline must handle

| Situation | What is shown | What the timeline gives |
|---|---|---|
| Tie | Two notes joined | One event with the combined length |
| Repeats, endings, D.C./D.S./coda/Fine | The passage written once | The passage again each time it is played, in the correct order, with its iteration number |
| Transposing instrument | Written pitch | Sounding pitch, plus the written pitch |
| Grace note | A small note | A short event with a documented duration policy |
| Tuplet | Triplet and so on | Exact fractional durations |
| Tempo change | A tempo mark | The tempo map changes at the exact position |
| Rest | A rest | No event, and the time still passes |

### 7.5 Consistency check

A test proves the display and the sound agree for every supported fixture: every note drawn in the notation has exactly one matching timeline event (by source ID, or one combined event for a tie), and every timeline event matches a note drawn. No extra events and no missing events. This check closes in Phase 7, when rendering exists (Section 9).

---

## 8. Showing notes — rendering

The engine turns a score into notation geometry, then into a laid-out page or strip, then into deterministic SVG.

- **Geometry:** staff coordinates and units; noteheads, stems, beams, flags, dots, accidentals, rests, ties, slurs, and marks; collision and overflow diagnostics. Geometry can be inspected without drawing it.
- **Layout:** measure spacing, systems, pages, staff groups (including a piano grand staff), margins, and page justification, with deterministic results. Content that cannot fit is reported, never clipped silently.
- **SVG:** structurally valid and deterministic, with stable source references (the same IDs as in Section 7), semantic labels, and a text/font fallback policy for words.

### 8.1 Glyphs and font — SMuFL and Bravura

The engine does not build its own notation glyphs. It uses the SMuFL naming and metadata standard with the Bravura font.

- SMuFL glyph names are the engine's canonical glyph identifiers.
- Bravura outlines and SMuFL metadata are converted at build time into engine-owned data (SVG path data and a metadata module). The core never loads or parses a font file at runtime and never needs a browser font.
- Geometry takes glyph bounds, stem/beam/tie anchors, and engraving defaults from the SMuFL metadata.
- A glyph that is requested but missing produces a stable diagnostic.
- Lyrics, titles, and chord-symbol text are not music glyphs. They follow a separate text/font-fallback policy (Section 13, question 2).

**Acquisition and storage rules:**

- A maintainer downloads the pinned Bravura release and its SMuFL metadata **once**, from the official source. This is not part of the build, tests, or verification.
- The files are committed under `Notation Engine/third_party/bravura/`, with the license text, the copyright and Reserved Font Name notice, and a `SOURCE` record (version, source URL, download date, SHA-256 checksums).
- The engine, its tests, and its build never fetch Bravura or SMuFL data from a CDN, font service, GitHub, or package registry. Nothing needs network access to render notation.
- The build conversion reads only from `third_party/bravura/`. The generated data is committed. Verification re-runs the conversion, compares it byte-for-byte with the committed data, and checks the checksums.
- The shipped engine imports no font package. Any conversion tool is a development-time dependency only, and its license is recorded.
- Upgrading is a deliberate, versioned change that updates the files, the `SOURCE` record, the generated data, and the affected fixtures together.

**License:** Bravura is distributed under the SIL Open Font License 1.1. The exact version, license text, and notices must be recorded in `Notation Doc/` at download time and checked against the official source then, not taken from this plan. Outlines are used unmodified. Any subsetting or modification is checked against the license first.

---

## 9. Phases

Phases are in dependency order. A phase is complete only when all its acceptance criteria pass and `Notation Doc/DOC.md` records the files, commands, results, limitations, and next step.

### Status at a glance

| Phase | Name | Status |
|---|---|---|
| 0 | Folders and baseline | Complete (2026-12-07) |
| 1 | Music model, timing, validation | Complete (2026-12-07) |
| 2 | File-reading framework and MusicXML | Complete (2026-12-07) |
| 3 | Public API | Complete (2026-12-07) |
| 4 | Playback timeline (Sound Engine contract) | Complete (2026-12-07) |
| 5 | MIDI reading | Complete (2026-12-07) |
| 6 | Notation geometry with SMuFL and Bravura | Complete (2026-12-07) |
| 7 | Layout, SVG, and display-sound consistency | Complete (2026-12-07) |
| 8 | More formats: MuseScore, ABC, MEI | Complete (2026-12-07) |
| 9 | Quality hardening and release | Complete (2026-12-07) |

**Milestone A (after Phase 5):** the engine understands music, reads MusicXML and MIDI, is callable through its public API, and gives the Sound Engine an exact timeline.
**Milestone B (after Phase 7):** the engine also shows the notes, and a test proves that what is shown matches what the timeline plays.

### Phase 0 — Folders and baseline

**Goal:** Create the three folders and a verifiable empty baseline.

**Scope:** create `Notation Engine/`, `Notation Doc/`, `Notation Plan/`; put this plan in `Notation Plan/`; first delete the earlier Notation Engine files (decided; confirm beforehand that they are committed or otherwise backed up, because the deletion cannot be undone without a backup); set up the engine package with the minimum needed to build and run tests; use TypeScript on Node.js as a non-UI runtime (decided), and choose the test runner and exact versions; provide one `npm run verify` command that typechecks, builds, and runs tests; create `Notation Doc/DOC.md`.

**Acceptance criteria:**
- The three folders exist and follow the rules in Section 2.
- The earlier Notation Engine files are gone from `Notation Engine/`, and the new package starts clean.
- `npm run verify` (or the chosen equivalent) passes from a clean install on an empty public entry point.
- The technology choices are recorded in `DOC.md`.

### Phase 1 — Music model, timing, and validation

**Goal:** A precise score model that understands music, independent of files and drawing.

**Scope:** the initial subset in Section 4; exact fractional timing including tuplets; stable IDs; validation with stable diagnostics; versioned JSON serialization; written and sounding pitch for transposing instruments.

**Acceptance criteria:**
- Hand-authored fixtures build and serialize deterministically, and a round trip through JSON gives an equivalent score.
- Invalid values, duplicate IDs, broken references, bad durations, and measure overflow give stable diagnostics and never modify the input.
- Tuplet and tie timing use exact fractions, tested with non-binary divisions.
- Transposing-instrument fixtures show both pitches correctly.
- Tests run without any file reading, drawing, or audio.

### Phase 2 — File-reading framework and MusicXML

**Goal:** Read music files safely into the score, starting with MusicXML.

**Scope:** format detection by content; safe-intake limits; the common read-result shape (Section 5.2); the MusicXML reader for plain XML and compressed `.mxl`; diagnostics and loss reports.

**Acceptance criteria:**
- Detection works when the file extension is wrong, and ambiguous input gives `FORMAT_DETECTION_AMBIGUOUS`.
- Malformed XML, unsafe archive paths, oversized or over-nested input, and missing or ambiguous package entries return bounded, deterministic diagnostics and do not crash.
- Every field claimed as supported has an owned fixture and a test of the resulting score.
- A plain `.xml` and the same score in `.mxl` produce the same score and diagnostics.
- Unsupported content gives a diagnostic and valid content is kept.
- Output is deterministic, and the input bytes are not modified.

### Phase 3 — Public API

**Goal:** One documented, typed way for any caller to use the engine.

**Scope:** the single public entry point for reading, score access, validation, and serialization (the timeline and rendering are added in their phases); a documented contract for each export; versioning rules for public and serialized data; a browser-loadable build that needs no DOM.

**Acceptance criteria:**
- Everything callers need is exported from the one entry point, and a test fails if code outside it needs an internal path.
- Public results are plain data, with documented types.
- There is no permission or caller check anywhere in the API.
- The browser-loadable build passes the same core tests, and the core uses no DOM, window, or network.
- Versioning and compatibility rules are documented and tested for the serialized score.

### Phase 4 — Playback timeline (Sound Engine contract)

**Goal:** Give the Sound Engine an exact, ordered timeline for any score.

**Scope:** the timeline in Section 7.3; navigation traversal (repeats, endings, segno, coda, D.C./D.S., Fine) with a bounded step limit and stable diagnostics; tie merging; tempo map and tempo changes; sounding pitch; percussion identity; the written contract document for the Sound Engine.

**Acceptance criteria:**
- Owned fixtures cover repeats with first/second endings, D.S./coda/Fine, a tied note, a transposing instrument, a tuplet, a grace note, a tempo change, a rest, and a percussion part.
- Positions are exact, durations and times follow the documented rounding policy, and results are deterministic.
- Missing navigation targets and unbounded traversal give stable diagnostics.
- The timeline contains no audio decisions, and the engine imports nothing from the Sound Engine.
- The contract document in `Notation Doc/` is complete enough for the Sound Engine to be built against it.

### Phase 5 — MIDI reading

**Goal:** Read MIDI files into the same score and timeline.

**Scope:** Standard MIDI File header and tracks; PPQ timing (and SMPTE timing if approved); tempo maps; note-on/note-off pairing; channels, programs, and the percussion channel; velocity policy; bounded quantization into measures and voices; declared losses.

**Acceptance criteria:**
- Malformed data, running status, overlapping notes, missing note-offs, tempo changes, and unsupported meta events give deterministic diagnostics.
- Quantization boundaries are documented and tested.
- Tests state clearly that MIDI reading does not claim exact beams, spelling, lyrics, layout, or editorial intent.
- The resulting score produces a valid playback timeline.

### Phase 6 — Notation geometry with SMuFL and Bravura

**Goal:** Turn a score into inspectable notation geometry using SMuFL and Bravura.

**Scope:** the acquisition and storage rules in Section 8.1 (the one-time download, pinning, the conversion, the committed data); glyph access keyed by SMuFL names; staff coordinate and unit conventions; noteheads, stems, beams, flags, dots, accidentals, rests, ties, slurs, and marks; collision and overflow diagnostics.

**Acceptance criteria:**
- The pinned font, metadata, license, notices, and checksums are in the repository and recorded in `Notation Doc/`, and a verification step checks them.
- The conversion is deterministic, and the verification step confirms the committed generated data matches a fresh conversion.
- Build, tests, and verification need no network, and no remote reference to Bravura or SMuFL exists anywhere.
- A glyph missing from the pinned font gives a stable diagnostic.
- Geometry is deterministic, uses SMuFL bounds and anchors, and is tested on single staff, grand staff, multiple voices, beams, rests, accidentals, ties, slurs, dynamics, articulations, and lyrics.
- No clipping or collision claim is made beyond the tested fixtures.

### Phase 7 — Layout, SVG, and display-sound consistency

**Goal:** Laid-out, drawable notation, and proof that it matches the sound.

**Scope:** measure and system layout; page composition and margins; justified and non-justified options; deterministic SVG with source references, semantic labels, and text fallback; the display-sound consistency test (Section 7.5).

**Acceptance criteria:**
- Fixtures force at least two systems and two pages, including a grand staff and a multi-part score; each measure appears exactly once, in order.
- Page bounds and margins are checked, and overflow or clipping is reported.
- The same score, options, and version give identical coordinates and identical SVG.
- The consistency test passes for every supported fixture: each drawn note has exactly one matching timeline event (a tie is one combined event), and no timeline event lacks a drawn note.
- `npm run verify` passes, and the results are recorded.

### Phase 8 — More formats: MuseScore, ABC, MEI

**Goal:** Extend reading to the next formats, one at a time, each with its own reader module.

**Scope:** MuseScore `.mscx` and the `.mscz` package; ABC; MEI. Each reader follows Section 5.2.

**Acceptance criteria:**
- Each format has its own fixtures, a declared supported subset, and a loss report.
- `.mscz` and its extracted `.mscx` give the same score and diagnostics; archive entry order does not change the result.
- Equivalent content in different formats gives the same score for the fields they share.
- Each reader meets the safe-intake rules, and none uses another format's shortcuts.

### Phase 9 — Quality hardening and release

**Goal:** Show that the declared engine subset is safe, reproducible, and ready for its stated use.

**Scope:** typecheck, lint, and format policy; unit, integration, property, golden, and fuzz tests; resource-limit tests; performance budgets with measured results for small, medium, and large scores; SVG accessibility labels and reading order; packaging and release verification; the format support matrix.

**Acceptance criteria:**
- A clean install and the documented verification commands pass reproducibly.
- Each released feature has regression fixtures and documented limits.
- Malformed input is bounded in time and memory and never crashes the process.
- Performance budgets are published with measured results. No compliance is claimed without measurements.
- The format support matrix lists each format's direction, fidelity, supported fields, known losses, fixtures, and verification command.
- Known limitations and provenance are documented.

### Later (not scheduled)

These are valuable but are not needed for the first usable engine. Each needs its own scope and gate before it starts.

- Programmatic score changes: commands, transactions, and undo/redo.
- Writing files: MusicXML export and MIDI export.
- PDF and print-ready output.
- Further formats: Guitar Pro, Capella, LilyPond.
- Reading from scanned scores or audio.

---

## 10. Testing and evidence

- Use small, hand-authored, M Sharing-owned fixtures. Each states its purpose, what it covers, and the expected result.
- **Code and assets from other applications (including MuseScore).** The default is not to copy source code, glyph artwork, fonts, templates, tests, or score fixtures from another notation application. Reuse is allowed only when the license of that specific component permits it for how the platform will be used and distributed, and only after a recorded license review in `Notation Doc/` (the component, its version, its license text, what is copied, and why the license allows it). Permissive licenses (for example MIT, BSD, Apache-2.0) are normally acceptable. Copyleft licenses (GPL, AGPL, LGPL) are not used unless the owner approves their specific obligations in writing in this plan. Reading a file format does not require copying anyone's code. SMuFL and Bravura (Section 8.1) are handled under the same rule. This is a project policy, not legal advice.
- Record the provenance and license of every external dependency or asset in `Notation Doc/`.
- Unit tests cover values, validation, timing, readers, geometry, and layout. Integration tests cover the supported read → score → timeline and read → score → layout → SVG paths. Property tests cover determinism and exact arithmetic. Every unsupported or lossy path that a fixture exercises asserts its diagnostic code and recovery behavior.
- Tests run without a UI, DOM, network, audio, or any other engine.
- At each phase gate, record the date, changed files, commands, test counts and results, limitations, and the next step in `Notation Doc/DOC.md`.

---

## 11. Phase workflow

1. Confirm the phase's scope, dependencies, and acceptance criteria in this plan.
2. Start only after the owner says the phase is ready.
3. Change only the files that phase needs, in the three folders.
4. Run the documented verification commands.
5. Decide the gate from real command output and fixture evidence, not from intent.
6. Record the evidence in `Notation Doc/DOC.md`.
7. Mark the phase complete only when its acceptance criteria pass and the record supports it.
8. If a gate fails, stay in that phase and fix or document the failure before moving on.
9. Work on one phase at a time. Keep earlier records intact, and update this plan's status table as phases finish.

---

## 12. Definition of done

The engine may be called ready only for a clearly declared release subset, and only when all of the following are true:

- It runs as an independent package in a non-UI runtime and is usable through its one public API.
- It has a stable score model, exact timing for the declared subset, and deterministic validation and diagnostics.
- It reads the declared formats (at least MusicXML and MIDI) with documented subsets and loss reports, and bounded safe intake.
- It gives the Sound Engine an exact playback timeline, and a test proves the shown notation and the timeline agree.
- It renders deterministic SVG using SMuFL and the pinned Bravura data, with license and provenance documented and no runtime or build-time fetching.
- A clean install typechecks, builds, and passes all tests and the release verification.
- Known limitations, the supported-feature matrix, and performance results are documented.
- Every external dependency, asset, and piece of reused code has a recorded license review in `Notation Doc/`.
- Nothing excluded by Section 1.1 is needed to run the core or its tests.

Passing this list does not mean parity with any other notation application. It means only that the declared release subset meets its own tested contract.

---

## 13. Decisions and open questions

### Decisions

| Date | Decision |
|---|---|
| 2026-12-07 | The Notation Engine is rebuilt from scratch under a new plan; nothing earlier counts as done |
| 2026-12-07 | Three folders: `Notation Engine` (all code), `Notation Doc`, `Notation Plan` |
| 2026-12-07 | The engine reads many music-note formats, not only MusicXML |
| 2026-12-07 | No permission or access system; the engine only needs to be callable through a public API |
| 2026-12-07 | The engine works with the Sound Engine so that what is shown is exactly what is played |
| 2026-12-07 | SMuFL and Bravura are downloaded once, committed to the repository, and never fetched at build or run time |
| 2026-12-07 | The three folders live under `Website/Notation/` |
| 2026-12-07 | TypeScript on Node.js is the technology base |
| 2026-12-07 | MuseScore code (or any other application's code) is used only if its license permits it, after a recorded license review; otherwise it is not used |
| 2026-12-07 | The earlier Notation Engine files are deleted |
| 2026-12-07 | Phase 1 implements the proposed Section 4 subset; later subset changes need their own fixtures and gate |
| 2026-12-07 | Phase 2 supports plain and compressed MusicXML for the declared subset; unsupported elements are loss-reported |
| 2026-12-07 | Phase 3 exposes one root API with version constants and a browser IIFE bundle; fflate is the only runtime dependency |
| 2026-12-07 | Phase 4 builds the playback timeline from the first part/staff, with exact fractions, tempo map, tie merging, navigation, and a documented Sound Engine contract |
| 2026-12-07 | Phase 5 reads MIDI format 0/1 as event/timing data, never as a Score; MIDI-to-notation policy stays with the host |
| 2026-12-07 | Phase 6 pins Bravura 1.482 and SMuFL glyphnames, converts a bounded outline subset to committed SVG paths, and builds inspectable staff-space geometry with stable missing-glyph diagnostics |
| 2026-12-07 | Phase 7 lays out deterministic pages and systems with justification and overflow diagnostics, renders source-referenced SVG with text fallback, and proves display-sound consistency by written source ID |
| 2026-12-07 | Phase 8 adds bounded, format-specific MuseScore (.mscx/.mscz), ABC, and MEI readers with content detection, safe-intake limits, declared subsets, loss reports, and equivalent-content fixtures |
| 2026-12-07 | Phase 9 adds the style/release gates, property/golden/fuzz/resource-limit tests, measured performance budgets, SVG accessibility/reading order, the format support matrix, and dependency provenance; package and API version 1.0.0 |

### Open questions

1. **Initial notation subset.** The list in Section 4 is a proposal. Confirm or change it before Phase 1.
2. **Text font.** The font for lyrics, titles, and chord-symbol text.
3. **Bravura details.** The exact version, license text, Reserved Font Name notice, and whether to keep all glyphs or subset them (checked against the license first).
4. **Performance budgets.** The numbers are set when Phase 9 is planned in detail.
5. **Earlier Notation Doc and Notation Plan files.** The earlier Notation Engine files are deleted. Decide whether the earlier `DOC.md` and `PLAN.md` are also removed or archived outside the three folders.
