# M Sharing Notation Engine — Product Direction and Implementation Plan

**Product:** Independent, reusable Music Notation Core Engine
**Owner:** M Sharing
**Target package:** `Website/Notation/Notation Engine/`
**Scope date:** 2026-12-02
**Last restructured:** 2026-12-06 (status reconciliation: Phase 5R implemented for the engine/package scope; Bravura-primary rule recorded; remaining glyph coverage listed in Section 9.1. This revision changes the Plan only; the code evidence is in DOC.md.)

**Authorization state**

- Core implementation remains paused under the re-baselined scope, except for the exceptions below.
- Authorized exception 1: the bounded Phase 7 closeout (2026-12-06), recorded complete in Section 5 (Phase 7) and Section 6.
- Authorized exception 2: the narrow Drum Studio Preview integration support (2026-12-05), described in Section 3.1.
- Authorized exception 3: the Phase 5R SMuFL + Bravura glyph migration (2026-12-06), implemented and verified for the engine/package scope; see Section 4.6, Phase 5R, and DOC.md.
- Approved direction: the broad format roadmap in Section 8; bounded slices already implemented are recorded there.
- Planned, **not yet authorized for implementation**: Phase 9, the consumer-facing timing, notation-area fit, drum-map, and query APIs in Sections 4.7–4.10.

**How to read this plan:** Sections 0–4 are the contract. Section 5 holds the dependency-ordered phases 0–9 (including Phases 5R and 9). Section 6 is the Phase 7 sub-slice register. Section 7 is the Drum Preview compatibility work. Section 8 is the broad format roadmap. Section 9 lists all remaining work in one place. Sections 10–13 cover testing, workflow, definition of done, and history. Section 14 is the decision log and the open questions.

---

## At a glance — current status

| Area | Status | Notes |
|---|---|---|
| Phase 0 — scope and architecture | Complete (historical) | Writer/Core re-baseline in this plan is accepted as scope direction; no Writer adapter exists |
| Phase 1 — semantic model and timing | Complete for declared subset | Phases 1A–1L in DOC.md |
| Phase 2 — commands, transactions, history | Complete for declared scope | DOC.md Phase 2 gate |
| Phase 3 — MusicXML interchange | Complete for declared subset | Not full MusicXML 4.0 |
| Phase 4 — engraving geometry | Complete for tested subset | 104 tests at gate; glyph metrics, anchors and engraving thicknesses now come from Bravura/SMuFL (Phase 5R) |
| Phase 5 — glyphs and SVG (earlier owned-glyph version) | Complete historically, **superseded** | Owned catalog removed; replaced by Phase 5R |
| Phase 5R — SMuFL + Bravura glyphs and SVG | **Complete for engine/package scope (2026-12-06)** | 230 pinned glyphs; 290 tests; mirror parity; 497,854-byte mirror; Web Preview browser acceptance remains a Section 3.1 consumer item |
| Phase 6 — layout and page composition | Complete for declared contract | |
| Phase 7 — advanced notation and instruments | Complete for bounded closeout subset (2026-12-06) | Per-family status in DOC.md; slices in Section 6; dynamics/hairpins/grace slash now SMuFL glyphs |
| Phase 8 — quality and release | Complete for private v0.1 subset (2026-12-03) | Re-verified after Phase 5R: 290 tests, 497,854-byte mirror; not a production-ready claim |
| Format Phase A — registry and safe intake | Complete | |
| Format Phase B — `.mscx` import | Complete for bounded structural/voice slice | Export and broader coverage deferred |
| Format Phase C — `.mscz` package import | No implementation recorded | |
| Format Phase D — MusicXML containers | Complete for bounded `.mxl` import slice | Real-world fixtures still open |
| Format Phase E — MIDI | Export slice complete; import scope still planned | |
| Format Phases F, G, H, I | Planned | |
| Drum Preview Priority A (no-key policy) | Complete (Phase 7AH) | |
| Drum Preview Priority B (diagnostic summary) | Complete (Phase 7AI) | |
| Drum Preview Priority C (real-world fixtures, tempo) | Open | |
| Drum Preview Priority D (percussion, owned subset) | Complete (2026-12-06) | |
| Drum Preview Priority E (acceptance evidence) | Open | |
| Pre-Phase-5R decisions (Section 4.6) | Resolved 2026-12-06 | Bravura 1.482; `opentype.js` dev tool; `M Sharing Text`; 500,000-byte budget (497,854 measured); bounded 230-glyph subset |
| Glyph coverage beyond current fixtures | Partial — Section 9.1 | Fermatas, ornaments, pedals, ottava, tuplets, repeat barlines, common/cut time, metronome beat-unit notes |
| Phase 9 — playback timeline and cursor-position API (Section 4.7) | Planned, not authorized | |
| Phase 9 — notation-area fit rendering (Section 4.8) | Planned, not authorized | |
| Phase 9 — drum notation map (Section 4.9) | Planned, not authorized | |
| Phase 9 — Writer-facing queries and incremental layout (Section 4.10) | Planned, not authorized | |

"Complete" always means complete for the declared, tested subset named in the phase, never universal support or parity with another application. Phase 5R's declared subset is the engine/package scope; the Web Preview browser acceptance is a Section 3.1 consumer item.

---

## 0. Cross-engine source-of-truth contract — approved 2026-12-06

Notation Engine is the central source of truth for supported music-file interpretation, semantic score meaning, exact notation timing, notation layout, and notation rendering. Writer Engine, Sound Engine, Video Engine, and the Web host are downstream consumers or orchestrators; none may create a parallel score model, file-format interpreter, or conflicting timing policy.

- Writer Engine calls this public API for authoring, validation, transformation, and rendering; it owns the editor UI, not the notation model.
- Sound Engine consumes this score/timing contract to produce audio; it does not own a standalone Play/Pause UI.
- Video Engine consumes notation/layout output for the reserved Drum Video notation area and consumes the same timing meaning for composition; it does not parse MusicXML a second time.
- Web owns routes, controls, and orchestration, while keeping each engine in its own package and preserving this one-way dependency direction.

The Notation Engine remains audio-independent and video-independent. Its public API must stay independently testable in a non-UI runtime.

### 0.1 What each consumer takes from the Notation Engine

This table says what each consumer may use. Anything a consumer needs that is not listed must be added to the Notation Engine's public API through this plan, not rebuilt inside the consumer.

| Consumer | Takes from the Notation Engine | Must not do |
|---|---|---|
| Writer Engine | Commands, transactions and history (Phase 2); validation; import/export; layout and rendering; element queries and incremental layout (Section 4.10) | Keep a second score model; use internal module paths |
| Sound Engine | The timing contract: exact event positions, durations, tempo, traversal order (repeats, endings, D.C./D.S./coda), and percussion identity (Section 4.7) | Parse MusicXML itself; define its own timing policy; guess a percussion identity |
| Video Engine | Layout and SVG for the notation area it supplies (Section 4.8); cursor positions over time (Section 4.7); the same timing meaning as Sound Engine | Parse MusicXML a second time; re-lay out the score on every frame; define notation geometry itself |
| Web host | The public package entry and the browser ESM mirror (Section 2.5); orchestration only | Add a second parser or a workaround for engine behavior (for example a key-signature workaround) |

Recorded decision: the Notation Editor does not hand scores to Create Video. The Notation Engine stays standalone, and the Notation Editor and Create Video each call it themselves.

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
5. **Glyphs and rendering:** SMuFL-standard glyph identifiers and metadata with the Bravura font as the notation glyph source (Section 4.6), deterministic SVG generation, score rendering, and page rendering.
6. **Interchange and output:** format detection, native and adapter-based import/export, documented semantic round-trip expectations, SVG output, and later PDF/print-ready output. Unsupported or lossy content must be surfaced through diagnostics rather than silently discarded.

The plan describes intended capabilities, not delivered ones. Naming a feature here does not imply that it already exists, that it is complete, or that the engine has parity with any commercial or open-source notation application.

### 1.2 What the engine explicitly does not do

This is the single canonical exclusion list. Other sections refer to it instead of repeating it.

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

Notation Engine must not depend on anything listed in Section 1.2. Core operations must work in a supported non-UI runtime (initially Node.js); worker/browser compatibility may be added without making the core depend on browser globals.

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

The package verification command currently documented by the engine package is `npm run verify` (typecheck, build, and Node tests). A phase is complete only when its stated acceptance criteria pass and the evidence is recorded in `Website/Notation/Notation Doc/DOC.md`. This planning revision does not change that file.

### 2.5 Distribution to the Web host (browser ESM mirror)

The engine package is the source of truth. The Web host consumes a browser ESM mirror published under the Web asset root (the mechanism already used for the Drum Studio Preview, Section 3.1). Rules:

- The mirror is generated from the package build. It is never edited by hand and contains no code path that the Node-tested package does not have.
- A parity check compares the mirror with the package build output. It must pass before any change that alters engine output is accepted.
- The mirror carries the engine version. Breaking public API changes follow the versioning policy in Section 2.3.
- The mirror has a maximum size budget of **500,000 bytes**, measured and recorded. Measured on 2026-12-06: **497,854 bytes** for the minified browser bundle (the Phase 5R completion pass measured 312,769 bytes; later glyph additions raised it). `test/phase-5r-offline.test.mjs` enforces the budget.
- DOC.md records how the mirror is produced and published, the parity-check command, and its latest result.

---

## 3. Scope and repository restrictions

This plan governs the Notation Engine package and its own future implementation work. This planning revision changes only:

```text
Website/Notation/Notation Plan/NOTATION PLAN.md
```

Engine implementation phases may change only the files necessary within `Website/Notation/Notation Engine/` and its tests/fixtures, unless a later explicitly approved task expands scope. The following are not included in this plan's implementation scope:

- Writer Engine or host Website UI.
- Video Engine, Drum/Guitar/Piano/Metronome/Writer modules.
- Sound Engine, SoundFont assets, or audio synthesis.
- Production deployment, account systems, or collaboration backend.
- Unrelated repository files.

Create directories and modules only when a phase needs them. Do not create empty scaffolding in advance.

### 3.1 Explicitly authorized Drum Studio Preview integration support

On 2026-12-05, the user separately authorized the Web Plan's Phase 4A consumer integration: display supported MusicXML notes from Drum Studio inside its existing Preview Video stage, with selectable Horizontal and Page layouts. The Web host owns file controls, selector behavior, and the preview overlay. The Engine may receive only the minimal public layout-aware SVG composition bridge and focused tests needed because `renderScoreSvg` currently accepts geometry but does not consume `ScoreLayout`; the browser ESM mirror is published and parity-checked under the Web asset root. This is a narrow integration exception to the general pause and does not accept the re-baselined Engine Plan as a whole, reopen unrelated Engine phases, promote Phase 7 notation families, or authorize video rendering, playback, or other consumer integrations.

### 3.2 Implemented glyph strategy change — SMuFL + Bravura (2026-12-06)

Section 4.6 and Phase 5R replaced the M Sharing-owned glyph catalog with SMuFL and Bravura. The work is implemented for the engine/package scope; the changed files are the Notation Engine package, its tests/fixtures, and `third_party/bravura/` inside the package (Section 4.6). The browser ESM mirror and Drum Studio Preview consume engine output; the mirror parity test passes, and the Web Preview browser acceptance remains a Section 3.1 consumer item. No unrelated work was mixed in.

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
| Dynamics and articulations | Fixtures for representative dynamic levels, dynamic/text directions, supported articulations, and paired same-measure crescendo/diminuendo wedges; test exact offset retention, placement/collision behavior, SVG rendering, and export loss diagnostics. Dynamics render with SMuFL `dynamic*` glyphs, hairpins with `dynamicCrescendoHairpin`/`dynamicDiminuendoHairpin`, and the grace-note slash with `graceNoteSlashStemUp`/`Down`. A later Phase 7 slice covers bounded cross-measure/system hairpin continuation (recorded in DOC.md); broader dynamic engraving remains limited to the documented fixture subset. |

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

- No format adapter may import any dependency excluded by Section 1.2 (Sound Engine, Video Engine, Writer Engine, Web UI, browser DOM, audio resources, and so on).
- Import must be bounded against malformed XML, ZIP bombs, path traversal, decompression size, nesting depth, event count, and excessive text/resource sizes.
- Embedded fonts, images, plugins, scripts, and external links are never executed; only explicitly supported safe resources may be read.
- Format-specific metadata must not alter the canonical timing policy without a documented semantic conversion rule.
- Diagnostics must identify format, source location or package entry where available, severity, code, recoverability, and affected semantic field.
- Equivalent content from equivalent supported containers must produce deterministic canonical documents and diagnostics, independent of file path or archive entry order.

#### F. Roadmap order

The phased implementation roadmap is defined once, in Section 8 (Format Phases A–I). The earlier eight-item roadmap list maps onto it as follows:

| Earlier roadmap item | Section 8 phase |
|---|---|
| 1. Format foundation | Format Phase A |
| 2. MuseScore native files | Format Phases B and C |
| 3. MusicXML containers | Format Phase D (plus Section 7, Drum Preview compatibility) |
| 4. MIDI event interchange | Format Phase E |
| 5. MEI and ABC adapters | Format Phase F |
| 6. Third-party notation adapters | Format Phase G |
| 7. Reference media boundary | Format Phase H |
| 8. Release matrix | Format Phase I |

### 4.6 Glyph and font strategy — SMuFL + Bravura (implemented and verified 2026-12-06)

**Decision.** M Sharing stops building its own notation glyph catalog and metrics. The engine uses the SMuFL (Standard Music Font Layout) glyph naming and metadata standard with the Bravura font as the notation glyph source. Reason: building original glyphs and engraving metrics in-house was too complex and expensive, while SMuFL/Bravura is an established, openly licensed standard that already provides glyph outlines, bounding boxes, anchors, and engraving defaults. The M Sharing-owned glyph catalog is removed; `src/render/glyphs.ts` no longer exists, and no owned-glyph fallback is kept.

**Status (2026-12-06).** Phase 5R is complete for the engine/package scope: Bravura 1.482 and its SMuFL metadata are pinned, 230 glyphs are converted, `npm run verify` is green with 290 tests, the published mirror is byte-identical and 497,854 bytes, and the coverage guard is in place. The Web Preview browser acceptance remains a Section 3.1 consumer item.

**Principles.**

- SMuFL glyph names are the engine's canonical glyph identifiers.
- Bravura outlines and SMuFL metadata are converted at build time into deterministic SVG path data and a metadata module that ships inside the engine. The core never loads or parses a font file at runtime and never depends on browser font loading, DOM, or network access (Section 1.2 and Section 2.1 remain true).
- Glyph access goes through one internal module keyed by SMuFL glyph names, so a different SMuFL-compliant font could be substituted later without touching geometry or layout code.
- Engraving geometry takes glyph bounds, stem/beam/flag anchors, and engraving defaults from the SMuFL metadata instead of M Sharing-owned constants. SMuFL defines no tie or slur anchors, so tie/slur geometry stays computed and only their thickness comes from `engravingDefaults`.
- Lyrics, chord-symbol text, titles, and other text are not SMuFL music glyphs; they keep the text/font-fallback policy already used by the SVG renderer.
- A glyph that is requested but missing from the pinned font/metadata produces a stable diagnostic rather than silent omission.
- **Bravura-primary rule (2026-12-06).** Every musical symbol the engine draws is a pinned SMuFL glyph, except (a) geometry-only marks for which SMuFL defines no glyph (staff lines, ledger lines, stems, beams, ties, slurs, barlines, the open-string circle) and (b) text (tempo numbers, lyrics, chord symbols, titles, plain words). Dynamics, hairpins and the grace-note slash are glyphs: `dynamicPiano`…`dynamicFFFFFF` and the sforzando family, `dynamicCrescendoHairpin`/`dynamicDiminuendoHairpin`, and `graceNoteSlashStemUp`/`graceNoteSlashStemDown`.
- **Coverage guard.** `test/glyph-coverage.test.mjs` enumerates every glyph name the engine-to-SMuFL mappings can produce and fails if one is not in the pinned Bravura table. A new mapping must be added to the pinned set and the guard. `noteheadNull` is the single intentional no-ink exception: Bravura gives it no bbox, and the renderer draws no ink for it.
- **Unknown dynamic text.** A `<dynamics>` value with no SMuFL equivalent (`other-dynamics`) stays text; the text fallback remains for lyrics, tempo numbers and chord symbols.

**License and provenance.**

- Bravura is distributed under the SIL Open Font License 1.1. The exact version, source URL, checksum, license text, and copyright/Reserved Font Name notice are recorded in `third_party/bravura/SOURCE.md` (2026-12-06) and in `Notation Doc/DOC.md`; the pinned files and checksums are verified by `npm run bravura:check`.
- Outlines are used unmodified. Any modification or subsetting must be checked against the license terms (including Reserved Font Name rules) before it is done and recorded.
- This is an explicit, documented exception to the “no copied fonts or assets” rule in Section 10; it does not permit copying glyph artwork, fonts, or fixtures from notation applications.
- The pinned font/metadata version is part of the engine version for determinism purposes; upgrading it is a versioned change with updated fixtures.

**Impact that the migration must handle (status 2026-12-06).**

- Geometry constants derived from the old owned metrics (Phase 4/5) are re-derived from SMuFL metadata; `test/phase-5r-smufl-geometry.test.mjs` asserts the bounds, anchors and engraving thicknesses.
- Fixtures and tests from the Phase 7 slices that asserted owned glyph shapes (navigation glyphs, string-technique glyphs, articulation glyphs) are remapped to SMuFL glyph names; the Phase 7 closeout remains complete for its bounded subset.
- Output consumed by the Drum Studio Preview and the browser ESM mirror changes; `test/phase-5r-mirror-parity.test.mjs` and `test/web-runtime.test.mjs` verify the published mirror is byte-identical. The Web Preview browser acceptance remains a Section 3.1 consumer item.
- Documentation, the supported-feature matrix, and the Definition of Done wording refer to SMuFL/Bravura; this revision updates the Plan, and DOC.md records the code evidence.

**Delivery (status 2026-12-06).** Phase 5R is complete for the engine/package scope. The owned glyph catalog and all references to it are gone; the gates in Phase 5R pass. The Web Preview browser acceptance remains a Section 3.1 consumer item.
**Acquisition and storage rules (decided 2026-12-06).** These rules make sure the engine uses Bravura and SMuFL as files it owns, never as something it calls from outside.

- **One-time download.** A maintainer downloads the pinned Bravura release and its SMuFL metadata once, from the official source, during Phase 5R. The download is a manual or one-off step. It is not part of the engine's build, tests, or `npm run verify`.
- **Committed to the repository.** The downloaded files are committed under `Website/Notation/Notation Engine/third_party/bravura/`, together with the license text, the copyright and Reserved Font Name notice, and a `SOURCE` record (version, source URL, download date, and SHA-256 checksums of every file).
- **No fetching, ever.** The engine, its tests, `npm run verify`, the browser ESM mirror, and the Web host's notation drawing never fetch Bravura or SMuFL data from a CDN, a font service, GitHub, or a package registry, at runtime or at build time. Nothing in the pipeline needs network access to render notation. The Web host does not load Bravura as a separate web font to draw notation; notation glyphs come only from the SVG path data produced by the engine.
- **Generated data is committed too.** The build conversion reads only from `third_party/bravura/` and writes the engine's glyph data modules. The generated modules are committed. `npm run verify` re-runs the conversion, compares the result byte-for-byte with the committed modules, and checks the SHA-256 checksums of the pinned files.
- **No external font dependency.** The shipped engine imports no font package. Any tool used for the conversion is a development-time dependency only; its license is recorded and it is not part of the shipped engine.
- **Upgrades** are a deliberate, versioned change that updates the pinned files, the `SOURCE` record, the generated modules, and the affected fixtures together.

**Decisions (resolved 2026-12-06; evidence in DOC.md).**

1. **Pinned version:** Bravura 1.482 (`redist/otf/Bravura.otf`, `redist/Bravura.json`) and the SMuFL `glyphnames.json` metadata; every SHA-256 is recorded in `third_party/bravura/SOURCE.md` and re-checked by `npm run bravura:check`.
2. **Build tool:** `opentype.js@1.3.4` (MIT), a development-time dependency only; `tools/convert-bravura.mjs` writes `src/glyphs/bravura-data.ts`, and `tools/bravura-check.mjs` re-runs the conversion during `npm run verify`. The shipped engine imports no font package.
3. **Text font policy:** lyrics, titles, chord-symbol text and other prose keep the SVG renderer's text fallback (`M Sharing Text, sans-serif`); no bundled text font is added in this scope.
4. **Mirror size budget:** 500,000 bytes; measured 497,854 bytes on 2026-12-06 (the Phase 5R completion pass measured 312,769 bytes; later glyph additions raised it).
5. **Subsetting:** the conversion stores only the glyph outlines the engine draws (224 at the 2026-12-06 audit), not the whole font. The outlines are unmodified; the OFL 1.1 text and Reserved Font Name notice are committed with the pinned files, and the engine ships SVG path data rather than a font.

### 4.7 Playback timeline and cursor positions

**Why.** Sound Engine and Video Engine must share one timing meaning, and the Video's notation shows the note being played with a cursor. Both must come from the Notation Engine (Section 0).

**Playback timeline.** A public, deterministic result that lists, in playing order:

- each event's exact rational score position, its absolute time computed from the tempo map, its duration, its part/staff/voice, its source ID, and its percussion identity where one exists;
- repeats, endings, D.S./D.C., To Coda, and Fine already expanded using `traverseScore()`, so a repeated passage appears each time it is played and carries its iteration number;
- the total duration of the traversed score.

Requirements:

- Tempo changes are honored. If the score has no tempo, a documented default policy applies and is observable through a diagnostic.
- The rounding policy from exact positions to absolute time is documented and tested.
- The timeline contains no sound, SoundFont, program, or audio decisions. Count-in, Count Voice, and the Thank You video belong to the Video Engine; the timeline starts at the score's first event.

**Cursor positions.** Given a layout and a timeline, the engine returns, for any event or time, the cursor's position in notation space (x, y, height, and the source event it is anchored to), plus the scroll offset that keeps the cursor in view.

- Both presentation modes are supported: Horizontal scrolls from right to left and Page scrolls from bottom to top.
- Positions are precomputed as a list of keyframes, so a consumer does not re-lay out the score per frame.
- The cursor follows traversal order. A jump caused by a repeat or navigation mark is an explicit keyframe flagged as a discontinuity.
- Same score, options, and engine version give identical keyframes.

**Acceptance.** Owned fixtures cover a repeat with first/second endings, D.S./Coda/Fine, a tempo change, and a tuplet. Tests check exact positions, determinism, both layout modes, discontinuity flags, and that querying positions does not recompute layout. Everything runs in Node without audio, video, or DOM.

### 4.8 Notation-area fit rendering

**Why.** The Create Video final video has a notation section of a fixed size, and the notes must be shown fully inside it. The final video comes in three sizes (1920×1080, 1080×1080, 1080×1920), so the notation area differs per size.

**Contract.** The caller supplies the notation area rectangle and fit options. The engine never knows about video frames; it only knows a width, a height, a unit, margins, and a presentation mode.

- Notation View has exactly two modes: Page and Horizontal.
- The result must lie completely inside the supplied area, with no clipped elements. When notation cannot fit at a legible minimum scale, the engine returns a stable diagnostic rather than clipping silently.
- Horizontal mode keeps a documented padding before the first and after the last event, so notes at either end are never cut off.
- Scale, margin, and fit options are explicit, and equal inputs give equal coordinates.

**Acceptance.** Fixtures run at the notation-area sizes for all three video aspect ratios, in both modes, including a drum score with a percussion clef and a tempo mark. Tests check that every element's bounds lie inside the area, that the diagnostics fire when fitting is impossible, and that output is deterministic.

### 4.9 Drum notation map

**Why.** Drum is the first Create Video tool. Priority D (Section 7) only covers the owned Percy fixture, so the supported drum vocabulary is not yet defined.

**Deliverable.** An owned, documented table covering every supported percussion instrument. For each one it records the instrument identity, the staff position (line or space), the notehead type, the stem-direction convention, and the supported articulations.

- The initial instrument list is kick, snare, hi-hat (closed, open, pedal), toms, crash, and ride. The final list is set against the drum asset set used by Drum Studio; the plan does not assume it.
- Phase 5R uses SMuFL percussion glyphs (`noteheadXBlack`, `noteheadDiamondBlack`, `unpitchedPercussionClef1`, and the other mapped shapes); the drum map itself remains planned.
- The engine carries a stable instrument identity. Mapping that identity to audio, MIDI numbers, or Drum Studio photos belongs to Sound Engine and Video Engine. The engine guesses no General MIDI key (Priority D rule). Whether a MIDI number declared inside the file is retained as plain data is decided in Phase 9.
- A declared instrument without a mapping keeps the existing `UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING` warning.

**Acceptance.** One owned fixture per mapped instrument; tests for staff position, notehead, parse/export round-trip, SVG, and diagnostics for unmapped instruments.

### 4.10 Writer-facing queries and incremental layout

**Why.** Writer Engine writes notation live and must show it as the user writes. The editor UI is Writer's job (Section 1.3), but the geometry queries it needs belong to the engine.

- **Hit-testing:** given a point in notation space, return the source element IDs (note, rest, measure, staff) in a deterministic tie-break order. The reverse query returns the bounds of any source ID.
- **Incremental layout:** after a command or transaction, re-lay out only the affected measures and systems where possible. The result must be identical to a full layout; an equivalence test proves it.
- **Change summary:** a successful command or transaction result lists the IDs and regions it changed, so a host can update without diffing.
- **Performance:** budgets for hit-testing and incremental layout are declared and measured in Phase 9, not assumed here (the same rule as Phase 8).
- The engine contains no selection state, cursor UI, or input handling.

**Acceptance.** Tests cover hit-testing on single staff, grand staff, and multi-voice fixtures; the full-vs-incremental equivalence across the Phase 2 command set; the change summary contents; and that the engine remains DOM-free.

---

## 5. Implementation phases

The phases below are dependency-ordered. **A phase is not complete merely because a related function or checkpoint exists.** Complete a phase only when all acceptance criteria pass and the DOC.md records actual files, commands, results, limitations, and next step. Phase 7 sub-slices are collected in Section 6; they are not separate phases.

### Status reconciliation 2026-12-06

The completed phases were re-checked against the code on 2026-12-06. `npm run verify` passes with 290 tests, 0 failed; `format:check`, `bravura:check`, and `release:check` pass; the browser mirror is 497,854 bytes. No completion claim was invalidated.

- **Phase 5R** was recorded as “planned, not started”; it is implemented and verified for the engine/package scope. The pre-Phase-5R decisions are resolved. The owned glyph catalog and `src/render/glyphs.ts` are gone.
- **Phase 4** is unchanged as a contract; its glyph metrics, anchors and engraving thicknesses now come from Bravura/SMuFL.
- **Phase 7** remains complete for its bounded closeout subset. The glyph audit corrected three symbols that were not Bravura glyphs: dynamics, hairpins and the grace-note slash. Each now uses the named SMuFL glyph.
- **Phase 8** was re-verified against the SMuFL output: 290 tests and the 497,854-byte mirror.
- **Phases 1, 2, 3 and 6** have no glyph-system claim that the audit changes; their declared-subset statuses stand.
- **Remaining glyph coverage** (fermatas, ornaments, pedals, ottava, tuplet numbers, repeat barlines, common/cut time, metronome beat-unit notes) is feature work, not a completed-phase violation. Section 9.1 lists the SMuFL glyphs each must use.

This reconciliation is a Plan-only record; DOC.md holds the command output and the code evidence.

### Phase 0 — Product scope and architecture contract

**Goal:** Establish the independent core, public boundary, ownership rules, and verification baseline.

**Deliverables and acceptance criteria:**
- State that Notation Engine is a reusable Music Notation Core Engine, not a writing application.
- Define the one-way Writer Engine → Notation Engine API boundary and host-independent runtime exclusions.
- Define module ownership, public API/versioning direction, tests, and documentation gate.
- Record keep/repair/defer/remove decisions only with evidence.

**Status:** The original Phase 0 scaffold is recorded as complete in DOC.md, including the initial public pipeline boundary, typed contracts, package scripts, and `npm run verify`. The Writer/Core distinction is a product-scope re-baseline in this Plan; do not claim that a future Writer adapter or full API contract has been implemented.

### Phase 1 — Semantic music document model and score processing

**Goal:** Represent music as a stable semantic document and provide deterministic validation/timing primitives independent of UI and renderer.

**Scope:** score/part/instrument/staff/measure/voice/event model; core pitch/duration/meter/key/clef/tempo values; IDs and serialization; event onset/timing; tuplet-effective timing; validation and diagnostics; semantic transformations as explicitly scheduled.

**Acceptance criteria:**
- Owned model fixtures construct and serialize deterministically.
- Duplicate IDs, invalid values, broken references, unsupported events, duration overflow, and timeline errors have stable diagnostics and do not mutate inputs.
- Exact rational timing, ordering, tuplet scaling, and bounded cursor recovery are tested.
- Test model semantics without layout, SVG, Writer Engine, or DOM.
- Full phase completion requires the richer semantics and acceptance coverage listed in Sections 4 and 5; the existing timing milestones alone do not close it.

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

**Status:** Complete for the declared, tested MusicXML subset and its existing public boundary. This does not claim complete MusicXML 4.0 coverage or completion of the broader format roadmap. The remaining formats (Section 8) are separate follow-up adapters with their own fidelity gates; Format Phases A, B, D, and the MIDI export slice of E have since been implemented in bounded form.

### Phase 4 — Music engraving geometry

**Goal:** Convert semantic events and glyph metrics into renderer-neutral notation geometry. (After Phase 5R, glyph metrics come from SMuFL metadata; see Section 4.6.)

**Scope:** staff coordinate/unit conventions; notehead/stem/beam/flag/dot/accidental geometry; tie/slur and mark placement; voice-aware placement; collision detection and geometry diagnostics.

**Acceptance criteria:**
- Geometry is deterministic for the same model/options/engine version and inspectable without SVG/DOM.
- Owned fixtures cover single and grand staff, multiple voices, beams, rests, accidentals, ties/slurs, dynamics, articulations, and lyrics as they are added.
- Tests check geometry bounds, collision diagnostics, and relationships/anchoring to source IDs.
- No clipping/overlap claim is made beyond the tested fixture set; unresolved cases are surfaced and documented.

**Status:** Complete for the implemented and fixture-tested renderer-neutral geometry subset. Phase 4A–4E provide clef-aware coordinates, notehead/stem/rest/accidental geometry, chord-aware beams/flags/dots, exact-pitch ties across adjacent measures, paired semantic slurs, event-anchored directions/dynamics/articulations/lyrics, multi-voice and treble/bass grand-staff composition, enclosing bounds, and collision/overflow/unmatched-span diagnostics. Verification: 104 tests passed, 0 failed at the Phase 4 gate; the current suite is 290 tests after Phase 5R. This does not claim collision resolution, advanced engraving quality, MusicXML slur import, SVG rendering, or commercial notation parity; see DOC.md for the declared limits.

**SMuFL note (2026-12-06):** The geometry contract is unchanged, but its glyph metrics, stem/flag anchors and engraving thicknesses now come from Bravura/SMuFL (Phase 5R); `test/phase-5r-smufl-geometry.test.mjs` asserts the re-derivation.

### Phase 5 — Glyph catalog and SVG renderer (historical; superseded by Phase 5R)

This phase was originally defined as rendering approved geometry with original M Sharing-owned glyphs. It is kept as a historical record only. On 2026-12-06 the glyph strategy changed (Section 4.6); the owned-glyph requirements below no longer apply to new work.

**Original goal:** Render approved geometry with original M Sharing-owned glyphs and deterministic vector output.

**Original scope:** original glyph catalog and metrics; SVG structure, IDs/source references, text/font fallback, semantic labels, score/page SVG rendering.

**Original acceptance criteria:**
- Every glyph used by an accepted fixture has owned provenance and metrics tests.
- Same geometry/options/version produce deterministic, structurally valid SVG.
- Tests verify glyph bounds, stable source references, semantic metadata hooks, and no unexpected clipping/missing glyphs for the fixture set.
- No copied notation application glyph artwork, font, asset, source, or implementation is introduced; provenance is documented.

**Historical status:** Completed for the implemented and fixture-tested M Sharing-owned glyph/SVG subset. The completion gate covered owned provenance/metrics, deterministic structurally valid SVG, semantic source metadata, ledger lines, clef/key/time headers, two-staff output, bounds/clipping checks, and explicit unsupported-glyph diagnostics. It did not claim publication-ready engraving, complete instrument glyph coverage, page layout, or SVG/PDF production parity; see DOC.md for the declared limits. The SVG structure, source references, semantic labels, and deterministic-output requirements remain valid and carry into Phase 5R; only the owned-glyph catalog is superseded.

**Post-migration note (2026-12-06):** The owned glyph catalog and `src/render/glyphs.ts` have been removed; Phase 5R replaced them with pinned Bravura outlines and SMuFL names. This section is retained only as history.

### Phase 5R — SMuFL + Bravura glyphs and SVG renderer (complete for the engine/package scope, 2026-12-06)

**Goal:** Render approved geometry with SMuFL-standard glyph identifiers, pinned Bravura outlines and metadata, and deterministic SVG, and remove the M Sharing-owned glyph catalog completely.

**Scope:**
- Download Bravura and its SMuFL metadata once, commit them under `third_party/bravura/`, and pin them; record version, source, checksum, license, and notices (Section 4.6, acquisition and storage rules).
- A deterministic build step that converts the pinned outlines and metadata into engine-owned data modules (SVG path data, bounding boxes, anchors, engraving defaults). No runtime font parsing.
- One internal glyph-access module keyed by SMuFL glyph names.
- Re-derive engraving geometry constants from SMuFL metadata and update the renderer to use them.
- Remap every glyph use in the existing fixtures and Phase 7 slices to SMuFL names.
- Remove the owned glyph catalog, its metrics, its provenance tests, and every reference to them.
- Keep the Phase 5 SVG requirements: structure, IDs/source references, text/font fallback, semantic labels, score/page SVG rendering.

**Acceptance criteria:**
- Every glyph used by an accepted fixture resolves to a SMuFL name present in the pinned Bravura metadata; missing glyphs produce a stable diagnostic. `noteheadNull` is the single intentional no-ink exception: Bravura gives it no bbox, the renderer draws no ink for it, and `test/glyph-coverage.test.mjs` names the exception explicitly.
- Provenance and license files for Bravura/SMuFL are in the repository and recorded in DOC.md; the pinned version and checksum are verified by a test or script.
- The build conversion is deterministic: repeated runs produce byte-identical output, and `npm run verify` confirms that the committed generated modules match a fresh conversion and that the pinned files match their recorded checksums.
- Build, tests, and `npm run verify` need no network access. No CDN, web-font, or remote reference to Bravura or SMuFL exists in the engine, the browser ESM mirror, or the Web host's notation rendering.
- The core contains no runtime font loading, DOM, or network dependency; the existing Node-only test run still passes.
- Same geometry/options/version produce deterministic, structurally valid SVG; stable source references and semantic labels are retained.
- Tests verify glyph bounds from SMuFL metadata, stem/beam/flag anchor use, and no unexpected clipping for the fixture set; tie/slur geometry is checked against the notehead endpoints with SMuFL thickness; collision and overflow diagnostics still pass.
- No owned glyph definitions, owned glyph metrics, or references to them remain in source, tests, fixtures, or documentation (except historical records).
- The browser ESM mirror and Drum Studio Preview parity check passes and the Preview shows complete notation; the change set contains no unrelated work. (Engine-side evidence: `test/phase-5r-mirror-parity.test.mjs` and `test/web-runtime.test.mjs` pass; the browser Preview acceptance is a Section 3.1 consumer item because no browser harness lives in this repository.)
- `npm run verify` passes; test counts, commands, results, limitations, and next step are recorded in DOC.md.

**Status:** Complete for the engine/package scope (2026-12-06). Evidence: pinned Bravura 1.482 and SMuFL metadata; `src/glyphs/bravura-data.ts` (230 glyphs at the 2026-12-06 audit) and `src/glyphs/smufl.ts`; `tools/convert-bravura.mjs` and `tools/bravura-check.mjs`; `test/phase-5r-*`, `test/glyph-coverage.test.mjs`, `test/web-runtime.test.mjs`; `npm run verify` green with 290 tests; the published mirror is byte-identical (`test/phase-5r-mirror-parity.test.mjs`) and 497,854 bytes. The Web Preview browser acceptance run remains a Section 3.1 consumer item because no browser harness lives in this repository; the engine-side mirror parity is the available evidence. The owned glyph catalog is removed; `src/render/glyphs.ts` no longer exists.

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

Individual slices are recorded in Section 6. Where a slice written before the closeout says that grace-note support or Phase 7 is “partial/in progress”, that refers to the per-capability classification in DOC.md (for example, grace notes remain classified partial); the closeout status above is the phase-level status.

**Glyph note (2026-12-06):** Dynamics, hairpins and the grace-note slash now render as SMuFL glyphs (`dynamic*`, `dynamicCrescendoHairpin`/`dynamicDiminuendoHairpin`, `graceNoteSlashStemUp`/`Down`); the Phase 7 closeout status is unchanged. Remaining glyph coverage for Phase 7 breadth (fermatas, ornaments, pedals, ottava, tuplet numbers, repeat barlines, common/cut time, metronome beat-unit notes) is listed in Section 9.1.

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

**Status:** Complete for the explicitly declared private v0.1 quality/release subset (2026-12-03); evidence, performance budgets, output contract, and exclusions are recorded in DOC.md. This does not complete Phase 7 feature coverage or declare the engine production-ready; expanding the supported feature matrix requires new owned fixtures and release-gate evidence. After Phase 5R, the release subset must be re-verified against the SMuFL-based output.

**Post-Phase-5R re-verification (2026-12-06):** `npm run verify` is green with 290 tests; the browser mirror is 497,854 bytes (budget 500,000); the release check passes. This satisfies the earlier "after Phase 5R" re-verification note for the declared subset.

### Phase 9 — Consumer-facing timing, fit, and query APIs (planned; not yet authorized)

**Goal:** Give Sound Engine, Video Engine, and Writer Engine the public, deterministic API surfaces they need so that none of them has to rebuild timing, layout, or hit-testing logic.

**Scope:** the playback timeline and cursor-position keyframes (Section 4.7); notation-area fit rendering (Section 4.8); the drum notation map (Section 4.9); hit-testing, incremental layout, and change summaries (Section 4.10).

**Dependencies:** Phases 1, 4, 6, and 7 (including `traverseScore()`). Timeline events do not depend on glyph metrics. Cursor positions, fit rendering, and hit-testing depend on geometry and layout; Phase 5R is complete for the engine/package scope, so the SMuFL-based geometry/layout dependency is settled for the declared subset.

**Acceptance criteria:**
- Each section's own acceptance block (4.7–4.10) passes with owned fixtures, and results are deterministic for the same inputs, options, and engine version.
- The new APIs sit on the public entry point with documented, typed contracts; no consumer needs an internal module path.
- No audio, video, DOM, network, or Writer dependency is introduced (Section 1.2); the Node-only test run still passes.
- The browser ESM mirror and its parity check pass with the new APIs (Section 2.5).
- Performance budgets for the new operations are published with measured results.
- `npm run verify` passes; test counts, commands, results, limitations, and next step are recorded in DOC.md.

**Status:** Planned. Not started. Requires explicit approval before implementation.

---

## 6. Phase 7 sub-slice register

Phase 7 work was delivered as small bounded slices. This register keeps every slice in one place, in order, with its status. Each entry is a record of what was delivered and what stays out of scope; none of them changes the phase-level status in Section 5.

**Register notes**

- The four slices dated 2026-12-05 were not given letter codes and are listed first by topic.
- Slice codes are not contiguous in this plan. Phase 7T (paired same-measure dynamic hairpins) is referenced by another slice but has no entry in this plan file; Phases 7X and 7AC have no entry in this plan file either. Their evidence is in DOC.md. They are listed in the index only so the gap is visible.
- Glyph note: entries that mention owned M Sharing glyph shapes (navigation glyphs, string-technique glyphs, articulation glyphs) describe history. Under Section 4.6 and Phase 5R those shapes are replaced by SMuFL glyphs; the semantic, placement, and round-trip behavior described stays valid and must be re-verified after the migration.

### 6.1 Index

| Slice | Topic | Status |
|---|---|---|
| Strings/orchestral conventions (2026-12-05) | Instrument convention profile | Complete (bounded) |
| Navigation traversal (2026-12-05) | `traverseScore()` repeats/endings/segno/coda | Complete (bounded) |
| Lyrics/dynamics placement (2026-12-05) | Lyric extenders, lanes | Complete (bounded) |
| Articulation/chord-symbol placement (2026-12-05) | Placement lanes, chord degrees | Complete (bounded) |
| 7S | Navigation glyph engraving | Complete (bounded visual subset) |
| 7T | Paired same-measure dynamic hairpins | Referenced only; see DOC.md |
| 7U | Instrument transposition policy | Complete (bounded) |
| 7V | String-family techniques | Complete (bounded) |
| 7W | Playback navigation controls | Complete (bounded) |
| 7X | — | No entry in this plan; see DOC.md |
| 7Y | Cross-voice grace-note spacing | Bounded; grace notes classified partial |
| 7Z | Explicit cross-beat beaming | Complete (bounded) |
| 7AA | Multi-staff navigation comparison | Complete (bounded) |
| 7AB | Beaming through one rest | Complete (bounded) |
| 7AC | — | No entry in this plan; see DOC.md |
| 7AD | Beaming through multiple short rests | Complete (bounded) |
| 7AE | Same-ratio tuplet beam grouping | Complete (bounded) |
| 7AF | Beam/notehead collision resolution | Complete (bounded) |
| 7AG | Integrated advanced-beaming render acceptance | Complete |
| 7AH | Drum-safe no-key policy | Complete (Section 7, Priority A) |
| 7AI | Diagnostic summary and recovery contract | Complete (Section 7, Priority B) |

### 6.2 Slices dated 2026-12-05

#### Bounded violin/viola/cello/orchestral conventions slice

This slice is complete for a deliberately bounded convention profile, not universal orchestral support. The engine now recognizes owned MusicXML instrument-name fixtures for `Violin`, `Viola`, `Violoncello`/`Cello`, `Double Bass`/`Contrabass`, and `String Orchestra`/`String Ensemble`; maps them to the existing `strings` family where appropriate; and carries a validated `InstrumentConvention` policy value (`violin`, `viola`, `cello`, `double-bass`, or `orchestral-strings`). Existing MusicXML clefs remain authoritative and are covered by G, C, and F clef evidence. Export emits stable `EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED` diagnostics because this policy metadata is not a native MusicXML convention element.

Owned acceptance evidence is in `test/fixtures/phase-7-strings-orchestral.musicxml` and `test/phase-7-strings-orchestral.test.mjs`: import inference, model validation, clef-aware engraving/SVG glyph presence, export loss diagnostics, and MusicXML re-import all pass. Broader orchestral articulations, divisi, instrument-specific range policies, clef-change policy, bowing/fingering semantics, playback/traversal, and collision-aware engraving beyond the bounded generic mark profile remain separate TODO work.

#### Bounded navigation traversal and relationship semantics

This navigation slice is complete for the declared bounded contract. The engine now exposes `traverseScore()` with deterministic per-part traversal over the first staff: forward/backward repeats with explicit or default repeat counts, first/second ending skip/selection, bounded step limits, and stable diagnostics for missing repeat starts, missing ending closures, and missing requested segno targets. Segno and coda marks are resolved to stable measure targets. Existing visual glyph rendering and MusicXML mark round-trip remain supported.

This slice intentionally does not claim playback-engine integration or full MusicXML navigation control semantics. The bounded D.S./To Coda/Fine controls (Phase 7W) and cross-part visit-sequence warning are implemented; automatic reconciliation of navigation paths across parts/staves and application playback commands remain outside the contract.

Owned acceptance evidence is in `test/navigation.test.mjs`: a repeat/first-ending/second-ending fixture verifies deterministic measure visit order and iteration numbers, segno/coda target resolution, segno-start behavior, and stable missing-target diagnostics.

#### Bounded lyrics/dynamics collision-aware placement

This slice is complete for the declared bounded engraving contract. Lyric `extend=start|continue` now produces a renderer-neutral extender span between the owning event anchor and the next matching verse anchor when space permits. Existing syllabic/elision text remains preserved. Multiple lyric verses retain deterministic vertical lanes, and below-staff directions are placed in a lane below the lyric stack so dynamics do not overlap lyric geometry. The placement remains source-linked and deterministic; normal collision diagnostics still report unrelated mark collisions rather than hiding them.

Owned acceptance evidence is in `test/phase-7-lyrics-dynamics.test.mjs`: a MusicXML fixture verifies two lyric verses, an extender span, below `mf`, no geometry collisions, deterministic SVG retention, and lyric MusicXML round-trip. Phase 7T separately implements paired same-measure dynamic hairpins. Cross-system extender continuation and hairpin continuation, lyric hyphen collision policy, and multi-staff collision resolution remain separate TODO work.

#### Bounded articulation and chord-symbol placement

This slice is complete for the declared bounded contract. MusicXML articulation placement (`above`/`below`) is retained through import/export and applied to renderer-neutral mark geometry. Chord-symbol degrees preserve `add`, `alter`, and `subtract` semantics through import/export and render with deterministic quality/degree/bass text. Articulation marks, chord symbols, and existing measure marks use bounded deterministic collision-aware lanes; placement candidates that cannot be placed within the lane budget retain stable unresolved diagnostics, and overwide chord symbols retain an explicit overflow diagnostic. Common articulation marks use owned M Sharing vector glyphs (superseded by SMuFL glyphs under Phase 5R); unsupported articulation text remains readable via the text fallback. The owned acceptance fixture verifies repeatable, collision-free geometry, deterministic SVG, and MusicXML round-trip.

Owned evidence is in `test/fixtures/phase-7-articulation-chord-placement.musicxml` and `test/phase-7-articulation-chord-placement.test.mjs`. This does not claim complete MusicXML chord-quality nomenclature, family-specific orchestral/bowing semantics, cross-staff collision resolution, or unbounded placement: those remain outside this completed slice.

### 6.3 Lettered slices

#### Phase 7S — Bounded navigation glyph engraving

**Status:** Implemented for the bounded visual subset. (Navigation traversal, listed as open when this slice was written, was implemented later; see the navigation traversal slice above.)

- Added owned `segno` and `coda` glyph definitions (superseded by SMuFL glyphs under Phase 5R).
- Rendered parsed navigation marks as deterministic source-linked SVG glyph groups instead of text fallback.
- Added deterministic spacing for multiple navigation marks in one measure.
- Preserved MusicXML parse/export round-trip for the visual marks.
- Kept repeat/ending relationship targets and traversal/playback semantics as a separate acceptance item (now covered by the navigation traversal slice and Phases 7W and 7AA).

#### Phase 7U — Bounded instrument transposition policy and MusicXML interoperation

A public name-based policy lookup may return explicit written-to-concert intervals only for its documented, unambiguous aliases. The owned subset covers A/B-flat/E-flat clarinet, E-flat alto clarinet, bass clarinet, B-flat soprano/alto/tenor/bass saxophone, E-flat baritone saxophone, B-flat trumpet, F French horn, F English horn, piccolo, guitar, and double bass. The engine does not guess for unknown or ambiguous names; callers can apply a returned interval through the existing immutable transposition operations. Owned tests must verify both directions, octave-up and octave-down behavior, preservation of policy metadata, and MusicXML import/export round-trip. This bounded completion does not claim a complete policy catalog for every instrument or every transposition convention.

#### Phase 7V — Bounded string-family techniques and convention diagnostics

The bounded string-family subset represents MusicXML up-bow, down-bow, and natural-harmonic technical marks on pitched notes/chords; preserves them through model and MusicXML round-trip; and places their renderer-neutral labels through collision-aware mark lanes. Separate snap-pizzicato and open-string note subsets preserve their empty MusicXML technical elements, validate string-family use, and render owned circle-with-inward-line and zero-shaped open-circle SVG glyphs (to be replaced by SMuFL glyphs under Phase 5R). Caller-supplied written range metadata is opt-in and validated against owned violin, viola, and cello pitches; unsupported artificial harmonics and string techniques declared on non-string parts receive stable diagnostics. The owned fixtures exercise G, C, and F clefs across multiple string-family parts. This does not claim universal orchestral technique, automatic range inference, artificial harmonics, or full bowing semantics.

#### Phase 7W — Bounded playback navigation controls

The engine retains and exports MusicXML `dacapo`, `dalsegno`, `tocoda`, and `fine` sound controls, including named segno/coda targets. Deterministic per-part traversal performs D.C./D.S. jumps at most once, arms To Coda after the jump, and honors Fine only on the post-jump pass; unmatched target labels produce stable diagnostics. Identical part traversal sequences are tested, and a score-level warning identifies parts with mismatched visit/iteration sequences. Repeat and ending traversal remains bounded by the existing step limit. This does not integrate an application playback scheduler or model multi-staff control placement semantics.

#### Phase 7Y — Bounded cross-voice grace-note spacing

The engraver now resolves overlapping grace-note groups from different voices within a measure using a deterministic, bounded horizontal search. When moved, each grace group’s noteheads, stems, and flags move together; if no in-measure candidate clears the other voice’s principal notes/rests and already placed grace heads, the group remains at its original position and receives warning `GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED`.

The owned two-voice MusicXML fixture verifies deterministic, collision-free spacing and SVG preservation. A narrow-measure case verifies that an impossible placement returns a stable warning and repeatable geometry. This is only cross-voice grace-note collision spacing: same-voice preceding-geometry spacing remains unchanged, and spacing against marks, measure boundaries beyond the bounded search, and playback/timing behavior remain outside this slice. Grace-note support remains classified partial.

#### Phase 7Z — Bounded explicit cross-beat beaming

Adjacent short events whose MusicXML primary beam markers explicitly continue a beam may remain in one beam group across a metric beat boundary. Unmarked events continue to use the existing beat-based grouping; rests, inconsistent stem directions, and excessive horizontal gaps still break groups. The owned fixture verifies MusicXML parsing/export round-trip, deterministic renderer-neutral geometry, SVG output, and unchanged implicit grouping. This does not claim general cross-beat grouping inference, beam continuation through rests, tuplet-specific grouping, or comprehensive advanced beaming.

#### Phase 7AA — Bounded multi-staff navigation path comparison

`traverseScore()` now returns the deterministic visit sequence and resolved navigation targets for each staff in a multi-staff part, while retaining the existing top-level per-part traversal fields as the first staff's canonical path. If another staff produces a different measure/iteration sequence, the part receives warning `NAVIGATION_STAVES_OUT_OF_SYNC`; staff-specific diagnostics remain available alongside each sequence. The owned regression covers matching paths, a divergent D.C./Fine case, stable diagnostics, and preservation of the first-staff result. This detects and exposes divergence; it does not propagate or reconcile controls between staves and does not integrate an application playback scheduler.

#### Phase 7AB — Bounded explicit beaming through one rest

A single short rest may occur inside an otherwise valid primary beam group only when its own MusicXML beam marker says `continue`, the preceding note has `begin`/`continue`, and the following note has `continue`/`end`. Rest markers are retained, validated, and round-trip through MusicXML; the beam geometry connects the pitched notes and does not treat the rest as a stem-bearing beam member. The owned fixture verifies deterministic geometry/SVG and confirms that removing explicit markers restores the rest as a grouping break. Multiple rests (Phase 7AD), tuplets (Phase 7AE), and bounded same-staff beam/notehead collision resolution (Phase 7AF) were covered later; secondary-beam levels and inferred beaming through rests remain open.

#### Phase 7AD — Bounded explicit beaming through multiple short rests

The engine now accepts a bounded primary-beam group across multiple consecutive short rests only when every rest and both neighboring pitched events carry compatible explicit MusicXML beam number 1 markers. The accepted group has deterministic renderer-neutral geometry, excludes rests from beam event IDs, suppresses member flags, and is covered by parse/export round-trip plus deterministic SVG tests. Unmarked or incompletely marked rest runs remain separated; same-ratio tuplet grouping and bounded beam collision resolution are covered by Phases 7AE/7AF, with integrated owned render acceptance added in Phase 7AG. Unrestricted advanced beaming remains outside this bounded subset.

#### Phase 7AE — Bounded same-ratio tuplet beam grouping

Beam grouping now treats each event's effective tuplet ratio as an explicit semantic boundary. Consecutive short notes with the same ratio, including the owned 3:2 triplet fixture, beam deterministically; normal short notes and incompatible tuplet ratios do not join that group even when their onsets share a beat. MusicXML parse/export, exact rational onset assertions, deterministic geometry, and deterministic SVG checks are covered. Bounded collision resolution and integrated multi-feature render evidence are added in Phases 7AF/7AG; automatic subdivision and arbitrary beam collision resolution remain out of scope.

#### Phase 7AF — Bounded same-staff beam/notehead collision resolution

The geometry post-pass now treats unrelated same-staff noteheads, rests, and accidentals as beam obstacles, then searches deterministic half-staff-space vertical lanes: upward beams move upward, downward beams move downward, and member stem endpoints follow the resolved beam. The search is bounded at 16 lanes and emits `GEOMETRY_BEAM_COLLISION_UNRESOLVED` when no lane is available. Owned regression coverage verifies obstacle non-overlap, stem attachment, repeated engraving equality, and repeated SVG equality. This is a bounded collision resolver, not global spacing optimization or commercial engraving parity; Phase 7AG adds an integrated render fixture across rest bridges, tuplets, and collision resolution.

#### Phase 7AG — Integrated advanced-beaming render acceptance

The owned `test/fixtures/phase-7-advanced-beaming-render.musicxml` fixture exercises explicit primary beaming through two consecutive short rests, same-ratio 3:2 tuplet grouping with a normal-note boundary, and a two-voice same-staff beam/notehead intersection resolved by the bounded lane search. `test/phase-7-remaining.test.mjs` verifies parsing/model validation, beam membership and flag suppression, obstacle non-overlap and stem attachment, deterministic multi-system page layout and accessible SVG output, plus MusicXML export/re-import preservation. This closes the advanced-beaming render-fixture TODO for these already bounded features; automatic beam inference, arbitrary tuplet subdivision, unbounded/global collision optimization, and commercial engraving parity remain out of scope.

#### Phase 7AH — Bounded Drum-safe no-key key-signature policy (2026-12-06)

MusicXML `<mode>none</mode>` is now accepted as an explicit no-tonal-key value only for a percussion clef (current or declared in the same attributes block). Semantic validation permits the value only for percussion clefs or percussion-family parts; pitched parts retain strict `major`/`minor` validation and `INVALID_KEY_SIGNATURE` diagnostics. Export preserves the accepted mode for deterministic percussion round-trip. Owned percussion and focused pitched-rejection tests cover parse, validation, export, and recovery behavior.

This closes only Priority A's no-key policy slice from the Drum Preview compatibility plan (Section 7). Diagnostic categorization/aggregation (closed by Phase 7AI), real-world exporter metadata fixtures, tempo-attribute hardening, broader percussion completeness, and Preview release evidence remain separate work as recorded in Section 7. The engine remains independent of Sound Engine, Video Engine, Writer Engine, Web UI, and browser/audio resources.

#### Phase 7AI — Bounded diagnostic summary and recovery contract (2026-12-06)

The public engine now exposes deterministic `diagnosticCategory()` and `summarizeDiagnostics()` helpers. The summary aggregates total/error/warning counts, source-location coverage, truncation state, per-code counts, and stable bounded categories for unsupported/loss, invalid semantic, resource-limit, geometry, and other diagnostics. The original source-located diagnostics array is preserved unchanged, including recovery diagnostics and `MUSICXML_DIAGNOSTICS_TRUNCATED`; the summary is an additional host-facing view rather than a replacement.

Owned model tests verify category aggregation, deterministic repeated summaries, source-location counts, truncation detection, and input-array preservation. This closes the bounded Priority B summary slice only. It does not claim automatic severity inference, hidden-loss suppression, a logging service, or completion of Drum Preview metadata fixtures, tempo hardening, broad percussion coverage, or Preview release evidence.

---

## 7. MusicXML compatibility hardening for Drum Preview (2026-12-06)

The Drum Video Preview diagnostic output confirms that the current engine can recover useful notation content from a real MusicXML file, but the declared import subset still needs a compatibility-hardening pass before the Preview can be described as quiet and production-friendly. The attached example produced one semantic error (`INVALID_KEY_SIGNATURE` because its key `<mode>` is not `major` or `minor`) and many explicit loss warnings for metadata, print/layout, MIDI metadata, note display fields, direction attributes, and metronome attributes. These diagnostics are valuable and must not be hidden, but the plan should distinguish harmless loss from content that affects semantic timing, notation, or downstream Sound Engine playback.

| Priority | Topic | Status |
|---|---|---|
| A | Drum-safe key-signature policy | Complete (Phase 7AH) |
| B | Diagnostic severity and recovery contract | Complete (Phase 7AI) |
| C | Real-world MusicXML subset coverage | **Open** |
| D | Bounded percussion completeness | Complete for the owned subset (2026-12-06) |
| E | Preview acceptance and release evidence | **Open** |

### Priority A — Drum-safe key-signature policy (complete)

- Accept a missing key signature and a percussion/no-key declaration such as `<mode>none</mode>` or another explicitly documented no-tonal-key form as a valid “no key signature” state for percussion parts.
- Preserve strict diagnostics for unknown or malformed tonal modes on pitched parts; do not silently reinterpret arbitrary values.
- Define whether the semantic model stores an explicit `none` policy or omits the key signature, and make import/export deterministic for that choice.
- Add owned drum fixtures for `major`, `minor`, no-key, and unknown-mode cases, covering document output, diagnostics, SVG, and Sound Engine-consumable timing preservation.

Delivered by Phase 7AH for the no-key policy; the remaining fixture breadth continues under Priority C.

### Priority B — Diagnostic severity and recovery contract (complete)

- Classify unsupported metadata that cannot change score meaning (for example `<identification>`, `<defaults>`, `<credit>`, `<midi-device>`, and `<midi-instrument>`) separately from unsupported semantic or visual content.
- Keep every ignored or lossy field source-located and deterministic, but provide stable aggregation/category information so a large exporter-generated file does not appear to have dozens of independent fatal errors.
- Preserve the current recovery rule: valid notes, rests, measure order, exact timing, percussion identity, and supported directions remain available when unrelated metadata is unsupported.
- Add a bounded diagnostic-count/summary contract for hosts, while retaining the full diagnostics array for programmatic consumers.

Delivered by Phase 7AI (summary and categories); automatic severity inference and hidden-loss suppression are explicitly not claimed.

### Priority C — Real-world MusicXML subset coverage (open)

- Add sanitized, license-safe fixtures exported by at least the supported Drum workflow for `<print>`, `<defaults>`, `<credit>`, MIDI metadata, note display fields, direction attributes, and metronome attributes.
- Decide per field whether it is supported, intentionally ignored, approximated, or deferred; record the decision in the import/export loss diagnostics instead of adding broad parser behavior without acceptance tests.
- Preserve semantic tempo when a metronome contains supported BPM information, while diagnosing unsupported metronome attributes without discarding the usable tempo.
- Add round-trip tests proving that unsupported presentation metadata does not change event onset, duration, measure traversal, percussion mapping, or the shared source consumed by Sound Engine.

### Priority D — Bounded percussion completeness (complete for the owned subset)

- Completed 2026-12-06 for the owned subset: the Percy MusicXML acceptance covers percussion clef, declared instrument names, display-position fallback, mapped noteheads, articulations, and unmapped instruments.
- Completed 2026-12-06: declared instruments without an owned mapping produce stable source-located `UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING` warnings; undeclared references retain the separate `UNKNOWN_PERCUSSION_INSTRUMENT_REFERENCE` warning. No General MIDI key is guessed.
- Preserve the audio-independent boundary: these tests validate notation/timing and event identity only; Sound Engine tests validate downstream audio mapping separately.

This adds no broad percussion vocabulary and does not change the Notation Engine's audio-independent boundary.

### Priority E — Preview acceptance and release evidence (open)

- Run the actual Drum Video MusicXML fixture through parse → engrave → layout → SVG and confirm that one recoverable import issue does not clear the valid notation document.
- Confirm the same resulting `ScoreDocument` remains the only source for Sound Engine preview scheduling; Web must not add a second MusicXML parser or a key-signature workaround.
- Record the updated diagnostic counts, `npm run verify` result, fixture names, and known limits in `Notation Doc/DOC.md` when implementation begins.
- After Phase 5R, repeat the Preview acceptance run against the SMuFL-based output (Section 4.6).

The Notation Engine remains independent of Sound Engine, Video Engine, Writer Engine, Web UI, browser DOM, and audio resources.

---

## 8. Broad format implementation phases — approved direction

The following phases extend the existing MusicXML work; they do not erase completed history or mark unsupported formats as already implemented. Each phase must update the format registry, owned fixtures, public API contract, diagnostics/loss report, and `Notation Doc/DOC.md` evidence before it is called complete.

### Format Phase A — Canonical format registry and safe intake

**Goal:** Give every consumer one deterministic entry point for identifying and loading music files.

**Planned contract:** `detectMusicFormat(input)`, `listSupportedFormats()`, `importMusic(input, options)`, and `exportMusic(document, format, options)` at the public package boundary. Results expose `formatId`, `containerId`, `adapterVersion`, `fidelityClass`, `document`, diagnostics, and loss report.

**Acceptance gates:** content sniffing works even when extensions are wrong; XML, ZIP, MIDI, and text signatures are distinguished; ambiguous or unsupported files return stable diagnostics; input bytes are not mutated; ZIP path traversal, decompression size, nesting depth, entry count, and resource-size limits are tested; no browser/DOM/network dependency is introduced.

**Implementation status (2026-12-06): Complete for the Phase A intake contract.** `npm run verify` passes with the public registry/detection/import/export APIs and Phase A tests. Plain MusicXML, the bounded `.mxl` import subset (Format Phase D), and the bounded `.mscx` import slice (Format Phase B) are now implemented; ZIP64, nested packages, `.mscz` package import, MIDI import, MEI/ABC/LilyPond parsing, and reference-media reconstruction remain unclaimed. Evidence and the exact verification result are recorded in `Notation Doc/DOC.md` under “Format Phase A — canonical registry and safe intake” and the Format Phase D entry.

### Format Phase B — MuseScore native `.mscx` importer

**Goal:** Import the supported semantic subset of MuseScore's XML score representation directly into `ScoreDocument`.

**Priority fields:** score metadata, parts/instruments, staves, measures, voices, notes, rests, chords, durations, tuplets, ties, clefs, key/time signatures, dynamics, articulations, lyrics, tempo/directions, repeats, and percussion declarations where the canonical model can represent them.

**Acceptance gates:** sanitized `.mscx` fixtures for piano, multi-voice, drum, lyrics, dynamics, repeats, and string/tab cases; deterministic model output; source-located unsupported-field diagnostics; no application-specific playback/plugin/script execution; semantic comparison against equivalent MusicXML fixtures where both formats express the same subset.

**Implementation status (2026-12-06): Complete for the bounded MSCX structural/voice foundation slice.** The adapter imports sanitized `museScore` XML with score title, parts, single-staff measures, voices, notes, chords, rests, MIDI pitches, duration types, dots, clef, key, and meter into the canonical `ScoreDocument`. Shared bounded XML intake and source-located diagnostics are used; export, `.mscz`, multi-voice edge cases, tuplets, ties, lyrics, dynamics, repeats, percussion, tablature, and broader MuseScore version compatibility remain deferred.

### Format Phase C — MuseScore native `.mscz` package importer

**Goal:** Load the packaged form without treating ZIP extraction as trusted application code.

**Priority behavior:** inspect archive entries, locate the score payload, retain only approved embedded resources, reject unsafe paths and oversized/compressed payloads, and report missing/ambiguous score entries explicitly.

**Acceptance gates:** `.mscz` and its extracted `.mscx` produce equivalent canonical documents and diagnostics; archive entry ordering does not change results; embedded image/font/plugin resources are not executed; package-only metadata has a documented loss policy; fixture provenance and parser license are recorded.

**Implementation status:** No implementation recorded.

### Format Phase D — MusicXML container completion

**Goal:** Finish the existing XML subset and add compressed MusicXML without creating a second semantic pipeline.

**Acceptance gates:** `.xml`, `.musicxml`, and `.mxl` route through the same canonical MusicXML adapter; `container.xml` and root score selection are bounded and deterministic; the Drum no-key policy, diagnostic severity policy, and real-world exporter fixtures pass; equivalent compressed/uncompressed inputs retain event onset, duration, measure traversal, percussion identity, and supported tempo.

**Implementation status (2026-12-06): Complete for the bounded `.mxl` import slice.** `.mxl` ZIP members are structurally preflighted, synchronously decompressed with declared-size revalidation, and routed through the existing MusicXML parser. Exactly one UTF-8 `META-INF/container.xml` member and one eligible MusicXML rootfile are required; missing, ambiguous, unsafe, malformed, encrypted, oversized, or decompression-failing packages return deterministic diagnostics. The Drum no-key policy and diagnostic summary gates are met (Section 7, Priorities A and B). Export, package resources/metadata, and the remaining real-world compatibility fixtures (Section 7, Priority C) are still deferred.

### Format Phase E — MIDI event interchange

**Goal:** Support MIDI as an event/timing format while making its notation losses explicit.

**Import scope:** SMF header/track parsing, PPQ and supported SMPTE timing, tempo maps, note-on/off pairing, channels, programs, percussion channel, velocity policy, controllers selected by contract, track/part naming, and bounded quantization into measures/voices.

**Export scope:** deterministic MIDI for the declared event subset, tempo map, channel/program policy, percussion routing, and stable note ordering.

**Acceptance gates:** malformed running status, overlapping notes, missing note-offs, tempo changes, quantization boundaries, sustain/controller policy, and unsupported meta events have deterministic diagnostics. Tests must explicitly show that MIDI import does not claim exact beams, engraving, lyrics, page layout, or editorial intent.

**Implementation status (2026-12-06): Export slice complete; import scope still planned.** MIDI export now emits SMF format 0/1 with PPQ 480, one track per part, stable track names, measure-level tempo, pitched note/chord timing, and the owned channel-10 percussion mapping. The public format API and registry expose MIDI export with `event-timing` fidelity and explicit loss reports. Additional staves, non-4/4 meter approximation, unsupported percussion IDs, controllers/programs, arbitrary quantization, voices, lyrics, engraving, and editorial layout remain outside this bounded slice and are diagnosed or documented as lossy where applicable. MIDI import has no implementation recorded.

### Format Phase F — MEI and ABC adapters

**Goal:** Add open text-based notation formats one at a time through independent adapters.

**MEI scope:** bounded score/staff/layer/event hierarchy, durations, tuplets, clefs, key/time, lyrics, directions, and supported editorial metadata with explicit loss reporting.

**ABC scope:** bounded voices, notes, rests, meter, key, tempo, chords, lyrics, repeats, and selected directives; unsupported text/layout directives remain diagnosed rather than treated as semantic score data.

**Acceptance gates:** each adapter has independent tokenizer/parser modules, format-specific fixtures, canonical-model equivalence assertions, deterministic export only for fields with a declared output contract, and no shared format-specific shortcuts in the MusicXML adapter.

**Implementation status:** Planned.

### Format Phase G — Third-party notation adapters

**Goal:** Evaluate and add requested application formats without compromising legal, security, or maintenance boundaries.

**Candidates:** Guitar Pro `.gp`/`.gpx`, Capella `.cap`/`.capx`, LilyPond `.ly`, and other formats explicitly requested later. Each candidate is a separate decision, not an automatic commitment.

**Acceptance gates:** parser specification or compatible license is documented; no proprietary application binary is required at runtime; parser behavior is bounded and deterministic; standard notation/tab/tuning/technique mapping has owned fixtures; proprietary layout, plugin, playback, and linked-part features have explicit loss reports; unsupported candidates remain `deferred` in the registry.

**Implementation status:** Planned.

### Format Phase H — PDF/image/audio/video reconstruction boundaries

**Goal:** Define how music-related media can become notation without falsely claiming that media files are structured score files.

- PDF/PNG/JPEG/TIFF/SVG score inputs route to a future OMR adapter that returns confidence per reconstructed object and provenance back to source regions.
- WAV/AIFF/FLAC/MP3/M4A/OGG inputs route to a future audio-transcription adapter that returns estimated notes, beat grid, instrument hypotheses, and uncertainty; it must not claim exact original notation.
- Video inputs route to a future vision/audio extraction workflow; frame/time provenance is mandatory.

**Acceptance gates:** these adapters are separate from native import, cannot silently overwrite a precise `ScoreDocument`, expose confidence/uncertainty, and are excluded from core Notation Engine verification until their resource and quality budgets are defined.

**Implementation status:** Planned.

### Format Phase I — Cross-format conformance and release matrix

**Goal:** Prove that all supported formats converge on the same canonical semantics where they overlap.

**Acceptance gates:** a machine-readable matrix records import/export direction, fidelity class, supported fields, known losses, fixtures, parser version, and verification command for every format. Equivalent MuseScore/MusicXML/MEI/ABC fixtures are compared semantically; MIDI is compared at event/timing level; reference-media outputs are compared with confidence-aware expectations. Clean-install verification, fuzz/resource-limit checks, deterministic repeated runs, and documentation evidence must pass before a format is promoted from `planned` to `supported`.

**Implementation status:** Planned.

The broad-format target therefore means: **one canonical Notation Engine, many controlled format adapters, explicit fidelity, and separate reconstruction services**—not a collection of unrelated parsers or an untestable promise to accept every file ever produced by a music application.

---
## 9. Remaining work

The table records remaining work and the items that closed during the 2026-12-06 reconciliation. Nothing here is authorized for implementation unless Section 3 or Section 3.2 says so. Order is a suggestion; every open item needs its own phase gate and DOC.md evidence.

| # | Item | Where defined | Notes |
|---|---|---|---|
| 1 | Glyph strategy migration (Phase 5R) | Section 4.6, Section 5 | **Done for the engine/package scope 2026-12-06.** Web Preview browser acceptance remains a Section 3.1 item |
| 2 | Drum Preview Priority C — real-world MusicXML fixtures, tempo-attribute hardening | Section 7 | Open |
| 3 | Drum Preview Priority E — Preview acceptance and release evidence | Section 7 | Open; engine-side mirror parity is covered by `test/phase-5r-mirror-parity.test.mjs`; browser acceptance remains open |
| 4 | Format Phase C — `.mscz` package import | Section 8 | No implementation recorded |
| 5 | Format Phase B extensions — export, multi-voice edge cases, tuplets, ties, lyrics, dynamics, repeats, percussion, tablature, wider MuseScore version compatibility | Section 8 | Deferred |
| 6 | Format Phase D remainder — export, package resources/metadata, real-world exporter fixtures | Section 8 | Deferred |
| 7 | Format Phase E — MIDI import | Section 8 | Planned |
| 8 | Format Phase F — MEI and ABC adapters | Section 8 | Planned |
| 9 | Format Phase G — third-party notation adapters (Guitar Pro, Capella, LilyPond) | Section 8 | Each a separate decision |
| 10 | Format Phase H — OMR / audio-transcription / video-extraction boundaries | Section 8 | Planned; excluded from core verification |
| 11 | Format Phase I — conformance and release matrix | Section 8 | Planned |
| 12 | Phase 7 breadth still partial or deferred — unrestricted grace-note behavior, full harmony syntax/layout, broader orchestral conventions and transposition catalogs, automatic/unbounded beaming, global spacing optimization, cross-system lyric extender and hairpin continuation items noted in Section 6 | Section 5 (Phase 7), Section 6 | Per-family status in DOC.md; glyph coverage follow-ups in Section 9.1 |
| 13 | Phase 8 re-verification after Phase 5R, and any expansion of the supported feature matrix | Section 5 (Phase 8) | Re-verification done 2026-12-06 (290 tests, 497,854-byte mirror); feature-matrix expansion still needs new fixtures and gate evidence |
| 14 | PDF/print output contract and font embedding policy | Section 4.3 | Later capability |
| 15 | Phase 9 — playback timeline and cursor-position API | Section 4.7, Section 5 | Planned; not authorized |
| 16 | Phase 9 — notation-area fit rendering | Section 4.8, Section 5 | Planned; not authorized |
| 17 | Phase 9 — drum notation map | Section 4.9, Section 5 | Planned; final instrument list still to be set |
| 18 | Phase 9 — Writer-facing queries and incremental layout | Section 4.10, Section 5 | Planned; not authorized |
| 19 | Pre-Phase-5R decisions (font version, build tool, text font, mirror size budget, subsetting) | Section 4.6 | Resolved 2026-12-06; see DOC Phase 5R |
| 20 | Questions (open and resolved) | Section 14 | Partially resolved 2026-12-06; remaining questions listed there |

### 9.1 Glyph coverage follow-ups (Bravura-primary)

These were the remaining glyph gaps at the 2026-12-06 audit. The implemented rows now draw the named SMuFL glyphs; each row states the partial/unsupported boundary. A new mark must use the named SMuFL glyph(s), add them to the pinned set, and extend `test/glyph-coverage.test.mjs`.

| Mark | Status | SMuFL glyph(s) |
|---|---|---|
| Common/cut time | **Implemented** | `timeSigCommon`, `timeSigCutCommon` |
| Fermatas | **Implemented** for normal, angled, square, double-angled and double-square; double-dot/half-curve/curlew map to the normal glyph | `fermata*Above/Below` |
| Ornaments | **Implemented** for the ten named ornaments, wavy-line trill extensions and tremolo 1–5 | `ornament*`, `wiggleTrill`, `tremolo1`–`tremolo5` |
| Metronome beat unit | **Implemented** for `beat-unit` and `beat-unit-dot` | `metNote*`, `augmentationDot` |
| Tuplet numbers/brackets | **Implemented**; `<time-modification>` supplies the ratio when `<notations><tuplet>` is absent | `tuplet0`–`tuplet9` |
| Repeat barlines/dots | **Implemented** for normal/repeat barlines, repeat dots, ending brackets and D.C./D.S./Fine/To Coda text; traversal is covered by `navigation.test.mjs` | `repeatDot` |
| Pedals | **Implemented** for start/stop/change/continue glyphs, `<offset>` onset placement and same-measure span lines; cross-measure spans remain partial | `keyboardPedalPed`, `keyboardPedalUp`, `keyboardPedalHalf` |
| Ottava | **Implemented** for 8va/8vb glyphs and 15/22 text fallback | `ottavaAlta`, `ottavaBassa` |
| Open string | Geometry exception | No SMuFL glyph; documented exception |
| Ties, slurs, beams, stems, staff/ledger lines, barlines | Geometry exception | No SMuFL glyph; documented exception |
| Tempo numbers, lyrics, chord symbols, titles, plain words | Text exception | No SMuFL glyph; documented text exception |

The remaining partial items are cross-measure pedal spans, wavy-line spans that cross barlines, tremolo start/stop pairs treated as individual marks, and ending brackets drawn per measure (contiguous, not one multi-measure span object). 15/22 ottava is drawn as the documented text fallback because SMuFL has no 15/22 glyph. The rule for new work: a musical mark with a SMuFL glyph must use it; a mark with no SMuFL glyph is recorded here as a geometry or text exception, not silently drawn as a primitive.

---

## 10. Test, fixture, and provenance strategy

- Use small, hand-authored, M Sharing-owned fixtures with documented purpose, feature coverage, and expected semantic/layout/render result.
- Do not use copied source, UI artwork, glyph artwork, fonts, templates, tests, or score fixtures from another notation application. Record provenance/license for every external dependency or asset in the Notation documentation. The single documented exception is SMuFL metadata and the Bravura font under Section 4.6, which must be pinned and recorded with its license, version, source, and checksum.
- Unit tests cover primitives, validation, commands, timing, geometry, glyph metrics, and layout algorithms.
- Integration tests cover supported parse → model → command/transaction → validation/timing → geometry/layout → render/export flows.
- Property tests cover deterministic serialization/layout, rational arithmetic, command atomicity/reversibility, bounded parser recovery, and no-mutation contracts where appropriate.
- Golden tests should assert canonical semantic structure, geometry, diagnostics, and stable SVG structure; exact full-string snapshots are used only when the output contract requires them.
- Every unsupported/lossy path exercised by a fixture must assert its diagnostic code and retention/recovery behavior.
- `test/glyph-coverage.test.mjs` enumerates every glyph name the engine-to-SMuFL mappings can produce and fails if one is outside the pinned Bravura table; `test/phase-5r-fixtures.test.mjs` asserts every accepted fixture's drawn glyph is pinned; `test/phase-5r-offline.test.mjs` enforces no remote font/CDN and the 500,000-byte mirror budget; `test/phase-5r-mirror-parity.test.mjs` compares the published mirror to the canonical build.
- A new musical mark must use a SMuFL glyph when one exists; a mark with no SMuFL glyph is recorded in Section 9.1 as a geometry or text exception.
- Verification results and limitations are recorded in `Website/Notation/Notation Doc/DOC.md` at the phase gate. This Plan-only revision does not edit that evidence file.

---

## 11. Phase workflow and change control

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

## 12. Overall definition of done

Notation Engine may be called production-ready only for a clearly declared release subset, and only when all of the following are true:

- It runs as an independent package/runtime and is usable by Writer Engine or another consumer solely through a documented, versioned public API.
- It has a stable semantic score model, deterministic validation/diagnostics, exact timing for the declared feature subset, and tested programmatic commands/transactions/history.
- Its declared MusicXML subset has reproducible import/export and semantic round-trip evidence; unsupported/lossy data is reported.
- The supported notation features have owned semantic and rendering/layout fixtures, including at least one verified multi-system and multi-page score before page-output claims.
- Rendering uses SMuFL glyph identifiers with pinned Bravura outlines and metadata, validated for the declared fixture set, with license and provenance documented (Section 4.6); output has the documented accessibility and print properties claimed for that release. Every drawn musical symbol is a pinned SMuFL glyph except the geometry-only marks and text listed in Section 9.1; `test/glyph-coverage.test.mjs` enforces the mapping coverage, and `npm run bravura:check` verifies the pinned data.
- Clean-install typecheck, build, tests, integration/regression checks, and release verification pass.
- Malformed/untrusted input is bounded and does not crash; known limitations, supported feature matrix, performance budgets/results, and provenance are documented.
- No dependency excluded by Section 1.2 is needed for core operation or tests.

Passing this checklist does not mean feature parity with MuseScore or any other application. It means only that the explicitly documented release subset meets its own tested contract.

---

## 13. Historical progress and old-to-new phase mapping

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
| Phase 3L | Tie metadata loss diagnostics; 72 tests. DOC.md explicitly says Phase 3 remains open. | Phase 3 in progress (since closed by Phase 3Y) |
| Phase 3Y | Final declared-subset acceptance sweep: deterministic multi-part/staff/voice round trips, supported direction/notation coverage, parser recovery, exporter loss diagnostics, and documented fidelity limits; 83 tests. | Phase 3 complete for the declared subset |
| Phase 4A | Staff coordinate convention, pitch mapping, notehead/stem/rest/accidental geometry, and source anchors; 89 tests. | Phase 4 in progress (since closed; see note) |
| Phase 4B | Beam, flag, dot, tie, direction, lyric, and text mark geometry; 89 tests. | Phase 4 in progress (since closed; see note) |
| Phase 4C | Voice-aware multi-staff measure composition, bounds, collision/overflow diagnostics, and owned geometry fixture; 89 tests. | Phase 4 in progress (since closed; see note) |

**Table notes.** Rows for Phases 1K, 4D, 4E, and later checkpoints are not itemized in this plan; they are recorded in DOC.md. The Phase 4 gate (Phases 4A–4E) reports 104 tests passed, 0 failed, and Phase 4 is complete for its declared subset (Section 5). Phase 5 onward is tracked in Section 5, Section 6, and the At a glance table rather than in this table.

**Mapping summary:** Old Phase 0 maps to revised Phase 0. Old Phase 1 work is split by responsibility: document/timing semantics map to revised Phase 1, while parser/import recovery maps to revised Phase 3. Old Phase 2 maps to revised Phase 2. Old Phase 3 maps to revised Phase 3. The old plan's combined engraving/layout phase maps to revised Phases 4, 5 (now 5R), and 6. The old plan's editor-facing API phase is not transferred as a user-facing editor phase: programmatic core operations remain in revised Phase 2; UI/editor workflow belongs to Writer Engine and is excluded. Old quality hardening maps to revised Phase 8. Revised Phase 7 makes instrument/advanced notation requirements explicit and is new future scope.

---

## 14. Decision log and open questions

### 14.1 Decisions

| Date | Decision | Where |
|---|---|---|
| 2026-12-05 | Narrow Drum Studio Preview integration support authorized | Section 3.1 |
| 2026-12-06 | Notation Engine is the single source of truth; downstream consumers create no parallel model | Section 0 |
| 2026-12-06 | Phase 7 bounded closeout recorded complete | Section 5 (Phase 7) |
| 2026-12-06 | M Sharing-owned glyph catalog is dropped completely; SMuFL + Bravura is used; no fallback | Section 4.6, Phase 5R |
| 2026-12-06 | Plan reorganized; Phase 5 superseded by Phase 5R | Sections 5 and 6 |
| 2026-12-06 | Bravura and SMuFL are downloaded once, committed under `third_party/bravura/`, and never fetched at runtime or build time | Section 4.6 |
| 2026-12-06 | Phase 5R implemented and verified for the engine/package scope: Bravura 1.482/SMuFL pinned, 230 glyphs, 290 tests, 497,854-byte mirror, mirror parity | Section 4.6, Phase 5R, DOC.md |
| 2026-12-06 | Bravura-primary rule: every drawn musical symbol is a pinned SMuFL glyph except geometry-only marks and text; dynamics, hairpins and the grace-note slash are glyphs | Section 4.6, Section 12 |
| 2026-12-06 | `noteheadNull` is the single no-ink exception; `test/glyph-coverage.test.mjs` guards the engine-to-SMuFL mappings | Section 4.6 |
| Earlier (date not recorded in this plan) | The Notation Editor does not hand scores to Create Video; each calls the engine itself | Section 0.1 |

### 14.2 Questions (open and resolved)

Items 2, 4, 5 and 6 were resolved on 2026-12-06 and remain here for traceability; the rest are open.

1. **MuseScore code.** Section 10 says no source, assets, or fixtures are copied from another notation application. If any MuseScore source code is meant to be used, that must be decided explicitly: MuseScore Studio is licensed under GPL-3.0, so copying its code brings license obligations that affect how the M Sharing platform may be distributed and sold. Until decided, this plan reads the `.mscx`/`.mscz` formats only and uses no MuseScore code.
2. **Plan file location — resolved 2026-12-06.** The Plan is `Website/Notation/Notation Plan/NOTATION PLAN.md`; Section 3 now names that path.
3. **Missing slice entries.** Phases 7T, 7X, and 7AC have no entry in this plan file; the DOC.md entries need to be confirmed (Section 6).
4. **Hairpin wording — resolved 2026-12-06.** Confirmed: same-measure paired crescendo/diminuendo wedges are supported and draw `dynamicCrescendoHairpin`/`dynamicDiminuendoHairpin`; bounded cross-measure/system continuation remains partial and is recorded in DOC.md.
5. **Bravura and SMuFL details — resolved 2026-12-06.** Bravura 1.482, SMuFL `glyphnames.json`, SHA-256 checksums, OFL 1.1 text and Reserved Font Name notice in `third_party/bravura/SOURCE.md`; the conversion stores a bounded 230-glyph subset with unmodified outlines.
6. **Text font — resolved 2026-12-06.** `M Sharing Text, sans-serif` fallback; no bundled text font in this scope.
7. **Horizontal scroll windows.** Whether scroll windows snap to measure boundaries; decide together with the Video Engine plan (Section 4.8).
8. **Drum instrument list.** The final instrument list, and whether a MIDI number declared in a file is retained as data (Section 4.9).
9. **Performance budgets.** Numbers for timeline generation, hit-testing, incremental layout, and mirror size are set when the work is planned in detail.
