# M Sharing Notation Engine — Product Direction and Implementation Plan

**Status:** Core implementation remains paused under the re-baselined scope, except for the bounded Phase 7 closeout authorized on 2026-12-06 and the narrow Drum Studio Preview integration support separately authorized on 2026-12-05
**Scope date:** 2026-12-02
**Owner:** M Sharing
**Product:** Independent, reusable Music Notation Core Engine
**Target package:** `Website/Notation/Notation Engine/`

---

## 0. Cross-engine source-of-truth contract — approved 2026-12-06

Notation Engine is the central source of truth for supported music-file interpretation, semantic score meaning, exact notation timing, notation layout, and notation rendering. Writer Engine, Sound Engine, Video Engine, and the Web host are downstream consumers or orchestrators; none may create a parallel score model, file-format interpreter, or conflicting timing policy.

- Writer Engine calls this public API for authoring, validation, transformation, and rendering; it owns the editor UI, not the notation model.
- Sound Engine consumes this score/timing contract to produce audio; it does not own a standalone Play/Pause UI.
- Video Engine consumes notation/layout output for the reserved Drum Video notation area and consumes the same timing meaning for composition; it does not parse MusicXML a second time.
- Web owns routes, controls, and orchestration, while keeping each engine in its own package and preserving this one-way dependency direction.

The Notation Engine remains audio-independent and video-independent. Its public API must stay independently testable in a non-UI runtime.

## 1. Purpose and product boundary

M Sharing Notation Engine is an independent software core for understanding, validating, transforming, timing, engraving, laying out, and rendering musical notation. It is a reusable engine/library, not a music-writing application. Multiple present or future applications may call it without the engine depending on any one consumer.

The engine owns the semantic music document, notation-related calculations and transformations, programmatic editing commands, interchange, engraving geometry, page/system layout, glyph metrics, rendering, and stable diagnostics. It exposes these capabilities through a versioned, documented public API. It does not own the user interface or user-facing writing workflow.

### 1.1 What the engine does

The target core includes these capability areas, delivered incrementally and subject to the phase gates in this plan:

1. **Music document core:** score, parts, instruments, staves, measures, voices, notes, rests, chords, pitch, duration, rhythm, tuplets, ties, clefs, key/time signatures, accidentals, articulations, dynamics, lyrics, directions, and related semantic data.
2. **Score processing:** exact timing, event positions, voice/staff relationships, transposition, supported structural transformations, semantic validation, and deterministic diagnostics.
3. **Programmatic editing API:** immutable insert/delete/replace/update and structural/metadata commands; atomic compound transactions; undo/redo history. These are APIs for calling software, not user-facing editing tools.
4. **Engraving and layout:** notation geometry, note/stem/beam/flag/dot/accidental placement, ties/slurs, mark placement, staff spacing, collision handling, measures, systems, pages, and page composition.
5. **Glyphs and rendering:** an M Sharing-owned glyph catalog and metrics, deterministic SVG generation, score rendering, and page rendering.
6. **Interchange and output:** format detection, native and adapter-based import/export, documented semantic round-trip expectations, SVG output, and later PDF/print-ready output. Unsupported or lossy content must be surfaced through diagnostics rather than silently discarded.

The plan describes intended capabilities, not delivered ones. Naming a feature here does not imply that it already exists, that it is complete, or that the engine has parity with any commercial or open-source notation application.

### 1.2 What the engine explicitly does not do

Notation Engine must not implement or depend on:

- Note-input toolbar or mouse-/keyboard-based note-entry interface.
- Editor workspace, selection/cursor UI, editor menus/toolbars, or frontend interaction logic.
- Instrument-specific user writing panels or workflows for piano, guitar, bass, drums, violin, viola, cello, or orchestral instruments.
- User-facing Save/Open flows, account state, or application document workspace.
- Writer Engine or another host application's document model or UI framework.
- Browser DOM, browser window globals, or a particular frontend framework.
- Network services, Cloudflare, Supabase, or a collaboration backend.
- SoundFont management, audio synthesis, or playback engine behavior.
- Video Engine, video timeline, or frame loop.

Notation Engine may provide APIs that an application needs, but it must remain an independently testable core. Timing metadata is in scope; production playback and audio synthesis are not.

### 1.3 Writer Engine is the separate writing application

**Writer Engine** is a separate future application/component responsible for the actual music-writing product experience: editor workspace, note input, selection and cursor interaction, menus/toolbars, instrument-specific panels, frontend behavior, and user-facing open/save workflows. Writer Engine is a consumer of Notation Engine; it is not a submodule or dependency of Notation Engine.

The intended dependency direction is one-way:

```text
Writer Engine (future application and user workflow)
        │ calls documented, versioned public API
        ▼
Notation Engine API
        ▼
Music Document / Commands / Validation / Timing
        ▼
Engraving Geometry / Layout / Glyphs / Renderer / Interchange
```

Other consumers (for example, a web viewer, print/export tool, or a future video adapter) may use the same engine API independently. No consumer implementation is part of this plan unless explicitly added to the repository scope in a later, separately approved plan.

---

## 2. Independence and architecture contract

### 2.1 Runtime independence

Notation Engine must not depend on Writer Engine, browser DOM/window objects, a frontend framework, user/account state, network services, SoundFont/audio playback, Video Engine, Cloudflare, or Supabase. Core operations must work in a supported non-UI runtime (initially Node.js); worker/browser compatibility may be added without making the core depend on browser globals.

Host-specific concerns belong in consumer adapters outside the core. This plan defines the core contract and does not authorize implementation in Writer, Video, Website UI, or other folders.

### 2.2 Responsibility layers

```text
Public API / versioned contracts
        ↓
Semantic Music Document
        ↓
Commands / Transactions / History
        ↓
Validation / Exact Timing / Transformations
        ↓
Format Detection / Import Adapters / Export Adapters
        ↓
Engraving Geometry and Glyph Metrics
        ↓
Measure / System / Page Layout
        ↓
Renderer (SVG first; PDF/print later)
```

A layer must not mutate another layer's internal objects. Immutable values or controlled atomic operations are the default. Diagnostics must have stable codes and deterministic ordering where ordering is meaningful. API results must make recovery and unsupported/lossy cases observable.

### 2.3 Public API contract

The public package entry point (`src/index.ts`) is the supported boundary; consumers must not rely on internal module paths. Public contracts should be typed, documented, versioned where serialized or persisted, deterministic for equal inputs/options/version, and free of host-specific objects.

The API is expected to grow around the existing and planned operations, including:

- Create, validate, and serialize semantic score documents.
- Detect supported input formats and import/export through documented adapters, returning diagnostics and explicit loss information.
- Parse/import and export MusicXML and other approved notation formats with per-format fidelity contracts.
- Apply individual commands and atomic transactions; create/use undo/redo history.
- Calculate timing and supported score transformations such as transposition.
- Engrave/layout a score into renderer-neutral geometry and page/system results.
- Render deterministic SVG and, in a later phase, provide print/PDF output contracts.

Exact names and types are locked only when their phase's contract tests and documentation are ready. Avoid promising APIs that have not been implemented. Breaking changes to public or serialized contracts require an explicit versioning/migration policy and compatibility tests.

### 2.4 Independent testing contract

Core tests must run without Writer Engine, DOM, network, credentials, audio resources, or production services. Unit tests cover values, diagnostics, commands, timing, geometry, layout, and render structures. Owned fixtures cover notation capabilities and interchange. Integration tests exercise the supported end-to-end pipeline. Determinism, input immutability, bounded recovery for malformed input, and observable unsupported/lossy content are explicit test concerns.

The package verification command currently documented by the engine package is `npm run verify` (typecheck, build, and Node tests). A phase is complete only when its stated acceptance criteria pass and the evidence is recorded in `Website/Notation/Notation Doc/DOC.md`. Do not change that file as part of this planning-only task.

---

## 3. Scope and repository restrictions

This plan governs the Notation Engine package and its own future implementation work. The planning task that created this revision changes only:

```text
Website/Notation/Notation Plan/PLAN.md
```

Engine implementation phases may change only the files necessary within `Website/Notation/Notation Engine/` and its tests/fixtures, unless a later explicitly approved task expands scope. The following are not included in this plan's implementation scope:

- Writer Engine or host Website UI.
- Video Engine, Drum/Guitar/Piano/Metronome/Writer modules.
- Sound Engine, SoundFont assets, or audio synthesis.
- Production deployment, account systems, or collaboration backend.
- Unrelated repository files.

### 3.1 Explicitly authorized Drum Studio Preview integration support

On 2026-12-05, the user separately authorized the Web Plan's Phase 4A consumer integration: display supported MusicXML notes from Drum Studio inside its existing Preview Video stage, with selectable Horizontal and Page layouts. The Web host owns file controls, selector behavior, and the preview overlay. The Engine may receive only the minimal public layout-aware SVG composition bridge and focused tests needed because `renderScoreSvg` currently accepts geometry but does not consume `ScoreLayout`; the browser ESM mirror is published and parity-checked under the Web asset root. This is a narrow integration exception to the general pause and does not accept the re-baselined Engine Plan as a whole, reopen unrelated Engine phases, promote Phase 7 notation families, or authorize video rendering, playback, or other consumer integrations.

Create directories and modules only when a phase needs them. Do not create empty scaffolding in advance.

---

## 4. Product capabilities and measurable requirements

The following are product targets, not claims of current support. Each capability must have owned test fixtures, explicit expected semantics/output, and a phase gate before it may be called supported. Acceptance thresholds below establish minimum test evidence; they do not promise universal engraving perfection.

### 4.1 Core musical semantics and editing

- Model a score with multiple parts, instruments, staves, measures, and voices; preserve stable identities and deterministic serialization.
- Represent note, rest, chord, pitch, written/effective duration, tuplets, ties, clefs, key/time signatures, accidentals, directions, lyrics, dynamics, and articulations as applicable to the supported phase.
- Support exact rational timing for event positions and duration calculations where required; test non-binary divisions and tuplet timing without floating-point drift in exact operations.
- Validate structure and musical constraints with stable diagnostic codes; malformed or unsupported input must not silently corrupt the document.
- Editing operations must be immutable and atomic: a failed command/transaction leaves the original document/history unchanged; successful command → undo → redo returns deterministic states.
- Transposition must have fixtures covering chromatic and diatonic movement, key-signature policy, instrument transposition, and boundary/error diagnostics before the feature is marked complete.

### 4.2 Instrument and notation families

Instrument-specific input interfaces are excluded, but the semantic model, import/export, engraving, and layout may support their notation requirements in phases:

| Capability | Minimum measurable acceptance evidence before marking supported |
|---|---|
| Piano grand staff | Owned two-staff fixture with treble/bass clefs, aligned measures, cross-staff relationship case, and no unintended staff/measure clipping or collision in the approved render/layout checks. |
| Multiple voices | At least two voices in one staff and multiple staves; exact event onsets retained, voice-specific stems/beams tested, and no unintended event loss in MusicXML round-trip fixtures. |
| Drum/percussion notation | Fixture for unpitched percussion mapping, percussion clef, notehead/instrument identity, and at least one supported percussion articulation; unsupported mappings produce explicit diagnostics. |
| Guitar and bass | Owned fixtures for standard notation, instrument transposition/range policy, supported bounded guitar/bass-specific marks, and deterministic diagnostics for unsupported constructs. No user-facing guitar/bass panel is part of this engine. |
| Standard notation and tablature | Owned linked standard/tab fixture with tuning, string/fret assignment, synchronization rules, supported technique round-trip, and deterministic tablature layout/SVG checks. Completion is bounded to the declared supported subset; unsupported techniques remain diagnosed. |
| Violin, viola, cello, orchestral instruments | Owned fixtures for instrument identity, clef/range/transposition policy as applicable, multiple parts, and score-level layout; unsupported instrument conventions produce stable diagnostics. |
| Grace notes | Fixtures for supported grace-note types, attachment/ordering, spacing, and playback-independent timing semantics; verify no collision with the principal note in approved layout checks. |
| Repeats, endings, segno, coda | Semantic fixtures for repeat start/end, first/second endings, segno, and coda; validate navigation/structure relationships and MusicXML round-trip or report each unsupported/lost field. |
| Chord symbols | Semantic chord-symbol fixture set covering root, quality, and supported alterations/bass note; parser/exporter and layout tests must preserve supported meaning and diagnose unsupported syntax. |
| Lyrics | Multiple lyric verses and syllable/separator behavior fixtures; verify alignment and explicit diagnostics for unmodeled lyric attributes. |
| Dynamics and articulations | Fixtures for representative dynamic levels, dynamic/text directions, supported articulations, and paired same-measure crescendo/diminuendo wedges; test exact offset retention, placement/collision behavior, SVG rendering, and export loss diagnostics. Phase 7 item 2 now covers bounded cross-measure/system hairpin continuation; broader dynamic engraving remains limited to the documented fixture subset. |

“Supported” means the tested subset above is satisfied and documented. It does not mean every notation dialect, instrument, or edge case is supported.

### 4.3 Engraving, system/page composition, and output

- Geometry must be inspectable without rendering and use documented coordinate/unit conventions.
- Layout fixtures must include single staff, piano grand staff, multiple parts, multiple voices, beams/rests, and representative marks; detect/report overlaps, collisions, clipping, and overflow instead of silently hiding them.
- Multi-system and multi-page scores must have fixtures that force at least two systems and two pages. Verify deterministic system/page breaks, complete measure assignment, margins, page bounds, and no clipped notation in the canonical geometry/render checks.
- Page justification must have explicit options and tests for both justified and non-justified layouts; identical document/options/version must return identical coordinates.
- SVG must be structurally valid and deterministic; stable element/source references, semantic labels, and reading-order hooks are tested when introduced.
- PDF/print output is a later capability and requires print-oriented page fixtures, page-size/margin checks, embedded/fallback font policy, and repeatable output verification before claiming production readiness.
- Advanced engraving (including collision resolution and instrument-specific conventions) is evaluated per fixture and diagnostic; no single test set constitutes commercial feature parity.

### 4.4 Interchange and round-trip

- Every supported notation-file adapter must convert into the canonical `ScoreDocument`; no consumer may use a format-specific document model as a second source of truth.
- Each format must declare its direction (`import`, `export`, or `round-trip`), fidelity class, supported semantic fields, unsupported/lossy fields, container/resource limits, and owned fixtures before it is called supported.
- MusicXML import/export is one documented subset, not the whole interchange plan. Owned hand-authored fixtures must parse → model → export → parse with semantic equivalence for every field claimed as supported.
- Formatting byte equality is not required unless a later contract explicitly requires it. Layout-specific preservation must be stated separately.
- Every ignored, downgraded, approximated, or unsupported feature must produce a stable diagnostic or documented loss report where applicable. Valid score content should be retained during bounded recovery.

### 4.5 Broad music-file coverage and format boundaries

The product target is broad music-file interoperability, similar in spirit to a notation application, but “all music files” must be implemented as a measured capability matrix rather than an unsafe promise of universal compatibility. The canonical model is always `ScoreDocument`; file formats are transport/import/export representations around it.

#### A. Tier 1 — native structured notation formats

These formats are the first priority because they contain semantic score structure and can preserve notation meaning more reliably:

| Format family | Extensions/containers | Initial direction | Planned fidelity |
|---|---|---|---|
| M Sharing/MuseScore native interchange | `.mscx` XML, `.mscz` ZIP package | Import first; export after native schema contract | Bounded semantic/native round-trip for the declared schema subset |
| MusicXML | `.xml`, `.musicxml`, compressed `.mxl` ZIP | Import/export | Declared semantic subset; compressed container must produce the same result as uncompressed XML |
| MIDI sequence | `.mid`, `.midi` | Import first; export | Event/timing/instrument mapping only; notation reconstruction is quantized and explicitly lossy |
| MEI | `.mei`, optional compressed/container forms if later approved | Import first, export after semantic coverage | Bounded semantic subset with explicit editorial/notation loss |
| ABC notation | `.abc` | Import first; export after syntax contract | Bounded melody/chord/lyrics subset; layout directives are not automatically semantic |

`.mscx`/`.mscz` support must be treated as a first-class product requirement, not as a Web-only parser. `.mscz` is a package/container boundary: the engine must inspect package entries, identify the score payload and relevant embedded resources, enforce limits, and hand the score representation to the native adapter. It must not depend on the MuseScore application, browser APIs, network services, or undocumented host state.

#### B. Tier 2 — adapter-based notation formats

These formats may be supported through isolated adapters only after legal/provenance review and owned fixtures:

- Guitar Pro-family files such as `.gp`, `.gpx`, and later approved versions, with standard notation/tab, tuning, string/fret, rhythm, and technique fields mapped into the canonical model where possible.
- Capella-family files such as `.cap`/`.capx`, if a stable and license-safe parser boundary is available.
- LilyPond source `.ly` and other text notation languages only through a deliberately bounded parser; arbitrary source-language execution is forbidden.
- Other application-specific score formats only when their specification, parser license, security model, and fixture provenance are documented in the format registry.

Tier 2 adapters must never be silently treated as Tier 1. Unsupported proprietary layout directives, playback settings, plugin data, linked parts, or application metadata must appear in the adapter's loss report.

#### C. Tier 3 — reference or reconstruction inputs, not native notation documents

The following are music-related files but do not directly contain a complete semantic score in the same sense as a notation file:

- PDF and print-oriented documents: reference/print input; editable score recovery requires a separate OMR pipeline.
- PNG/JPEG/TIFF/SVG score images: reference input; image-to-score conversion is OMR, not ordinary file parsing.
- WAV/AIFF/FLAC/MP3/M4A/OGG audio: reference input; note extraction is audio transcription, not notation import.
- Video files: reference media; score extraction is a separate vision/audio workflow.

These inputs must have separate APIs and phases (`importReference`, OMR, or transcription) and must not be allowed to create a false claim that the core parser supports editable notation from arbitrary media. Any future OMR/transcription service remains downstream of the canonical model and must return confidence, provenance, and uncertainty diagnostics.

#### D. Fidelity classes

Every format adapter must label its result with one of these classes:

1. **Exact semantic round-trip:** supported score meaning survives import/export/re-import with deterministic equivalence.
2. **Bounded semantic import/export:** the declared subset survives, while known fields are reported as loss or approximation.
3. **Event/timing import:** notes, rests, durations, tempo, and instrument events are recovered, but engraving/editorial meaning is intentionally not preserved (the expected initial MIDI class).
4. **Reference/reconstruction:** the input is evidence for a separate OMR/transcription process and is not an editable score by itself.

The API must expose detected format, container kind, adapter version, fidelity class, diagnostics, loss report, and the resulting document when recovery succeeds. Extension names alone are insufficient; detection must use content signatures/container inspection and return an explicit `FORMAT_DETECTION_AMBIGUOUS` diagnostic when needed.

#### E. Shared requirements for every format

- No format adapter may import Sound Engine, Video Engine, Writer Engine, Web UI, browser DOM, or audio resources.
- Import must be bounded against malformed XML, ZIP bombs, path traversal, decompression size, nesting depth, event count, and excessive text/resource sizes.
- Embedded fonts, images, plugins, scripts, and external links are never executed; only explicitly supported safe resources may be read.
- Format-specific metadata must not alter the canonical timing policy without a documented semantic conversion rule.
- Diagnostics must identify format, source location or package entry where available, severity, code, recoverability, and affected semantic field.
- Equivalent content from equivalent supported containers must produce deterministic canonical documents and diagnostics, independent of file path or archive entry order.

#### F. Phased implementation roadmap

1. **Format foundation:** introduce a public format registry, content sniffing, `ImportRequest`/`ImportResult`, `ExportRequest`/`ExportResult`, fidelity/loss-report types, safe container inspection, and capability queries without changing the core document model.
2. **MuseScore native files:** define the supported `.mscx` semantic subset, inspect `.mscz` packages, import score structure/resources safely, add native fixtures, and document which MuseScore application features are intentionally deferred. Export follows only after deterministic import and re-import evidence.
3. **MusicXML containers:** complete `.xml`/`.musicxml` compatibility hardening, add `.mxl` package support, preserve the same canonical result across compressed/uncompressed inputs, and finish the Drum Preview key/diagnostic work already listed above.
4. **MIDI event interchange:** import PPQ, tempo map, channels, programs, controller policy, percussion channel events, note durations, and quantization diagnostics; export a declared event subset. Do not pretend MIDI contains page engraving, exact voices, lyrics, or editorial layout.
5. **MEI and ABC adapters:** add one format at a time with independent parsers, semantic mapping tables, round-trip fixtures, and explicit loss contracts. Do not share ad-hoc parsing code with MusicXML.
6. **Third-party notation adapters:** evaluate Guitar Pro, Capella, LilyPond, and other requested formats individually; implement only those with safe, license-compatible, maintainable parser boundaries and owned fixtures.
7. **Reference media boundary:** define separate OMR and audio-transcription contracts only after the notation import tiers are stable; return confidence and provenance rather than silently creating exact-looking notes.
8. **Release matrix:** publish a machine-readable supported-format matrix and run clean-install verification across every adapter, container, fidelity class, and representative score family.

---

## 5. Revised implementation phases

The phases below are dependency-ordered. **A phase is not complete merely because a related function or checkpoint exists.** Complete a phase only when all acceptance criteria pass and the DOC.md records actual files, commands, results, limitations, and next step.

### Phase 0 — Product scope and architecture contract

**Goal:** Establish the independent core, public boundary, ownership rules, and verification baseline.

**Deliverables and acceptance criteria:**
- State that Notation Engine is a reusable Music Notation Core Engine, not a writing application.
- Define the one-way Writer Engine → Notation Engine API boundary and host-independent runtime exclusions.
- Define module ownership, public API/versioning direction, tests, and documentation gate.
- Record keep/repair/defer/remove decisions only with evidence.

**Historical status:** The original Phase 0 scaffold is recorded as complete in DOC.md, including the initial public pipeline boundary, typed contracts, package scripts, and `npm run verify`. The new Writer/Core distinction is a product-scope re-baseline in this Plan; do not claim that a future Writer adapter or full API contract has been implemented. Implementation remains paused pending acceptance of this revised plan.

### Phase 1 — Semantic music document model and score processing

**Goal:** Represent music as a stable semantic document and provide deterministic validation/timing primitives independent of UI and renderer.

**Scope:** score/part/instrument/staff/measure/voice/event model; core pitch/duration/meter/key/clef/tempo values; IDs and serialization; event onset/timing; tuplet-effective timing; validation and diagnostics; semantic transformations as explicitly scheduled.

**Acceptance criteria:**
- Owned model fixtures construct and serialize deterministically.
- Duplicate IDs, invalid values, broken references, unsupported events, duration overflow, and timeline errors have stable diagnostics and do not mutate inputs.
- Exact rational timing, ordering, tuplet scaling, and bounded cursor recovery are tested.
- Test model semantics without layout, SVG, Writer Engine, or DOM.
- Full phase completion requires the richer semantics and acceptance coverage listed in Sections 4 and 5.1; the existing timing milestones alone do not close it.

**Status:** Complete for the declared, tested semantic core subset. DOC.md records the Phase 1A–1L evidence, including deterministic validation/timing, bounded MusicXML recovery, and public JSON score serialization round-trip. This does not claim universal MusicXML coverage or close the separate advanced notation/instrument work in Phase 7.

### Phase 2 — Core commands, transactions, and history

**Goal:** Provide safe programmatic document editing operations, not an editor UI.

**Scope:** event insert/delete/replace/update; pitch/duration/movement; measure/staff/voice metadata; structural add/remove; directions; command serialization; compound transactions; immutable undo/redo history.

**Acceptance criteria:**
- Every supported command validates its target and candidate document.
- Failed commands and transactions preserve the original document/history identity; successful transactions commit as a single undoable step.
- Versioned command parsing/serialization is deterministic and malformed/unknown versions return stable diagnostics.
- Tests cover success, failure, rollback, immutability, serialization round trip, undo/redo, and redo-branch behavior.

**Status:** Complete per DOC.md Phase 2 gate. This means the documented Phase 2 command/history scope passed; it does not imply that all future musical editing operations are implemented.

### Phase 3 — Structured notation interchange foundation (MusicXML first)

**Goal:** Establish the canonical interchange/adaptor boundary by completing a declared MusicXML subset first, then use the same contracts for additional structured notation formats.

**Scope:** deterministic format detection contracts; MusicXML subset parser/exporter; multi-staff and voice timing; score/part/staff/measure/event and supported directions/notations; parser recovery; loss diagnostics; semantic round-trip fixtures. Additional formats are separate adapters and do not share ad-hoc parsing logic.

**Acceptance criteria:**
- Every claimed supported field has an owned import/export/round-trip fixture.
- Parse → model → export → parse preserves the documented semantic subset deterministically.
- Unsupported/malformed constructs yield stable diagnostics with source locations where available; valid recoverable content remains available.
- Explicitly document byte-format, layout, and semantic fidelity limits; do not claim complete MusicXML coverage.
- Run `npm run verify`; retain specific test count and results in DOC.md.

**Status:** Complete for the declared, tested MusicXML subset and its existing public boundary. This does not claim complete MusicXML 4.0 coverage or completion of the broader format roadmap. `.mxl`, MuseScore native files, MIDI, MEI, ABC, third-party notation files, and reference-media reconstruction remain separate follow-up adapters with their own fidelity gates.

### Phase 4 — Music engraving geometry

**Goal:** Convert semantic events and glyph metrics into renderer-neutral notation geometry.

**Scope:** staff coordinate/unit conventions; notehead/stem/beam/flag/dot/accidental geometry; tie/slur and mark placement; voice-aware placement; collision detection and geometry diagnostics.

**Acceptance criteria:**
- Geometry is deterministic for the same model/options/engine version and inspectable without SVG/DOM.
- Owned fixtures cover single and grand staff, multiple voices, beams, rests, accidentals, ties/slurs, dynamics, articulations, and lyrics as they are added.
- Tests check geometry bounds, collision diagnostics, and relationships/anchoring to source IDs.
- No clipping/overlap claim is made beyond the tested fixture set; unresolved cases are surfaced and documented.

**Status:** Complete for the implemented and fixture-tested renderer-neutral geometry subset. Phase 4A–4E provide clef-aware coordinates, notehead/stem/rest/accidental geometry, chord-aware beams/flags/dots, exact-pitch ties across adjacent measures, paired semantic slurs, event-anchored directions/dynamics/articulations/lyrics, multi-voice and treble/bass grand-staff composition, enclosing bounds, and collision/overflow/unmatched-span diagnostics. Verification: 104 tests passed, 0 failed. This does not claim collision resolution, advanced engraving quality, MusicXML slur import, SVG rendering, or commercial notation parity; see DOC.md for the declared limits.

### Phase 5 — M Sharing glyph catalog and SVG renderer

**Goal:** Render approved geometry with original M Sharing-owned glyphs and deterministic vector output.

**Scope:** original glyph catalog and metrics; SVG structure, IDs/source references, text/font fallback, semantic labels, score/page SVG rendering.

**Acceptance criteria:**
- Every glyph used by an accepted fixture has owned provenance and metrics tests.
- Same geometry/options/version produce deterministic, structurally valid SVG.
- Tests verify glyph bounds, stable source references, semantic metadata hooks, and no unexpected clipping/missing glyphs for the fixture set.
- No copied notation application glyph artwork, font, asset, source, or implementation is introduced; provenance is documented.

**Status:** Complete for the implemented and fixture-tested M Sharing-owned glyph/SVG subset. The completion gate covers owned provenance/metrics, deterministic structurally valid SVG, semantic source metadata, ledger lines, clef/key/time headers, two-staff output, bounds/clipping checks, and explicit unsupported-glyph diagnostics. This does not claim publication-ready engraving, complete instrument glyph coverage, page layout, or SVG/PDF production parity; see DOC.md for the declared limits.

### Phase 6 — Score layout and page composition

**Goal:** Compose measures into systems and systems into pages for continuous and page-oriented presentation.

**Scope:** rhythmic/measure spacing; system breaks; page breaks; staff groups and inter-system spacing; margins; page justification; multi-system/multi-page output; layout diagnostics.

**Acceptance criteria:**
- Owned fixtures force at least two systems and two pages, including a piano grand staff and a multi-part score.
- Each measure appears exactly once in the intended order; system/page bounds, margins, spacing, and full-page packing are checked.
- Page and continuous modes produce deterministic coordinates; clipping, overflow, and collisions have tests or diagnostics.
- Justified and non-justified page options are tested with measurable expected bounds.

**Status:** Complete for the declared deterministic layout and page-composition contract. DOC.md records the owned grand-staff/multi-part fixtures, deterministic system/page packing, measurable justification, and overflow/collision diagnostics. Renderer-neutral output and its explicit limits remain documented.

### Phase 7 — Advanced notation and instrument support

**Goal:** Expand beyond the basic notation subset using explicit semantic and engraving fixtures.

**Scope:** piano cross-staff behavior; drum/percussion; guitar/bass and standard notation/tab; violin/viola/cello/orchestral conventions; grace notes; advanced beaming; repeats/endings/segno/coda; transposition; chord symbols; expanded lyrics/dynamics/articulations; advanced engraving.

**Acceptance criteria:**
- Each capability in Section 4.2 has its stated owned fixture(s), semantic validation, deterministic layout/render checks, and MusicXML loss/round-trip tests where applicable.
- Each capability is independently marked supported, partial, or deferred in DOC.md; no umbrella “instrument support” claim without per-family evidence.
- Unsupported instrument conventions or interchange details have stable diagnostics.
- These tests do not imply feature parity with another product.

**Status:** Complete for the bounded, fixture-tested Phase 7 release subset documented in `Website/Notation/Notation Doc/DOC.md` (closeout 2026-12-06). Each Section 4.2 capability is independently classified there as partial or supported, with its owned test evidence and remaining boundaries. This gate closes the declared Phase 7 acceptance work; it does not claim universal notation or instrument support, commercial engraving parity, a production audio scheduler, or completion of the separate broad-format roadmap. Unimplemented breadth remains explicitly partial or deferred, including unrestricted grace-note mark/boundary behavior, full harmony syntax/layout, broader orchestral conventions and transposition catalogs, automatic/unbounded beaming, and global spacing optimization.


### Phase 7U — bounded instrument transposition policy and MusicXML interoperation

A public name-based policy lookup may return explicit written-to-concert intervals only for its documented, unambiguous aliases. The owned subset covers A/B-flat/E-flat clarinet, E-flat alto clarinet, bass clarinet, B-flat soprano/alto/tenor/bass saxophone, E-flat baritone saxophone, B-flat trumpet, F French horn, F English horn, piccolo, guitar, and double bass. The engine does not guess for unknown or ambiguous names; callers can apply a returned interval through the existing immutable transposition operations. Owned tests must verify both directions, octave-up and octave-down behavior, preservation of policy metadata, and MusicXML import/export round-trip. This bounded completion does not claim a complete policy catalog for every instrument or every transposition convention.


### Phase 7V — bounded string-family techniques and convention diagnostics

The bounded string-family subset represents MusicXML up-bow, down-bow, and natural-harmonic technical marks on pitched notes/chords; preserves them through model and MusicXML round-trip; and places their renderer-neutral labels through collision-aware mark lanes. Separate snap-pizzicato and open-string note subsets preserve their empty MusicXML technical elements, validate string-family use, and render owned circle-with-inward-line and zero-shaped open-circle SVG glyphs. Caller-supplied written range metadata is opt-in and validated against owned violin, viola, and cello pitches; unsupported artificial harmonics and string techniques declared on non-string parts receive stable diagnostics. The owned fixtures exercise G, C, and F clefs across multiple string-family parts. This does not claim universal orchestral technique, automatic range inference, artificial harmonics, or full bowing semantics.

### Phase 7W — bounded playback navigation controls

The engine retains and exports MusicXML `dacapo`, `dalsegno`, `tocoda`, and `fine` sound controls, including named segno/coda targets. Deterministic per-part traversal performs D.C./D.S. jumps at most once, arms To Coda after the jump, and honors Fine only on the post-jump pass; unmatched target labels produce stable diagnostics. Identical part traversal sequences are tested, and a score-level warning identifies parts with mismatched visit/iteration sequences. Repeat and ending traversal remains bounded by the existing step limit. This does not integrate an application playback scheduler or model multi-staff control placement semantics.

### Phase 8 — Quality, accessibility, performance, and production readiness

**Goal:** Demonstrate that the declared, limited engine capability set is safe, reproducible, accessible, and fit for its stated release use.

**Scope:** typecheck/lint/format policy; unit/integration/property/golden/fuzz tests; large-score benchmarks; memory and incremental-layout measurements; SVG accessibility/reading order; print contract; schema/command migration policy; untrusted MusicXML resource limits; packaging and release verification.

**Acceptance criteria:**
- Clean install and documented verification commands pass reproducibly.
- Each released feature has regression fixtures and documented known limitations.
- Malformed/untrusted input is bounded in time/memory and does not crash the process; diagnostics are bounded and deterministic.
- Publish explicit performance budgets and measured results for representative small, medium, and large scores; do not claim performance compliance without recorded measurements.
- Accessibility tests verify labels and reading order for the supported render subset.
- Release output and versioned data/API compatibility are documented; no host UI, external account, or production service is required to run core tests.

**Status:** Complete for the explicitly declared private v0.1 quality/release subset (2026-12-03); evidence, performance budgets, output contract, and exclusions are recorded in DOC.md. This does not complete Phase 7 feature coverage or declare the engine production-ready; expanding the supported feature matrix requires new owned fixtures and release-gate evidence.

### Phase 7AD — bounded explicit beaming through multiple short rests

The engine now accepts a bounded primary-beam group across multiple consecutive short rests only when every rest and both neighboring pitched events carry compatible explicit MusicXML beam number 1 markers. The accepted group has deterministic renderer-neutral geometry, excludes rests from beam event IDs, suppresses member flags, and is covered by parse/export round-trip plus deterministic SVG tests. Unmarked or incompletely marked rest runs remain separated; same-ratio tuplet grouping and bounded beam collision resolution are covered by Phases 7AE/7AF, with integrated owned render acceptance added in Phase 7AG. Unrestricted advanced beaming remains outside this bounded subset.

### Phase 7AE — bounded same-ratio tuplet beam grouping

Beam grouping now treats each event's effective tuplet ratio as an explicit semantic boundary. Consecutive short notes with the same ratio, including the owned 3:2 triplet fixture, beam deterministically; normal short notes and incompatible tuplet ratios do not join that group even when their onsets share a beat. MusicXML parse/export, exact rational onset assertions, deterministic geometry, and deterministic SVG checks are covered. Bounded collision resolution and integrated multi-feature render evidence are added in Phases 7AF/7AG; automatic subdivision and arbitrary beam collision resolution remain out of scope.

---

## 6. Historical progress and old-to-new phase mapping

The following records preserve the progress documented in `Website/Notation/Notation Doc/DOC.md`. Counts are the cumulative Node test totals reported at each milestone's verification, not estimates of feature completeness. The documentation file is the evidence source; where it says an overall phase remains in progress, this Plan retains that status.

| Historical checkpoint (DOC.md) | Documented result | Revised phase mapping |
|---|---|---|
| Phase 0 | Initial package, typed boundary, architecture note, typecheck/build/verify scaffold; gate recorded passed. | Phase 0 historical foundation; revised Writer/Core scope acceptance remains pending. |
| Phase 1A | Initial semantic primitives/document model; 3 tests. | Phase 1 |
| Phase 1B | Validation coverage and owned semantic fixture; 5 tests. | Phase 1 |
| Phase 1C | MusicXML subset parser and source-located diagnostics; 10 tests. | Phase 1 historical parser work + Phase 3 interchange work |
| Phase 1D | Directions, dynamics, text, articulations, lyrics; 10 tests. | Phase 1 semantics + Phase 3 interchange work |
| Phase 1E | Multi-staff construction and basic time-shift recovery; 12 tests. | Phase 1 model/timing + Phase 3 interchange work |
| Phase 1F | Renderer-neutral event onset metadata; 13 tests. | Phase 1 |
| Phase 1G | Onset-based measure occupancy validation; 15 tests. | Phase 1 |
| Phase 1H | Exact rational timing positions; 17 tests. | Phase 1 |
| Phase 1I | Tuplet-effective timing and bounded recovery; 20 tests. | Phase 1 |
| Phase 1J | Bounded backup/forward recovery; 22 tests; timing gate complete, overall old Phase 1 still open. | Phase 1 timing evidence + Phase 3 parser recovery; neither revised phase is thereby complete. |
| Phase 1L | Public JSON score parser, malformed-payload diagnostics, empty-score validation, and deterministic semantic round-trip; 141 tests. | Phase 1 declared semantic core completion gate |
| Phase 2A | Atomic event commands; 27 tests. | Phase 2 |
| Phase 2B | Metadata commands and undo/redo history; 30 tests. | Phase 2 |
| Phase 2C + versioned-envelope follow-up | Command serialization, atomic transactions, defensive parsing; 37 then 40 tests. | Phase 2 |
| Phase 2D | Pitch/duration/chord-tone/movement commands; 45 tests. | Phase 2 |
| Phase 2E | Score structure add/remove commands; 48 tests. | Phase 2 |
| Phase 2F | Dynamic/text directions; 50 tests; DOC.md records overall Phase 2 gate passed. | Phase 2 complete |
| Phase 3A | Deterministic MusicXML export foundation; 54 tests. | Phase 3 |
| Phase 3B | Unsupported-feature diagnostics and staff-scoped import; 57 tests. | Phase 3 |
| Phase 3C | Multi-staff attributes and measure-state round trips; 58 tests. | Phase 3 |
| Phase 3D | Chord-tone ties and loss visibility; 63 tests. | Phase 3 |
| Phase 3E | Multiple notation containers and mid-measure attribute diagnostics; 65 tests. | Phase 3 |
| Phase 3F | Multi-staff warning deduplication; 66 tests. | Phase 3 |
| Phase 3G | Staff-name and voice-label export warnings; 67 tests. | Phase 3 |
| Phase 3H | Lyric attribute loss diagnostics; 68 tests. | Phase 3 |
| Phase 3I | Direction and metronome loss diagnostics; 69 tests. | Phase 3 |
| Phase 3J | Note attribute loss diagnostics; 70 tests. | Phase 3 |
| Phase 3K | Rest metadata loss diagnostic; 71 tests. | Phase 3 |
| Phase 3L | Tie metadata loss diagnostics; 72 tests. DOC.md explicitly says Phase 3 remains open. | Phase 3 in progress |
| Phase 3Y | Final declared-subset acceptance sweep: deterministic multi-part/staff/voice round trips, supported direction/notation coverage, parser recovery, exporter loss diagnostics, and documented fidelity limits; 83 tests. | Phase 3 complete for the declared subset |
| Phase 4A | Staff coordinate convention, pitch mapping, notehead/stem/rest/accidental geometry, and source anchors; 89 tests. | Phase 4 in progress |
| Phase 4B | Beam, flag, dot, tie, direction, lyric, and text mark geometry; 89 tests. | Phase 4 in progress |
| Phase 4C | Voice-aware multi-staff measure composition, bounds, collision/overflow diagnostics, and owned geometry fixture; 89 tests. | Phase 4 in progress |

**Mapping summary:** Old Phase 0 maps to revised Phase 0. Old Phase 1 work is split by responsibility: document/timing semantics map to revised Phase 1, while parser/import recovery maps to revised Phase 3. Old Phase 2 maps to revised Phase 2. Old Phase 3 maps to revised Phase 3. The old plan's combined engraving/layout phase maps to revised Phases 4, 5, and 6. The old plan's editor-facing API phase is not transferred as a user-facing editor phase: programmatic core operations remain in revised Phase 2; UI/editor workflow belongs to Writer Engine and is excluded. Old quality hardening maps to revised Phase 8. Revised Phase 7 makes instrument/advanced notation requirements explicit and is new future scope.

---

## 7. Test, fixture, and provenance strategy

- Use small, hand-authored, M Sharing-owned fixtures with documented purpose, feature coverage, and expected semantic/layout/render result.
- Do not use copied source, UI artwork, glyph artwork, fonts, templates, tests, or score fixtures from another notation application. Record provenance/license for every external dependency or asset in the Notation documentation.
- Unit tests cover primitives, validation, commands, timing, geometry, glyph metrics, and layout algorithms.
- Integration tests cover supported parse → model → command/transaction → validation/timing → geometry/layout → render/export flows.
- Property tests cover deterministic serialization/layout, rational arithmetic, command atomicity/reversibility, bounded parser recovery, and no-mutation contracts where appropriate.
- Golden tests should assert canonical semantic structure, geometry, diagnostics, and stable SVG structure; exact full-string snapshots are used only when the output contract requires them.
- Every unsupported/lossy path exercised by a fixture must assert its diagnostic code and retention/recovery behavior.
- Verification results and limitations are recorded in `Website/Notation/Notation Doc/DOC.md` at the phase gate. This Plan-only revision does not edit that evidence file.

---

## 8. Phase workflow and change control

Work on one implementation phase at a time:

1. Confirm the phase scope, dependencies, deliverables, status, and acceptance tests in this PLAN.md.
2. Modify only the authorized Notation Engine implementation/test/fixture files for that phase; do not mix in Writer Engine or unrelated work.
3. Run the documented tests and verification commands from the engine package.
4. Decide the gate from actual command output and owned fixture evidence, not from intent or code presence alone.
5. Record phase, date, changed files, decisions, commands/results, limitations, and next step in `Website/Notation/Notation Doc/DOC.md`.
6. Mark a phase complete only after its acceptance criteria pass and the DOC.md evidence supports the claim.
7. If a gate fails, stay in that phase and resolve or document the failure before moving on.
8. Keep historical checkpoints intact; update this Plan's current status and mapping without rewriting history or upgrading a partial milestone into whole-phase completion.

---

## 9. Overall definition of done

Notation Engine may be called production-ready only for a clearly declared release subset, and only when all of the following are true:

- It runs as an independent package/runtime and is usable by Writer Engine or another consumer solely through a documented, versioned public API.
- It has a stable semantic score model, deterministic validation/diagnostics, exact timing for the declared feature subset, and tested programmatic commands/transactions/history.
- Its declared MusicXML subset has reproducible import/export and semantic round-trip evidence; unsupported/lossy data is reported.
- The supported notation features have owned semantic and rendering/layout fixtures, including at least one verified multi-system and multi-page score before page-output claims.
- Original M Sharing glyphs and rendering output are validated for the declared fixture set; output has the documented accessibility and print properties claimed for that release.
- Clean-install typecheck, build, tests, integration/regression checks, and release verification pass.
- Malformed/untrusted input is bounded and does not crash; known limitations, supported feature matrix, performance budgets/results, and provenance are documented.
- No UI, Writer Engine, browser DOM, account, network, audio, Video Engine, Cloudflare, or Supabase dependency is needed for core operation or tests.

Passing this checklist does not mean feature parity with MuseScore or any other application. It means only that the explicitly documented release subset meets its own tested contract.

## Phase 7S — Bounded navigation glyph engraving

**Status:** Implemented for the bounded visual subset; navigation traversal remains open.

- Added owned `segno` and `coda` glyph definitions.
- Rendered parsed navigation marks as deterministic source-linked SVG glyph groups instead of text fallback.
- Added deterministic spacing for multiple navigation marks in one measure.
- Preserved MusicXML parse/export round-trip for the visual marks.
- Kept repeat/ending relationship targets and traversal/playback semantics as a separate remaining acceptance item.


## Phase 7 — bounded violin/viola/cello/orchestral conventions slice (2026-12-05)

This slice is complete for a deliberately bounded convention profile, not universal orchestral support. The engine now recognizes owned MusicXML instrument-name fixtures for `Violin`, `Viola`, `Violoncello`/`Cello`, `Double Bass`/`Contrabass`, and `String Orchestra`/`String Ensemble`; maps them to the existing `strings` family where appropriate; and carries a validated `InstrumentConvention` policy value (`violin`, `viola`, `cello`, `double-bass`, or `orchestral-strings`). Existing MusicXML clefs remain authoritative and are covered by G, C, and F clef evidence. Export emits stable `EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED` diagnostics because this policy metadata is not a native MusicXML convention element.

Owned acceptance evidence is in `test/fixtures/phase-7-strings-orchestral.musicxml` and `test/phase-7-strings-orchestral.test.mjs`: import inference, model validation, clef-aware engraving/SVG glyph presence, export loss diagnostics, and MusicXML re-import all pass. Broader orchestral articulations, divisi, instrument-specific range policies, clef-change policy, bowing/fingering semantics, playback/traversal, and collision-aware engraving beyond the bounded generic mark profile remain separate TODO work.


## Phase 7 — bounded navigation traversal and relationship semantics (2026-12-05)

This navigation slice is complete for the declared bounded contract. The engine now exposes `traverseScore()` with deterministic per-part traversal over the first staff: forward/backward repeats with explicit or default repeat counts, first/second ending skip/selection, bounded step limits, and stable diagnostics for missing repeat starts, missing ending closures, and missing requested segno targets. Segno and coda marks are resolved to stable measure targets. Existing visual glyph rendering and MusicXML mark round-trip remain supported.

This slice intentionally does not claim playback-engine integration or full MusicXML navigation control semantics. The bounded D.S./To Coda/Fine controls and cross-part visit-sequence warning are implemented; automatic reconciliation of navigation paths across parts/staves and application playback commands remain outside the contract.

Owned acceptance evidence is in `test/navigation.test.mjs`: a repeat/first-ending/second-ending fixture verifies deterministic measure visit order and iteration numbers, segno/coda target resolution, segno-start behavior, and stable missing-target diagnostics.


## Phase 7 — bounded lyrics/dynamics collision-aware placement (2026-12-05)

This slice is complete for the declared bounded engraving contract. Lyric `extend=start|continue` now produces a renderer-neutral extender span between the owning event anchor and the next matching verse anchor when space permits. Existing syllabic/elision text remains preserved. Multiple lyric verses retain deterministic vertical lanes, and below-staff directions are placed in a lane below the lyric stack so dynamics do not overlap lyric geometry. The placement remains source-linked and deterministic; normal collision diagnostics still report unrelated mark collisions rather than hiding them.

Owned acceptance evidence is in `test/phase-7-lyrics-dynamics.test.mjs`: a MusicXML fixture verifies two lyric verses, an extender span, below `mf`, no geometry collisions, deterministic SVG retention, and lyric MusicXML round-trip. Phase 7T separately implements paired same-measure dynamic hairpins. Cross-system extender continuation and hairpin continuation, lyric hyphen collision policy, and multi-staff collision resolution remain separate TODO work.


## Phase 7 — bounded articulation and chord-symbol placement (2026-12-05)

This slice is complete for the declared bounded contract. MusicXML articulation placement (`above`/`below`) is retained through import/export and applied to renderer-neutral mark geometry. Chord-symbol degrees preserve `add`, `alter`, and `subtract` semantics through import/export and render with deterministic quality/degree/bass text. Articulation marks, chord symbols, and existing measure marks use bounded deterministic collision-aware lanes; placement candidates that cannot be placed within the lane budget retain stable unresolved diagnostics, and overwide chord symbols retain an explicit overflow diagnostic. Common articulation marks use owned M Sharing vector glyphs; unsupported articulation text remains readable via the text fallback. The owned acceptance fixture verifies repeatable, collision-free geometry, deterministic SVG, and MusicXML round-trip.

Owned evidence is in `test/fixtures/phase-7-articulation-chord-placement.musicxml` and `test/phase-7-articulation-chord-placement.test.mjs`. This does not claim complete MusicXML chord-quality nomenclature, family-specific orchestral/bowing semantics, cross-staff collision resolution, or unbounded placement: those remain outside this completed slice.


## Phase 7Y — bounded cross-voice grace-note spacing

The engraver now resolves overlapping grace-note groups from different voices within a measure using a deterministic, bounded horizontal search. When moved, each grace group’s noteheads, stems, and flags move together; if no in-measure candidate clears the other voice’s principal notes/rests and already placed grace heads, the group remains at its original position and receives warning `GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED`.

The owned two-voice MusicXML fixture verifies deterministic, collision-free spacing and SVG preservation. A narrow-measure case verifies that an impossible placement returns a stable warning and repeatable geometry. This is only cross-voice grace-note collision spacing: same-voice preceding-geometry spacing remains unchanged, and spacing against marks, measure boundaries beyond the bounded search, and playback/timing behavior remain outside this slice. Grace-note support and Phase 7 remain partial/in progress.


## Phase 7Z — bounded explicit cross-beat beaming

Adjacent short events whose MusicXML primary beam markers explicitly continue a beam may remain in one beam group across a metric beat boundary. Unmarked events continue to use the existing beat-based grouping; rests, inconsistent stem directions, and excessive horizontal gaps still break groups. The owned fixture verifies MusicXML parsing/export round-trip, deterministic renderer-neutral geometry, SVG output, and unchanged implicit grouping. This does not claim general cross-beat grouping inference, beam continuation through rests, tuplet-specific grouping, or comprehensive advanced beaming.


## Phase 7AA — bounded multi-staff navigation path comparison

`traverseScore()` now returns the deterministic visit sequence and resolved navigation targets for each staff in a multi-staff part, while retaining the existing top-level per-part traversal fields as the first staff's canonical path. If another staff produces a different measure/iteration sequence, the part receives warning `NAVIGATION_STAVES_OUT_OF_SYNC`; staff-specific diagnostics remain available alongside each sequence. The owned regression covers matching paths, a divergent D.C./Fine case, stable diagnostics, and preservation of the first-staff result. This detects and exposes divergence; it does not propagate or reconcile controls between staves and does not integrate an application playback scheduler.


## Phase 7AB — bounded explicit beaming through one rest

A single short rest may occur inside an otherwise valid primary beam group only when its own MusicXML beam marker says `continue`, the preceding note has `begin`/`continue`, and the following note has `continue`/`end`. Rest markers are retained, validated, and round-trip through MusicXML; the beam geometry connects the pitched notes and does not treat the rest as a stem-bearing beam member. The owned fixture verifies deterministic geometry/SVG and confirms that removing explicit markers restores the rest as a grouping break. Multiple rests, secondary-beam levels, inferred beaming through rests, and tuplets remain open; bounded same-staff beam/notehead collision resolution is documented in Phase 7AF.


## Phase 7AF — bounded same-staff beam/notehead collision resolution

The geometry post-pass now treats unrelated same-staff noteheads, rests, and accidentals as beam obstacles, then searches deterministic half-staff-space vertical lanes: upward beams move upward, downward beams move downward, and member stem endpoints follow the resolved beam. The search is bounded at 16 lanes and emits `GEOMETRY_BEAM_COLLISION_UNRESOLVED` when no lane is available. Owned regression coverage verifies obstacle non-overlap, stem attachment, repeated engraving equality, and repeated SVG equality. This is a bounded collision resolver, not global spacing optimization or commercial engraving parity; Phase 7AG adds an integrated render fixture across rest bridges, tuplets, and collision resolution.

## Next planned update — MusicXML compatibility hardening for Drum Preview (2026-12-06)

The Drum Video Preview diagnostic output confirms that the current engine can recover useful notation content from a real MusicXML file, but the declared import subset still needs a compatibility-hardening pass before the Preview can be described as quiet and production-friendly. The attached example produced one semantic error (`INVALID_KEY_SIGNATURE` because its key `<mode>` is not `major` or `minor`) and many explicit loss warnings for metadata, print/layout, MIDI metadata, note display fields, direction attributes, and metronome attributes. These diagnostics are valuable and must not be hidden, but the plan should distinguish harmless loss from content that affects semantic timing, notation, or downstream Sound Engine playback.

### Priority A — Drum-safe key-signature policy

- Accept a missing key signature and a percussion/no-key declaration such as `<mode>none</mode>` or another explicitly documented no-tonal-key form as a valid “no key signature” state for percussion parts.
- Preserve strict diagnostics for unknown or malformed tonal modes on pitched parts; do not silently reinterpret arbitrary values.
- Define whether the semantic model stores an explicit `none` policy or omits the key signature, and make import/export deterministic for that choice.
- Add owned drum fixtures for `major`, `minor`, no-key, and unknown-mode cases, covering document output, diagnostics, SVG, and Sound Engine-consumable timing preservation.

### Priority B — Diagnostic severity and recovery contract

- Classify unsupported metadata that cannot change score meaning (for example `<identification>`, `<defaults>`, `<credit>`, `<midi-device>`, and `<midi-instrument>`) separately from unsupported semantic or visual content.
- Keep every ignored or lossy field source-located and deterministic, but provide stable aggregation/category information so a large exporter-generated file does not appear to have dozens of independent fatal errors.
- Preserve the current recovery rule: valid notes, rests, measure order, exact timing, percussion identity, and supported directions remain available when unrelated metadata is unsupported.
- Add a bounded diagnostic-count/summary contract for hosts, while retaining the full diagnostics array for programmatic consumers.

### Priority C — Real-world MusicXML subset coverage

- Add sanitized, license-safe fixtures exported by at least the supported Drum workflow for `<print>`, `<defaults>`, `<credit>`, MIDI metadata, note display fields, direction attributes, and metronome attributes.
- Decide per field whether it is supported, intentionally ignored, approximated, or deferred; record the decision in the import/export loss diagnostics instead of adding broad parser behavior without acceptance tests.
- Preserve semantic tempo when a metronome contains supported BPM information, while diagnosing unsupported metronome attributes without discarding the usable tempo.
- Add round-trip tests proving that unsupported presentation metadata does not change event onset, duration, measure traversal, percussion mapping, or the shared source consumed by Sound Engine.

### Priority D — Bounded percussion completeness

- Completed 2026-12-06 for the owned subset: the Percy MusicXML acceptance covers percussion clef, declared instrument names, display-position fallback, mapped noteheads, articulations, and unmapped instruments.
- Completed 2026-12-06: declared instruments without an owned mapping produce stable source-located `UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING` warnings; undeclared references retain the separate `UNKNOWN_PERCUSSION_INSTRUMENT_REFERENCE` warning. No General MIDI key is guessed.
- Preserve the audio-independent boundary: these tests validate notation/timing and event identity only; Sound Engine tests validate downstream audio mapping separately.

### Priority E — Preview acceptance and release evidence

- Run the actual Drum Video MusicXML fixture through parse → engrave → layout → SVG and confirm that one recoverable import issue does not clear the valid notation document.
- Confirm the same resulting `ScoreDocument` remains the only source for Sound Engine preview scheduling; Web must not add a second MusicXML parser or a key-signature workaround.
- Record the updated diagnostic counts, `npm run verify` result, fixture names, and known limits in `Notation Doc/DOC.md` when implementation begins.

Priority D is implemented only for the owned percussion subset documented above. The remaining Drum Preview compatibility work, including real preview-fixture acceptance, stays separately tracked; this does not add broad percussion vocabulary or change the Notation Engine's audio-independent boundary. The Notation Engine remains independent of Sound Engine, Video Engine, Writer Engine, Web UI, browser DOM, and audio resources.

## Phase 7AG — integrated advanced-beaming render acceptance

The owned `test/fixtures/phase-7-advanced-beaming-render.musicxml` fixture exercises explicit primary beaming through two consecutive short rests, same-ratio 3:2 tuplet grouping with a normal-note boundary, and a two-voice same-staff beam/notehead intersection resolved by the bounded lane search. `test/phase-7-remaining.test.mjs` verifies parsing/model validation, beam membership and flag suppression, obstacle non-overlap and stem attachment, deterministic multi-system page layout and accessible SVG output, plus MusicXML export/re-import preservation. This closes the advanced-beaming render-fixture TODO for these already bounded features; automatic beam inference, arbitrary tuplet subdivision, unbounded/global collision optimization, and commercial engraving parity remain out of scope.
## 10. Broad format implementation phases — newly approved direction

The following phases extend the existing MusicXML work; they do not erase completed history or mark unsupported formats as already implemented. Each phase must update the format registry, owned fixtures, public API contract, diagnostics/loss report, and `Notation Doc/DOC.md` evidence before it is called complete.

### Format Phase A — Canonical format registry and safe intake

**Goal:** Give every consumer one deterministic entry point for identifying and loading music files.

**Planned contract:** `detectMusicFormat(input)`, `listSupportedFormats()`, `importMusic(input, options)`, and `exportMusic(document, format, options)` at the public package boundary. Results expose `formatId`, `containerId`, `adapterVersion`, `fidelityClass`, `document`, diagnostics, and loss report.

**Acceptance gates:** content sniffing works even when extensions are wrong; XML, ZIP, MIDI, and text signatures are distinguished; ambiguous or unsupported files return stable diagnostics; input bytes are not mutated; ZIP path traversal, decompression size, nesting depth, entry count, and resource-size limits are tested; no browser/DOM/network dependency is introduced.

**Implementation status (2026-12-06): Complete for the Phase A intake contract.** `npm run verify` passes with the public registry/detection/import/export APIs and Phase A tests. Plain MusicXML and the bounded `.mxl` import subset are now implemented; ZIP64, nested packages, `.mscx`/`.mscz` import, MIDI/MEI/ABC/LilyPond parsing, and reference-media reconstruction remain unclaimed. Evidence and the exact verification result are recorded in `Notation Doc/DOC.md` under “Format Phase A — canonical registry and safe intake” and the Format Phase D entry.

### Format Phase B — MuseScore native `.mscx` importer

**Goal:** Import the supported semantic subset of MuseScore's XML score representation directly into `ScoreDocument`.

**Priority fields:** score metadata, parts/instruments, staves, measures, voices, notes, rests, chords, durations, tuplets, ties, clefs, key/time signatures, dynamics, articulations, lyrics, tempo/directions, repeats, and percussion declarations where the canonical model can represent them.

**Acceptance gates:** sanitized `.mscx` fixtures for piano, multi-voice, drum, lyrics, dynamics, repeats, and string/tab cases; deterministic model output; source-located unsupported-field diagnostics; no application-specific playback/plugin/script execution; semantic comparison against equivalent MusicXML fixtures where both formats express the same subset.

**Implementation status (2026-12-06): Complete for the bounded MSCX structural/voice foundation slice.** The adapter imports sanitized `museScore` XML with score title, parts, single-staff measures, voices, notes, chords, rests, MIDI pitches, duration types, dots, clef, key, and meter into the canonical `ScoreDocument`. Shared bounded XML intake and source-located diagnostics are used; export, `.mscz`, multi-voice edge cases, tuplets, ties, lyrics, dynamics, repeats, percussion, tablature, and broader MuseScore version compatibility remain deferred.

### Format Phase C — MuseScore native `.mscz` package importer

**Goal:** Load the packaged form without treating ZIP extraction as trusted application code.

**Priority behavior:** inspect archive entries, locate the score payload, retain only approved embedded resources, reject unsafe paths and oversized/compressed payloads, and report missing/ambiguous score entries explicitly.

**Acceptance gates:** `.mscz` and its extracted `.mscx` produce equivalent canonical documents and diagnostics; archive entry ordering does not change results; embedded image/font/plugin resources are not executed; package-only metadata has a documented loss policy; fixture provenance and parser license are recorded.

### Format Phase D — MusicXML container completion

**Goal:** Finish the existing XML subset and add compressed MusicXML without creating a second semantic pipeline.

**Acceptance gates:** `.xml`, `.musicxml`, and `.mxl` route through the same canonical MusicXML adapter; `container.xml` and root score selection are bounded and deterministic; the Drum no-key policy, diagnostic severity policy, and real-world exporter fixtures pass; equivalent compressed/uncompressed inputs retain event onset, duration, measure traversal, percussion identity, and supported tempo.

**Implementation status (2026-12-06): Complete for the bounded `.mxl` import slice.** `.mxl` ZIP members are structurally preflighted, synchronously decompressed with declared-size revalidation, and routed through the existing MusicXML parser. Exactly one UTF-8 `META-INF/container.xml` member and one eligible MusicXML rootfile are required; missing, ambiguous, unsafe, malformed, encrypted, oversized, or decompression-failing packages return deterministic diagnostics. Export, package resources/metadata, and the remaining real-world compatibility fixtures are still deferred.

### Format Phase E — MIDI event interchange

**Goal:** Support MIDI as an event/timing format while making its notation losses explicit.

**Import scope:** SMF header/track parsing, PPQ and supported SMPTE timing, tempo maps, note-on/off pairing, channels, programs, percussion channel, velocity policy, controllers selected by contract, track/part naming, and bounded quantization into measures/voices.

**Export scope:** deterministic MIDI for the declared event subset, tempo map, channel/program policy, percussion routing, and stable note ordering.

**Acceptance gates:** malformed running status, overlapping notes, missing note-offs, tempo changes, quantization boundaries, sustain/controller policy, and unsupported meta events have deterministic diagnostics. Tests must explicitly show that MIDI import does not claim exact beams, engraving, lyrics, page layout, or editorial intent.

**Implementation status (2026-12-06): Complete for the bounded deterministic event export slice.** MIDI export now emits SMF format 0/1 with PPQ 480, one track per part, stable track names, measure-level tempo, pitched note/chord timing, and the owned channel-10 percussion mapping. The public format API and registry expose MIDI export with `event-timing` fidelity and explicit loss reports. Additional staves, non-4/4 meter approximation, unsupported percussion IDs, controllers/programs, arbitrary quantization, voices, lyrics, engraving, and editorial layout remain outside this bounded slice and are diagnosed or documented as lossy where applicable.

### Format Phase F — MEI and ABC adapters

**Goal:** Add open text-based notation formats one at a time through independent adapters.

**MEI scope:** bounded score/staff/layer/event hierarchy, durations, tuplets, clefs, key/time, lyrics, directions, and supported editorial metadata with explicit loss reporting.

**ABC scope:** bounded voices, notes, rests, meter, key, tempo, chords, lyrics, repeats, and selected directives; unsupported text/layout directives remain diagnosed rather than treated as semantic score data.

**Acceptance gates:** each adapter has independent tokenizer/parser modules, format-specific fixtures, canonical-model equivalence assertions, deterministic export only for fields with a declared output contract, and no shared format-specific shortcuts in the MusicXML adapter.

### Format Phase G — Third-party notation adapters

**Goal:** Evaluate and add requested application formats without compromising legal, security, or maintenance boundaries.

**Candidates:** Guitar Pro `.gp`/`.gpx`, Capella `.cap`/`.capx`, LilyPond `.ly`, and other formats explicitly requested later. Each candidate is a separate decision, not an automatic commitment.

**Acceptance gates:** parser specification or compatible license is documented; no proprietary application binary is required at runtime; parser behavior is bounded and deterministic; standard notation/tab/tuning/technique mapping has owned fixtures; proprietary layout, plugin, playback, and linked-part features have explicit loss reports; unsupported candidates remain `deferred` in the registry.

### Format Phase H — PDF/image/audio/video reconstruction boundaries

**Goal:** Define how music-related media can become notation without falsely claiming that media files are structured score files.

- PDF/PNG/JPEG/TIFF/SVG score inputs route to a future OMR adapter that returns confidence per reconstructed object and provenance back to source regions.
- WAV/AIFF/FLAC/MP3/M4A/OGG inputs route to a future audio-transcription adapter that returns estimated notes, beat grid, instrument hypotheses, and uncertainty; it must not claim exact original notation.
- Video inputs route to a future vision/audio extraction workflow; frame/time provenance is mandatory.

**Acceptance gates:** these adapters are separate from native import, cannot silently overwrite a precise `ScoreDocument`, expose confidence/uncertainty, and are excluded from core Notation Engine verification until their resource and quality budgets are defined.

### Format Phase I — Cross-format conformance and release matrix

**Goal:** Prove that all supported formats converge on the same canonical semantics where they overlap.

**Acceptance gates:** a machine-readable matrix records import/export direction, fidelity class, supported fields, known losses, fixtures, parser version, and verification command for every format. Equivalent MuseScore/MusicXML/MEI/ABC fixtures are compared semantically; MIDI is compared at event/timing level; reference-media outputs are compared with confidence-aware expectations. Clean-install verification, fuzz/resource-limit checks, deterministic repeated runs, and documentation evidence must pass before a format is promoted from `planned` to `supported`.

The broad-format target therefore means: **one canonical Notation Engine, many controlled format adapters, explicit fidelity, and separate reconstruction services**—not a collection of unrelated parsers or an untestable promise to accept every file ever produced by a music application.

## Phase 7AH — bounded Drum-safe no-key key-signature policy (2026-12-06)

MusicXML `<mode>none</mode>` is now accepted as an explicit no-tonal-key value only for a percussion clef (current or declared in the same attributes block). Semantic validation permits the value only for percussion clefs or percussion-family parts; pitched parts retain strict `major`/`minor` validation and `INVALID_KEY_SIGNATURE` diagnostics. Export preserves the accepted mode for deterministic percussion round-trip. Owned percussion and focused pitched-rejection tests cover parse, validation, export, and recovery behavior.

This closes only Priority A's no-key policy slice from the Drum Preview compatibility plan. Diagnostic categorization/aggregation, real-world exporter metadata fixtures, tempo-attribute hardening, broader percussion completeness, and Preview release evidence remain separate planned work. The engine remains independent of Sound Engine, Video Engine, Writer Engine, Web UI, and browser/audio resources.

## Phase 7AI — bounded diagnostic summary and recovery contract (2026-12-06)

The public engine now exposes deterministic `diagnosticCategory()` and `summarizeDiagnostics()` helpers. The summary aggregates total/error/warning counts, source-location coverage, truncation state, per-code counts, and stable bounded categories for unsupported/loss, invalid semantic, resource-limit, geometry, and other diagnostics. The original source-located diagnostics array is preserved unchanged, including recovery diagnostics and `MUSICXML_DIAGNOSTICS_TRUNCATED`; the summary is an additional host-facing view rather than a replacement.

Owned model tests verify category aggregation, deterministic repeated summaries, source-location counts, truncation detection, and input-array preservation. This closes the bounded Priority B summary slice only. It does not claim automatic severity inference, hidden-loss suppression, a logging service, or completion of Drum Preview metadata fixtures, tempo hardening, broad percussion coverage, or Preview release evidence.
