# M Sharing Notation Engine — Product Direction and Implementation Plan

**Status:** Core implementation remains paused under the re-baselined scope; the narrow Drum Studio Preview integration support below was separately authorized on 2026-12-05
**Scope date:** 2026-12-02
**Owner:** M Sharing
**Product:** Independent, reusable Music Notation Core Engine
**Target package:** `Website/Notation/Notation Engine/`

---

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
6. **Interchange and output:** MusicXML import/export, documented semantic round-trip expectations, SVG output, and later PDF/print-ready output. Unsupported or lossy content must be surfaced through diagnostics rather than silently discarded.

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
MusicXML Import and Export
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
- Parse/import and export MusicXML, returning diagnostics and explicit loss information.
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
| Guitar and bass | Fixtures for standard notation, instrument transposition/range policy, and supported guitar/bass-specific marks; all unsupported constructs are diagnosed. No user-facing guitar/bass panel is part of this engine. |
| Standard notation and tablature | Linked standard/tab score fixture with string/fret assignment and synchronization rules; verify round-trip of supported fields and deterministic layout. Tablature is not complete until both semantic constraints and rendering are tested. |
| Violin, viola, cello, orchestral instruments | Owned fixtures for instrument identity, clef/range/transposition policy as applicable, multiple parts, and score-level layout; unsupported instrument conventions produce stable diagnostics. |
| Grace notes | Fixtures for supported grace-note types, attachment/ordering, spacing, and playback-independent timing semantics; verify no collision with the principal note in approved layout checks. |
| Repeats, endings, segno, coda | Semantic fixtures for repeat start/end, first/second endings, segno, and coda; validate navigation/structure relationships and MusicXML round-trip or report each unsupported/lost field. |
| Chord symbols | Semantic chord-symbol fixture set covering root, quality, and supported alterations/bass note; parser/exporter and layout tests must preserve supported meaning and diagnose unsupported syntax. |
| Lyrics | Multiple lyric verses and syllable/separator behavior fixtures; verify alignment and explicit diagnostics for unmodeled lyric attributes. |
| Dynamics and articulations | Fixtures for representative dynamic levels, dynamic/text directions, and supported articulations; test semantic retention, placement, and export loss diagnostics. |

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

- MusicXML import/export is a documented subset. Owned hand-authored fixtures must parse → model → export → parse with semantic equivalence for every field claimed as supported.
- Formatting byte equality is not required unless a later contract explicitly requires it. Layout-specific preservation must be stated separately.
- Every ignored, downgraded, approximated, or unsupported feature must produce a stable diagnostic or documented loss report where applicable. Valid score content should be retained during bounded recovery.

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

### Phase 3 — MusicXML import/export and interchange

**Goal:** Exchange a declared semantic subset and make unsupported/lossy fields visible.

**Scope:** deterministic MusicXML subset parser/exporter; multi-staff and voice timing; score/part/staff/measure/event and supported directions/notations; parser recovery; loss diagnostics; semantic round-trip fixtures.

**Acceptance criteria:**
- Every claimed supported field has an owned import/export/round-trip fixture.
- Parse → model → export → parse preserves the documented semantic subset deterministically.
- Unsupported/malformed constructs yield stable diagnostics with source locations where available; valid recoverable content remains available.
- Explicitly document byte-format, layout, and semantic fidelity limits; do not claim complete MusicXML coverage.
- Run `npm run verify`; retain specific test count and results in DOC.md.

**Status:** Complete for the declared, tested MusicXML subset. DOC.md records the Phase 3A–3Y implementation and verification evidence. This does not claim complete MusicXML 4.0 coverage; unsupported and lossy constructs remain explicitly diagnosed and documented. Latest documented run: 83 tests passed, 0 failed.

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

**Status:** In progress by explicit user direction. Phase 7A provides explicit semantic transposition; Phase 7B adds optional part instrument identity/family and declared written-to-concert intervals with metadata-driven per-part transposition; Phase 7C preserves MusicXML instrument names and diatonic/chromatic intervals with an explicit family-loss diagnostic; Phase 7D models repeat/ending barlines with semantic validation and MusicXML round-trip; Phase 7E adds lyric verse/syllable/elision/extension semantics with MusicXML round-trip; Phase 7F models ordered grace-note attachment to pitched principals; Phase 7G retains visual segno/coda marks and diagnoses unsupported navigation actions; Phase 7H adds verse-tagged structured lyric geometry; Phase 7I adds a partial chord-symbol subset; Phase 7J retains an unpitched percussion subset; Phase 7K adds generic percussion notehead/stem/flag/beam/articulation geometry and SVG instrument-ID labeling; Phase 7L adds compact ordered grace-note heads, stems/flags and an owned slash glyph; Phase 7M preserves and validates MusicXML steal-time percentages and rational make-time while keeping notation cursor timing unchanged, and shifts grace groups clear of preceding same-voice heads/rests with stable unresolved/cross-voice collision diagnostics. Remaining Phase 7 acceptance cases are explicitly listed as TODO tests in `Notation Engine/test/phase-7-remaining.test.mjs`; TODOs are not acceptance evidence. Percussion mapping/instrument-specific heads/clef glyph and complete collision-aware layout remain open. Grace-note spacing against other voices, marks, stems/beams, lyrics, boundaries, playback timing, and complex ornamentation remains open. Chord-symbol collision-aware spacing, complete MusicXML harmony syntax/quality diagnostics, and dedicated layout behavior remain open. Piano cross-staff relationships, family fixtures for guitar/bass and orchestral instruments, linked tab assignment/rendering, navigation relationships/traversal and dedicated glyphs, octave-transposition policies, full lyrics/extender spacing, dynamics/articulation collision-aware placement, advanced beaming/engraving, and other capability-specific gates remain open as detailed in DOC.md. No Phase 7 capability is promoted to fully supported.
**Status:** In progress by explicit user direction. Phase 7A provides explicit semantic transposition; Phase 7B adds optional part instrument identity/family and declared written-to-concert intervals with metadata-driven per-part transposition; Phase 7C preserves MusicXML instrument names and diatonic/chromatic intervals with an explicit family-loss diagnostic; Phase 7D models repeat/ending barlines with semantic validation and MusicXML round-trip; Phase 7E adds lyric verse/syllable/elision/extension semantics with MusicXML round-trip; Phase 7F models ordered grace-note attachment to pitched principals; Phase 7G retains visual segno/coda marks and diagnoses unsupported navigation actions; Phase 7H adds verse-tagged structured lyric geometry; Phase 7I adds a partial chord-symbol subset; Phase 7J retains an unpitched percussion subset; Phase 7K adds generic percussion notehead/stem/flag/beam/articulation geometry and SVG instrument-ID labeling; Phase 7L adds compact ordered grace-note heads, stems/flags and an owned slash glyph; Phase 7M preserves and validates MusicXML steal-time percentages and rational make-time while keeping notation cursor timing unchanged, and shifts grace groups clear of preceding same-voice heads/rests with stable unresolved/cross-voice collision diagnostics. The current continuation adds integer octave-change to instrument transposition metadata, written/concert conversion, and MusicXML round-trip for one owned guitar fixture; this is partial evidence only. Remaining Phase 7 acceptance cases are explicitly listed as TODO tests in `Notation Engine/test/phase-7-remaining.test.mjs`; TODOs are not acceptance evidence. Percussion mapping/instrument-specific heads/clef glyph and complete collision-aware layout remain open. Grace-note spacing against other voices, marks, stems/beams, lyrics, boundaries, playback timing, and complex ornamentation remains open. Chord-symbol collision-aware spacing, complete MusicXML harmony syntax/quality diagnostics, and dedicated layout behavior remain open. Piano cross-staff relationships, family fixtures for guitar/bass and orchestral instruments, linked tab assignment/rendering, navigation relationships/traversal and dedicated glyphs, complete octave-transposing instrument policies and interoperability, full lyrics/extender spacing, dynamics/articulation collision-aware placement, advanced beaming/engraving, and other capability-specific gates remain open as detailed in DOC.md. No Phase 7 capability is promoted to fully supported.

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
