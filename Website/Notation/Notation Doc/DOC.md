# M Sharing Notation Engine — Implementation Documentation

## Phase 0 — Inventory and architecture decision

**Date:** 2026-12-02
**Status:** Complete
**Commit:** `8a5cc04`

### Completed work

- Created an isolated TypeScript package at `Website/Notation/Notation Engine/`.
- Defined the initial public pipeline boundary in `src/index.ts`:
  `parse -> score model -> layout -> SVG render`.
- Added typed request/result/diagnostic contracts without implementing parser, model, layout, or renderer behavior.
- Documented module ownership and deferred scope in `ARCHITECTURE.md`.
- Added strict TypeScript configuration and package scripts for `typecheck`, `build`, and `verify`.
- Added engine-local `.gitignore` rules for `node_modules/` and `dist/`.

### Changed files

- `Website/Notation/Notation Engine/.gitignore`
- `Website/Notation/Notation Engine/ARCHITECTURE.md`
- `Website/Notation/Notation Engine/package.json`
- `Website/Notation/Notation Engine/package-lock.json`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/tsconfig.json`
- `Website/Notation/Notation Plan/PLAN.md` — phase/documentation workflow was added before implementation.

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm install --package-lock-only --ignore-scripts  -> pass; 0 vulnerabilities
npm ci --ignore-scripts                           -> pass; 0 vulnerabilities
npm run verify                                    -> pass
```

`npm run verify` ran both `npm run typecheck` and `npm run build` successfully. Build output was generated locally under `dist/` and is intentionally ignored.

### Gate decision

**Phase 0 gate: passed.** The engine scope, ownership boundaries, public pipeline contract, and reproducible verification command are explicit. No host/UI, Video Engine, Writer Engine, Sound Engine, audio, OMR, or advanced notation behavior was changed.

### Deferred work

- Phase 1 will define the concrete instrument-neutral score model and deterministic MusicXML subset parser.
- Diagnostics recovery rules and representative fixtures will be added in Phase 1.
- Geometry/layout and SVG rendering remain unimplemented until their planned phases.

## Phase 1A — Semantic primitives and score document model

**Date:** 2026-12-02
**Status:** In progress; first model slice complete
**Commit:** `d223b56`

### Completed work

- Added normalized `WrittenDuration`, `TupletRatio`, `Pitch`, `Meter`, `Clef`, `KeySignature`, and `Tempo` types.
- Added a semantic document hierarchy: `ScoreDocument -> Part -> Staff -> Measure -> Voice -> ScoreEvent`.
- Added note, rest, and chord event representations with stable IDs and duration ownership.
- Added `createScore()` for a deterministic empty score with one part, staff, measure, and voice.
- Added `validateScore()` diagnostics for duplicate IDs, invalid positive values, invalid/non-normalized durations, empty chords, and overfull measures.
- Added `serializeScore()` for stable JSON serialization of the ordered semantic document.
- Exported the model and primitive types through the package public index without adding DOM or host dependencies.
- Added three renderer-independent Node tests for stable creation/serialization, duration normalization, and non-mutating overfull-measure diagnostics.
- Updated the package verification pipeline to run typecheck, build, and model tests.

### Changed files

- `Website/Notation/Notation Engine/src/diagnostics.ts`
- `Website/Notation/Notation Engine/src/music/primitives.ts`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Engine/package.json`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify
```

Result:

```text
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 3 passed, 0 failed
```

`git diff --check` also passed. Generated `dist/` remains engine-local and ignored.

### Design decisions

The first model slice keeps the document immutable by convention: factory and validation functions do not mutate their input. IDs are checked across the document so that future commands, layout objects, and host adapters can reference semantic objects unambiguously. Duration values are represented as positive rational numbers and normalized by the primitive factory.

The model intentionally does not include DOM nodes, SVG elements, Video timeline objects, Writer document objects, audio state, or browser globals. This preserves the reusable-engine requirement from PLAN.md.

### Gate decision

The Phase 1A model slice is verified, but **Phase 1 is not complete**. Parser support, MusicXML input, broken-reference diagnostics, unsupported-event policy, richer event semantics, fixtures, and full document round-trip guarantees remain to be implemented.

### Next step

Continue Phase 1 with deterministic document validation coverage and a small, license-safe hand-authored fixture before starting MusicXML parsing.

## Phase 1B — Deterministic validation coverage and semantic fixture

**Date:** 2026-12-02
**Status:** Complete; Phase 1 remains in progress

### Completed work

- Extended `validateScore()` with deterministic checks for schema version, score metadata, empty hierarchy levels, clef values, key signatures, tempo, tuplets, and pitch values.
- Preserved the non-mutating validation contract and stable diagnostic ordering.
- Added a small, hand-authored JSON fixture containing a note, rest, chord, meter, clef, key signature, and tempo. The fixture contains no third-party score data.
- Added regression coverage for both a valid fixture and invalid semantic values, including the exact diagnostic-code sequence.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-1-basic-score.json`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm ci --ignore-scripts -> pass; 0 vulnerabilities
npm run verify         -> pass
```

The verification result was **5 passed, 0 failed, 0 skipped**. It included TypeScript typecheck, build, stable score creation/serialization, overfull-measure validation, valid-fixture validation, and deterministic invalid-value diagnostics.

### Design decisions

Validation reports malformed semantic input without mutating the document. Runtime callers can still provide structurally invalid JavaScript values, so checks cover values that TypeScript would normally restrict at compile time. Empty score titles are warnings, while missing structural content and invalid semantic values are errors. No MusicXML parser, layout, renderer, host integration, or external asset was added in this phase.

### Gate decision

**Phase 1B gate: passed.** The semantic model now has deterministic validation coverage and an owned fixture suitable for later parser/import tests. The overall Phase 1 gate is not complete because MusicXML parsing, richer event semantics, broken-reference policy, and full round-trip behavior remain open.

### Next step

Continue Phase 1 with the first deterministic MusicXML subset parser and parser-facing diagnostics, using the Phase 1 fixture contract as the semantic output target.

## Phase 1C — Deterministic MusicXML subset parser and parser-facing diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 remains in progress

### Completed work

- Added a host-independent, dependency-free MusicXML tokenizer/tree reader and `parseMusicXml()` API.
- Supported the Phase 1 `score-partwise` subset: part-list names, parts, measures, one normalized staff, voices, attributes (divisions, time, key, clef), notes, rests, chords, durations, ties, standard tuplets, and basic tempo directions.
- Converted MusicXML quarter-note divisions into the semantic model's whole-note rational durations deterministically.
- Added stable parser diagnostics for malformed XML, unsupported roots/elements, invalid divisions/durations/pitches/keys/clefs/tempo/measure numbers, missing pitches, unsupported grace notes, unsupported staff values, unsupported backup/forward timing shifts, and chord mismatches.
- Parser diagnostics retain source line and column locations for XML nodes and malformed tokens.
- Added an owned hand-authored MusicXML fixture and regression tests for deterministic serialization, chord grouping, defaults, invalid input recovery, source locations, unsupported constructs, and absence of DOM dependencies.
- Exported `parseMusicXml` and `MusicXmlParseResult` through the public package index.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-1-subset.musicxml`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify  -> pass
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 10 passed, 0 failed, 0 skipped
git diff --check  -> pass
```

### Design decisions and limitations

The parser intentionally avoids DOM, browser globals, and new runtime dependencies. It returns a document whenever recovery can preserve useful semantic events, alongside ordered diagnostics. Chord notes merge only when their voice and normalized duration match the preceding event; the first event ID remains the stable chord ID. Part-list names are used when available, with deterministic ID-based fallback names.

The Phase 1 subset currently normalizes all parsed content into one staff per part. `<backup>` and `<forward>` are diagnosed and recovered without changing voice timing, and note `<staff>` values other than `1` are diagnosed and recovered into staff 1. Namespace-prefixed XML names, score-timewise roots, multi-staff semantics, full direction/dynamic/articulation/lyric/text preservation, and complete MusicXML timing semantics remain outside this slice. These are explicit follow-up work rather than silent parser behavior.

### Gate decision

**Phase 1C gate: passed.** The deterministic MusicXML subset parser, parser-facing diagnostics, owned fixture, public export, and regression coverage are implemented and verified. Overall Phase 1 is not complete because richer event semantics, full timing recovery, multi-staff support, and later plan items remain open.

### Next step

Extend the Phase 1 semantic event model and parser recovery for the remaining planned direction/dynamics/articulation/lyric/text fields, then add multi-staff and backup/forward timing tests before beginning the next planned engine phase.

## Phase 1D — Basic direction and note annotation semantics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 remains in progress

### Completed work

- Extended the semantic model with typed measure `DirectionMark` values for tempo, dynamics, and text directions, including stable IDs and placement.
- Extended note and chord events with basic articulation names, lyric syllables, and text values.
- Parsed MusicXML `<dynamics>`, `<words>`, `<articulations>`, and `<lyric><text>` elements without silently dropping supported Phase 1 information.
- Preserved first-note annotations when chord notes are merged into a semantic chord event.
- Added fixture and regression assertions for part-list names, tempo/dynamic/text directions, staccato articulation, and lyric text.
- Added validation coverage for stable direction IDs and empty direction values.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-1-subset.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify  -> pass
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 10 passed, 0 failed, 0 skipped
git diff --check  -> pass
```

### Design decisions and limitations

Directions are measure-owned semantic marks because the current model has no standalone direction timeline. Dynamic names are preserved as MusicXML element names (for example `mf`), words are preserved as text, and note articulations are preserved as element names (for example `staccato`). Multiple lyric elements are retained in source order. The implementation remains host-independent and does not add a renderer or DOM dependency.

Full multi-staff mapping, complete direction placement/offset semantics, lyric syllabic/extend metadata, arbitrary MusicXML text formatting, and backup/forward cursor timing remain open. The next Phase 1 step is to add multi-staff semantic construction and deterministic backup/forward timing recovery with dedicated fixtures.

### Gate decision

**Phase 1D gate: passed.** The planned basic direction, dynamic, articulation, lyric, and text semantics are represented, imported, tested, and documented. Overall Phase 1 remains open for multi-staff structure, complete timing recovery, and broader semantic coverage.

### Next step

Implement multi-staff construction and per-voice cursor handling for MusicXML `<backup>` and `<forward>`, with recovery diagnostics and deterministic timing tests.

## Phase 1E — Multi-staff construction and basic time-shift recovery

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 remains in progress

### Completed work

- Constructed one semantic `Staff` per positive MusicXML `<staff>` value found in a part, with deterministic staff IDs and per-staff measure/voice IDs.
- Routed note events into their corresponding staff while retaining staff 1 as the default for notes without `<staff>`.
- Added deterministic rational cursor updates for `<backup>` and `<forward>` using the active MusicXML divisions value.
- Added stable `INVALID_TIME_SHIFT` and `NEGATIVE_TIME_CURSOR` diagnostics for malformed or out-of-range timing shifts.
- Prevented duplicate timing diagnostics while parsing secondary staves and kept directions owned by the primary staff measure.
- Added an owned multi-staff fixture containing two voices, backup, forward, and a second staff.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-1-multistaff.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify  -> pass
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 12 passed, 0 failed, 0 skipped
git diff --check  -> pass
```

### Design decisions and limitations

The current document model stores event order but not explicit onset positions, so cursor recovery is used to preserve MusicXML traversal semantics and to validate timing shifts without adding hidden mutable state to events. Backup/forward timing is processed once per measure on the primary staff; secondary staves reuse the measure state and do not emit duplicate shift diagnostics. Notes on unknown or invalid staff values recover to staff 1 with a warning.

Cross-staff beaming, per-staff clef/key/time changes, exact onset preservation for later layout/playback, and full voice cursor timelines remain open. The next step is to add explicit onset/timing metadata or a dedicated timing-resolution layer before implementing richer multi-voice and cross-staff semantics.

### Gate decision

**Phase 1E gate: passed.** Multi-staff semantic construction, basic backup/forward recovery, owned fixture coverage, diagnostics, and deterministic verification are implemented. Overall Phase 1 remains open for explicit timing representation and broader MusicXML interchange semantics.

### Next step

Define and test a renderer-neutral timing representation for voice/event onset positions, then use it to strengthen backup/forward recovery and measure validation without changing the immutable event model contract.

## Phase 1F — Renderer-neutral event onset timing

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 remains in progress

### Completed work

- Added optional non-negative `onset` metadata to note, rest, and chord events, expressed in normalized whole-note units and independent of any renderer.
- Populated parsed event onsets from the deterministic MusicXML measure cursor.
- Preserved shared onset for chord notes while advancing the cursor only once for the chord duration.
- Added model validation for finite, non-negative event onsets.
- Added regression assertions for sequential onsets, chord onset behavior, invalid onset diagnostics, and multi-voice backup/forward recovery.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify  -> pass
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 13 passed, 0 failed, 0 skipped
git diff --check  -> pass
```

### Design decisions and limitations

The onset is a renderer-neutral numeric position measured from the beginning of the measure in whole-note units. It is optional to preserve compatibility with hand-authored documents created before timing metadata existed. Chord members share the first event onset and do not advance the cursor twice. The current representation records event order and onset but does not yet preserve a full per-voice timeline object or explicit cross-staff timing links.

Floating-point onset values are currently sufficient for the Phase 1 subset because they are derived deterministically from normalized integer divisions. A future timing layer can replace or supplement them with exact rational positions if complex tuplets, additive meters, or long scores require it.

### Gate decision

**Phase 1F gate: passed.** Event onset metadata, parser population, validation, chord semantics, and deterministic tests are implemented. Overall Phase 1 remains open for exact rational timing, richer voice timelines, and full interchange semantics.

### Next step

Strengthen measure validation using onset plus duration, add exact rational timing for complex divisions/tuplets, and test malformed timing sequences with bounded recovery diagnostics.

## Phase 1G — Onset-based measure occupancy validation

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 remains in progress

### Completed work

- Updated `validateScore()` to validate a voice's occupied measure interval from `onset + duration` whenever onset metadata is present, instead of summing event durations.
- Added the stable `EVENT_TIMELINE_OUT_OF_ORDER` warning when a voice's event onsets move backwards.
- Preserved the legacy duration-sum validation path for hand-authored documents whose events do not yet carry onset metadata.
- Added renderer-independent regression tests for overlapping onset intervals and backwards event timelines.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify  -> pass; 15 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Design decision

Onset metadata is currently represented as a deterministic number of whole-note units for compatibility with the Phase 1F public model. The validator uses the furthest event end as the occupied interval and leaves exact rational timing for the next timing-layer slice. A backwards onset is recoverable, so it produces a warning rather than invalidating the entire document.

### Next step

Introduce exact rational timing positions for complex divisions and tuplets, then use those positions in parser cursor recovery and measure validation without changing the renderer-neutral contract.

## Phase 1H — Exact rational timing positions

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 remains in progress

### Completed work

- Added immutable `TimingPosition` primitives with normalization, addition, subtraction, comparison, and numeric conversion.
- Converted MusicXML measure cursor, `<backup>`, and `<forward>` recovery to exact rational arithmetic.
- Added `onsetPosition` to note, rest, and chord events while retaining numeric `onset` for compatibility with the Phase 1F contract.
- Updated semantic validation to use exact onset positions for event ordering and measure occupancy when available.
- Exported the timing-position primitives through the public package entry point.
- Added regression coverage for non-binary MusicXML divisions, exact arithmetic, and parser onset preservation.

### Changed files

- `Website/Notation/Notation Engine/src/music/primitives.ts`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify  -> pass; 17 passed, 0 failed, 0 skipped
```

### Design decision

The numeric `onset` remains part of the public event shape so existing consumers remain compatible. `onsetPosition` is the exact renderer-neutral source for timing-sensitive validation and future layout/playback layers. Both values are generated from the same normalized rational cursor and therefore remain deterministic.

### Next step

Apply tuplet ratios to effective timing positions and add bounded recovery diagnostics for malformed timing sequences before starting edit-command work.

## Phase 1I — Tuplet-effective timing and bounded recovery

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 remains in progress

### Completed work

- Added `effectiveTimingDuration()` to convert written duration through a valid `actual:normal` tuplet ratio using exact rational arithmetic.
- Applied effective tuplet duration to MusicXML cursor advancement and exact event-end validation while preserving the written duration in the semantic document.
- Added stable `INVALID_TUPLET_RATIO` recovery diagnostics for malformed or incomplete MusicXML tuplet metadata; the parser keeps the note and ignores only the invalid timing modifier.
- Added regression coverage for tuplet cursor scaling, exact effective-duration arithmetic, and malformed tuplet recovery.

### Changed files

- `Website/Notation/Notation Engine/src/music/primitives.ts`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; 20 passed, 0 failed, 0 skipped
```

### Design decision

The semantic `duration` remains the written rational duration. Cursor and occupied-end calculations use the effective duration derived from the tuplet ratio. Invalid tuplets are recoverable input errors: the note remains available, a stable warning is emitted, and cursor timing falls back to the unmodified written duration.

### Next step

Complete the Phase 1 timing gate with malformed `<backup>`/`<forward>` sequence coverage and explicit timing diagnostics before beginning edit-command transactions.

## Phase 1J — Bounded backup/forward recovery

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 1 timing gate complete

### Completed work

- Added `TIME_CURSOR_EXCEEDS_MEASURE` for `<forward>` shifts that move beyond the active measure boundary.
- Clamped over-boundary forward cursors to the exact measure end so later events remain bounded and recoverable.
- Preserved `NEGATIVE_TIME_CURSOR` recovery for backups that move before measure start and `INVALID_TIME_SHIFT` recovery for non-positive or malformed shift durations.
- Added regression coverage proving malformed shifts do not drop valid notes and that multi-staff recovery reports explicit timing diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; 22 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Gate decision

The Phase 1 timing gate is complete for the current subset: exact rational positions, tuplet-effective timing, malformed shift diagnostics, and bounded cursor recovery are implemented and tested. Phase 1 as a whole remains open for richer interchange semantics and edit commands.

### Next step

Begin Phase 2 with validated edit commands and atomic transactions, starting with insert/delete/replace note or rest operations.

## Phase 2A — Atomic event edit commands

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 2 remains in progress

### Completed work

- Added host-independent `applyCommand()` with typed insert-event, delete-event, and replace-event commands.
- Added stable target lookup by part, staff, measure, voice, and event identity.
- Added duplicate-ID, missing-target, invalid-index, and replacement-ID diagnostics.
- Candidate documents are validated before commit; failed commands return the original document unchanged and preserve atomicity.
- Successful commands create immutable structural copies and retain the existing document validation contract.
- Added regression tests for insert, delete, replace, missing targets, duplicate IDs, invalid candidate rollback, and original-document immutability.

### Changed files

- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; 27 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Design decision

Commands do not mutate the input document or event arrays. A command either returns a fully validated new snapshot or returns the exact original document reference with diagnostics. This keeps the command boundary suitable for future undo/redo history without coupling it to a renderer or host UI.

### Next step

Add command transactions for measure/staff/voice metadata and an undo/redo history value object, then extend command serialization coverage.

## Phase 2B — Metadata commands and undo/redo history

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 2 remains in progress

### Completed work

- Added validated `update-measure` commands for meter, clef, key signature, and tempo metadata.
- Added `rename-staff` and `label-voice` commands with non-empty metadata validation.
- Added immutable `CommandHistory` snapshots with `createHistory()`, `applyHistoryCommand()`, `undo()`, and `redo()`.
- Failed commands preserve the exact current document/history identity; successful commands clear the redo branch.
- Added regression tests for metadata immutability, invalid metadata rollback, deterministic undo/redo, and redo-branch clearing.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/commands/history.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/history.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; 30 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Design decision

History stores immutable document snapshots rather than inverse command objects. This makes undo/redo deterministic for the current semantic model and keeps history independent of DOM, renderer, or host state. A later persistence layer can serialize commands separately without changing this snapshot contract.

### Next step

Add command serialization and compound transactions so multiple validated edits can commit atomically as one history step.

## Phase 2C — Command serialization and compound transactions

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 2 remains in progress

### Completed work

- Added canonical `serializeCommand()` output by recursively sorting object keys, plus non-throwing `parseCommand()` with structural checks and stable diagnostics for malformed or unsupported payloads.
- Added `applyTransaction()` to validate each edit in sequence and commit the resulting document only if every command succeeds; a failed command returns the original document and a transaction-aborted diagnostic.
- Added `applyHistoryTransaction()` so a successful compound edit is recorded as one undo/redo history step; failures preserve the original history object.
- Added tests for deterministic command round trips, malformed nested payloads, transaction success/rollback/empty input, and grouped undo/redo behavior.

### Changed files

- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/commands/transaction.ts`
- `Website/Notation/Notation Engine/src/commands/history.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Engine/test/transaction.test.mjs`
- `Website/Notation/Notation Engine/test/history.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm ci --ignore-scripts -> pass; 0 vulnerabilities
npm run verify         -> pass; typecheck/build and 37 passed, 0 failed
git diff --check       -> pass
```

### Design decisions and limitations

Serialized commands are a deterministic JSON representation, not yet a versioned persistence envelope; callers should store an engine/schema version alongside persisted commands when they introduce persistence. Command parsing validates the supported command shape, while target and semantic validity are enforced when commands are applied. Transactions are synchronous and document-atomic; external side effects are outside the engine contract.

### Gate decision

**Phase 2C gate: passed.** Supported commands can be deterministically serialized and parsed, compound edits are atomic, and successful batches form one history step. Phase 2 remains open for command serialization format/version policy and later command coverage.

### Next step

Continue Phase 2 by defining a versioned command envelope and hardening command deserialization/transaction edge cases.

## Phase 2C follow-up — Versioned command envelope and defensive transactions

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 2 remains in progress

### Completed work

- Wrapped serialized commands in the stable `{ format: "m-sharing-notation-command", version: 1, command }` envelope and exposed its public type.
- Added a stable `COMMAND_UNSUPPORTED_SERIALIZATION_VERSION` diagnostic for future/unknown envelope versions.
- Hardened `applyTransaction()` against non-array inputs and malformed commands that throw during evaluation; both cases fail without changing the original document.
- Added regression coverage for envelope round-trip/version rejection and transaction malformed-input rollback.

### Changed files

- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/commands/transaction.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Engine/test/transaction.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 40 passed, 0 failed
git diff --check -> pass
```

### Gate decision and limitations

**Follow-up gate: passed.** The serialized-command format now carries an explicit version, while transaction edge failures remain atomic and return stable diagnostics. This does not yet implement a migration mechanism between envelope versions. Phase 2 remains open for broader score-structure commands and remaining semantic metadata operations.

## Phase 2D — Pitch, duration, and voice movement commands

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 2 remains in progress

### Completed work

- Added `set-event-pitch` for single-note events and `set-chord-pitch` for an indexed chord tone.
- Added `set-event-duration` for note, rest, and chord events; candidate documents are validated so an overfull measure rolls back atomically.
- Added `move-event` to move an event across voices/staves/measures by destination IDs and optional insertion index, preserving source immutability and validating the resulting score.
- Extended the versioned command parser/serializer and public command types for all new operations.
- Strengthened score validation to reject invalid runtime pitch-step values with `INVALID_PITCH_STEP`.
- Added regression tests for successful edits, chord-tone selection, kind/index errors, overflow rollback, voice movement, and serialization round trips.

### Changed files

- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 45 passed, 0 failed
git diff --check -> pass
```

### Gate decision and limitations

**Phase 2D gate: passed.** Pitch and duration edits, indexed chord-tone edits, and event movement are immutable, deterministic commands whose results pass score validation before commit. Chord pitch selection is index-based for now. Phase 2 remains open for add/remove part, staff, measure, and voice operations and further semantic metadata commands; implement those structural operations next before starting Phase 3.

## Phase 2E — Score structure add/remove commands

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 2 remains in progress

### Completed work

- Added immutable `add-part` / `remove-part`, `add-staff` / `remove-staff`, `add-measure` / `remove-measure`, and `add-voice` / `remove-voice` commands with optional insertion indexes for additions.
- Structural additions reject an existing top-level ID up front and validate the full candidate hierarchy, including globally duplicated descendant IDs and invalid nested content.
- Structural removals reject missing targets and removal of the last part, last staff in a part, last measure in a staff, or last voice in a measure; failed operations return the original document unchanged.
- Added versioned serialization validation and public TypeScript exports for all eight command variants.
- Added regression tests covering add/remove round trips, immutability, minimum-structure constraints, duplicate IDs, and serialized command round trips.

### Changed files

- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 48 passed, 0 failed
git diff --check -> pass
```

### Gate decision and next work

**Phase 2E gate: passed.** Structure changes are immutable and validated before commit. Empty hierarchy boundaries are protected so a score cannot lose its last part or a containing object its last child through these commands. Direction edits for dynamics/text were added in Phase 2F; Phase 2 still needs a final acceptance sweep and any missing semantic metadata coverage before beginning Phase 3.


## Phase 2F — Dynamic and text direction commands

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 2 remains in progress

### Completed work

- Added `add-direction`, `update-direction`, and `remove-direction` commands for score directions with kinds `dynamic`, `text`, and `tempo`.
- Direction additions support insertion indexes, reject global ID conflicts, and validate the candidate score; updates validate allowed fields and reject blank values; removals are ID-addressed.
- Extended serialization shape validation and public TypeScript exports for all three commands.
- Added tests for dynamic edit flow, immutable changes, invalid metadata rollback, and versioned serialization round trips.

### Changed files

- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 50 passed, 0 failed
git diff --check -> pass
```

### Gate decision and next work

**Phase 2 gate: passed.** Final audit confirmed every planned edit family has an ID-addressed command path; command results are validated before commit; failed direct commands and transactions preserve document identity; compound edits are one undoable history step; deterministic undo/redo and versioned serialization have regression coverage. Phase 2 acceptance criteria are met.


## Phase 3A — Deterministic MusicXML export foundation

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added `exportMusicXml()` returning a deterministic `score-partwise` XML string and diagnostics.
- Exported the current semantic subset: part/staff/measure/voice, note/rest/chord, written duration and tuplet timing, ties, clef/key/time, tempo, basic dynamic/text directions, articulation, lyrics, and text.
- Added deterministic divisions selection, voice/staff cursor backups and forwards, XML escaping, and warnings for unsupported dynamic values, staff-attribute mismatches, divisions limits, and unsupported tempo units.
- Preserved clef octave-change in both import and export.
- Added fixture round-trip tests for semantic event/direction preservation, multi-staff/multi-voice cursor behavior, tempo/clef metadata, determinism, and unsupported dynamics diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 54 passed, 0 failed
git diff --check -> pass
```

### Gate decision and limitations

**Phase 3A gate: passed.** The owned basic and multi-staff fixtures export deterministically and parse back without cursor-underflow errors. Export currently prefers first-staff attributes when staff metadata differs, does not promise byte-for-byte formatting or layout round-trip, and may round timing when required MusicXML divisions exceed the safety cap; such cases are surfaced as warnings. Next, expand import/export coverage for semantic details and unsupported-feature diagnostics against more owned fixtures before claiming Phase 3 complete.

## Phase 3B — Unsupported-feature diagnostics and staff-scoped import

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added deterministic, source-located warnings for ignored score/part metadata, attributes, numbered staff attributes, unsupported directions and direction types, unsupported note children, unsupported notations, lyric details, extra sound attributes, and unsupported tempo beat units.
- Recognized MusicXML `<tied>` as the visual notation partner to already modeled `<tie>` semantics so the exporter’s own tie output reimports without a false unsupported warning.
- Parsed explicit `<staves>` counts, capped pathological declarations with a stable warning, and honored staff IDs on directions.
- Applied backup/forward movement on each staff’s shared measure timeline while emitting malformed-shift diagnostics only once, avoiding duplicate warnings across staves.
- Added regression coverage for ignored ornaments/slurs/accidentals/transpose/wedge constructs, source locations, explicit staff count, staff-scoped directions, cursor alignment, and unsupported tempo beat units.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 57 passed, 0 failed
git diff --check -> pass
```

### Gate decision and limitations

**Phase 3B gate: passed.** Newly covered unsupported constructs now produce stable warnings with source locations rather than being silently ignored. Explicit staff counts and staff-addressed directions are retained. MusicXML has a broad vocabulary; this is a focused warning audit of the currently handled score, part, attributes, directions, note, notation, and lyric nodes, not a claim of complete standard coverage. Continue with multi-measure semantic round trips and close remaining known losses (notably multi-staff attributes and richer tie/articulation notation) before closing Phase 3.

## Phase 3C — Multi-staff attributes and measure-state round trips

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Replaced the parser’s single shared part attribute state with an independent state stream for each staff across measures.
- Parsed numbered key, time, and clef elements by staff; a single unnumbered element remains a shared fallback for compatibility.
- Exported explicit staff counts and numbered key/time/clef elements for each staff so differing metadata is preserved instead of warning and copying staff 1.
- Added multi-measure/two-staff round-trip coverage for per-staff meter, key, clef changes, and inherited state across later measures.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 58 passed, 0 failed
git diff --check -> pass
```

### Gate decision and limitations

**Phase 3C gate: passed.** Numbered staff attributes and their measure-to-measure state now round-trip deterministically. Full semantic equivalence still needs broader tie/chord edge-case tests and an explicit audit of export-side lossy fields before Phase 3 can close.

## Phase 3D — Chord-tone ties and loss visibility

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added optional per-pitch `pitchTies` metadata to chord events so tie starts/stops can differ by chord tone and still round-trip.
- Updated MusicXML chord parsing/merging and export to preserve individual tone ties; command serialization validates the tie array and score validation checks that its length aligns with chord pitches.
- Added `UNSUPPORTED_REST_TIE` when tie markers appear on rests; rest tie data is not modeled.
- Chord-tone articulation/lyric/text differences now emit `UNSUPPORTED_CHORD_TONE_METADATA` rather than disappearing silently.
- Chord tones whose duration/tuplet cannot merge are retained as separate notes with `CHORD_DURATION_MISMATCH` instead of being dropped.
- Single-tone chord events export as notes with `EXPORT_SINGLE_TONE_CHORD_DOWNGRADED`.
- Added regression tests for uniform and differing pitch ties, chord tie serialization and round trips, mismatched chord retention, rest ties, and single-tone downgrade diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 63 passed, 0 failed
git diff --check -> pass
```

### Gate decision and limitations

**Phase 3D gate: passed.** Chord ties now round-trip at tone granularity. Known chord-tone lyric/articulation/text differences and rest ties are surfaced as warnings because the current event model cannot retain them independently. Continue auditing importer/exporter edge cases and owned fixtures before closing Phase 3.


## Phase 3E — Multiple notation containers and mid-measure attribute diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Collect note articulations and tuplet markers across all `<notations>` containers rather than only the first container.
- Added `UNSUPPORTED_NESTED_TUPLETS` when more than one tuplet ratio is encountered; the first ratio is used because nested ratios are not modeled.
- Added source-located `UNSUPPORTED_MID_MEASURE_ATTRIBUTES` for attribute blocks that occur after the first note or appear as additional blocks in a measure, since the semantic model only supports measure-level state.
- Added tests for articulation accumulation, nested tuplet warning, and mid-measure attribute warning. Corrected the parser path to inspect all attribute nodes before consuming the first block's measure-level state.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 65 passed, 0 failed
git diff --check -> pass
```

### Design decision and next work

Attribute changes remain measure-level semantics: parsing continues from the first attribute block, while later/in-measure blocks produce explicit diagnostics instead of being silently discarded. Nested tuplet stacking remains unsupported and is similarly warned. Phase 3 remains open; continue the owned-fixture semantic round-trip audit, especially export-side loss cases and timing/direction semantics, before evaluating the acceptance gate.


## Phase 3F — Multi-staff warning deduplication

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Ensured `UNSUPPORTED_MID_MEASURE_ATTRIBUTES` is emitted once per source attribute block, even though the measure is parsed separately to construct each staff's state stream.
- Added a two-staff regression case asserting the shared source-level warning is not duplicated.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 66 passed, 0 failed
git diff --check -> pass
```

### Next work

Phase 3 remains open. Continue semantic round-trip and unsupported-loss auditing against owned fixtures; keep diagnostics stable and source-located, and only close the phase after all Phase 3 acceptance criteria in `PLAN.md` are demonstrated.


## Phase 3G — Export warnings for staff names and voice labels

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added `EXPORT_STAFF_NAME_NOT_PRESERVED` when a semantic staff name is not represented by the current MusicXML output subset.
- Added `EXPORT_VOICE_LABEL_NOT_PRESERVED` for non-empty voice labels, which cannot currently be represented independently from the voice identifier.
- Added regression coverage for both diagnostics to prevent these model fields from being silently lost during export.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 67 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 exporter-loss audit and semantic round-trip tests against owned fixtures. These warnings improve visibility but do not imply that the full Phase 3 interchange acceptance gate is complete.


## Phase 3H — Lyric attribute loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added `UNSUPPORTED_LYRIC_ATTRIBUTE` for MusicXML lyric attributes that the current semantic lyric model does not retain, including lyric numbering and placement.
- Kept supported lyric text in the score model when the warning is emitted.
- Added a regression test that verifies the warning has source line/column and that lyric text remains available.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 68 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 unsupported-field and round-trip audit. The warning audit is targeted to currently recognized lyric fields and does not claim complete MusicXML attribute coverage.


## Phase 3I — Direction and metronome loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_DIRECTION_ATTRIBUTE` when direction attributes outside supported placement are encountered.
- Added `UNSUPPORTED_DIRECTION_PLACEMENT` for placement values outside the semantic model's `above`/`below` values.
- Added `UNSUPPORTED_METRONOME_ATTRIBUTE` and `UNSUPPORTED_METRONOME_ELEMENT` for tempo details such as metronome attributes and beat-unit dots that the model does not preserve.
- Ensured direction-level child/attribute and `<sound>` attribute warnings are emitted only once during multi-staff parsing.
- Added regression coverage verifying all four warnings, retained BPM, and source coordinates.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 69 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue auditing parser/exporter boundaries for unsupported metadata and semantic round-trip gaps; Phase 3 acceptance remains open until owned fixtures and deterministic semantic equivalence are demonstrated.


## Phase 3J — Note attribute loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_NOTE_ATTRIBUTE` when a MusicXML `<note>` carries attributes that the event model does not represent (for example playback dynamics or print visibility).
- Preserved valid note events while reporting the unsupported metadata.
- Added regression coverage for diagnostic source coordinates and event retention.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 70 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue auditing the remaining supported container and leaf elements for ignored attributes and verify semantic equivalence through owned parse/export/parse fixtures. Phase 3 is still open.


## Phase 3K — Rest metadata loss diagnostic

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_REST_METADATA` when a rest carries articulation, lyric, or text content that `RestEvent` cannot retain.
- Kept the rest event in the recovered score and preserved the separate existing rest-tie warning.
- Added regression coverage confirming one rest remains in the model and the diagnostic points to the source note.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 71 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 audit across the remaining supported event forms and round-trip fixtures. Phase 3 acceptance remains open.


## Phase 3L — Tie metadata loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_TIE_TYPE` for missing or non-`start`/`stop` sound or visual tie types.
- Added `UNSUPPORTED_TIE_ATTRIBUTE` for tie attributes beyond the modeled `type` marker.
- Added `UNMATCHED_VISUAL_TIE` when a `<tied>` visual marker has no matching `<tie>` sound marker and therefore cannot be represented by the current single tie-state model.
- Preserved otherwise valid note events and added regression coverage for warning codes and source coordinates. Existing matching tie round-trip cases continue to pass.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 72 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue Phase 3 semantic round-trip and unsupported-field auditing; this increment does not close the overall interchange gate.

## Phase 3M — Note display loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_NOTE_DISPLAY` when MusicXML `<dot>`, `<accidental>`, or `<notehead>` fields are present but the semantic event model retains only normalized pitch/duration.
- Kept the note and its normalized duration in the recovered document instead of treating display metadata loss as a parse failure.
- Added regression coverage for the diagnostic code, source coordinates, event retention, duration preservation, accidental, and notehead metadata.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 74 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit. The warning makes the currently audited display-only note loss explicit; it does not claim that note engraving metadata or the overall interchange gate is complete.

## Phase 3N — Arbitrary articulation semantic round-trip

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Updated MusicXML import of `<other-articulation>` to retain its text value instead of retaining only the literal element name.
- Confirmed the exporter/importer contract for arbitrary articulation strings: identifier-safe values use named articulation elements, while values such as `breath like` use `<other-articulation>` text and recover to the same semantic value.
- Added a parse → export → parse regression test with deterministic diagnostics and articulation-value preservation.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 75 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. This closes one arbitrary-articulation loss path but does not close the overall interchange acceptance gate.

## Phase 3O — Conflicting note type diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Compared MusicXML `<type>` metadata with the numeric `<duration>` that defines the semantic event duration.
- Added source-located `UNSUPPORTED_NOTE_DISPLAY` when `<type>` is unknown or conflicts with the normalized numeric duration; the numeric duration remains authoritative during recovery.
- Added regression coverage for a conflicting quarter-type/half-duration note, including event retention, duration preservation, and source coordinates.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 76 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. This makes conflicting display-duration metadata observable but does not close the overall interchange acceptance gate.

## Phase 3P — Arbitrary dynamic semantic round-trip

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Parsed MusicXML `<other-dynamics>` text into the semantic dynamic value instead of retaining only the literal element name.
- Exported non-standard semantic dynamic values through `<other-dynamics>` rather than downgrading them to text directions, preserving both dynamic kind and value through parse → export → parse.
- Added regression coverage for the `custom-forte` dynamic value, deterministic export diagnostics, XML output, and reimported direction semantics.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 76 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. Arbitrary dynamics now round-trip, but the overall interchange acceptance gate remains open.

## Phase 3Q — Text direction formatting loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_WORDS_ATTRIBUTE` when MusicXML `<words>` carries formatting attributes that the semantic text direction model does not retain.
- Preserved the `<words>` text value and its direction semantics while reporting the ignored formatting metadata.
- Extended direction regression coverage to assert the diagnostic, source coordinates, retained `rit.` text, and deterministic tempo/text ordering.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 76 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. Formatting diagnostics are now explicit for text directions, but the overall interchange acceptance gate remains open.

## Phase 3R — Dynamic formatting loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_DYNAMICS_ATTRIBUTE` when a MusicXML `<dynamics>` container carries formatting attributes that the semantic dynamic model does not retain.
- Preserved the contained dynamic value while reporting the ignored formatting metadata.
- Extended direction regression coverage for dynamic, text, and tempo marks, including source-located diagnostics and deterministic semantic ordering.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 76 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. Dynamic formatting loss is now explicit, but the overall interchange acceptance gate remains open.

## Phase 3S — Direction voice-placement loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_DIRECTION_VOICE` when a MusicXML `<direction>` specifies a voice that cannot be represented by the current measure-owned direction model.
- Preserved the direction's tempo, dynamic, or text marks while making the unsupported voice-specific placement explicit.
- Extended the direction regression fixture to cover voice placement alongside direction, dynamic, words, and metronome metadata diagnostics.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 76 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. Direction voice placement is now observable as loss, but the overall interchange acceptance gate remains open.

## Phase 3T — Rest attribute loss diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_REST_ATTRIBUTE` when a MusicXML `<rest>` carries attributes such as `measure="yes"` that the semantic `RestEvent` does not retain.
- Preserved the rest event and existing rest metadata diagnostics during recovery instead of dropping the event.
- Extended rest regression coverage for attribute loss, metadata loss, event retention, and source coordinates.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 76 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. Rest attribute loss is now explicit, but the overall interchange acceptance gate remains open.

## Phase 3U — Export timing rounding diagnostics

**Date:** 2026-12-02
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added exporter diagnostics for timing values that cannot be represented exactly by the selected MusicXML divisions: `EXPORT_ONSET_ROUNDED` for numeric event onsets and `EXPORT_DURATION_ROUNDED` for event durations.
- Kept export deterministic by retaining the existing nearest-tick conversion while making the timing loss observable.
- Added a regression fixture for a one-third-measure numeric onset, asserting the warning, generated forward duration, and deterministic reimported rational onset.

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 77 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across remaining exporter/importer boundaries. Timing rounding is now visible, but the overall interchange acceptance gate remains open.

## Phase 3V — Rest child-element loss diagnostics

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added source-located `UNSUPPORTED_REST_ELEMENT` diagnostics for MusicXML child elements inside `<rest>` that the semantic `RestEvent` does not retain, such as display-step and display-octave.
- Preserved the recovered rest event and its duration; unsupported display metadata remains a warning rather than a parse failure.
- Added regression coverage for diagnostic code, source coordinates, and rest-event retention.

### Verification evidence

```text
npm run verify   -> pass; 78 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the Phase 3 semantic round-trip and unsupported-field audit across the remaining importer/exporter boundaries. Phase 3 acceptance remains open until the documented supported subset has complete owned-fixture evidence.

## Phase 3W — Three-part interchange checkpoint: supported semantic fixture matrix

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 3 remains in progress

### Part 1 — Supported semantic round-trip coverage

- Added the owned `phase-3-multipart.musicxml` fixture for two parts, a two-staff part, staff-specific clefs, voices, directions, note annotations, and a transposed-looking altered pitch value.
- Added deterministic parse → export → parse coverage for the fixture. The assertion compares the semantic document while excluding internal `id` fields because MusicXML does not carry the engine's generated object identities.
- Confirmed part order, part names, staff count, direction values, and all supported event data survive the round trip.

### Part 2 — Unsupported/loss recovery audit

- Added `UNSUPPORTED_PITCH_ELEMENT` for unmodeled child elements inside `<pitch>`.
- The parser retains the valid note and reports the unsupported child with source coordinates instead of silently dropping metadata or failing the note.
- Existing rest-element diagnostics remain unchanged; no completed Phase 3 increment was rewritten.

### Part 3 — Verification and gate evidence

```text
npm run verify   -> pass; 80 passed, 0 failed
git diff --check -> pass
```

The three-part checkpoint satisfies the newly covered fixture and loss-audit evidence. Phase 3 is still open under PLAN.md because the full declared MusicXML subset has not yet been exhaustively covered by owned fixtures and the final acceptance gate has not been claimed.

### Next work

Continue from this checkpoint with the remaining documented importer/exporter semantic fields and loss cases. Do not reinterpret the internal-ID exclusion as general identity preservation; IDs remain engine-local and are intentionally outside this MusicXML subset contract.

## Phase 3X — Exporter loss and recovery diagnostic coverage

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 3 remains in progress

### Completed work

- Added regression coverage for invalid tempo direction values and unsupported tempo beat units, including the deterministic words fallback.
- Added coverage for division-limit timing loss, rounded durations, and durations too small to represent in the selected MusicXML divisions.
- Added coverage for staff measure-count mismatch during multi-staff export.
- These tests exercise existing exporter diagnostics without changing completed exporter behavior or rewriting prior Phase 3 work.

### Verification evidence

```text
npm run verify   -> pass; 83 passed, 0 failed
git diff --check -> pass
```

### Next work

Continue the remaining Phase 3 audit with unmodeled MusicXML metadata and semantic round-trip cases. The acceptance gate remains open until the declared subset has complete owned-fixture coverage and documented fidelity limits.

## Phase 3Y — Final declared-subset acceptance gate

**Date:** 2026-12-03
**Status:** Complete for the declared, tested MusicXML subset

### Acceptance decision

Phase 3 is complete for the documented subset defined by the importer/exporter implementation and owned fixtures. The gate is closed because the repository now has evidence for deterministic parse → model → export → parse behavior, multi-part/multi-staff/multi-voice timing, supported score metadata and event fields, supported directions and notations, bounded parser recovery, and explicit importer/exporter loss diagnostics.

### Supported subset evidenced by owned tests and fixtures

- `score-partwise` documents with title/work metadata, ordered parts, part names, measures, staff counts, staff-scoped attributes, clefs, key signatures, meters, and measure-level tempo.
- Notes, rests, chords, pitch alterations, written durations, exact onset positions, tuplets, voices, staff routing, ties including per-tone chord ties, articulations, lyrics, and note text.
- Tempo, dynamic, and text directions, including supported placement and arbitrary dynamic/articulation values through `other-dynamics` and `other-articulation`.
- Deterministic MusicXML export with selected divisions, multi-staff voice cursor recovery, forward/backup timing, XML escaping, and stable output for equal documents.
- Source-located warnings/errors for malformed input, unsupported elements/attributes, display-only metadata, timing approximation, staff/voice metadata loss, unsupported tempo units, and exporter downgrade cases.

### Verification evidence

```text
npm run verify  -> pass; 83 passed, 0 failed, 0 skipped
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 83 passed, 0 failed, 0 skipped
git diff --check -> pass
```

Owned evidence includes `phase-1-subset.musicxml`, `phase-1-multistaff.musicxml`, and `phase-3-multipart.musicxml`, plus the MusicXML regression suite's focused malformed-input, loss-diagnostic, timing, direction, notation, and round-trip cases. The final suite is deterministic and runs without DOM, network, audio, or host-application dependencies.

### Explicit fidelity limits

This gate does not claim complete MusicXML 4.0 coverage, byte-for-byte preservation, layout/display preservation, or engine-generated ID preservation. Unsupported constructs remain recoverable where possible and produce stable diagnostics. The current semantic model intentionally does not retain arbitrary MusicXML formatting attributes, note display metadata such as accidental/notehead/type/dots, rest display metadata, direction voice/formatting details, all metronome semantics, nested tuplets, grace notes, visual-only notation beyond the supported subset, or every MusicXML structural/navigation feature. Export timing can be rounded when divisions are capped, and those cases are diagnosed.

Phase 3 is therefore complete as a bounded interchange contract, not as universal MusicXML compatibility. Future expansion belongs to a separately scoped follow-up increment and must add owned semantic fixtures and loss coverage before claiming support.

### Changed files for the final gate

- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Next step

Proceed to Phase 4 only when its geometry scope is explicitly scheduled; do not treat this Phase 3 gate as completion of engraving, layout, renderer, or advanced notation phases.


## Phase 4A–4C — Renderer-neutral geometry foundation and voice-aware composition

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 4 remains in progress

Phase 4 was divided into the three requested implementation parts and completed as one verified increment without rewriting the completed Phase 3 interchange work.

### Part 1 — Geometry foundation

- Added `src/geometry/primitives.ts` with the documented staff-space coordinate convention, five-line staff geometry, clef-aware pitch-to-staff-position mapping, notehead geometry, stem geometry, rest geometry, accidental geometry, event anchors, and deterministic measure coordinates.
- Geometry objects retain `sourceId`/`eventId` links back to semantic score objects and expose inspectable bounds without SVG, DOM, fonts, or a renderer.
- Added support for single notes and chord tones while preserving pitch-index relationships.

### Part 2 — Notation marks and spans

- Added `src/geometry/marks.ts` with beam grouping, flags, inferred dotted-duration dots, tie spans, direction marks, lyrics, and text anchors.
- Beam and flag output is mutually exclusive for grouped short notes; unmatched tie starts produce `GEOMETRY_UNMATCHED_TIE` rather than disappearing silently.
- Mark geometry remains renderer-neutral and uses the same staff-space/context inputs as the primitive layer.

### Part 3 — Voice-aware measure and score composition

- Added `src/geometry/engraver.ts` with public `engraveMeasure()` and `engraveScore()` APIs.
- Composes multiple voices and staves with deterministic measure/staff bounds, source anchors, note/rest/mark collections, and score bounds.
- Reports `GEOMETRY_COLLISION` for overlapping noteheads across voices and `GEOMETRY_MEASURE_OVERFLOW` when generated geometry exceeds the allocated measure width.
- Added the owned `test/fixtures/phase-4-geometry.json` fixture and `test/geometry.test.mjs` coverage for coordinates, source anchoring, accidentals, rests, dots, beams, flags, ties, lyrics, directions, multi-voice collisions, multi-staff bounds, and deterministic repeated output.
- Exported the geometry API through `src/index.ts` without introducing DOM or host-application dependencies.

### Verification evidence

```text
npm run verify  -> pass; 89 passed, 0 failed, 0 skipped
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 89 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Phase 4 limitations and next work

This increment establishes inspectable geometry primitives and diagnostics; it does not claim final engraving quality, SVG rendering, glyph metrics, collision resolution, beam slope optimization, cross-staff notation, system/page layout, or complete instrument-specific conventions. Dots are inferred from representable duration values because the current semantic model does not retain explicit note-display dot metadata. Tie pairing is limited to matching adjacent same-pitch noteheads within a voice/measure; cross-measure and cross-system span continuation remains open. Collision detection currently reports tested notehead overlaps rather than resolving them.

Next work is to extend the owned geometry fixtures and refine the remaining Phase 4 acceptance cases—especially beams/rest placement, ties/slurs across measure boundaries, accidentals and mark collisions, and broader geometry bounds—before closing Phase 4 and moving to the glyph/SVG phase.


## Phase 1K / Phase 4D — Runtime-safe semantic validation and meter-aware rhythm geometry

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 1 and Phase 4 remain open for their broader acceptance criteria

### Phase 1 completion slice

- Hardened `validateScore()` for malformed runtime event values so unknown event kinds and invalid duration shapes return deterministic diagnostics instead of throwing.
- Added `UNSUPPORTED_EVENT_KIND` for unsupported runtime event discriminants.
- Added `INVALID_EVENT` for malformed event objects and `UNSUPPORTED_DIRECTION_KIND` / `INVALID_DIRECTION_PLACEMENT` for invalid runtime direction metadata.
- Preserved non-mutating validation and deterministic traversal order.
- Added regression tests for unsupported events, malformed durations, and invalid directions.

### Phase 4 completion slice

- Made geometry meter-aware instead of assuming 4/4 when a measure is available.
- Used exact `onsetPosition` values for event and mark x-anchors, with numeric onset retained as a compatibility fallback.
- Used tuplet-effective durations when advancing fallback engraving cursors.
- Improved rest bounds for supported whole/half/short duration classes.
- Prevented short-note beams from spanning a rest and retained flags for isolated short notes.
- Expanded cross-voice collision checks to include noteheads, rests, and accidentals.
- Added regression fixtures in the geometry test suite for 3/8 exact placement and rest-aware beam grouping.

### Verification evidence

```text
npm run verify  -> pass; 94 passed, 0 failed, 0 skipped
npm run typecheck -> pass
npm run build -> pass
git diff --check -> pass
```

### Explicit boundaries

This increment does not claim complete Phase 1 acceptance for transposition/instrument policies, repeat/navigation semantics, or every richer semantic family. It also does not claim complete Phase 4 engraving: cross-measure/cross-system tie and slur spans, collision resolution, beam slope optimization, advanced mark collision avoidance, and page/system layout remain separately scoped and must retain explicit diagnostics or be implemented in later increments. Phase 3 remains complete only for its declared, tested MusicXML subset and does not claim MusicXML 4.0 parity.

### Next step

Implement the next explicitly scoped semantic/engraving contract only with an owned fixture and acceptance test; do not silently upgrade the bounded Phase 3 subset or the current Phase 4 geometry foundation into universal MusicXML or commercial engraving support.


## Phase 4E — Renderer-neutral geometry acceptance gate

**Date:** 2026-12-03
**Status:** Complete for the implemented and fixture-tested geometry subset

### Acceptance decision

Phase 4 is complete for the renderer-neutral geometry subset evidenced by the owned fixture and geometry regression suite. The API returns deterministic, inspectable coordinate objects with semantic source links; it does not create SVG/DOM or depend on glyph assets. Single-staff and treble/bass multi-staff cases, multiple voices, common event geometry, representative marks, enclosing bounds, and diagnostic reporting are covered. This gate closes only the stated Phase 4 scope, not advanced engraving or later renderer/layout phases.

### Completed and tested behavior

- Defined staff-space coordinates with `originY` at the top staff line, staff line 1 at the bottom, and pitch positions counted diatonically upward from the bottom line. G4/G-clef, F3/F-clef, and C4/C-clef reference pitches are asserted against their declared lines.
- Added deterministic notehead, stem, rest, accidental, dot, flag, and beam geometry. Notehead fill tests include quarter, dotted-quarter, half, and whole-note values; flag counts cover isolated sixteenth/eighth notes. Beams are grouped by semantic event, including chord events, and are not formed across rests, quarter-note events, or the tested beat boundary.
- Added pitch-exact note/chord tie pairing, including reordered chord tones and adjacent-measure continuation. Nonmatching alterations report unmatched start/stop diagnostics rather than producing a false tie.
- Added paired slur geometry when semantic `slurStart`/`slurStop` endpoints are present, with diagnostics for unmatched endpoints. These fields are currently exercised with hand-authored semantic documents; MusicXML slur import is not claimed.
- Added source-linked and event-anchored directions/dynamics, articulations, lyrics, and text marks. Mark geometry is tested against its owning note/chord anchor.
- Composed multiple voices, a two-staff treble/bass example, measures, staff bounds, and score bounds. Tests verify that parent bounds enclose child geometry, repeated equal inputs produce equal results, and collisions, horizontal measure overflow, and unmatched spans are observable through stable diagnostic codes.
- Corrected exact onset placement so written duration does not introduce an artificial horizontal offset; exact rational onset positions are mapped proportionally within meter-aware measure space.
- Exported the supported Phase 4 geometry functions and types through `src/index.ts`.

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify  -> pass; typecheck, build, and 104 passed, 0 failed, 0 skipped
npm run typecheck -> pass
git diff --check -> pass
```

The owned geometry evidence is in `test/fixtures/phase-4-geometry.json` and `test/geometry.test.mjs`. The complete package suite remains independent of DOM, network, audio, and host-application services.

### Explicit limits

This gate does not claim commercial or publication-ready engraving. Collision diagnostics report overlaps but do not resolve them; beam slope/spacing optimization, advanced chord/accidental collision handling, cross-staff beaming, system/page composition, clipping against page boundaries, glyph metrics, and SVG/PDF rendering remain future work. Measure overflow checks cover the allocated horizontal measure width, not arbitrary final page clipping. Measure-owned directions have no semantic onset field and therefore use a simple leading anchor. Slur geometry is available only when semantic endpoints are present; the MusicXML parser does not populate those endpoints. Dots are inferred from supported duration forms because explicit display-dot semantics are not retained. Any broader claim must first add owned fixtures and tests for that behavior.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/geometry/primitives.ts`
- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-4-geometry.json`
- `Website/Notation/Notation Engine/test/geometry.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Next phase

Proceed to Phase 5: the original M Sharing glyph catalog and deterministic SVG renderer. Keep glyph provenance explicit; do not treat geometry completion as evidence of glyph/rendering completion.

## Phase 5A — Owned glyph catalog and deterministic SVG foundation

**Date:** 2026-12-03
**Status:** Implemented and verified; this increment preceded the Phase 5C completion gate

### Scope completed

- Added `src/render/glyphs.ts` with an explicit M Sharing-owned, code-generated glyph catalog. Each catalog entry has a stable glyph ID, metrics, provenance marker, and catalog version (`phase-5-v1`). No external notation font, copied application artwork, or third-party glyph source is used.
- Added `src/render/svg.ts` with deterministic score SVG serialization for the accepted Phase 4 geometry subset. It renders staff lines, noteheads, stems, rests, accidentals, dots, flags, beams, ties, slurs, and text fallback marks.
- SVG output has stable IDs, `data-source-id`, owning `data-event-id` where applicable, `data-glyph-id`, `data-kind`, `aria-label`, bounds metadata, a catalog version marker, and a deterministic viewBox derived from score bounds plus padding.
- Unsupported accidental alterations use an explicit `SVG_MISSING_GLYPH` diagnostic and a text fallback rather than silently dropping content.
- Exported the glyph catalog and SVG renderer through `src/index.ts`.

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 107 passed, 0 failed, 0 skipped
npm run typecheck -> pass
git diff --check -> pass
```

The Phase 5 regression suite is in `test/svg.test.mjs`. It verifies positive metrics and owned provenance, deterministic byte-identical output, structurally valid SVG shape elements, stable source/event metadata, semantic labels, and explicit missing-glyph fallback behavior.

### Explicit limits

This increment is not Phase 5 completion. The catalog currently covers the renderer-neutral fixture subset with simple original vector primitives and text/font fallback; it does not claim a publication-ready glyph library, full clef/key/time-signature glyph coverage, alternate engraving styles, font packaging, text shaping, pagination, page/system layout, clipping proof for arbitrary marks, or SVG/PDF production output parity. Phase 5 remains open until the accepted glyph set and renderer coverage are expanded with owned fixtures and metrics/rendering tests.

### Changed files

- `Website/Notation/Notation Engine/src/render/glyphs.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Next step

Expand the owned glyph fixture set and renderer contracts for clefs, key signatures, time signatures, and broader score/page SVG cases without weakening the explicit provenance and deterministic-output requirements.

## Phase 5B — Clef, key-signature, and time-signature glyph coverage

**Date:** 2026-12-03
**Status:** Implemented and verified; this increment preceded the Phase 5C completion gate

### Scope completed

- Extended the owned catalog with G, F, and C clef definitions, ledger-line metrics, key-signature sharp/flat/natural definitions, and time-signature metrics.
- Extended `renderScoreSvg()` with an optional semantic `document` input. When supplied, each measure emits a deterministic semantic header group for clef, key signature, and meter before event geometry.
- Added original code-generated vector paths for supported clef and key-signature glyphs. Time signatures use the owned text fallback contract with explicit `time-signature` metadata and accessible labels.
- Unsupported clefs emit `SVG_MISSING_GLYPH` rather than silently disappearing. Key signatures beyond seven accidentals emit `SVG_KEY_SIGNATURE_LIMIT` while rendering the supported prefix.
- Added regression assertions for glyph provenance/metrics and deterministic F-clef, flat key-signature, and 6/8 time-signature output.

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 107 passed, 0 failed, 0 skipped
npm run typecheck -> pass
git diff --check -> pass
```

### Explicit limits

At the time of this increment, Phase 5 was still in progress. The later Phase 5C gate adds ledger-line, octave, two-staff, and clipping evidence. Clef/key/time headers are emitted only when a semantic document is supplied alongside geometry; geometry-only rendering remains supported for the renderer-neutral contract. The catalog does not claim publication-ready glyph design, complete percussion/TAB clef coverage, arbitrary key-signature policies, text shaping/font packaging, page/system composition, or SVG/PDF production parity. Unsupported behavior remains diagnostic and is not presented as complete notation coverage.

### Next step

Add owned ledger-line and clef-octave fixtures, improve semantic text fallback metrics and clipping checks, and expand the renderer tests to a two-staff score before closing the remaining Phase 5 acceptance cases.

## Phase 5C — Glyph/SVG completion gate

**Date:** 2026-12-03
**Status:** Complete for the implemented and fixture-tested M Sharing-owned glyph/SVG subset

### Acceptance decision

Phase 5 is complete for the declared, fixture-tested glyph catalog and deterministic SVG renderer subset. The gate is based on owned source code and metrics, deterministic output, stable semantic metadata, two-staff coverage, explicit bounds/clipping assertions, and stable diagnostics for unsupported glyph requests. This is a bounded completion decision; it does not silently expand Phase 5 into commercial engraving, full instrument coverage, page layout, or SVG/PDF production parity.

### Completion evidence

- Every glyph used by the accepted renderer fixtures has a catalog definition, positive metrics, and `m-sharing-original` provenance. The catalog version is `phase-5-v1`.
- `renderScoreSvg()` emits structurally valid self-closing vector elements, deterministic ordering and numeric formatting, stable IDs, `data-source-id`, owning `data-event-id` values, `data-glyph-id`, `data-kind`, accessible labels, and bounds metadata.
- Fixture coverage includes noteheads, stems, rests, accidentals, dots, flags, beams, ties, slurs, text fallback, G/F/C clefs, key-signature flats/sharps, time signatures, octave-change metadata, out-of-staff ledger lines, and two semantic staves.
- The SVG viewBox and all emitted `data-bounds` values are checked for enclosure in the regression suite. Unsupported accidental/clef requests and over-wide key signatures surface stable diagnostics instead of disappearing silently.
- No external notation font, copied glyph artwork, copied application implementation, network dependency, DOM dependency, or host-application dependency was introduced.

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 109 passed, 0 failed, 0 skipped
npm run typecheck -> pass
npm run build -> pass
git diff --check -> pass
```

### Explicit limits after the gate

The completion claim is limited to the implemented fixture-tested subset. Percussion/TAB clefs, complete instrument-specific glyph families, alternate engraving styles, font packaging and advanced text shaping, arbitrary MusicXML glyph semantics, page/system composition, page justification, collision resolution, publication-ready engraving quality, and SVG/PDF production parity remain outside this gate and belong to later planned phases or separately owned increments. Unsupported cases retain diagnostics and are not represented as supported by this Phase 5 completion.

### Gate decision

**Phase 5 gate: passed for the declared subset.** Phase 6 may now start for score layout and page composition, using the Phase 5 glyph metrics and SVG metadata contracts. The repository plan and documentation must continue to preserve the explicit subset boundary above.

## Phase 6A — Deterministic system and page layout foundation

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 6 remains in progress

### Scope completed

- Added the public `layoutScore()` API and layout result types in `src/layout/layout.ts`, with deterministic continuous and page-oriented modes.
- Added system measure packing with preserved measure order, staff-group bounds, configurable margins/gaps, and page packing for multi-system output.
- Added stable `LAYOUT_MEASURE_COUNT_MISMATCH` recovery when staff geometry has different measure counts, and `LAYOUT_SYSTEM_EXCEEDS_PAGE` diagnostics when a system cannot fit inside the usable page height.
- Added an owned expanded two-part/two-staff fixture path that forces multiple systems and pages and checks exact measure ordering, deterministic coordinates, page bounds, and mismatch recovery.
- Exported the layout API from `src/index.ts` without changing Writer Engine, UI, or Video Engine code.

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 110 passed, 0 failed, 0 skipped
npm run typecheck -> pass
git diff --check -> pass
```

### Explicit limits

This is the first Phase 6 foundation slice. It does not yet implement page justification, SVG/page rendering integration, collision resolution, or the complete clipping/overflow contract. The page mode reports an oversized system diagnostically rather than reflowing or growing the page; justified and non-justified page options therefore remain open acceptance work.

### Next step

Integrate the deterministic layout result with score/page SVG composition, then add measurable justified versus non-justified page behavior and explicit clipping, collision, and oversized-system handling tests.

## Phase 7A — Explicit transposition service foundation

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 7 remains in progress

### Scope and completed work

Started the requested Phase 7 with a bounded semantic transposition capability; this does not claim completion of advanced notation or instrument support. Added public `transposeScore()` and `transposeScoreByInstrumentInterval()` APIs with explicit chromatic semitones and diatonic steps so pitch spelling is deterministic rather than inferred from semitones alone. Added `preserve` and `transpose` key-signature policies; transposed key signatures use the interval's chromatic/diatonic relationship and reject results outside the supported -7..7 fifths range. Notes and chord pitches transpose immutably while rests and non-pitch event semantics remain intact. Invalid intervals/options or out-of-range accidental/octave/key results return the original document with stable diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md` — synchronized Phase 6/7 status with repository evidence and this explicitly requested Phase 7 start.
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify   -> pass; typecheck/build and 117 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Capability status and limits

- Chromatic/diatonic semantic transposition: **partial**; explicit intervals and tested ordinary/boundary cases are implemented.
- Key-signature policy: **partial**; preserve/transpose behaviors are tested within the conventional fifths range.
- Instrument transposition: **partial**. The service accepts an explicit caller-supplied written-to-concert (or reverse) interval. The document model does not yet carry instrument identity, transposition metadata, octave-displacement policy, or an instrument-family registry, so automatic instrument mapping is not claimed.
- Engraving/rendering integration for transposed scores across instrument families is not yet evidenced. Phase 6 also remains in progress after its Phase 6A foundation; this increment did not implement outstanding page-layout acceptance work.
- Drum/percussion, tablature, grace notes, repeats/endings/navigation, chord symbols, expanded lyric/dynamic/articulation families, and advanced instrument conventions remain deferred pending independent semantic and owned layout/render fixtures.

### Next step

Continue Phase 7 with an explicitly modeled instrument transposition policy and owned family fixtures only after deciding how instrument identity and written/concert pitch belong in the semantic document without breaking existing document/serialization contracts. Keep Phase 6 open for its separately documented layout acceptance work.

## Phase 6 — Score layout and page composition completion

**Date:** 2026-12-03
**Status:** Complete for the deterministic layout and page-composition contract

### Acceptance evidence

- The owned layout fixture now contains a piano-style grand staff (two staves in one part) plus a second part, with six measures per staff. It deterministically produces six systems and six pages in the page fixture.
- Measures are preserved exactly once and in source order across systems and pages. System, staff, measure, page, margin, and page-bound assertions are covered by `test/layout.test.mjs`.
- Continuous and page modes are compared for deterministic output. Page mode reports stable width and height overflow diagnostics (`LAYOUT_SYSTEM_EXCEEDS_PAGE_WIDTH`, `LAYOUT_SYSTEM_EXCEEDS_PAGE`), and negative inter-system spacing reports `LAYOUT_SYSTEM_COLLISION`.
- `justify: false` preserves the natural system width, while `justify: true` expands every page system to the measurable usable width (`pageWidth - 2 * marginX`) without changing page bounds.
- Staff measure-count mismatch recovery remains deterministic through `LAYOUT_MEASURE_COUNT_MISMATCH` without dropping available geometry.

### Implementation

- `src/layout/layout.ts` now exposes the `justify` option, deterministic horizontal page justification, page-width overflow diagnostics, and collision diagnostics while preserving the existing renderer-neutral layout result contract.
- `test/layout.test.mjs` covers grand-staff/multi-part page packing, exact ordering, deterministic continuous/page coordinates, justified/non-justified widths, width/height overflow, collisions, and mismatch recovery.

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 115 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Boundary

Phase 6 is complete for the declared layout/page-composition contract. The result remains renderer-neutral: SVG/PDF visual production can consume the deterministic `ScoreLayout` pages and systems in a later integration pass without changing the layout acceptance contract.

## Phase 7B — Part instrument metadata and per-part transposition

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 7 remains in progress

### Scope and implementation

- Added optional `Part.instrument` metadata with a non-empty name, a validated family (`keyboard`, `percussion`, `plucked`, `strings`, `woodwind`, `brass`, `voice`, or `other`), and an optional explicit written-to-concert interval in chromatic semitones plus diatonic steps. Existing parts without this optional field remain valid; metadata is carried by immutable score values and JSON serialization.
- Added `transposeScoreByInstrumentMetadata()` to apply each part's own declared interval in written-to-concert or concert-to-written direction. Missing intervals and invalid intervals produce stable errors; any failure leaves the entire original document unchanged. Existing caller-supplied interval APIs remain available.
- MusicXML export now emits `EXPORT_INSTRUMENT_METADATA_NOT_PRESERVED` for parts whose instrument metadata the current interchange subset cannot represent. The field is not falsely claimed as round-tripped.
- Updated Plan phase status to reflect the collaborator's Phase 6 completion commit (`3c33718537cdc3fbf423605fa6f5f0f0cae3b2fd`), whose DOC evidence covers the Phase 6 acceptance contract. Phase 6 is closed for that declared renderer-neutral contract; its boundary does not claim SVG page composition or PDF output.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 122 passed, 0 failed, 0 skipped
git diff --check -> pass
```

Owned tests verify metadata validation, B-flat clarinet written-to-concert conversion and inverse return, preservation of metadata, missing/malformed interval atomic rollback, and explicit MusicXML export loss diagnostics. MusicXML import/export round-trip for instrument metadata is not implemented; the stable export diagnostic is the current bounded behavior.

### Phase 7 capability status (current)

- Piano grand staff: **partial**; the Phase 7O owned fixture now verifies treble/bass staff routing for a shared voice, synchronized onsets, exact MusicXML round-trip, aligned multi-measure layout, and SVG rendering. Cross-staff beams and complete collision/clipping gates remain open.
- Multiple voices: **partial for Phase 7 acceptance**; complete owned stem/beam plus multi-staff MusicXML round-trip and collision evidence remains open.
- Drum/percussion: **partial**; generic display-position geometry is implemented, but instrument mapping, specific noteheads, clef, registry validation, and collision-aware layout remain open.
- Guitar/bass and orchestral families: **partial**; generic instrument metadata and one guitar octave-change fixture exist, but family policies/range/marks/layout fixtures are incomplete.
- Standard notation/tab linkage: **deferred**; string/fret semantics, synchronization, and rendered round-trip fixture remain absent.
- Grace notes: **partial**; ordered display, timing metadata, and local same-voice spacing are implemented; cross-voice/mark/beam/boundary layout and playback timing remain open.
- Repeats/endings/navigation: **partial**; repeat/ending semantics and visual segno/coda retention exist, but navigation relationships/traversal and dedicated engraving/layout remain open.
- Chord symbols: **partial**; the semantic/import-export/text subset exists, but complete harmony interpretation and collision-aware layout remain open.
- Lyrics: **partial**; structured verse/syllable data and text fallback exist, but extender connectors and multi-system collision/clipping acceptance remain open.
- Dynamics and articulations: **partial**; semantic and basic geometry subsets exist; the full placement/loss fixture matrix and collision handling remain open.
- Advanced engraving/beaming: **deferred for the Phase 7 gate**; cross-staff beam geometry and family-specific collision-resolved evidence are not established.

### Remaining work

Phase 7 is not complete. Continue with the independent acceptance gates in Plan Section 4.2: owned fixtures, semantic validation, deterministic layout/render checks, and MusicXML round-trip/loss evidence for each capability. Do not call a family supported until its listed minimum evidence passes; do not change Phase 8 status as part of this work.

## Phase 7C — MusicXML instrument identity and interval interchange

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 7 remains in progress

### Scope and implementation

- MusicXML export writes an instrument name in `<score-instrument><instrument-name>` and the declared diatonic/chromatic written-to-concert interval in `<attributes><transpose>`.
- Import preserves the instrument name and interval. Since MusicXML does not carry the model's family enum in the implemented standard subset, import assigns `family: "other"`; export emits `EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED` for non-`other` families. `octave-change` is not represented and reports `UNSUPPORTED_INSTRUMENT_OCTAVE_DISPLACEMENT`.
- Added a semantic import/export/import assertion for exact instrument name and interval preservation, neutral-family round-trip equality, and explicit non-neutral family loss. Updated a historical unsupported-construct test because standard `<transpose>` is now supported.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 122 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Current Phase 7 instrument/transposition status

- Instrument name and written-to-concert diatonic/chromatic interval model, validation, metadata-driven per-part transform/inverse, atomic rollback, and MusicXML round-trip: **partial and verified**.
- Instrument family enum: **partial**; MusicXML cannot preserve the current family value through the implemented mapping, so a stable loss diagnostic is emitted for non-neutral families. No registry or family-specific range/clef policy is implemented.
- Octave-displacement transposition and cross-family engraving/layout: **deferred**. The MusicXML importer diagnoses `<octave-change>` rather than applying it.
- The rest of the Phase 7 capability matrix above remains partial or deferred. No family is promoted to fully supported by this increment, because the Plan's deterministic render/layout gates remain unfulfilled.

## Phase 7D — Repeat and ending semantics

**Date:** 2026-12-03
**Status:** Implemented and verified; repeat/ending capability remains partial

### Scope and implementation

- Added optional measure barline marks for left/middle/right location, forward/backward repeat direction, repeat count, and ending number/type (`start`, `stop`, `discontinue`). Public `BarlineMark` is exported from the engine API.
- `validateScore()` checks barline/repeat/ending values, requires repeat counts to be at least two when specified, pairs ending boundaries, and reports invalid/unmatched/duplicate/unclosed endings with stable codes.
- MusicXML import/export preserves the supported repeat and ending semantics. Unsupported barline child/attribute cases and invalid directions/ending metadata receive explicit diagnostics. `segno`/`coda` are still reported as `UNSUPPORTED_DIRECTION_TYPE` rather than silently dropped.
- Added owned fixture `test/fixtures/phase-7-repeats.musicxml` containing repeat start/end, a repeat count, and first-ending boundaries; tests cover semantic validation and parse-export-parse barline equality, invalid repeat/ending semantics, and unsupported segno/coda diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-repeats.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 124 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Boundary

Repeat and ending semantics are **partial**, not supported under the full Phase 7 gate: segno/coda and navigation relationships have no semantic representation, and no deterministic rendered repeat/ending fixture, layout placement, or visual collision check exists yet. This increment provides semantic and MusicXML evidence only; it does not assert notation rendering or playback/navigation behavior.

## Phase 7E — Structured lyric verse and syllable semantics

**Date:** 2026-12-03
**Status:** Implemented and verified; expanded lyrics remain partial

### Scope and implementation

- Added public `LyricSyllable` records on note/chord events with verse number, text, optional syllabic boundary (`single`, `begin`, `middle`, `end`), elision, and lyric extension (`start`, `continue`, `stop`). Existing flat `lyrics` text remains supported for compatibility and geometry.
- `validateScore()` checks required verse/text values and stable syllabic/extension codes. MusicXML import/export preserves the supported attributes; unknown lyric attributes, malformed values, empty text, and chord-tone lyric disagreements are explicitly diagnosed.
- Added `test/fixtures/phase-7-lyrics.musicxml` with two verses, a two-syllable word, elision, and melisma extension. Tests cover exact semantic parse-export-parse equality, validation, four deterministic existing lyric geometry marks, and loss diagnostics for unsupported placement metadata.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-lyrics.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 125 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Boundary

The renderer currently consumes the backward-compatible plain text only; it does not draw syllabic hyphens, elision marks, melisma extenders, or verse-specific layout spacing. The owned fixture does not certify those engraving requirements. Expanded lyrics therefore remain **partial** and cannot be called fully supported under Plan Section 4.2.
## Phase 7F — Grace-note semantic subset and MusicXML interchange

**Date:** 2026-12-03

**Status:** Partial. Grace-note identity, ordering, attachment, and interchange are modeled for a declared subset; grace-note engraving/layout and collision requirements are not implemented.

### Changes

- Added the public `GraceNote` value (pitch and optional slash style) and optional ordered grace-note collections on pitched note/chord events, with model validation.
- MusicXML import buffers grace notes by voice and attaches them to the next pitched principal without consuming rhythmic duration or changing principal onset. Orphan grace notes and grace notes preceding rests are diagnosed rather than silently retained as independent rhythmic events.
- MusicXML export writes attached grace notes before their principal and preserves pitch/order/slash in the declared subset. Unsupported timing-steal attributes and other unsupported grace content are diagnosed.
- Geometry emits `GEOMETRY_GRACE_NOTES_NOT_ENGRAVED` when attached grace notes cannot yet be represented, avoiding silent visual omission.
- Added the owned `phase-7-grace.musicxml` fixture with two ordered grace notes and slash variants, an unsupported timing attribute, a principal, and a following event. Tests assert attachment, unchanged principal/subsequent timing, semantic MusicXML round-trip, validation, and the geometry diagnostic. Recovery tests assert orphan diagnostics and absence of bogus rhythmic events.

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 126 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Boundary and next step

This fixture does not satisfy Plan Section 4.2's grace-note spacing and no-collision layout checks. Grace notes currently have no engraved geometry, spacing reservation, or collision-resolution behavior. Timing-steal/make-time semantics are unsupported and reported. Keep grace notes **partial** until owned approved layout/render fixtures demonstrate spacing and collision behavior; continue Phase 7 with the next independent capability rather than treating this increment as phase completion.

## Phase 7G — Visual segno/coda marks

**Date:** 2026-12-03

**Status:** Partial. Visual segno/coda marks have typed semantic representation and MusicXML round-trip; navigation relationships/actions and dedicated engraving are not implemented.

### Changes

- Added a `navigation` direction kind constrained to the supported values `segno` and `coda`.
- MusicXML import preserves visual `<segno/>` and `<coda/>` direction symbols. Export writes those visual symbols deterministically.
- MusicXML sound attributes for navigation actions such as `dalsegno`, `tocoda`, `fine`, and navigation targets remain unsupported and emit `UNSUPPORTED_NAVIGATION_CONTROL`.
- The geometry pipeline keeps a deterministic direction placeholder but emits `GEOMETRY_NAVIGATION_GLYPH_NOT_ENGRAVED`; the placeholder is not a dedicated musical glyph or validated navigation layout.
- Tests cover semantic parse, validation, MusicXML round-trip, unsupported sound actions, and geometry fallback diagnostics.

### Verification evidence

```text
npm run verify  -> pass; typecheck, build, and 126 passed, 0 failed, 0 skipped
git diff --check -> pass
```

### Boundary and next step

This is only visual-symbol retention: there is no navigation target/relationship model, traversal semantics, relationship validation, or dedicated glyph/collision fixture. Segno/coda therefore remain **partial** under Plan Section 4.2. Add owned structural fixtures and defined relationship semantics before claiming navigation support; continue other Phase 7 families independently.

## Phase 7H — Structured lyric engraving and verse-aware SVG metadata

**Date:** 2026-12-03
**Status:** Implemented and verified for a bounded text-mark subset; expanded lyrics remain partial

### Changes

- Structured `lyricSyllables` now drive engraving when present; the renderer no longer relies only on the legacy flat `lyrics` field for those events.
- Verse identifiers receive deterministic, distinct vertical baselines within a measure and remain attached to the source event and lyric mark.
- The text fallback visibly appends a hyphen for `begin`/`middle` syllables, preserves elision text, and displays a simple extender indicator for `start`/`continue` extensions. Legacy flat lyrics retain the prior single-baseline rendering path.
- SVG lyric text includes `data-verse` for consumers and tests, while retaining stable mark/source IDs and escaped text.
- The owned Phase 7E lyric fixture now asserts exact visible mark text, verse identity, distinct verse coordinates, deterministic geometry after MusicXML round-trip, and SVG verse attributes.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Plan alignment

`Website/Notation/Notation Plan/NOTATION PLAN.md` now records Phase 5R as complete for the engine/package scope, the Bravura-primary rule, and the remaining glyph coverage in Section 9.1. This DOC section is the code evidence for that Plan status.

### Verification evidence

```text
npm run verify -> pass; lint, format, typecheck/build, 138 passed, 0 failed, 0 skipped, release:check passed
git diff --check -> pass
```

### Limits and remaining work

This is text-mark fallback, not a dedicated lyric engraving system: hyphens and extender indicators are appended to syllable text rather than laid out as inter-note connector geometry. It does not yet reserve spacing for long lyrics, resolve verse collisions across measures/systems/pages, or prove clipping-free multi-system lyric layout. Elision uses the preserved text marker without a dedicated glyph. Lyric placement metadata that MusicXML cannot represent remains diagnostic. Expanded lyrics therefore remain **partial**, and Phase 7 remains in progress. Cross-staff piano/voice policy, percussion, guitar/bass family rules, linked tablature, orchestral conventions, grace-note layout, navigation relationships/engraving, dynamics/articulation placement, and their capability-specific owned fixtures and acceptance tests remain open. Chord symbols are addressed as a partial subset in Phase 7I below.

## Phase 7I — Chord-symbol semantic and MusicXML subset

**Date:** 2026-12-03
**Status:** Implemented and verified for a partial subset; Phase 7 remains in progress

### Completed work

- Added public `ChordSymbol` semantics on measures for rational onset position, staff identity, root pitch/alteration, quality text, altered degrees, and optional bass pitch.
- Added MusicXML `<harmony>` import for root, kind text, degree alterations, bass, staff, and quarter-division offsets. Invalid roots/offsets/degree values and unsupported children produce stable diagnostics.
- Added deterministic MusicXML harmony export, including divisions selection for rational harmony positions and a warning if the offset must be rounded.
- Added renderer-neutral chord-symbol text marks and SVG fallback output. The owned fixture verifies root/quality/alteration/bass content, geometry determinism, semantic MusicXML re-import, and invalid alteration validation.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-chord-symbols.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run verify -> pass; lint, format, typecheck/build, 139 passed, 0 failed, 0 skipped, release:check passed
git diff --check -> pass
```

### Limits and gate decision

Chord-symbol support is **partial**, not complete. The renderer currently places a text mark at a proportional measure x-position and does not reserve rhythmic/vertical space or resolve collisions with notes, lyrics, other chord symbols, or system/page boundaries. The model retains quality as text rather than a normalized chord-quality algebra; full MusicXML kind attributes/text interpretation and every degree type/arrangement are not claimed. The Phase 7 chord-symbol capability therefore remains partial under the plan's broader collision-aware layout/render acceptance gate. Cross-staff piano/voice policy, percussion, guitar/bass family rules, linked tablature, orchestral conventions, grace-note spacing/collision layout, navigation relationships/engraving, complete lyric extender spacing, and dynamics/articulation placement also remain open. **Phase 7 remains in progress.**

## Phase 7J — Unpitched percussion semantic and MusicXML retention subset

**Date:** 2026-12-04
**Status:** Implemented and verified for semantic/import-export retention; percussion engraving remains partial

### Completed work

- Added a public `UnpitchedEvent` with exact onset/duration, MusicXML display-step/display-octave, optional instrument ID, articulations, and tuplet metadata. Validation diagnoses invalid display pitch and empty instrument identity.
- MusicXML import now retains `<unpitched>` display position and `<instrument id>` instead of dropping the event as a missing-pitch note. It retains the tested articulation subset and reports invalid/missing display information; unsupported lyric/text metadata is explicit.
- MusicXML export writes the retained unpitched display fields, instrument reference and supported articulations. Generic transposition leaves unpitched percussion untouched; command deserialization accepts the new declared event shape.
- Added an owned percussion fixture and tests for semantic validation, parse/export/parse equivalence, retained articulation/instrument identity, malformed display diagnostics, and an explicit geometry warning.
- Geometry deliberately emits `GEOMETRY_UNPITCHED_NOTE_NOT_ENGRAVED` rather than pretending the event has a pitched notehead; generic pitched note geometry remains unchanged.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/src/commands/commands.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-percussion.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run typecheck -> pass
npm run verify -> pass; lint, format, typecheck/build, 140 passed, 0 failed, 0 skipped, release:check passed
git diff --check -> pass
```

### Limits and gate decision

This is an unpitched data-retention subset, not complete percussion notation. It does not yet validate a declared percussion instrument mapping registry, supported percussion notehead identities, tuning/mapping references, or family-specific articulation policy; unsupported notehead/detail mapping is not engraved. At the Phase 7J checkpoint the event was intentionally omitted from note geometry and emitted a stable warning; Phase 7K below adds a generic rendered subset. Percussion remains **partial** under PLAN.md §4.2. Piano cross-staff relationships, guitar/bass conventions, linked tablature, orchestral family rules, grace-note spacing, navigation relationships/dedicated glyphs, lyric connector spacing, dynamics/articulation collision-aware placement, and chord-symbol spacing remain open. **Phase 7 remains in progress.**

## Phase 7K — Percussion display-position geometry and SVG subset

**Date:** 2026-12-04
**Status:** Implemented and verified for display-position noteheads and basic rhythmic engraving; percussion mapping remains partial

### Completed work

- Added renderer-neutral unpitched notehead geometry from MusicXML display-step/display-octave, with event anchors and instrument identity retained on the geometry.
- Added stems, flags, beam grouping, augmentation dots, and event-anchored articulations for unpitched events using the existing deterministic engraving primitives.
- SVG now renders the tested unpitched notehead subset with accessible "unpitched note" labels and a `data-instrument-id` reference when supplied.
- Expanded the owned percussion round-trip test to assert display pitches, instrument IDs, stem/beam geometry, articulation placement, and SVG output. The previous no-notehead warning is removed for this supported subset.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/primitives.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run verify -> pass; lint, format, typecheck/build, 142 passed, 0 failed, 0 skipped, release:check passed
git diff --check -> pass
```

### Limits and gate decision

This slice renders unpitched events with the engine's existing generic oval notehead and display-position staff-coordinate formula. It does not yet implement a drum-map/instrument registry, instrument-specific notehead selection (cross, diamond, etc.), percussion-specific mapping validation, dedicated percussion clef glyph, or collision-aware percussion layout. `data-instrument-id` preserves the referenced identity but does not resolve or validate it against `<score-instrument>` declarations. Percussion therefore remains **partial** under PLAN.md §4.2, and Phase 7 remains in progress.

## Phase 7L — Grace-note display geometry and slash rendering subset

**Date:** 2026-12-04
**Status:** Partial; ordered grace notes now have basic display geometry, while collision-aware layout and timing-steal semantics remain open

### Completed work

- Added compact renderer-neutral grace-note noteheads placed before the principal event in semantic order; grace noteheads carry stable source/event identity and retain their pitch.
- Added stems and eighth-note flags for grace-note heads without consuming measure cursor time or changing the principal/subsequent event onsets.
- Added the owned `grace-slash` glyph and SVG rendering for slash-style grace notes; the glyph catalog version is now `phase-5-v2`.
- Expanded the existing owned grace MusicXML fixture assertions to cover ordered pitches, smaller notehead bounds, preceding x positions, non-overlap between grace noteheads and the principal, stem/flag geometry, slash glyph provenance, and unchanged semantic timing after parse/export/reparse.
- Removed the former `GEOMETRY_GRACE_NOTES_NOT_ENGRAVED` warning for the rendered subset.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/primitives.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/glyphs.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass; lint, format, typecheck/build, 142 passed, 0 failed, 0 skipped, release:check passed
git diff --check -> pass
```

### Limits and gate decision

This is basic attached-grace display geometry, not complete grace-note engraving. The layout checks demonstrate separation among the two fixture grace heads and their principal head but do not resolve grace stems/flags/slashes against preceding events, adjacent voices, beams, lyrics, system boundaries, or a wider range of grace groups. Grace-note beams, ornaments, alternate rhythmic display types, and MusicXML steal-time/make-time semantics remain unsupported or diagnosed. Grace notes therefore remain **partial** under PLAN.md §4.2, and Phase 7 remains in progress.

## Phase 7M — Grace timing semantics and local collision-aware spacing

**Date:** 2026-12-04
**Status:** Partial; timing attributes and local same-voice spacing are implemented, while cross-voice and full engraving behavior remain open

### Completed work

- Added semantic `stealTimePrevious` and `stealTimeFollowing` percentage fields and rational `makeTime` duration to grace-note events.
- MusicXML import/export preserves `steal-time-previous`, `steal-time-following`, and `make-time`; make-time is converted between MusicXML divisions and whole-note rational duration.
- Validation rejects non-finite/out-of-range steal percentages and invalid make-time durations. These values are semantic timing instructions only: the engine has no playback scheduler, and grace events do not advance the notation cursor or alter principal event onsets.
- Grace groups now shift left in deterministic small increments to clear preceding same-voice noteheads/rests, within available measure space; unresolved local conflicts and overlaps involving grace heads receive stable diagnostics.
- Added fixture assertions for timing metadata round-trip, unchanged principal timing, percentage validation, and local spacing, plus explicit pending test cases for the remaining Phase 7 acceptance gates.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/primitives.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-grace.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Limits and gate decision

Grace-note collision handling currently resolves only against preceding same-voice noteheads/rests. Grace-note groups may still overlap other voices, marks, stems/beams, lyrics, measure/system edges, or complex ornament geometry; these areas need owned fixtures and full deterministic layout tests. The timing metadata is retained and validated but is not applied to playback durations because the engine has no playback timeline. `test/phase-7-remaining.test.mjs` lists outstanding Phase 7 acceptance cases as TODOs; these TODOs are not passing feature evidence. Grace notes remain **partial**, and Phase 7 remains in progress.

## Phase 7N — Octave-change instrument transposition subset

**Date:** 2026-12-05
**Status:** Partial; integer octave-change semantics, written/concert conversion, and MusicXML round-trip are implemented for one owned fixture

### Completed work

- Extended instrument transposition metadata with optional integer `octaveChange`, kept separate from chromatic semitones and diatonic steps so MusicXML meaning round-trips explicitly.
- Applied octave displacement during explicit and metadata-driven transposition as the corresponding 12-semitone and 7-diatonic-step interval; concert-to-written conversion negates the complete interval. Existing octave-range bounds and atomic rollback still apply.
- MusicXML import now parses and validates `<octave-change>` and includes it in cross-measure transposition conflict detection. Export preserves the subelement instead of silently losing it or warning that it is unsupported.
- Added an owned guitar fixture for written E4 sounding E3, inverse conversion back to E4, MusicXML export/import preservation, and malformed metadata/XML diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-octave-guitar.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-octave-transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine/document/model.js`
- `Website/Web/Web/notation-engine/export/musicxml.js`
- `Website/Web/Web/notation-engine/import/musicxml.js`
- `Website/Web/Web/notation-engine/music/transposition.js`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
Focused: npm run lint && npm run build && node --test test/phase-7-octave-transposition.test.mjs -> pass; 2 passed, 0 failed
Sync:    npm run web:sync -> pass; synchronized 17 compiled ESM modules; runtime parity test passed
Full:    npm run verify -> pass; 149 passed, 0 failed, 10 TODOs; release check passed (37-file private tarball preview)
         git diff --check -> pass
```

### Limits and gate decision

**Phase 7N slice: passed; Phase 7 remains in progress.** The fixture proves the explicit octave-change subset, not an instrument-family policy matrix. Automatic written/concert display modes, octave-transposing families beyond the owned guitar case, broader MusicXML interoperation, and interaction with other Phase 7 engraving/layout capabilities remain open. The corresponding TODO in `test/phase-7-remaining.test.mjs` is intentionally retained; its wider acceptance contract has not been met. Phase 8 remains complete for the declared private v0.1 subset and is not reopened by this change.

## Phase 7O — Piano grand-staff routing and aligned cross-staff voice fixture

**Date:** 2026-12-05
**Status:** Partial piano/cross-staff evidence implemented and verified; Phase 7 remains in progress

### Completed work

- Added `test/fixtures/phase-7-piano-cross-staff.musicxml` with two measures, treble and bass clefs, synchronized same-voice notes assigned across the two staves, and an owned grand-staff score name.
- Added a MusicXML test for two-staff construction, clef and measure alignment, same numeric voice identity, exact rational onset/pitch routing, semantic validation, and parse → export → parse equivalence.
- Added layout/render coverage for aligned measure columns, one-system/page composition, SVG staff/note output, and absence of geometry/layout/render diagnostics for the fixture.
- Made generated MusicXML event IDs include their staff number so notes routed to different staves in one part retain distinct source identities.
- Narrowed the remaining piano TODO to cross-staff beaming/collision handling and the broader family acceptance matrix; this TODO is still outstanding.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-piano-cross-staff.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/layout-render.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine/import/musicxml.js`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run web:sync -> pass
npm run verify -> pass; 151 passed, 0 failed, 10 TODO; release check passed
 git diff --check -> pass
```

### Limits and gate decision

This slice verifies that a MusicXML voice can move between grand-staff assignments and that both staves' measures share deterministic layout columns. It does not model a semantic cross-staff beam relationship, draw a beam spanning both staves, resolve cross-staff beam collisions, prove all piano note/voice collision cases, or establish a full keyboard instrument policy. Piano remains **partial**, the piano cross-staff beaming TODO remains, and Phase 7 remains in progress.

## Phase 7P — Cross-staff beaming and minimum Piano acceptance

**Date:** 2026-12-05
**Status:** Minimum Piano grand-staff acceptance passed for the tested cross-staff beaming subset; broader Piano coverage and Phase 7 remain in progress

### Completed work

- Added semantic beam markers with numbered levels and a `crossStaffFrom` home-staff reference for routed notes/chords. MusicXML import reads numbered `<beam>` markers and identifies each voice's initial staff assignment; export preserves the markers for round-trip.
- Engraving now joins a same-voice, same-measure beam group routed across staves, extends its stems to the shared primary beam, draws additional numbered beam levels, and reports incomplete, unresolved, or colliding cross-staff groups. Collision checks compare both beam and routed-stem bounds with unrelated noteheads, stems, rests, accidentals, beams, and marks on the participating staves.
- Expanded the owned piano fixture to a synchronized two-staff grand staff with treble and bass clefs, three sixteenth notes routed upper → lower → upper, two beam levels, and a second aligned measure.
- MusicXML tests assert exact onset, beam-level markers, home-staff relationship, validation, and parse → export → parse semantic equivalence. Layout/render tests assert the shared beam and extended stems, aligned staff measure columns, no collision/overflow/unresolved-beam diagnostics, no layout or SVG diagnostics, both beam levels in SVG, and beam bounds within the page. Controlled unrelated-note tests assert that `GEOMETRY_CROSS_STAFF_BEAM_COLLISION` is emitted for intersections with either a beam or a routed stem between the staves.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-piano-cross-staff.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/layout-render.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine/` (generated browser ESM mirror)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run web:sync -> pass; checked-in Web ESM runtime matches the Engine build
npm run verify -> pass; 161 tests, 151 passed, 0 failed, 10 TODO; release check passed
git diff --check -> pass
```

### Limits and gate decision

The minimum Piano grand-staff acceptance in PLAN.md §4.2 is met for this owned cross-staff beam fixture: treble/bass staves and aligned measures are present, a same-voice cross-staff relationship is retained through MusicXML round-trip, and the approved layout/render checks report no unintended collision, overflow, or page clipping of the beams. This closes the minimum Piano gate and permits work to proceed to the next family.

This does **not** establish universal piano support. The implementation and evidence cover numbered begin/continue/end beams in a same-measure, same-voice cross-staff group; additional voice assignments, broader collision cases, and keyboard instrument policies remain in the Piano-family TODO. Percussion mapping and engraving limitations, as well as other Phase 7 family and notation work, remain open. **Phase 7 remains in progress.**

## Phase 7Q — Percussion instrument-reference validation

**Date:** 2026-12-05
**Status:** Partial; declared instrument identities are retained and unresolved references diagnosed; percussion-family acceptance remains open

### Completed work

- Imported MusicXML `<score-instrument>` IDs and names into per-part instrument declarations and re-exported those declarations so valid unpitched-note references remain resolvable through round-trip.
- Added source-located warnings for unpitched notes with a missing instrument reference or an ID not declared in that part. Unknown IDs remain in the semantic event rather than being silently replaced.
- Semantic score validation rejects undeclared unpitched-event instrument IDs, and export reports a warning if an unpitched event lacks a reference or points outside the retained declarations.
- Expanded the owned percussion MusicXML test with declared-ID preservation, valid round-trip, unknown-ID and missing-reference diagnostics, semantic validation, and export warning checks.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine/` (generated browser ESM mirror)

### Verification evidence

```text
npm run web:sync -> pass; checked-in Web ESM runtime matches the Engine build
npm run verify -> pass; 161 tests, 151 passed, 0 failed, 10 TODO; release check passed
git diff --check -> pass
```

### Limits and gate decision

This slice validates identity references only. It is not a drum-map registry and does not choose instrument-specific noteheads or resolve an instrument ID to a display-position mapping. The dedicated percussion clef still lacks its own SVG glyph, and percussion-specific collision-safe layout remains untested. The PLAN.md §4.2 percussion minimum is therefore **not met**; keep the broader percussion TODO and Phase 7 open.

## Phase 8A — Bounded MusicXML parser resource limits

**Date:** 2026-12-03
**Status:** Implemented and verified; Phase 8 remains in progress

### Completed work

- Added public `MusicXmlParseOptions` for bounded parser budgets: UTF-8 input bytes, XML nesting depth, element count, and diagnostic count.
- Added defaults of 5 MiB, 64 XML levels, 50,000 elements, and 100 diagnostics. Callers may configure lower or higher values within hard caps of 16 MiB, 256 levels, 100,000 elements, and 1,000 diagnostics; invalid or excessive values return `INVALID_MUSICXML_PARSE_LIMIT` and cannot disable the hard ceilings.
- Counted UTF-8 input size with an early-exit scan before tokenization/tree construction; oversized sources return `MUSICXML_INPUT_LIMIT_EXCEEDED`.
- Enforced depth and element limits while tokenizing, before constructing the rejected subtree, with stable `MUSICXML_DEPTH_LIMIT_EXCEEDED` and `MUSICXML_NODE_LIMIT_EXCEEDED` diagnostics.
- Bounded diagnostic growth and emit one deterministic final `MUSICXML_DIAGNOSTICS_TRUNCATED` warning when additional diagnostics are omitted.
- Added regression coverage for all four limits, invalid/excessive caller options, deterministic truncation, and the latest Main semantic/render pipeline’s compatibility.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/` on the latest Main baseline, including Phase 7F grace-note and Phase 7G segno/coda semantics:

```text
npm ci --ignore-scripts -> pass; 0 vulnerabilities
npm run verify          -> pass; typecheck/build and 130 passed, 0 failed, 0 skipped
git diff --check        -> pass
```

### Limitations and gate decision

This begins Phase 8; it does not complete the phase or claim a wall-clock deadline, measured memory ceiling, or performance compliance. The limits bound source size and XML tree construction/output, but representative small/medium/large score benchmarks and memory measurements have not been recorded. Property/fuzz tests, lint/format policy, incremental-layout benchmarks, SVG accessibility/reading-order checks, print contract, and release/API compatibility checks remain open. Phase 8 stays in progress.

### Next step

Add deterministic generated/property and malformed-input stress tests around configured boundaries, then benchmark representative score sizes and memory use before publishing performance budgets. Continue accessibility and print validation against the supported renderer/layout subset without claiming external parity.

## Phase 8B — Quality gates, bounded geometry diagnostics, accessibility, print contract, benchmarks, and release verification

**Date:** 2026-12-03

**Status:** Complete for the explicitly declared private v0.1 core quality/release subset. This does not complete Phase 7 capability work, publish the package, or call the entire engine production-ready.

### Completed work

- Added seeded property checks for 1,000 rational-position cases, deterministic/no-mutation score serialization, deterministic measure ordering across page layout, and 300 generated malformed MusicXML inputs. The malformed corpus is replayable by fixed seeds and checks exception freedom, deterministic diagnostics, and the configured diagnostic ceiling. Existing parser-boundary tests cover byte, depth, XML element and diagnostic caps, including rejection of limits beyond hard caps.
- Bounded geometry diagnostics to at most 1,000 entries per score, with a stable final `GEOMETRY_DIAGNOSTICS_TRUNCATED` warning. Collision detection uses a deterministic sweep-line broad phase on the axis with fewer projected overlaps and emits at most 100 collision warnings per measure, then returns a deterministic `GEOMETRY_COLLISIONS_TRUNCATED` marker rather than retaining unbounded pair diagnostics. Regressions cover a deliberately overlapping 250-event fixture and 2,000 vertically separated notes sharing the same x projection.
- SVG root output now has an ID-backed accessible name (`aria-labelledby`), an optional referenced description, and stable `data-reading-order` plus labels at staff, measure and voice groups. DOM order remains staff → measure → voice; tests assert ordering and escaped title/description content.
- Established a limited vector-print contract: SVG has explicit dimensions and `viewBox`, `preserveAspectRatio="xMidYMid meet"`, vector paths/text and no external resource references, embedded raster image, or `foreignObject`. Existing page-layout tests cover ordered multi-system/multi-page geometry. This is not a PDF, imposition, printer color-management, paper-size, or hard-copy fidelity guarantee.
- Established a lightweight code-quality policy without adding runtime dependencies: `npm run lint` runs the strict TypeScript typecheck; `npm run format:check` enforces UTF-8-compatible text, LF, final newline, no tabs and no trailing whitespace over `src/`, `test/` and `tools/`. Two-space indentation is the source convention. `npm run verify` runs lint, format, all tests/build, and release verification.
- Added ESM/type package `exports`, restricted tarball contents to compiled `dist/` and package documentation, and added `tools/release-check.mjs`. It validates public runtime/type entry points, package version, key APIs, public declarations, and a local `npm pack --dry-run --json` manifest. The package remains `private: true`; no publish, external account, host UI, or production service is involved.
- Documented compatibility policy for the private v0.1 line: score documents use `schemaVersion: 1`, serialized commands use `m-sharing-notation-command` envelope version 1, and the glyph catalog has its own version. Incompatible score/command wire-format changes require a new version and an explicit migration or dual-version parser; additive public API evolution is documented and tested before release. Semver/publishing policy will be finalized before the package becomes public.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/commands.test.mjs`
- `Website/Notation/Notation Engine/test/phase-8-quality.test.mjs`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Notation/Notation Engine/tools/benchmark.mjs`
- `Website/Notation/Notation Engine/tools/format-check.mjs`
- `Website/Notation/Notation Engine/tools/release-check.mjs`
- `Website/Notation/Notation Engine/package.json`
- `Website/Notation/Notation Engine/README.md`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Representative benchmarks and reference budgets

`npm run benchmark` generated deterministic MusicXML with 100 events across 5 measures, 1,000 across 50 measures, and 5,000 across 250 measures (up to 20 sixteenth notes per measure). Each independent child process ran three complete parse → engrave → layout → SVG passes; pipeline wall time is the median. The one-event-change value is a full rebuild/re-layout measurement, not an incremental cache. RSS is Node's process high-water mark (includes runtime baseline); retained heap is sampled after forced GC and is not peak heap.

Reference environment: Node.js v22.23.4, linux-arm64 hosted sandbox. Observed results:

| Score size | Input | Pipeline median | Full relayout after one-event change | RSS high-water | Heap after GC | SVG output |
|---:|---:|---:|---:|---:|---:|---:|
| 100 events | 10.1 KiB | 13.83 ms | 2.11 ms | 53.6 MiB | 5.5 MiB | 141.2 KiB |
| 1,000 events | 98.4 KiB | 136.53 ms | 8.69 ms | 98.4 MiB | 9.1 MiB | 1,442.5 KiB |
| 5,000 events | 491.3 KiB | 1,411.81 ms | 37.39 ms | 156.0 MiB | 24.5 MiB | 7,322.3 KiB |

Reference budgets for this same runtime/architecture and benchmark methodology are: pipeline ≤50/500/5,000 ms; full relayout after one event change ≤10/50/250 ms; process RSS high-water ≤64/128/256 MiB for 100/1,000/5,000 events respectively. The observed reference run met each budget. These are performance guardrails for comparison, not hardware-independent CI thresholds or a promise for arbitrary scores/hosts. Every benchmark run prints fresh measurements; DOC values are evidence from the recorded run above.

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm ci --ignore-scripts -> pass; added 1 package; 0 vulnerabilities
npm run verify          -> pass; lint, format, typecheck/build, 139 passed, 0 failed, 0 skipped, and release:check
npm run benchmark       -> pass; fresh 100/1,000/5,000-event measurements recorded above
npm run release:check   -> pass; private tarball preview contained 35 files
git diff --check        -> pass
```

### Declared subset, limits, and gate decision

Phase 8 is complete for the private v0.1 quality subset described here. This is not a general production-readiness declaration: Phase 7 still contains partial/deferred feature families, and the overall definition-of-done remains conditional on a clearly declared supported feature matrix. The benchmark is synthetic and does not establish performance for every instrument, score shape, browser, assistive technology, printer, or concurrent workload. There is no incremental-layout cache; the measured edit path fully re-engraves and re-layouts the score. SVG exposes a labeled image and structural reading order, but does not provide note-by-note semantic narration or verified assistive-technology interoperability. Print output is vector-safe SVG only, not PDF or a certified physical-print pipeline. The deterministic 300-input corpus is bounded stress/property testing, not an exhaustive coverage-guided fuzzer. The package is private and the tarball was previewed locally only. The fresh current-main verification run recorded 139 passing tests; the benchmark values above are a new reference run on the same declared environment/methodology.

Final gate decision: **Phase 8 quality/release subset passed** on a clean install with 139 passing tests and a passing local release preview. No unsupported Phase 7 capability is upgraded by these quality checks.


## Phase 1L — Semantic core completion gate

**Date:** 2026-12-04
**Status:** Complete for the declared, tested semantic core subset

### Completed work

- Added public `parseScore()` and `ScoreParseResult` APIs for deterministic JSON score deserialization through the supported package entry point.
- Added malformed JSON and invalid serialized-root diagnostics without throwing: `MALFORMED_SCORE_JSON` and `INVALID_SCORE_DOCUMENT`.
- Added `SCORE_WITHOUT_PART` validation so a serialized score cannot silently contain an empty musical root.
- Added owned regression coverage for serialize → parse → validate → serialize identity, malformed JSON recovery, unsupported schema diagnostics, and empty-score validation.
- Preserved the existing immutable semantic model, exact rational timing, tuplet-effective timing, bounded MusicXML cursor recovery, deterministic diagnostics, and renderer-independent test contract.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/` after fast-forwarding to remote `origin/main`:

```text
npm ci --ignore-scripts -> pass; 0 vulnerabilities
npm run verify          -> pass; typecheck, format, build, 141 passed, 0 failed, 0 skipped, and release:check
npm run release:check   -> pass; private tarball preview contained 35 files
npm run benchmark       -> previously passed on the same current-main baseline; Phase 1 changes are semantic-only
git diff --check        -> pass
```

### Gate decision and limits

**Phase 1 gate: passed for the declared semantic core subset.** The package now has deterministic document construction, validation, exact timing and tuplet semantics, bounded parser recovery, and public serialized-score round-trip evidence. This gate does not claim universal MusicXML 4.0 compatibility, commercial notation semantics, complete instrument-family behavior, advanced engraving/layout, or the separate Phase 7 acceptance matrix. Phase 7 remains in progress; Phase 0 revised-scope acceptance also remains pending under PLAN.md.

### Next step

Proceed with Phase 7 only through independently scoped capability fixtures, or address the pending revised Phase 0 scope acceptance; do not reopen Phase 1 unless the declared semantic schema or acceptance boundary changes.


## 2026-12-05 — Layout-aware SVG composition for Drum Studio Preview integration

**Status:** Implemented and verified as the narrow Engine support separately authorized for the Drum Studio Preview integration. This does not reopen unrelated Engine phases or mark any additional Phase 7 notation family as supported.

### Completed work

- Added the public `renderScoreLayoutSvg(geometry, layout, options)` API. It composes the existing renderer output at the positions assigned by `layoutScore`, returning one page-sized SVG per Page-layout page or one continuous SVG for a continuous layout, together with diagnostics.
- Preserved semantic measure headers when a layout selects/reorders a subset of geometry by matching source measure IDs instead of relying on array positions.
- Repositioned measure geometry and event-anchored tie/slur spans using layout placements. A tie or slur that crosses a system/page break is omitted with a stable layout warning rather than rendered at a misleading position.
- Added owned tests proving page renders contain exactly their layout-assigned measures and semantic headers, and Horizontal continuous layout renders every measure in one wide system.
- Added `npm run web:sync` and a parity test that requires the Web-root ESM mirror to contain the complete compiled Engine JavaScript import graph byte-for-byte.

### Changed files

- `Website/Notation/Notation Engine/src/render/layout.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/layout-render.test.mjs`
- `Website/Notation/Notation Engine/test/web-runtime.test.mjs`
- `Website/Notation/Notation Engine/tools/sync-web-runtime.mjs`
- `Website/Notation/Notation Engine/tools/release-check.mjs`
- `Website/Notation/Notation Engine/package.json`
- `Website/Web/Web/notation-engine/` (compiled ESM mirror consumed by the Web adapter)
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run build      -> pass
npm run web:sync   -> pass
npm run verify     -> pass; typecheck, format check, build, 147 passed, 0 failed, and release:check
```

The runtime parity test passed. The release check passed with a private tarball preview containing 37 files. Chromium consumed the published browser ESM graph through the Drum Studio adapter and verified the Horizontal and Page compositions plus supported/unsupported MusicXML behavior; detailed host-level evidence is recorded in `Website/Web/Web Doc/DOC.md`. `git diff --check` passed.

### Limits

`renderScoreLayoutSvg` composes the Engine's current geometry and layout contracts; it does not expand parser support or promise complete MusicXML rendering. The browser integration currently accepts raw `score-partwise` XML only. No browser DOM, audio, video timeline, or final video renderer was added to the Engine.

## 2026-12-05 — Single Notation Engine source with one Web runtime bundle

**Status:** Implemented and verified on the GitHub `main` baseline.

### Finding

GitHub `main` contained one canonical TypeScript engine at `Website/Notation/Notation Engine/`. The apparent second engine at `Website/Web/Web/notation-engine/` was not an independently authored engine; it was a generated copy of the canonical package's compiled `dist` ESM import graph, produced by `tools/sync-web-runtime.mjs` for browser delivery. Its source-like directory shape made the Web appear to contain a second Notation Engine and allowed the generated copy to be mistaken for a place to edit.

### Consolidation

- The canonical TypeScript package remains the only Notation Engine source and public API boundary.
- The old Web module directory was removed.
- The build now produces one browser artifact, `Website/Web/Web/notation-engine.js`, directly from `dist/index.js` with the pinned `esbuild` tool.
- `Website/Web/Web/notation-preview.js` imports only that single generated bundle.
- The Web runtime test rejects the old duplicate directory and verifies that the single bundle contains the canonical public boundary.
- The generated browser artifact must not be edited manually; run `npm run build` after changing engine source.

### Verification evidence

```text
GitHub main before the change: 8804cd7886d54e176ffaaae246be2c234384164c
npm run verify -> pass; 151 passed, 0 failed, 10 TODO, release:check passed
```

The Web now has one Notation Engine source and one generated browser runtime artifact, with no second source/module tree under `Website/Web/Web/notation-engine/`.

## 2026-12-05 — Bounded percussion mapping, rendering, and collision acceptance

**Status:** Bounded-supported for the owned common percussion subset; Phase 7 remains in progress.

### Completed work

- Added deterministic declaration/name-based mappings for bass drum, snare, hi-hat, cymbal, tom, tambourine, cowbell, and triangle identities.
- Mapped supported unpitched events to instrument-specific staff positions, notehead shapes, and stem directions without changing the serialized semantic event shape.
- Added owned SVG glyph definitions for percussion clef, x, diamond, triangle, and square noteheads, while retaining the existing generic pitched-notehead path.
- Added deterministic same-onset percussion collision separation in geometry and moved corresponding stems with the resolved noteheads.
- Extended the owned percussion MusicXML acceptance with parse → model → export → parse preservation, percussion-clef rendering, instrument identity metadata, x-notehead rendering, and collision-safe same-onset geometry.
- Removed the dedicated percussion TODO; the remaining Phase 7 TODO count is now nine.

### Changed files

- `Website/Notation/Notation Engine/src/music/percussion.ts`
- `Website/Notation/Notation Engine/src/geometry/primitives.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/glyphs.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run verify -> pass; 160 passed, 0 failed, 9 TODO, release:check passed
```

### Limits and gate decision

This is not a universal General MIDI drum-map implementation. Unknown instrument identities retain their semantic references and continue to produce the existing diagnostics; unsupported mappings fall back to display-pitch geometry and generic noteheads. The collision resolver is intentionally bounded to same-onset/overlapping percussion heads in the owned geometry subset. Broader percussion articulations, voices, tuplets, ornaments, and full MusicXML 4.0 percussion coverage remain outside this gate. The percussion minimum is met for the documented owned subset, while Phase 7 overall remains in progress.

## 2026-12-05 — Bounded Piano family policy and broader cross-staff acceptance

**Status:** Bounded-supported for the owned piano/grand-staff subset; Phase 7 remains in progress.

### Completed work

- Added semantic validation for cross-staff source references that point beyond the part's declared staff range.
- Added an explicit keyboard policy: one-staff keyboard parts are accepted, two-staff keyboard parts require aligned measure counts, and layouts with more than two staves produce a stable unsupported-layout warning.
- Added acceptance coverage for independent voices on a lower grand-staff staff without incorrectly joining them into a cross-staff beam group.
- Retained and exercised controlled diagnostics for unrelated notehead and routed-stem intersections with a cross-staff beam.
- Removed the broader piano-family TODO from `test/phase-7-remaining.test.mjs`; remaining Phase 7 TODOs are now eight.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/test/layout-render.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run typecheck -> pass
node --test test/layout-render.test.mjs test/phase-7-remaining.test.mjs -> pass; 4 passed, 8 TODO, 0 failed
```

### Limits and gate decision

The policy is intentionally bounded to one- or two-staff keyboard parts and does not infer a universal keyboard instrument taxonomy from arbitrary MusicXML names. Cross-staff beaming remains limited to explicit numbered beam markers within a same-measure same-voice group; unrelated intersections remain diagnostics rather than automatic collision repair. The owned Piano acceptance is expanded and documented, but universal piano notation and commercial engraving parity are not claimed.

## 2026-12-05 — Bounded Guitar/Bass standard-notation and policy slice

**Status:** Bounded-supported for the owned standard-notation family/transposition/loss-diagnostic subset; Guitar/Bass-specific marks and tablature remain open. Phase 7 remains in progress.

### Completed work

- MusicXML instrument names now infer the `plucked` family for Guitar, Bass Guitar, Electric Bass, and the related owned plucked-name subset; bass drum/percussion names remain percussion and common bowed-string names remain strings.
- Added an optional inclusive written-range policy to `InstrumentMetadata`. `validateScore()` reports invalid range ordering as `INVALID_INSTRUMENT_RANGE` and notes outside a valid declared range as `INSTRUMENT_RANGE_EXCEEDED` without mutating or rejecting the standard-notation document.
- Added an owned Guitar/Bass MusicXML fixture with standard pitches, octave transposition metadata, and deterministic written-to-concert / concert-to-written tests.
- MusicXML export now reports `EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED` for family metadata and `EXPORT_INSTRUMENT_RANGE_NOT_PRESERVED` for engine-only range policy metadata. Unsupported MusicXML technical marks such as string/fret tablature data continue to emit `UNSUPPORTED_NOTATION` rather than being silently discarded.
- The remaining Phase 7 TODO was narrowed to supported Guitar/Bass-specific marks and deterministic rendering; linked tablature remains a separate TODO.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-guitar-bass.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-guitar-bass.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-octave-transposition.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated browser bundle)

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm ci --ignore-scripts                         -> pass
npm run verify                                  -> pass; 155 passed, 0 failed, 8 TODO
npm run release:check                           -> pass; 39-file private tarball preview
node --test test/phase-7-guitar-bass.test.mjs \
  test/phase-7-octave-transposition.test.mjs    -> pass; 5 passed, 0 failed
```

`git diff --check` passed, and a fresh `git fetch origin main` confirmed the implementation started from and has not diverged from the remote baseline before commit. No user-facing Guitar/Bass panel, tablature editor, string/fret semantic model, or Writer Engine/UI code was added.

### Limits and gate decision

This slice does not mark the full Guitar/Bass acceptance complete. The engine currently diagnoses, but does not model or render, linked tablature string/fret assignments or Guitar/Bass-specific technical marks. The optional range is written-pitch policy metadata and is intentionally not serialized into the current MusicXML subset. The completed claims are limited to the owned standard-notation fixture, instrument family inference, instrument transposition, range diagnostics, deterministic round-trip, and explicit MusicXML loss diagnostics.


## 2026-12-05 — Bounded Guitar/Bass marks and linked tablature acceptance

**Status:** Bounded-supported for the owned Guitar/Bass and linked-tablature subsets below; Phase 7 remains in progress.

### Completed work

- Completed the owned Guitar/Bass standard-notation slice: MusicXML name-based `plucked` family inference, explicit instrument transposition including the owned octave-change case, inclusive written-range validation, supported Guitar/Bass technical marks, and stable diagnostics for unsupported technical constructs. No user-facing Guitar/Bass panel or Writer Engine/UI code was added.
- Added tablature semantics to the core model. A staff may declare `notationKind: "tablature"` and a tuning; note events carry one `TablaturePosition`, while chord events carry multiple positions. Positions retain string/fret, supported techniques, and a derived linked-event identity.
- Added deterministic `linkTablature()` assignment between standard and tablature events using part/staff, voice, onset, and event ordering. Linking is immutable and reports unresolved or invalid relationships rather than silently inventing assignments.
- Added validation for tablature tuning, string and fret bounds, linked-event references, and the bounded technique vocabulary: `hammer-on`, `pull-off`, `slide`, and `bend`. Unsupported MusicXML technical marks such as `tap` produce `UNSUPPORTED_TAB_TECHNICAL` diagnostics.
- Added renderer-neutral `layoutTablature()` geometry and deterministic `renderTablatureSvg()` output for staff lines, string/fret positions, labels, and supported technique marks. Output is stable for identical input and remains independent of DOM, Writer Engine, UI, network, and playback.
- MusicXML import/export now preserves the owned `staff-details`, `staff-lines`, `staff-tuning`, string/fret, and supported technique subset. The owned fixture verifies parse → link → validate → layout/SVG and supported technique round-trip behavior.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/music/tablature.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-linked-tablature.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-linked-tablature.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-guitar-bass.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated browser runtime)
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands were run from `Website/Notation/Notation Engine/` after fetching GitHub `origin/main` at baseline `50ee8934dc1e5c81bea2d5bee666a81355cfb099`:

```text
npm ci --ignore-scripts -> pass
npm run verify          -> pass; 164 tests, 158 passed, 0 failed, 6 TODO
npm run release:check   -> pass; private tarball preview
node --test test/phase-7-guitar-bass.test.mjs test/phase-7-linked-tablature.test.mjs
                         -> pass; 6 passed, 0 failed
npm run build          -> pass; generated Web runtime synchronized
 git diff --check       -> pass
```

### Gate decision and explicit limits

The Guitar/Bass and linked-tablature gates are **passed for the declared, owned subset**: standard/tab event synchronization, tuning and string/fret constraints, supported techniques, MusicXML round-trip of supported fields, deterministic tablature geometry, and deterministic SVG serialization are all covered by implementation and tests. The six remaining Phase 7 TODOs are unrelated capability gates and remain open.

This is not universal Guitar/Bass or tablature support and does not claim commercial engraving parity. Unsupported techniques, broader MusicXML technical vocabulary, alternate tuning conventions beyond the declared model, automatic fingering/voice-leading, collision-aware publication engraving, page/system tablature composition, and every instrument-specific convention remain outside this gate and must retain diagnostics or be handled by future bounded fixtures. The engine boundary remains semantic/import-export/geometry/rendering only; no user-facing Guitar/Bass panel, tablature editor, Writer Engine, or UI was added.

## 2026-12-05 — Bounded navigation glyph engraving

**Status:** Implemented and verified for the visual navigation subset; Phase 7 remains in progress.

### Completed work

- Added M Sharing-owned `segno` and `coda` glyph definitions with positive catalog metrics.
- Replaced the previous navigation text fallback with deterministic SVG glyph groups carrying stable source IDs, navigation kind metadata, glyph IDs, accessible labels, and bounds.
- Added deterministic spacing for multiple navigation marks in one measure so the owned segno/coda fixture has no geometry collision.
- Preserved the existing MusicXML parse → model → export → parse behavior for visual segno/coda marks.
- Removed the obsolete `GEOMETRY_NAVIGATION_GLYPH_NOT_ENGRAVED` warning for the supported visual subset.
- Narrowed the remaining navigation TODO to repeat/ending relationship targets and traversal/playback semantics.

### Changed files

- `Website/Notation/Notation Engine/src/render/glyphs.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- Generated build outputs under `Website/Notation/Notation Engine/dist/` and `Website/Web/Web/notation-engine.js`

### Verification evidence

```text
npm ci --ignore-scripts -> pass
npm run verify -> pass
node --test test/musicxml.test.mjs test/svg.test.mjs test/phase-7-remaining.test.mjs -> pass
```

The full navigation capability is not claimed: repeat/ending target relationships and traversal/playback semantics remain open and are still represented by a TODO.


## Phase 7 — bounded violin/viola/cello/orchestral conventions

**Date:** 2026-12-05

**Status:** Implemented and verified for the declared bounded subset; Phase 7 remains in progress.

### Scope and implementation

Added `InstrumentConvention` policy metadata to the canonical instrument model with validation for `violin`, `viola`, `cello`, `double-bass`, and `orchestral-strings`. MusicXML import infers these profiles from the owned instrument-name subset and maps the corresponding orchestral string names to the existing `strings` family. The existing clef model remains authoritative rather than being silently replaced by an instrument default. MusicXML export reports `EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED` for this engine policy metadata, while ordinary family-loss diagnostics remain explicit.

Added an owned four-part fixture covering Violin/G clef, Viola/C clef, Violoncello/F clef, and String Orchestra/G clef. The focused regression verifies inference, validation, engraving diagnostics, deterministic SVG clef glyph presence, export loss reporting, and re-import of the convention profile.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-strings-orchestral.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-strings-orchestral.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine.js` (canonical build output)
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run build -> pass; canonical browser runtime synchronized
node --test test/phase-7-strings-orchestral.test.mjs test/phase-7-remaining.test.mjs -> 1 passed, 0 failed, 6 TODO
git diff --check -> pass
```

### Boundary and remaining work

This does not claim universal orchestral support. Divisi, orchestral section/staff grouping, family-specific articulations and bowing/fingering, instrument-specific written ranges, clef-change policy, playback/traversal, and collision-aware orchestral engraving remain open and are represented by the narrowed Phase 7 TODO. The convention metadata is an engine policy value and therefore has an explicit export-loss diagnostic even though the instrument name allows the bounded profile to be inferred again on re-import.


## Phase 7 — bounded navigation traversal and relationship semantics

**Date:** 2026-12-05

**Status:** Implemented and verified for the declared bounded subset; Phase 7 remains in progress.

### Scope and implementation

Added the public `traverseScore()` API and canonical `src/music/navigation.ts` module. The bounded traversal model operates per part on the first staff and resolves forward/backward repeats, default or explicit repeat counts, first/second ending selection, and stable visit iteration numbers. It also resolves visual `segno` and `coda` directions to stable measure targets and supports starting from the first segno target. Traversal is bounded by a deterministic step limit and reports stable diagnostics rather than looping indefinitely or silently repairing malformed relationships.

Added focused coverage for repeat traversal, first-ending skip on the second iteration, second-ending selection, segno/coda target discovery, segno-start traversal, and missing segno/repeat target diagnostics. The existing MusicXML and SVG tests continue to cover visual navigation mark import/export and glyph rendering.

### Changed files

- `Website/Notation/Notation Engine/src/music/navigation.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/navigation.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine.js` (canonical build output)
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run build -> pass; canonical browser runtime synchronized
node --test test/navigation.test.mjs test/phase-7-remaining.test.mjs -> 2 passed, 0 failed, 6 TODO
git diff --check -> pass
```

### Boundary and remaining work

This does not claim a playback engine or universal MusicXML navigation semantics. The original subset described here is extended by Phase 7W below with bounded `dacapo`, `dalsegno`, `tocoda`, and `fine` traversal controls. Application playback commands and multi-staff control placement remain open.


## Phase 7 — bounded lyrics/dynamics collision-aware placement

**Date:** 2026-12-05

**Status:** Implemented and verified for the declared bounded subset; Phase 7 remains in progress.

### Scope and implementation

Added deterministic lyric extender span geometry for `extend=start|continue`, linking the source lyric mark to the next matching verse anchor without changing the semantic MusicXML model. Existing lyric text continues to include syllabic separators, elisions, and the established extender indicator for compatibility. Multi-verse lyric lanes remain ordered and deterministic. Below-staff directions, including dynamics, are moved into a calculated lane below the complete lyric stack, preventing lyric/dynamic overlap in the owned fixture while preserving source IDs and renderer-neutral mark geometry.

Added the owned `phase-7-lyrics-dynamics.test.mjs` regression covering parse/import, semantic validation, extender geometry, multi-verse lane ordering, below-dynamic separation, no-collision diagnostics, SVG output, and MusicXML round-trip.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/phase-7-lyrics-dynamics.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine.js` (canonical build output)
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run build -> pass; canonical browser runtime synchronized
node --test test/phase-7-lyrics-dynamics.test.mjs test/musicxml.test.mjs test/geometry.test.mjs -> 74 passed, 0 failed
git diff --check -> pass
```

### Boundary and remaining work

At this earlier checkpoint, dynamic hairpin semantics were not yet implemented. Phase 7T below adds paired same-measure spans; cross-system lyric extender continuation, lyric hyphen collision policy, cross-measure/system hairpins, and multi-staff collision resolution remain outside this bounded slice. Unsupported or unrelated geometry overlaps continue to produce the engine's stable collision diagnostics.


## Phase 7 — bounded articulation and chord-symbol placement

**Date:** 2026-12-05

**Status:** Implemented and verified for the declared bounded subset; Phase 7 remains in progress.

### Scope and implementation

MusicXML articulation placement (`above`/`below`) is preserved through import/export and applied to renderer-neutral mark geometry. Chord-symbol degrees retain `add`, `alter`, and `subtract` types through import/export and are rendered deterministically with their root, quality, degree modifiers, and optional bass. Articulations and chord symbols are assigned to bounded collision-aware vertical lanes; the placement pass retains stable diagnostics when lane limits prevent placement and reports overwide chord symbols explicitly. The renderer uses owned M Sharing vector glyphs for the supported common articulations, with readable text fallback for unowned articulation names.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/glyphs.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/phase-7-articulation-chord-placement.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-articulation-chord-placement.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Web/Web/notation-engine.js` (canonical browser runtime)
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
npm run typecheck -> pass
npm run build -> pass; canonical browser runtime synchronized
node --test test/phase-7-articulation-chord-placement.test.mjs -> 3 passed, 0 failed
npm run verify -> 165 passed, 0 failed, 5 existing TODO; release check passed (253 files, version 0.1.0)
```

The acceptance tests cover deterministic SVG and geometry, no overlap for the fixture's articulation/chord-symbol marks against event and measure-mark geometry, exact stable unresolved-articulation and chord-overflow diagnostics, and MusicXML semantic round-trip for articulation placement and chord-degree type.

### Boundary and remaining work

This slice does not claim complete chord-quality nomenclature, family-specific orchestral/bowing semantics, cross-staff collision resolution, or unbounded placement. Unsupported articulations remain represented as text. Broader conventions and additional cross-staff/layout cases remain separate Phase 7 work.


## Phase 7T — bounded dynamic hairpin semantics and engraving

**Date:** 2026-12-05

**Status:** Implemented for paired, same-measure crescendo and diminuendo spans. Phase 7 remains in progress.

### Scope and implementation

The semantic model now carries stable hairpin IDs, positive MusicXML wedge numbers, a `crescendo`/`diminuendo` type, exact rational start/end positions, and optional above/below placement. Validation checks IDs, numbers, legal types, rational positions, ordered endpoints, placement, and measure bounds. The MusicXML importer pairs wedge starts and stops by number, defaults an omitted number to 1, applies `<offset>` in divisions relative to the measure cursor, and reports stable source-located diagnostics for invalid, duplicate, unmatched, unsupported, or out-of-measure wedges. The exporter emits paired start/stop wedges and exact offsets when the selected division count permits. Wedge endpoint denominators participate in division selection.

The renderer-neutral geometry stores a time-aligned hairpin span and sends it through the bounded collision-lane resolver. SVG output uses deterministic vector paths with source IDs, type labels, accessible names, and bounds rather than text fallback. The owned MusicXML fixture and tests cover overlapping numbered spans, exact offset round-trip, deterministic failure diagnostics, model validation, separated collision lanes, and repeatable SVG.

MusicXML wedge pairing follows the [MusicXML 4.0 wedge element reference](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/wedge/). The visual offset uses the [MusicXML 4.0 offset element reference](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/offset/).

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-dynamic-hairpins.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-dynamic-hairpins.musicxml`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine.js` (canonical browser runtime)

### Verification evidence

```text
npm run verify -> 171 passed, 0 failed, 5 existing TODO; release check passed (253 files, version 0.1.0)
git diff --check -> pass
```

### Boundary and remaining work

Only paired same-measure `crescendo`/`diminuendo` wedges with start/stop semantics and visual division offsets are represented. A start that has no stop in the same measure, a stop without a same-measure start, wedge `continue`, formatting attributes such as niente/spread/line style, and playback offsets are not modeled and produce diagnostics. Cross-measure/system continuation, system-break hooks, dynamic playback semantics, and cross-staff/multi-staff collision resolution remain open Phase 7 work. This does not claim complete MusicXML wedge coverage or commercial engraving parity.

## Phase 7U — bounded instrument transposition policies

**Date:** 2026-12-05

**Status:** Implemented and verified for the explicitly listed instrument-name subset; Phase 7 remains in progress.

### Completed work

- Added the public `instrumentTranspositionPolicy(name)` lookup. It normalizes case and punctuation and returns a fresh interval only for supported names/aliases; unknown names such as a generic `Clarinet` or an unlisted instrument return `undefined`, so the core does not silently guess.
- Added written-to-concert interval profiles for B-flat and E-flat clarinet, bass clarinet, alto and tenor saxophone, B-flat trumpet, F horn, piccolo (written octave below sounding), guitar, and double bass (written octave above sounding).
- Reused the existing `transposeScoreByInstrumentMetadata()` contract for immutable written-to-concert and concert-to-written conversion; no implicit mutation of imported metadata or pitch display mode was added.
- Added an owned two-part MusicXML fixture with octave-up piccolo and octave-down double bass metadata. Tests cover both conversion directions, policy equality, and import/export/import retention of octave-change intervals. Existing B-flat clarinet and guitar fixtures continue to cover chromatic/diatonic and octave transposition round-trips.
- Removed only the transposition item from `phase-7-remaining.test.mjs`; the other four Phase 7 TODOs remain.

### Changed files

- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-octave-transposition.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-octave-policies.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm ci --ignore-scripts -> pass
npm run verify -> pass; 173 passed, 0 failed, 4 TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The policy catalog is deliberately bounded, not exhaustive. It does not infer intervals from arbitrary instrument labels, distinguish all regional/clef-specific conventions, or add a user-facing written/concert pitch display mode. MusicXML family metadata is still not fully preserved by the current export subset; that stable family-loss warning remains separate from the retained interval and octave-change data. This completion is not a claim of universal transposing-instrument support.

### 2026-12-06 follow-up — A clarinet

- Added only the unambiguous `A clarinet` and `Clarinet in A` name aliases, both using written-to-concert `-3` chromatic semitones and `-2` diatonic steps.
- Added regression coverage that resolves the policy, converts written C4 to concert A3, converts back to C4, and preserves the part's instrument metadata. Generic `Clarinet` remains unsupported and is not guessed.
- The interval direction is explicit in Texas A&M's [Open Music Theory transposing-instruments chapter](https://odp.library.tamu.edu/stepstomusictheory/chapter/transposing-instruments/) and UTEP's [instrument transposition chart](https://utminers.utep.edu/charlesl/transpose.html): an A clarinet sounds a minor third below written pitch. This follows MusicXML 4.0's [`<transpose>` written-to-sounding semantics](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/transpose/).
- This follow-up adds no instrument-family rendering, range inference, automatic policy for other clarinets, or user-facing pitch-display feature; it does not change broader Phase 7 status.
- Verification: `npm run verify` passed with 213 tests and zero failures; the release check passed for 55 files; `git diff --check` passed.


## Phase 7V — bounded string-family techniques and convention diagnostics

**Date:** 2026-12-05

**Status:** Implemented for the owned violin/viola/cello/string-orchestra subset; full Phase 7 remains in progress.

### Completed work

- Added typed `stringTechniques` semantics for `up-bow`, `down-bow`, and `natural-harmonic` on pitched notes and chords.
- MusicXML import reads `<technical><up-bow/>`, `<down-bow/>`, and `<harmonic><natural/></harmonic>`; export writes those elements. Artificial or untyped harmonics produce `UNSUPPORTED_STRING_HARMONIC_TYPE` rather than being approximated.
- Renderer-neutral technique labels use the same deterministic collision-aware mark lanes as articulations. Unsupported technique/instrument-family combinations warn with `STRING_TECHNIQUE_ON_NON_STRING_INSTRUMENT`.
- Extended the owned multi-part string-family MusicXML fixture with violin bow-up, viola bow-down, and cello natural-harmonic marks. Existing G/C/F clef checks remain in place; caller-supplied written ranges are validated against violin, viola, and cello pitches in tests, including a stable out-of-range diagnostic.
- Removed only the broader orchestral TODO from `phase-7-remaining.test.mjs`; the remaining three Phase 7 TODOs stay open.

### Changed files

- `Website/Notation/Notation Doc/DOC.md`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/phase-7-strings-orchestral.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-strings-orchestral.musicxml`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

```text
npm run verify -> pass; 175 passed, 0 failed, 3 existing TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
focused orchestral tests -> 3 passed, 0 failed
git diff --check -> pass
```

### Boundary and remaining work

The policy is bounded to the three listed technical marks. It does not infer playable ranges, model pizzicato/arco/col legno or artificial harmonics, implement instrument-specific bowing/playback behavior, or claim complete orchestral support. Declared written ranges remain caller-supplied metadata. Unsupported generic MusicXML technical elements continue to receive stable diagnostics.


## Phase 7W — bounded playback navigation controls

**Date:** 2026-12-05

**Status:** Implemented and verified for bounded MusicXML control semantics and deterministic per-part traversal; full Phase 7 remains in progress.

### Completed work

- Added typed measure-owned navigation controls for MusicXML `dacapo`, `dalsegno`, `tocoda`, and `fine`, plus optional named target labels on visual segno/coda marks.
- MusicXML import validates yes/no D.C./Fine flags and non-empty target names; export preserves the supported controls and target labels. Model validation reports malformed control/target combinations.
- `traverseScore()` performs a D.C. or D.S. jump at most once, arms To Coda only after the jump, resolves named coda targets, and terminates at Fine only on the post-jump traversal. Existing repeat/ending iteration accounting and the bounded step limit remain intact.
- Cross-part visit/iteration sequences are compared. Identical paths remain diagnostic-free; differing paths produce `NAVIGATION_PARTS_OUT_OF_SYNC` instead of implying synchronized playback.
- Regression tests cover D.C./Fine, named D.S./To Coda, import/export/import, identical cross-part traversal, and deterministic mismatch diagnostics.

### Changed files

- `Website/Notation/Notation Doc/DOC.md`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/music/navigation.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/navigation.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

```text
npm run verify -> pass; 180 passed, 0 failed, 3 remaining TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
focused navigation + MusicXML tests -> 62 passed, 0 failed
git diff --check -> pass
```

### Boundary and remaining work

Controls are measure-owned and navigation is evaluated independently per part. The engine reports mismatched part visit sequences but does not reconcile them, assign controls to individual staves/voices, or invoke a host application's playback scheduler. D.C./D.S. are one-shot jumps per part; To Coda is armed by the first such jump and the first matching coda is taken; Fine terminates only after a navigation jump. This is not complete MusicXML navigation or application playback integration.


## Phase 7X — bounded same-measure lyric-hyphen placement

**Date:** 2026-12-05

**Status:** Implemented for the bounded same-measure subset; Phase 7 remains in progress.

### Scope and implementation

MusicXML syllabic `begin` and `middle` hyphens are now explicit renderer-neutral `lyric-hyphen` marks rather than suffix characters on the lyric label whenever the next lyric of the same verse is available in the same measure. Placement is deterministic: the engraver uses the existing approximate lyric-label bounds, requires a gap of at least 1.5 staff spaces, centers a staff-space-wide separator in that gap, and rejects overlap with other same-verse lyric geometry such as extenders. Insufficient space or a same-verse collision omits the separator and emits stable warning `GEOMETRY_LYRIC_HYPHEN_UNRESOLVED`. With no next same-measure target, the existing inline trailing-hyphen appearance is retained as a bounded measure-boundary fallback.

SVG emits the separate hyphen with stable source/event/verse metadata and accessible label `lyric syllable separator`. The owned tests cover clear-gap placement, non-overlap against adjacent lyric bounds, explicit resolution diagnostics under squeezed spacing and same-verse extender collisions, the inline boundary fallback, SVG accessibility/source metadata, and semantic MusicXML round-trip.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/phase-7-lyrics-dynamics.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

```text
npm ci --ignore-scripts -> pass; npm reported one moderate advisory in the unchanged dependency tree
npm run build -> pass; canonical browser runtime synchronized
node --test test/phase-7-lyrics-dynamics.test.mjs -> 2 passed, 0 failed
npm run verify -> pass; 181 passed, 0 failed, 3 remaining Phase 7 TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

This slice handles only same-measure spacing. Cross-measure/system target resolution and continuation remain open; when there is no same-measure target, the inline fallback is retained rather than guessing a cross-measure layout. The width calculation follows the engine's approximate text geometry and is not a font-specific text measurement or a claim of universal lyric engraving convention. Phase 7 as a whole remains in progress.


## Phase 7Y — bounded cross-voice grace-note spacing

**Date:** 2026-12-05

**Status:** Implemented and verified for deterministic cross-voice grace-group spacing within the owned fixture; grace-note support and full Phase 7 remain in progress.

### Completed work

- Added a measure-level deterministic, bounded horizontal placement pass for grace-note groups in different voices. It checks against principal noteheads and rests in other voices and previously placed grace noteheads, while preserving the existing single-voice preceding-geometry placement behavior.
- Moves grace noteheads, stems, and flags together when a candidate is found. When the bounded search cannot find an in-measure placement, the original geometry is retained and warning `GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED` is emitted.
- Added an owned two-voice MusicXML fixture with simultaneous grace groups. Regression tests verify parse/validation, deterministic and non-overlapping geometry, stable SVG grace labels, and a deterministic unresolved diagnostic for a narrow measure where spacing cannot fit.
- Updated the Phase 7 Plan status and remaining-work description; no Phase 7 TODO category was removed.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-grace-cross-voice.musicxml`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

```text
npm ci --ignore-scripts -> pass; npm reported one moderate severity dependency advisory
npm run build -> pass; canonical browser runtime synchronized
node --test test/musicxml.test.mjs -> 57 passed, 0 failed
npm run verify -> pass; 186 tests, 183 passed, 0 failed, 3 existing TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The search is intentionally bounded and only attempts to separate grace noteheads from other-voice principal noteheads/rests and grace noteheads already placed in this measure. If it fails, a stable warning exposes the unresolved case rather than hiding the overlap. Mark collision, broader measure-boundary accommodation, playback/timing behavior, and other grace-note conventions remain open; this is not universal grace-note engraving or completion of Phase 7.


## Phase 7Z — bounded explicit cross-beat beaming

**Date:** 2026-12-05

**Status:** Implemented and verified for adjacent events with compatible explicit primary MusicXML beam markers across a metric beat; the broader advanced-beaming TODO remains open.

### Completed work

- The beam grouper now permits an explicitly marked primary beam to continue across a metric beat boundary when the preceding event has a `begin`/`continue` marker and the next event has a `continue`/`end` marker at beam level 1.
- Unmarked events retain the existing beat-based grouping. Rests, inconsistent stem directions, and events beyond the existing horizontal-gap bound still break a group.
- Added an owned four-eighth-note MusicXML fixture crossing a 4/4 beat boundary. Tests verify exact onsets and markers, deterministic single-group geometry and SVG, MusicXML marker round-trip, and that removing markers restores the original implicit per-beat grouping.
- Retained the broader advanced-beaming TODO, narrowing its description to the remaining rests, tuplet grouping, collision resolution, and additional render fixtures.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-cross-beat-beam.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

```text
npm ci --ignore-scripts -> pass; npm reported one moderate severity dependency advisory
npm run build -> pass; canonical browser runtime synchronized
node --test test/musicxml.test.mjs -> 58 passed, 0 failed
npm run verify -> pass; 187 tests, 184 passed, 0 failed, 3 existing TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

This slice consumes compatible explicit primary beam markers already present on adjacent semantic events. It does not infer cross-beat grouping without markers, beam through rests, implement tuplet-specific grouping, or claim comprehensive advanced beaming or collision-free placement in all cases. Phase 7 remains in progress.


## Phase 7AA — bounded multi-staff navigation path comparison

**Date:** 2026-12-05

**Status:** Implemented and verified for exposing per-staff navigation paths and detecting divergent measure/iteration sequences; automatic control reconciliation and application playback integration remain open.

### Completed work

- `traverseScore()` now evaluates every staff in each part independently using the existing bounded repeat, ending, and D.C./D.S./To Coda/Fine traversal rules.
- Multi-staff part results expose `staffTraversals` with each staff’s ID, visit sequence, resolved segno/coda targets, and staff-local diagnostics. Existing top-level `staffId`, `visits`, and `targets` remain the first staff’s canonical path for compatibility.
- Added stable warning `NAVIGATION_STAVES_OUT_OF_SYNC` when any staff’s ordered measure-number/iteration sequence differs from the first staff. Part-level diagnostics collect staff diagnostics deterministically and deduplicate identical code/message pairs.
- Added regression coverage for matching and divergent staff paths, returned per-staff visits, stable diagnostics, score validation, and preservation of the first-staff result. The Phase 7 TODO is narrowed: automatic cross-staff reconciliation and host playback integration remain open.

### Changed files

- `Website/Notation/Notation Engine/src/music/navigation.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/navigation.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

```text
npm ci --ignore-scripts -> pass; npm reported one moderate severity dependency advisory
npm run build -> pass; canonical browser runtime synchronized
node --test test/navigation.test.mjs -> 8 passed, 0 failed
npm run verify -> pass; 188 tests, 185 passed, 0 failed, 3 TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The comparison uses ordered measure-number/iteration visit sequences; it reports and exposes disagreement rather than reconciling or propagating controls. Top-level part traversal remains first-staff based. This does not provide an application playback scheduler, synchronize playback state, or complete MusicXML navigation semantics. Phase 7 remains in progress.


## Phase 7AB — bounded explicit beaming through one rest

**Date:** 2026-12-05

**Status:** Implemented and verified for a single short rest explicitly marked as a continuation of the primary beam; broad advanced beaming remains open.

### Completed work

- Added optional primary/secondary beam-marker storage to semantic rest events, including score validation, MusicXML import, and export preservation.
- The engraver now allows one short rest to bridge two or more pitched events only when marker level 1 explicitly continues across the rest (`begin`/`continue` before it, `continue` on the rest, and `continue`/`end` after it). Beam geometry connects pitched note stems only; the rest is not represented as a stem-bearing beam member.
- Added an owned MusicXML fixture and regression test covering parsing, marker validation, deterministic geometry, SVG beam output, MusicXML marker round-trip, and the implicit behavior where an unmarked rest still separates a beam group.
- Narrowed the advanced-beaming TODO and recorded remaining rest patterns, tuplets, collision resolution, and broader rendering fixtures as incomplete.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-beam-through-rest.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated canonical browser runtime)

### Verification evidence

```text
npm run typecheck -> pass
npm run build -> pass; canonical browser runtime synchronized
node --test test/musicxml.test.mjs -> 59 passed, 0 failed
npm ci --ignore-scripts -> pass; npm reported one moderate severity dependency advisory
npm run verify -> pass; 189 tests, 186 passed, 0 failed, 3 TODO
release check -> pass; 43 files, version 0.1.0, private tarball preview
```

### Boundary and remaining work

This slice does not infer beams through unmarked rests, bridge multiple rests, create secondary beams from rest markers, support tuplet-specific beam grouping, or resolve all beam/rest collisions. The bridge is bounded to one short rest and explicit primary-beam marker continuity; Phase 7 remains in progress.


## Phase 7AC — bounded host playback-plan integration and automatic staff reconciliation

**Date:** 2026-12-05

**Status:** Implemented and verified for the independent-core boundary. The engine now exposes deterministic playback-ready navigation data and automatically reconciles divergent staff paths; actual host audio scheduling remains outside the engine.

### Completed work

- Added public `buildPlaybackPlan(document, options)` to the Notation Engine API. It returns each part's canonical first-staff visit sequence plus per-staff playback plans with stable sequence numbers and source measure IDs.
- Secondary staff paths are projected onto the canonical primary-staff path by measure-number occurrence, preserving bounded repeat, ending, D.C., D.S., To Coda, Fine, segno, and coda traversal semantics already implemented by `traverseScore()`.
- Matching staff paths remain diagnostic-free. Divergent paths retain the existing `NAVIGATION_STAVES_OUT_OF_SYNC` warning and add `NAVIGATION_STAVES_RECONCILED`; an unrepresentable canonical measure produces stable `NAVIGATION_STAFF_MEASURE_NOT_FOUND` evidence instead of silently dropping the visit.
- The API is a host-consumption boundary only: it does not invoke audio, a scheduler, browser APIs, Writer Engine, or any external service. Cross-part mismatch reporting remains available through `traverseScore()` and is not falsely reconciled.
- Added regression coverage for matching staff paths, automatic divergent-staff reconciliation, repeat/ending/D.C./D.S./To Coda/Fine retention through the canonical path, deterministic impossible-mapping diagnostics, and repeated-result determinism. Only the first Phase 7 remaining TODO was closed; the lyric/dynamics and advanced-beaming TODOs remain.

### Changed files

- `Website/Notation/Notation Engine/src/music/navigation.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/navigation.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm ci --ignore-scripts -> pass
npm run build -> pass; canonical browser runtime synchronized during verification (generated runtime intentionally not included in this scoped commit)
node --test test/navigation.test.mjs test/phase-7-remaining.test.mjs -> 13 passed, 0 failed, 2 TODO
npm run verify -> pass; 189 passed, 0 failed, 2 TODO
npm run release:check -> pass
npm run benchmark -> pass
npm run lint -> pass
npm run format:check -> pass
git diff --check -> pass
```

### Boundary and remaining work

`buildPlaybackPlan()` is deliberately not an audio scheduler. A host application owns clocking, event timing, sound generation, pause/resume, and user-facing playback state. The plan reconciles staff navigation only within each part; it does not guess or rewrite mismatched cross-part structures. The broader Phase 7 notation TODOs remain in progress.


## Phase 7 item 2 — bounded cross-measure lyrics/dynamics continuation and multi-staff mark reconciliation

**Date:** 2026-12-05

**Status:** Implemented and verified for the bounded acceptance slice; Phase 7 item 3 remains TODO.

### Completed work

- Added optional `DynamicHairpinSpan.startMeasureId` metadata with validation that permits cross-measure spans while retaining same-measure bounds checks and rejecting empty references.
- MusicXML import now carries numbered open wedges across measures and stores the completed span on its ending measure with a staff-qualified start-measure reference. Export emits the matching start and stop wedge directions in their respective measures, preserving the cross-measure semantic on round-trip.
- Engraving now creates bounded lyric extender segments across measure and system boundaries, adds cross-measure lyric-hyphen continuation marks, and creates bounded hairpin segments for each covered measure. Unresolved continuation targets produce stable geometry diagnostics rather than unbounded geometry.
- Added deterministic adjacent-staff mark reconciliation for lyric, lyric-hyphen, direction, and hairpin marks. The resolver applies a bounded vertical shift, updates measure/staff bounds, and emits `GEOMETRY_MULTI_STAFF_MARK_RECONCILED` or a bounded unresolved diagnostic when separation cannot be achieved.
- Added owned acceptance tests for cross-measure lyric extender/hyphen continuation, cross-measure hairpin import/export round-trip, forced multi-system layout, deterministic multi-staff reconciliation, and item-2 TODO closure. The advanced-beaming item-3 TODO remains unchanged.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/export/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/phase-7-lyrics-dynamics.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run typecheck -> pass
npm run build -> pass; canonical browser runtime regenerated locally and reverted because it is outside this implementation scope
node --test test/phase-7-lyrics-dynamics.test.mjs test/phase-7-remaining.test.mjs -> 6 passed, 0 failed, 1 TODO
```

### Boundary and remaining work

This slice is bounded to lyric continuation and hyphen/extender spacing across at most eight following measures, cross-measure wedge retention and segmented geometry, and adjacent-staff mark separation over a bounded search. It does not provide arbitrary lyric syllable semantics, unlimited continuation distance, global spacing optimization, grace-note mark/boundary spacing and playback, complete chord-symbol engraving, or universal dynamic collision quality. Phase 7 item 3, advanced beaming beyond the explicit cross-beat and explicit consecutive-short-rest subsets, remains TODO; no Phase 7 capability is promoted to universal notation parity.

## 2026-12-06 — Phase 7AD bounded explicit beaming through multiple short rests

**Status:** Implemented and verified for a primary beam containing multiple consecutive short rests, when every rest and both neighboring pitched events carry compatible explicit MusicXML primary-beam markers. Phase 7 remains in progress.

### Completed work

- Extended renderer-neutral beam grouping from one pending short rest to an ordered run of consecutive short rests.
- Requires every rest in the run to carry primary beam number 1 with `continue`; an incomplete marker sequence is rejected rather than inferred.
- Preserves deterministic stem/beam geometry and suppresses flags for every rendered pitched member of the accepted group while leaving rests out of `eventIds`.
- Added an owned MusicXML fixture covering note–rest–rest–note–note grouping, exact parse/export marker round-trip, deterministic geometry, deterministic SVG serialization, and safe rejection when one rest marker is removed.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-beam-through-multiple-rests.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated browser runtime)

### Verification evidence

```text
npm run typecheck -> pass
node --test test/musicxml.test.mjs test/geometry.test.mjs -> pass; 78 passed, 0 failed
npm run verify -> pending final main verification
```

### Boundary and remaining work

This slice does not infer beaming through unmarked rests, solve arbitrary beam/notehead collisions, or claim universal advanced-beaming or commercial engraving parity. The integrated render-fixture evidence for the bounded rest/tuplet/collision subsets is completed in Phase 7AG; broader behavior remains outside this acceptance slice.

## 2026-12-06 — Phase 7AE bounded same-ratio tuplet beam grouping

**Status:** Implemented and verified for same-ratio short-note tuplet runs and explicit separation from normal or incompatible-ratio events. Phase 7 remains in progress.

### Completed work

- Added a deterministic tuplet-ratio signature to renderer-neutral beam candidates, including rests.
- Same-ratio short-note runs may beam together; normal events and different tuplet ratios are hard boundaries even when the events are within one beat.
- Explicit consecutive-rest bridging now also requires the rests to carry the same tuplet ratio as the neighboring pitched events.
- Added an owned 3:2 triplet fixture with exact rational onset assertions, one normal same-beat short-note boundary, MusicXML round-trip, deterministic geometry, and deterministic SVG coverage.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-tuplet-beam.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine.js` (generated browser runtime)

### Verification evidence

```text
npm run typecheck -> pass
node --test test/musicxml.test.mjs test/geometry.test.mjs -> pass; 79 passed, 0 failed
npm run verify -> pending final main verification
```

### Boundary and remaining work

This bounded slice does not perform automatic tuplet subdivision across arbitrary notation levels, solve arbitrary beam/notehead collisions, or claim universal advanced-beaming or commercial engraving parity. Phase 7AG later adds integrated rendering evidence for the accepted bounded tuplets and collision subset; unrestricted cases remain out of scope.

## 2026-12-06 — Phase 7AF bounded same-staff beam/notehead collision resolution

**Status:** Implemented and verified for bounded same-staff beam collisions. Phase 7 remains in progress.

### Completed work

- Added a same-staff post-pass that treats noteheads, rests, and accidentals from unrelated voices as beam obstacles while excluding a beam member's own accidental geometry.
- Added deterministic vertical lane search: upward beams try lanes above the obstacle field, downward beams try lanes below it, in half-staff-space increments, with a fixed maximum of 16 lanes.
- Shifted each resolved beam's polygon/bounds and every member stem endpoint together, preserving the beam-to-stem relationship.
- Added stable `GEOMETRY_BEAM_COLLISION_UNRESOLVED` warning output when the bounded lane search cannot resolve a collision.
- Added deterministic geometry and SVG regression coverage for a two-voice same-staff fixture, including obstacle non-overlap, stem attachment, repeated engraving equality, and repeated SVG equality.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/geometry.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Web/Web/notation-engine.js` (generated browser runtime)

### Verification evidence

```text
npm run typecheck -> pass
npm run build -> pass; browser runtime synchronized
node --test test/geometry.test.mjs test/layout-render.test.mjs test/svg.test.mjs test/phase-7-remaining.test.mjs -> pass; 33 passed, 0 failed, 1 TODO
```

### Boundary and remaining work

This is not a global spacing optimizer or commercial engraving parity claim. It resolves only same-staff beam collisions against unrelated noteheads/rests/accidentals within the fixed 16-lane search and reports unresolved cases instead of hiding them. Cross-staff behavior remains governed by the existing cross-staff policy. Phase 7AG adds integrated owned render coverage with rest bridges and tuplets; unrelated advanced-beaming behavior remains outside the bounded claim.

## 2026-12-06 — Phase 7AG integrated advanced-beaming render acceptance

**Status:** Implemented and verified for integrated rendering of the bounded features in Phases 7AD–7AF. This closes the remaining render-fixture TODO, not the broader Phase 7 advanced-beaming feature family.

### Completed work

- Added owned fixture `test/fixtures/phase-7-advanced-beaming-render.musicxml` combining three previously bounded cases: an explicit primary beam through two consecutive short rests, a 3:2 tuplet beam separated from a normal short note, and a same-staff unrelated notehead that intersects the original beam lane.
- Replaced the advanced-beaming `test.todo` with acceptance assertions for imported semantics, validation, pitched-member beam IDs/rest exclusion, tuplets and flag behavior, beam collision avoidance and stem attachment, deterministic layout and render output, multi-system composition, accessible SVG labels/glyphs, and MusicXML export/re-import.
- Confirmed the unrelated D5 obstacle intersects the unoccluded beam bounds and that the bounded resolver shifts the actual beam clear of it; the fixture renders without geometry, layout, or SVG diagnostics at its owned measure width.
- Kept the bounded behavior explicitly limited. The test provides integration evidence and does not add automatic grouping inference, arbitrary tuplet subdivision, unlimited collision resolution, or commercial engraving parity.

### Changed files

- `Website/Notation/Notation Engine/test/fixtures/phase-7-advanced-beaming-render.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
node --test test/phase-7-remaining.test.mjs -> 3 passed, 0 failed, 0 TODO
npm run verify -> pass; 196 tests passed, 0 failed, 0 TODO
format:check -> pass; release check -> pass (253 files, version 0.1.0, private tarball preview)
```

### Boundary and remaining work

At this Phase 7AG checkpoint, Phase 7 remained in progress. This acceptance closes the single advanced-beaming render-fixture TODO for explicit multi-rest beams, same-ratio tuplets, and bounded same-staff collision resolution; cross-staff advanced-beam resolution, arbitrary grouping/subdivision, unbounded/global spacing optimization, and universal notation parity remain unsupported or outside the tested contract. The bounded Phase 7 closeout is recorded in the following section.


## 2026-12-06 — Phase 7 bounded acceptance closeout

**Status:** Phase 7 acceptance is complete for the explicitly bounded, fixture-tested capability set. This is not a claim that every capability is universally supported. The statuses below distinguish current verified subsets from broader behavior that remains partial or deferred, as required by PLAN.md Sections 4.2 and 5.

| Capability | Status | Owned acceptance evidence | Remaining boundary |
|---|---|---|---|
| Piano grand staff | Partial — bounded two-staff keyboard profile | `test/layout-render.test.mjs`, `test/musicxml.test.mjs` | Cross-staff routing and collision behavior remain bounded to explicit supported cases; no universal piano engraving claim. |
| Multiple voices | Partial — exact event timing and bounded voice-aware geometry | `test/musicxml.test.mjs`, `test/geometry.test.mjs`, `test/layout-render.test.mjs` | Unsupported timing/voice constructs remain diagnostic; no universal MusicXML timing claim. |
| Drum/percussion | Partial — owned common instrument-map subset | `test/musicxml.test.mjs`, `test/svg.test.mjs` | Ambiguous/unmapped instruments are not guessed; broad percussion vocabulary and the Drum Preview hardening priorities A–E remain separate future work. |
| Guitar and bass | Partial — owned standard-notation, range/transposition, and supported-mark subset | `test/phase-7-guitar-bass.test.mjs`, `test/phase-7-octave-transposition.test.mjs` | Instrument catalogs and technical-mark vocabulary are bounded; unsupported constructs remain diagnosed. |
| Standard notation and tablature | Partial — linked standard/tab subset, tuning, string/fret, and declared techniques | `test/phase-7-linked-tablature.test.mjs` | Alternate conventions, unsupported techniques, and publication-grade page/system tablature remain outside the tested contract. |
| Violin, viola, cello, orchestral instruments | Partial — owned string-family conventions plus bounded snap-pizzicato | `test/phase-7-strings-orchestral.test.mjs`, `test/phase-7-snap-pizzicato.test.mjs`, `test/svg.test.mjs` | General pizzicato/arco/col legno semantics, divisi, broader orchestral techniques, automatic range inference, and universal orchestral engraving remain deferred. |
| Grace notes | Partial — deterministic cross-voice spacing plus bounded same-measure mark/principal-note avoidance and first-measure leading overflow | `test/musicxml.test.mjs`, `test/geometry.test.mjs` | Unresolvable crowded groups receive warnings; unrestricted/global spacing, playback semantics, and all grace-note conventions are not claimed. |
| Repeats, endings, segno, coda | Partial — bounded repeat/ending and D.C./D.S./To Coda/Fine traversal | `test/navigation.test.mjs`, `test/musicxml.test.mjs` | The engine returns navigation data, not an application audio scheduler; unsupported placement/control cases remain diagnosed. |
| Chord symbols | Partial — owned root/quality/degree/bass and collision-aware placement subset | `test/phase-7-articulation-chord-placement.test.mjs` | Full harmony syntax, complete chord-quality nomenclature, and unconstrained engraving remain deferred. |
| Lyrics | Partial — owned multi-verse, syllable/separator, hyphen, and bounded cross-measure extender subset | `test/phase-7-lyrics-dynamics.test.mjs`, `test/musicxml.test.mjs` | Arbitrary lyric semantics and continuation beyond the documented search bound are not claimed. |
| Dynamics and articulations | Partial — supported marks, paired hairpins, bounded continuation, and collision-aware lanes | `test/phase-7-dynamic-hairpins.test.mjs`, `test/phase-7-articulation-chord-placement.test.mjs`, `test/phase-7-lyrics-dynamics.test.mjs` | Not every MusicXML wedge attribute, mark convention, or global collision case is modeled. |
| Advanced beaming and engraving | Partial — explicit marked rest bridges, same-ratio tuplets, and bounded same-/cross-staff beam collision resolution | `test/phase-7-remaining.test.mjs`, `test/geometry.test.mjs`, `test/layout-render.test.mjs`, `test/svg.test.mjs` | Automatic beam inference, arbitrary subdivision, and global spacing optimization remain deferred. |

The Phase 7 completion gate is therefore limited to the owned fixtures, semantics, diagnostics, round-trip paths, and deterministic geometry/render checks listed above. The broader unsupported cases remain partial/deferred and must not be advertised as supported. The newly added Format Phases A–I and Drum Preview compatibility priorities A–E are independent planned work and are not included in this Phase 7 closeout.

### Bounded cross-staff beam collision resolution

The cross-staff engraver now attempts deterministic vertical separation when a shared beam or one of its routed stems intersects unrelated geometry on the participating staves. It tests both directions in half-staff-space increments, up to 16 increments per direction, and moves the beam together with its member stem endpoints while preserving stem direction. Updated stem and beam bounds are propagated into their measure/staff bounds. If no candidate is clear within this bounded search, the original geometry is retained and `GEOMETRY_CROSS_STAFF_BEAM_COLLISION` reports that separation was unsuccessful.

The owned piano regression in `test/layout-render.test.mjs` verifies that the fixture obstacle intersects the original beam lane, the resolved beam and member stems move together clear of it, measure bounds enclose the updated geometry, repeat engraving is deterministic, and no collision warning is emitted for the resolved case. A separate stem-gap obstacle remains unresolved and verifies both the warning and retention of the original beam/stem geometry. This is a local bounded resolution for participating-staff geometry, not global spacing optimization or a guarantee that every cross-staff collision can be resolved.

### Verification evidence

Commands run from `Website/Notation/Notation Engine/` on GitHub `main` baseline `3044afffc03038b2bcd9fe617a0ad78635377291` before this documentation-only closeout:

```text
npm ci                           -> pass; 3 packages installed; npm reported 1 moderate advisory
npm run verify                   -> pass; 196 tests passed, 0 failed, 0 skipped, 0 TODO
format:check                     -> pass
release:check                    -> pass; private tarball preview
```

No engine runtime source or generated browser artifact changed in this closeout. The implementation evidence cited in the matrix is already covered by the passing current-main verification suite.

**Follow-up implementation verification — 2026-12-06, GitHub `main` baseline `e426b293503db1d768de825e6331e1100bf9f252`:**

```text
node --test --test-name-pattern='piano cross-staff' test/layout-render.test.mjs -> pass; 1 passed
npm run verify                                                                  -> pass; lint/typecheck, format:check, build, tests, release:check; 208 tests passed, 0 failed, 0 skipped
npm run release:check                                                           -> pass; 55 files, private tarball preview
git diff --check                                                                -> pass
```

The follow-up changes the cross-staff engraving source, its owned integration regression, this capability note, and the generated browser runtime synchronized by the engine build. The Format Phase files are unchanged.


## Format Phase A — canonical registry and safe intake (2026-12-06)

**Status:** Phase A implementation and verification completed for the bounded intake contract below. This is not a claim that every detected format can be imported or exported.

The package boundary now exports `detectMusicFormat`, `listSupportedFormats`, `listFormatCapabilities`, `inspectZipContainer`, `importMusic`, and `exportMusic`, with shared format, container, fidelity, diagnostic, and loss-report contracts. Detection uses content signatures/structure first and treats filename extensions and declared media types only as weak hints. It recognizes MusicXML, MuseScore XML, MEI, ABC, LilyPond source, Standard MIDI File headers, and ZIP package markers; a ZIP with a single `.mscx` entry is identified as a MuseScore package candidate, while multiple or conflicting markers remain ambiguous. XML carrying DTD/entity declarations is rejected for safe intake. Caller-owned bytes are not mutated.

`importMusic` and `exportMusic` dispatch the MusicXML score-partwise semantic subset (adapter version `1`, bounded-semantic fidelity), and `importMusic` additionally dispatches the bounded `musicxml-container` `.mxl` importer through that same parser. The supported-format list contains only these two implemented directions. All other entries are explicitly `deferred` or `reference-only`, and unsupported directions return stable diagnostics and no document/data. Detection is not equivalent to parser support.

ZIP inspection remains the first safety boundary for all packages; the bounded MXL adapter additionally extracts approved members with post-decompression size checks. The preflight checks central/local headers, archive bounds, duplicate/colliding normalized names, traversal/absolute/drive paths, symbolic links, encrypted entries, unsupported compression methods, inconsistent local metadata, overlapping payload ranges, ZIP64/multi-disk archive limits, compressed/expanded sizes, per-entry size, compression ratio, entry count, and container depth. Defaults are 16 MiB input, 64 MiB total declared expanded bytes, 16 MiB per entry, 256 entries, compression ratio 100, and depth 1, with stricter hard caps. Compressed payload integrity is checked by the extraction library and decoded sizes are revalidated; ZIP64, nested packages, `.mscz` import, and `.mxl` export remain unimplemented.

| Verified capability | Evidence | Boundary / not claimed |
|---|---|---|
| Format registry distinguishes implemented, deferred, and reference-only candidates | `test/formats-foundation.test.mjs`: implemented directions only appear in supported list | Deferred candidates are not import/export adapters |
| Content-based detection and weak-hint mismatch diagnostics | `test/formats-foundation.test.mjs`: misleading suffixes and media/container signatures | Sniffing is bounded identification, not semantic validation |
| ZIP metadata preflight and configured safety limits | `test/formats-foundation.test.mjs`: traversal, duplicate paths, symlinks, size/ratio/count/method/encryption/input limits | No decompression, extraction, ZIP64, or nested package processing |
| MusicXML public import/export and explicit unsupported-format diagnostics | `test/formats-foundation.test.mjs` and existing MusicXML round-trip suite | Existing MusicXML subset only; no new semantic fields are implied |
| No DTD/entity processing and no mutation of input bytes | `test/formats-foundation.test.mjs` | Parser hardening still does not substitute for application-level sandboxing |

**Known format status after Phase A/D:** MusicXML score-partwise subset, bounded compressed MusicXML import, and bounded MSCX structural import are the supported directions. MuseScore package, MIDI, MEI, ABC, LilyPond, Guitar Pro, Capella, PDF, score images, audio, and video remain deferred or reference-only. Recognition of a signature or archive marker does not mean the engine can parse, export, reconstruct, or preserve that format.

**Verification evidence:** `npm run verify` passed after the final detection and public-surface changes: typecheck, format check, build, 203 tests (0 failed, 0 skipped), Web runtime verification, and release check (private tarball preview) all passed. The focused Phase A suite comprises 7 tests. `git diff --check` also passed. Clean installation reported one moderate advisory in the existing pinned development dependency `esbuild@0.24.2`; no dependency upgrade was made as part of this format phase.

**References informing the contract:** [IANA Media Types](https://www.iana.org/assignments/media-types) and [RFC 6838](https://www.rfc-editor.org/rfc/rfc6838.html) distinguish media-type metadata from format capability; [OWASP XXE Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/XML_External_Entity_Prevention_Cheat_Sheet.html) informs the DTD/entity rejection policy; [Apache Commons Compress ZIP limitations](https://commons.apache.org/compress/limitations.html) inform the explicit ZIP metadata/decompression boundary. The format-specific evidence for subsequent phases is maintained in the Plan and will be recorded when each phase is implemented.
## 2026-12-06 — bounded grace-note mark and boundary spacing

**Status:** Implemented and verified for bounded same-measure placement; the broader grace-note capability remains partial.

### Completed work

- Added a deterministic bounded placement pass after same-measure marks are resolved. It searches nearby horizontal positions for grace-note groups that clear principal noteheads and existing note, stem, rest, accidental, dot, flag, beam, and mark geometry.
- Applies each accepted horizontal shift to the complete grace group’s noteheads, stems, and flags. First-measure grace groups may extend up to two staff spaces before the measure; their full geometry is retained in measure bounds and a stable warning reports the overflow. Groups that cannot fit within the bounded search receive a stable unresolved-placement warning.
- Added regression tests for direction-mark and principal-note avoidance, repeatable geometry and diagnostics, and first-measure leading overflow with complete bounds.

### Changed files

- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Web/Web/notation-engine.js` — generated by the required Engine build and kept in sync with the canonical package.
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/`:

```text
npm run build -> pass
node --test --test-name-pattern='grace' test/musicxml.test.mjs -> 7 passed, 0 failed
npm run verify -> pass; 198 tests passed, 0 failed, 0 skipped, 0 TODO
git diff --check -> pass
```

### Boundary and remaining work

The resolver searches a finite set of nearby positions and handles leading overflow only in the first measure. It does not perform global/system spacing, promise a solution for crowded groups, model grace-note playback, or cover every grace-note convention. Those cases remain partial and unresolved conditions are surfaced through deterministic warnings.

## 2026-12-06 — Bounded MusicXML chord-quality registry and canonical labels

**Status:** Implemented and verified for the declared MusicXML chord-quality vocabulary; the broader chord-symbol and harmony capability remains partial.

### Completed work

- Added a public registry of the declared MusicXML chord-kind vocabulary, including major/minor, augmented/diminished, dominant and extended seventh/ninth/11th/13th forms, suspended and power chords, pedal/other values, and the documented augmented-sixth/Neapolitan names.
- Added deterministic aliases for common caller notation such as `M`, `maj7`, `m7`, `dim7`, `ø`, `sus2`, `sus4`, and `5`. The raw `quality` value remains unchanged in the semantic model so MusicXML export/import round-trip preserves the source field exactly.
- Added `resolveChordQuality()` and `chordSymbolLabel()` to the public engine API. Canonical labels use deterministic owned symbols (`Δ7`, `m7`, `°7`, `ø7`, `♭9`, `E♭`, and related forms) while preserving add/subtract degree semantics and slash bass notation.
- `validateScore()` now emits `UNSUPPORTED_CHORD_SYMBOL_QUALITY` for non-empty quality values outside the bounded registry instead of silently treating an unknown quality as supported. The chord symbol remains retained for recovery and export.
- Existing renderer-neutral chord-symbol geometry and SVG now consume the canonical label resolver. MusicXML `<kind>` text remains lossless; unsupported quality vocabulary is explicit rather than guessed.

### Changed files

- `Website/Notation/Notation Engine/src/music/chords.ts`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/geometry/engraver.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/phase-7-chord-quality.test.mjs`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated runtime)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

Commands were run from `Website/Notation/Notation Engine/` after fetching GitHub `origin/main` at baseline `d7c455679a27a8c6045460082da86728ec3fd598`:

```text
npm run build -> pass; generated Web runtime synchronized
node --test test/phase-7-chord-quality.test.mjs \
  test/phase-7-articulation-chord-placement.test.mjs \
  test/musicxml.test.mjs -> pass; 69 passed, 0 failed, 0 TODO
npm run verify -> pass; 208 tests passed, 0 failed, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
 git diff --check -> pass
```

### Boundary and gate decision

The bounded chord-quality vocabulary and canonical label slice is complete for its owned registry and tests. This does not claim every MusicXML `<kind>` extension, arbitrary harmony text interpretation, complete figured-bass semantics, universal chord-quality nomenclature, or unconstrained cross-system/page harmony engraving. Unknown quality values remain in the model with a stable warning, and the broader Chord Symbols row in PLAN.md remains **partial** until those wider contracts receive independent owned fixtures and acceptance evidence.

## 2026-12-06 — bounded Drum-safe no-key key-signature policy

**Status:** Implemented and verified for MusicXML percussion/no-key handling; the wider Drum Preview compatibility priorities remain partial.

### Completed work

- Added semantic key-signature mode `none` as a bounded no-tonal-key value.
- MusicXML import accepts `<mode>none</mode>` only when the current or declared clef is `percussion`; pitched clefs retain the strict `INVALID_KEY_SIGNATURE` diagnostic and preserve the prior valid key state.
- Semantic validation permits `mode: "none"` only for percussion clefs or percussion-family parts. Pitched parts continue to require `major` or `minor`.
- MusicXML export preserves the accepted `none` value, so the owned percussion fixture round-trips without inventing a tonal key.
- Added focused coverage for percussion parse/export/validation and pitched-part rejection, while retaining the existing percussion engraving and instrument-identity assertions.

### Changed files

- `Website/Notation/Notation Engine/src/music/primitives.ts`
- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-percussion.musicxml`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Web/Web/notation-engine.js` — generated by the required Engine build
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
node --test test/musicxml.test.mjs -> 64 passed, 0 failed, 0 TODO
npm run verify -> pass; 209 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
 git diff --check -> pass
```

### Boundary and gate decision

This slice supports an explicit no-tonal-key policy for percussion only. It does not add arbitrary key-mode vocabulary, infer percussion from ambiguous names, change pitched-key semantics, or complete the remaining Drum Preview priorities for metadata loss classification, exporter fixture coverage, tempo attributes, or broad percussion vocabulary.

## 2026-12-06 — bounded diagnostic summary and recovery contract

**Status:** Implemented and verified as a host-facing diagnostic aggregation slice; the complete Drum Preview compatibility hardening remains partial.

### Completed work

- Added public `diagnosticCategory()` and `summarizeDiagnostics()` helpers without changing or replacing the original source-located diagnostics array.
- The deterministic summary reports total, error, warning, source-location, truncation, per-code counts, and bounded categories: `unsupported`, `invalid`, `limit`, `geometry`, and `other`.
- Unsupported/loss diagnostics remain distinguishable from invalid semantic diagnostics and geometry diagnostics using stable code-prefix classification. Parser recovery still returns the usable document alongside diagnostics, and truncation remains visible through `truncated` and the original `MUSICXML_DIAGNOSTICS_TRUNCATED` entry.
- Added regression coverage proving stable aggregation, source-location counting, truncation detection, input-array preservation, and repeatability.

### Changed files

- `Website/Notation/Notation Engine/src/diagnostics.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/model.test.mjs`
- `Website/Web/Web/notation-engine.js` — generated by the required Engine build
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

```text
node --test test/model.test.mjs test/musicxml.test.mjs -> 83 passed, 0 failed, 0 TODO
npm run verify -> pass; 210 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
 git diff --check -> pass
```

### Boundary and gate decision

This is a bounded summary contract, not a replacement for individual diagnostics. It does not infer semantic severity, hide unsupported fields, add a logging backend, or complete all Drum Preview metadata/tempo/percussion fixture priorities. Hosts must continue to inspect the full diagnostics array for source-level detail.


## 2026-12-06 — Bounded MusicXML snap-pizzicato string mark

**Status:** Added as one bounded extension to Phase 7V. The wider string-family and orchestral capability remains partial.

### Completed work

- Added the semantic string technique `snap-pizzicato` for pitched note events and retained it through MusicXML import/export using the empty `<snap-pizzicato/>` technical element.
- Added a stable `STRING_TECHNIQUE_ON_NON_STRING_INSTRUMENT` warning when the technique is applied to a part declared with a non-string family. Optional element attributes are not modeled and produce `UNSUPPORTED_STRING_TECHNIQUE_ATTRIBUTE` rather than being silently discarded.
- Added a compact renderer-neutral mark box and a dedicated deterministic SVG glyph: an open circle with an inward stroke. The glyph is source-linked, accessible as `snap-pizzicato`, and included in glyph catalog version `phase-7-v3`.
- Added an owned violin MusicXML fixture covering parse, validation, mark geometry, repeatable SVG rendering, export/re-import, non-string diagnostics, and unmodeled element attributes.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/render/glyphs.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-snap-pizzicato.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-snap-pizzicato.test.mjs`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/` on the fresh GitHub `main` checkout:

```text
node --test test/phase-7-snap-pizzicato.test.mjs test/svg.test.mjs -> pass; 9 passed, 0 failed
npm run verify -> pass; 211 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
 git diff --check -> pass
```

### Boundary and gate decision

This is limited to the MusicXML snap-pizzicato technical symbol on the owned string-family note subset. It does not add general pizzicato text/style semantics, fretted-instrument pluck fingering, arco or col legno, playback effects, preservation of optional MusicXML placement/font attributes, or universal orchestral convention support. The violin/viola/cello/orchestral capability remains marked **partial**; no broader Phase 7 completion claim is added. The MusicXML 4.0 reference defines `<snap-pizzicato>` as an empty child of `<technical>` representing the snap-pizzicato symbol: [MusicXML 4.0 snap-pizzicato reference](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/snap-pizzicato/).

## 2026-12-06 — Bounded MusicXML open-string mark

**Status:** Added as one bounded extension to Phase 7V. The wider string-family and orchestral capability remains partial.

### Completed work

- Added the semantic string technique `open-string` for pitched note events and preserved it through MusicXML import/export with the empty `<open-string/>` technical element.
- Added the stable `STRING_TECHNIQUE_ON_NON_STRING_INSTRUMENT` warning for incompatible declared families. Optional visual and placement attributes are not modeled and produce `UNSUPPORTED_STRING_TECHNIQUE_ATTRIBUTE` rather than being silently discarded.
- Added compact collision-aware mark bounds and an owned deterministic SVG open-circle glyph with an accessible `open-string` label. The glyph catalog advances to `phase-7-v4`.
- Added an owned violin fixture covering import, validation, geometry, deterministic rendering, MusicXML round-trip, non-string diagnostics, and optional-attribute diagnostics. The existing snap-pizzicato catalog assertion now follows the new catalog version.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/geometry/marks.ts`
- `Website/Notation/Notation Engine/src/render/glyphs.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/test/fixtures/phase-7-open-string.musicxml`
- `Website/Notation/Notation Engine/test/phase-7-open-string.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-snap-pizzicato.test.mjs`
- `Website/Notation/Notation Engine/test/svg.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Plan/PLAN.md`

### Verification evidence

Commands run from `Website/Notation/Notation Engine/` on live GitHub `main` baseline `2598c4749cc3dabe3d9c9d8a61d4086d24bba983`:

```text
node --test test/phase-7-open-string.test.mjs test/svg.test.mjs -> pass; 9 passed, 0 failed
npm run verify -> pass; 212 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview (run within verify)
git diff --check -> pass
```

### Boundary and gate decision

This is limited to the zero-shaped MusicXML open-string symbol on the owned string-family note subset. It does not expand validation to plucked instruments or claim all string-instrument techniques. General pizzicato/arco/col legno semantics, divisi, broader orchestral techniques, playback effects, preservation of optional MusicXML visual attributes, and universal orchestral engraving remain deferred; the string-family capability stays **partial**. MusicXML 4.0 defines `<open-string>` as an empty child of `<technical>` representing the zero-shaped open-string symbol: [MusicXML 4.0 open-string reference](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/open-string/).


## 2026-12-06 — Explicit diagnostics for declared-but-unmapped percussion

**Status:** Implemented for the owned MusicXML percussion subset; broader Drum Preview acceptance and percussion vocabulary remain partial.

### Completed work

- MusicXML import now emits source-located warning `UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING` when an unpitched note references a declared instrument name/ID outside the owned mapping catalogue.
- Undeclared IDs continue to use the distinct `UNKNOWN_PERCUSSION_INSTRUMENT_REFERENCE` warning, avoiding duplicate or misleading diagnostics.
- Unmapped events retain their instrument identity and MusicXML display-step/octave. Engraving uses the display-position fallback and generic notehead instead of guessing a General MIDI mapping.
- Extended the owned Percy acceptance to assert both warnings, note-local source positions, generic-notehead fallback, and pitch-derived staff-position changes.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Web/Web/notation-engine.js` — generated by the required Engine build
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
node --test test/musicxml.test.mjs -> pass; 64 passed, 0 failed, 0 TODO
npm run verify -> pass; 213 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
 git diff --check -> pass
```

### Boundary and gate decision

This does not expand the owned drum-map catalogue or infer a General MIDI key from an ambiguous instrument identity or display position. It only makes the existing display-position fallback explicit and testable. Broad percussion vocabulary, the actual Drum Video preview fixture, and other Drum Preview priorities remain separate work; Phase 7 overall remains in progress.


## 2026-12-06 — B-flat soprano saxophone transposition policy

**Status:** Implemented for the named B-flat soprano saxophone policy; the wider instrument transposition catalog remains bounded/partial.

### Completed work

- Added the B-flat soprano saxophone written-to-concert interval to `instrumentTranspositionPolicy()`: written C4 sounds B-flat3 (`-2` chromatic semitones and `-1` diatonic step).
- Added normalized aliases for “Soprano saxophone,” “B-flat soprano saxophone,” and “Soprano saxophone in Bb” (including the equivalent B-flat spelling), without adding fuzzy matching for unknown instrument names.
- Added regression coverage for policy lookup, written-to-concert and concert-to-written conversion, preservation of instrument metadata, and MusicXML `<transpose>` export/import round-trip.
- Extended the Phase 7U Plan catalog list. The public helper remains an explicit policy lookup; it does not automatically transpose imported notation or infer MusicXML `<transpose>` metadata from an instrument name.

### Changed files

- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
npm ci --ignore-scripts -> pass; npm reported one moderate severity dependency advisory
npm run build -> pass; canonical browser runtime synchronized
node --test test/transposition.test.mjs -> 10 passed, 0 failed
npm run verify -> pass; 214 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
```

### Boundary and remaining work

This adds only the common B-flat soprano saxophone interval and explicit aliases. It does not add E-flat soprano saxophone or other transposition variants, broaden the complete instrument-name catalog, guess for generic/ambiguous names, or change import-time pitch display policy. Phase 7 remains bounded to documented policies and is not universal instrument support.


## 2026-12-06 — E-flat baritone saxophone transposition policy

**Status:** Implemented for E-flat baritone saxophone; the broader instrument-transposition catalog remains partial.

### Completed work

- Added the written-to-concert major thirteenth-down interval for E-flat baritone saxophone: written C4 sounds E-flat2 (`-21` chromatic semitones and `-12` diatonic steps), consistent with the [UTEP Department of Music transposition chart](https://utminers.utep.edu/charlesl/transpose.html).
- Added exact normalized aliases for “Baritone saxophone,” “E-flat baritone saxophone,” and “Baritone saxophone in Eb”/“in E-flat.” Unknown names still return no policy rather than using fuzzy matching.
- Added regression coverage for aliases, C4-to-E-flat2 written-to-concert conversion, inverse restoration, instrument metadata preservation, and MusicXML `<transpose>` import/export round-trip.
- Extended the Phase 7U bounded Plan catalog. This does not infer transposition from MusicXML part names or change import-time pitch display behavior.

### Changed files

- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
node --test test/transposition.test.mjs -> pass; 11 passed, 0 failed
npm run verify -> pass; 215 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The UTEP chart also identifies E-flat alto clarinet (major sixth down), B-flat bass saxophone (major sixteenth down), and F English horn (perfect fifth down) as distinct conventions not yet represented in the policy table. These are candidates for separate, individually tested additions; this entry does not claim an exhaustive instrument catalog. B-flat cornet and B-flat flugelhorn use the same major-second-down interval as B-flat trumpet and would require only explicit aliases if added. Clef-dependent bass-clarinet conventions and other ambiguous names remain out of scope until the policy can identify the notation convention unambiguously.


## 2026-12-06 — E-flat alto clarinet transposition policy

**Status:** Implemented for the E-flat alto clarinet; the broader instrument-transposition catalog remains partial.

### Completed work

- Added the written-to-concert major sixth-down interval: written C4 sounds E-flat3 (`-9` chromatic semitones and `-5` diatonic steps), consistent with the [UTEP Department of Music transposition chart](https://utminers.utep.edu/charlesl/transpose.html).
- Added explicit normalized aliases for “Alto clarinet,” “E-flat alto clarinet,” and “Alto clarinet in Eb”/“in E-flat.” Unknown names continue to return no policy.
- Added regression coverage for policy lookup, C4-to-E-flat3 conversion, inverse restoration, instrument metadata preservation, and MusicXML `<transpose>` round-trip.
- Extended the Phase 7U bounded Plan catalog. This does not infer transposition from MusicXML part names or change import-time pitch display behavior.

### Changed files

- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
node --test test/transposition.test.mjs -> pass; 12 passed, 0 failed
npm run verify -> pass; 216 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The next specific instrument conventions identified for separate policies are B-flat bass saxophone (major sixteenth down) and F English horn (perfect fifth down). B-flat cornet and B-flat flugelhorn share the B-flat trumpet major-second-down interval and remain potential alias-only additions. Clef-dependent bass-clarinet conventions remain excluded until their notation convention can be represented unambiguously. This is not an exhaustive catalog of all transposing instruments.


## 2026-12-06 — B-flat bass saxophone transposition policy

**Status:** Implemented for the B-flat bass saxophone; the broader instrument-transposition catalog remains partial.

### Completed work

- Added the written-to-concert major sixteenth-down interval: written C4 sounds B-flat1 (`-26` chromatic semitones and `-15` diatonic steps), consistent with the [UTEP Department of Music transposition chart](https://utminers.utep.edu/charlesl/transpose.html).
- Added explicit normalized aliases for “Bass saxophone,” “B-flat bass saxophone,” and “Bass saxophone in Bb”/“in B-flat.” Unknown names continue to return no policy.
- Added regression coverage for policy lookup, C4-to-B-flat1 conversion, inverse restoration, instrument metadata preservation, and MusicXML `<transpose>` round-trip.
- Extended the Phase 7U bounded Plan catalog. This does not infer transposition from MusicXML part names or change import-time pitch display behavior.

### Changed files

- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
node --test test/transposition.test.mjs -> pass; 13 passed, 0 failed
npm run verify -> pass; 217 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The next distinct convention in the current bounded follow-up list is F English horn (perfect fifth down). B-flat cornet and B-flat flugelhorn share the B-flat trumpet major-second-down interval and remain potential alias-only additions. Clef-dependent bass-clarinet conventions remain excluded until their notation convention can be represented unambiguously. This is not an exhaustive catalog of all transposing instruments.


## 2026-12-06 — F English horn transposition policy

**Status:** Implemented for the F English horn (cor anglais); the broader instrument-transposition catalog remains partial.

### Completed work

- Added the written-to-concert perfect-fifth-down interval: written C4 sounds F3 (`-7` chromatic semitones and `-4` diatonic steps), as shown by the [UTEP Department of Music transposition chart](https://utminers.utep.edu/charlesl/transpose.html) and the [English horn written-versus-sounding reference](https://tunableapp.com/transposition/english-horn/).
- Added explicit normalized aliases for “English horn,” “F English horn,” and “Cor anglais,” including “English horn in F” and “Cor anglais in F.” The F English horn remains distinct from the French horn name even though their interval is the same.
- Added regression coverage for lookup aliases, C4-to-F3 conversion, inverse restoration, instrument metadata preservation, and MusicXML `<transpose>` round-trip.
- Extended the Phase 7U bounded Plan catalog. This does not infer transposition from MusicXML part names or change import-time pitch display behavior.

### Changed files

- `Website/Notation/Notation Engine/src/music/transposition.ts`
- `Website/Notation/Notation Engine/test/transposition.test.mjs`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
node --test test/transposition.test.mjs -> pass; 14 passed, 0 failed
npm run verify -> pass; 218 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The remaining instrument-transposition catalog is not exhaustive. Explicit aliases for B-flat cornet and B-flat flugelhorn could reuse the existing B-flat trumpet interval; clef-dependent bass-clarinet conventions remain excluded until the written convention is explicit. These are separate follow-up choices, not part of this policy slice.

## 2026-12-06 — Format Phase D bounded `.mxl` MusicXML container import

**Status:** Implemented and verified for the bounded compressed MusicXML import subset. This does not claim complete MusicXML container compatibility or `.mxl` export.

### Completed work

- Added a browser-compatible synchronous ZIP extraction path backed by structural preflight, declared-size checks, and deterministic decompression diagnostics. Unsafe paths, duplicate names, symlinks, encrypted entries, unsupported methods, ZIP64/multi-disk archives, size/ratio limits, malformed payloads, and decompression failures remain rejected before semantic parsing.
- Enabled the `musicxml-container` registry entry as an import-only `supported-subset` adapter version `1` and retained the existing MusicXML score-partwise parser as the only semantic pipeline.
- Implemented bounded `META-INF/container.xml` handling: exactly one UTF-8 container member and exactly one eligible MusicXML rootfile are required. Missing, ambiguous, absent, or non-UTF-8 rootfiles produce stable diagnostics; package resources and application metadata are not loaded or executed.
- Added the owned deflated fixture `test/fixtures/format-phase-d-mxl.mxl`. Tests compare compressed import against the matching plain MusicXML semantic document and cover missing and ambiguous rootfile diagnostics.

### Changed files

- `Website/Notation/Notation Engine/package.json`
- `Website/Notation/Notation Engine/package-lock.json`
- `Website/Notation/Notation Engine/src/formats/zip.ts`
- `Website/Notation/Notation Engine/src/formats/api.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/format-phase-d-mxl.mxl`
- `Website/Notation/Notation Engine/README.md`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the engine build)

### Verification evidence

```text
node --test test/formats-foundation.test.mjs -> pass; 8 passed, 0 failed, 0 TODO
npm run verify -> pass; 219 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 55-file private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

The adapter supports import only, one bounded MusicXML rootfile, and the existing score-partwise semantic subset. It does not export `.mxl`, preserve package-only metadata/resources, select among multiple eligible rootfiles, process nested/ZIP64 packages, or broaden MusicXML semantics. Format Phases B/C and the remaining Phase D real-world compatibility fixtures stay deferred.

## 2026-12-06 — Format Phase B bounded MSCX structural and voice foundation

**Status:** Implemented and verified for the bounded sanitized MuseScore XML foundation. This does not claim complete `.mscx` semantic coverage or MuseScore application compatibility.

### Completed work

The format registry now exposes `musescore-xml` as import-only adapter version `1`. `importMusic` routes `museScore` XML through a shared bounded XML tree intake and a dedicated semantic mapper. The implemented subset preserves score title, parts, single-staff measures, voices, notes, rests, multi-note chords, MIDI pitches, duration types, dots, clef, key signature, and time signature in the canonical `ScoreDocument`.

The importer rejects missing score/part/measure/pitch structures and unsupported duration or pitch values with deterministic diagnostics. Unsupported values that have a safe bounded fallback, such as an unknown clef or out-of-range key signature, produce source-located warnings. No MuseScore playback, plugin, script, layout, or external-resource behavior is executed.

The owned fixture `test/fixtures/format-phase-b-mscx.mscx` covers title, 4/4 meter, G clef, one sharp, pitched note, chord, rest, and dotted quarter duration. The focused format suite compares the resulting semantic fields and verifies a missing-Score diagnostic.

### Changed files

- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/import/musescore.ts`
- `Website/Notation/Notation Engine/src/formats/api.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/format-phase-b-mscx.mscx`
- `Website/Notation/Notation Engine/README.md`
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the engine build)

### Verification evidence

```text
node --test test/formats-foundation.test.mjs -> pass; 9 passed, 0 failed, 0 TODO
npm run verify -> pass; 220 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 57-file private tarball preview
git diff --check -> pass
```

### Boundary and remaining work

This slice supports sanitized MSCX structural/voice input only. It does not yet support `.mscx` export, `.mscz` package loading, multiple-staff semantic reconciliation, tuplets, ties, lyrics, dynamics, repeats, percussion declarations, tablature, MuseScore playback/layout metadata, or broad version-specific native fields. These remain separate bounded follow-up slices under Format Phases B and C.


## 2026-12-06 — Format Phase C bounded `.mscz` MuseScore package import

**Status:** Implemented and verified for the bounded exactly-one-score compressed MuseScore import subset. This does not claim complete `.mscz` compatibility or package-resource preservation.

### Completed work

- Enabled the `musescore-package` registry entry as import-only adapter version `1` with bounded-semantic fidelity.
- Reused the existing structural ZIP preflight and decompressor; unsafe paths, duplicate entries, symlinks, encrypted/unsupported entries, ZIP64/multi-disk archives, size limits, and compression-ratio limits remain rejected before score parsing.
- Added deterministic package selection: exactly one case-insensitive `.mscx` member is required. Missing and multiple score members return `MSCZ_SCORE_MISSING` and `MSCZ_SCORE_AMBIGUOUS`; invalid UTF-8 returns `MSCZ_SCORE_ENCODING_INVALID`.
- Forwarded the selected payload to the existing bounded MSCX parser, so package metadata, thumbnails, playback/layout data, and non-score resources are ignored rather than executed or silently mapped into the canonical model.
- Added an owned deflated `.mscz` fixture and regression coverage for successful semantic equivalence with direct `.mscx` import, missing payloads, ambiguous payloads, content detection, and supported-format listing.

### Changed files

- `Website/Notation/Notation Engine/src/formats/api.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/format-phase-c-mscz.mscz`
- `Website/Notation/Notation Engine/README.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
npm ci --ignore-scripts -> pass; npm reported two moderate dependency advisories
node --test test/formats-foundation.test.mjs -> pass; 10 passed, 0 failed, 0 TODO
npm run verify -> pass; 221 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 57-file private tarball preview
 git diff --check -> pass for the focused slice
```

### Boundary and next step

The adapter remains import-only and requires an exactly-one `.mscx` score payload. It does not export `.mscz`, preserve package resources or application metadata, reconcile multiple score members, or broaden the bounded MSCX semantic subset. The next format roadmap items remain independent MIDI/MEI/ABC adapters and additional MSCX semantic slices; they must not be inferred from this package wrapper.


## 2026-12-06 — Format Phase B bounded MSCX tuplets

**Status:** Implemented and verified for the bounded MuseScore XML tuplet subset. This does not claim arbitrary nested or version-specific MuseScore tuplet semantics.

### Completed work

- Added support for direct MSCX `Tuplet` groups containing bounded `Chord` and `Rest` members.
- Reads positive `actualNotes`/`normalNotes` ratios, with a bounded `ratio` text fallback, and stores the canonical `TupletRatio` on every member event.
- Advances event onset positions with `effectiveTimingDuration`, preserving exact rational positions such as eighth-note 3:2 triplets at `0`, `1/12`, and `1/6`, followed by the next event at `1/4`.
- Added stable diagnostics for invalid ratios (`INVALID_MSCX_TUPLET`) and empty groups (`EMPTY_MSCX_TUPLET`) without silently fabricating events.
- Added an owned tuplets fixture, focused semantic/onset assertions, registry capability evidence, and updated the current README boundary.

### Changed files

- `Website/Notation/Notation Engine/src/import/musescore.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/format-phase-e-mscx-tuplet.mscx`
- `Website/Notation/Notation Engine/README.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
npm run build -> pass; canonical browser runtime synchronized
node --test test/formats-foundation.test.mjs -> pass; 11 passed, 0 failed, 0 TODO
npm run verify -> pass; 222 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 57-file private tarball preview
 git diff --check -> pass
```

### Boundary and next step

The MSCX adapter still does not model tuplets nested inside other unsupported containers, cross-staff reconciliation, ties, lyrics, dynamics, repeats, percussion declarations, tablature, playback/layout metadata, or export. Those remain separate bounded slices and must retain deterministic diagnostics until implemented.


## 2026-12-06 — Format Phase F bounded MIDI pitched-note import

**Status:** Implemented and verified for the bounded Standard MIDI File event-timing subset. This does not claim notation reconstruction or full MIDI interchange.

### Completed work

- Added an import-only MIDI adapter version `1` for SMF format 0/1 files with positive PPQ division.
- Parses bounded tempo meta events and pitched note-on/note-off pairs, groups notes by MIDI channel, and maps ticks to exact rational score onset/duration values in a 4/4 event-timing document.
- Preserves deterministic channel-part identity and maps the first tempo event to the first measure; unmatched notes, malformed headers/tracks, truncated events, and event-limit overflow produce stable diagnostics.
- Keeps MIDI channel 10 percussion outside this pitched-note slice with an explicit warning rather than inventing pitched semantics.
- Added an owned binary `.mid` fixture, public import routing, registry capability evidence, and regression coverage for PPQ timing, tempo, format metadata, and malformed input.

### Changed files

- `Website/Notation/Notation Engine/src/import/midi.ts`
- `Website/Notation/Notation Engine/src/formats/api.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Notation/Notation Engine/test/fixtures/format-phase-f-midi.mid`
- `Website/Notation/Notation Engine/README.md`
- `Website/Notation/Notation Doc/DOC.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
npm run build -> pass; canonical browser runtime synchronized
node --test test/formats-foundation.test.mjs -> pass; 12 passed, 0 failed, 0 TODO
git diff --check -> pass
```

### Boundary and next step

This slice does not implement MIDI percussion mapping, controllers, program/instrument semantics, arbitrary quantization, polyphonic voice reconstruction, cross-measure note splitting, MIDI export, lyrics, page engraving, or playback scheduling. Those remain separate format or notation slices.


## 2026-12-06 — Format Phase F bounded MEI and ABC import

**Status:** Implemented and verified for the bounded MEI and ABC import subsets. Both adapters are import-only and do not claim full MEI 5.0 or ABC 2.1 coverage.

### Completed work

- Added `src/import/mei.ts`, a bounded MEI reader over the shared safe XML intake:
  - score title, `scoreDef` meter/key/clef/tempo, `staffDef` labels and clefs, `section`/`measure`/`staff`/`layer` hierarchy, notes, rests, `mRest`, single-staff `multiRest` expansion, chords, durations and dots, integer accidentals, ties, slurs, beams, tuplets, grace notes, articulations, lyrics, dynamics, directions, tempo, and repeat barlines.
  - deterministic part/staff/measure/voice/event IDs and source-located `MEI_*` / `UNSUPPORTED_MEI_*` diagnostics; every imported document is passed through `validateScore`.
- Added `src/import/abc.ts`, a bounded ABC reader:
  - `X/T/M/L/Q/K/V` headers, single tune and single voice, notes, rests, chords, key-signature accidentals, explicit and measure-persistent accidentals, octave marks, duration suffixes, ties, slurs, repeats, tuplets, grace notes, lyrics, tempo, and clef selection.
  - deterministic IDs, `ABC_*` / `UNSUPPORTED_ABC_*` diagnostics with line/column positions, and `validateScore` on the result.
- Promoted `mei` and `abc` in `src/formats/registry.ts` from `deferred` to `supported-subset`, adapter version `1`, import `true`, export `false`, `bounded-semantic` fidelity, with the supported fields, known losses, and owned fixture paths recorded.
- Routed both formats through `importMusic` and exported `parseMei` / `parseAbc` from `src/index.ts`.
- Added owned fixtures `test/fixtures/format-phase-f-mei.mei` and `test/fixtures/format-phase-f-abc.abc` and `test/format-phase-f-mei-abc.test.mjs`, covering content detection with misleading suffixes, semantic mapping, validation, rendering without missing glyphs, direct-parser parity, malformed input, and registry promotion.
- **Bundle minification.** The two new importers raised the unminified browser bundle from 476,798 to 529,146 bytes, above the recorded 500,000-byte budget. `tools/sync-web-runtime.mjs` now builds the browser bundle with `minify: true` and `charset: "utf8"`; the canonical and published copies are 312,769 bytes and remain byte-identical.

### Changed files

- `Website/Notation/Notation Engine/src/import/mei.ts` (new)
- `Website/Notation/Notation Engine/src/import/abc.ts` (new)
- `Website/Notation/Notation Engine/src/formats/api.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/tools/sync-web-runtime.mjs`
- `Website/Notation/Notation Engine/test/format-phase-f-mei-abc.test.mjs` (new)
- `Website/Notation/Notation Engine/test/fixtures/format-phase-f-mei.mei` (new)
- `Website/Notation/Notation Engine/test/fixtures/format-phase-f-abc.abc` (new)
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 250 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 72-file private tarball preview
node --test test/format-phase-f-mei-abc.test.mjs -> 7 passed, 0 failed
git diff --check -> pass
```

### Boundary and next step

- MEI export and ABC export are not implemented. The adapters are import-only.
- MEI remains bounded: no microtonal accidentals, no non-major/minor key modes beyond the engine model, no independent part measure streams, no editorial/metadata preservation, and no layout/playback semantics. `multiRest` expands only for single-staff parts.
- ABC remains bounded: one tune and one voice, no broken rhythm, first/second endings, chord symbols, decorations outside the small articulation set, lyric extenders, or layout directives.
- Both adapters produce the canonical `ScoreDocument` and therefore render, validate, and export to MusicXML/MIDI through the existing paths. The next format phases (Guitar Pro/Capella/LilyPond and the conformance matrix) remain deferred.


## 2026-12-06 — Notehead, rest and accidental shapes read SMuFL metrics

**Status:** Implemented and verified. Every drawn notehead, rest and accidental now uses its own Bravura glyph bounding box and, for stems, the selected glyph's own SMuFL anchors.

### Completed work

- **Per-glyph notehead bounds.** `notehead()`, `graceNotehead()` and `unpitchedNotehead()` no longer scale every shape into the black-notehead box (`1.18 x 1.0` staff spaces). Each selects its SMuFL glyph first (`noteheadWhole`, `noteheadHalf`, `noteheadBlack`, `noteheadXBlack`, `noteheadDiamondHalf`, `noteheadTriangleUpWhole`, `noteheadSquareBlack`, ...) and takes that glyph's own `bBox` width and height. Measured bounds: whole `1.688 x 1.0`, black/half `1.18 x 1.0`, x `1.16 / 1.336 / 1.508 x 1.0`, diamond `0.98 x 1.128`, triangle `1.172 / 1.14 / 1.276 x 1.0`, square `1.252 x 1.0`.
- **A notehead shape is part of the score model.** `NoteheadShapeName` moved to `document/model.ts` and is carried by `NoteEvent`, `ChordEvent` and `UnpitchedEvent`. MusicXML `<notehead>` (`normal`, `x`, `cross`, `diamond`, `triangle`, `square`), MEI `@head.shape` and MuseScore `<headType>` (`0`, `1`, `2`, `3`, `6`) populate it. Unsupported values emit `UNSUPPORTED_NOTEHEAD` / `UNSUPPORTED_MEI_NOTEHEAD` / `UNSUPPORTED_MSCX_NOTEHEAD` and keep the note. `head.fill` and `<notehead>` attributes are reported rather than silently dropped.
- **Stems attach at the selected glyph's anchor.** `stemForNotehead()` reads `stemUpSE` / `stemDownNW` from `noteheadXBlack`, `noteheadDiamondHalf`, `noteheadTriangleUpWhole`, and so on, instead of always borrowing `noteheadBlack`'s anchor. Whole notes have no stem anchor and keep the box-edge fallback.
- **Rests use the natural rest glyph.** `restGeometry()` takes `restGlyphName(value)`'s own metrics and places the glyph by staff line: a whole rest hangs from the fourth line, a half rest sits on the middle line, and quarter-or-shorter rests centre on the middle line. The previous `1.2 x 0.55` / `0.9 x 0.75` boxes were squashing `restQuarter` (1.076 x 2.992) and `rest8th` (0.988 x 1.7) to roughly a quarter of their height.
- **Accidentals use the natural accidental glyph.** `accidentalGeometry()` takes the sharp/flat/natural/double-sharp/double-flat glyph's own metrics, centres it on the notehead, and keeps a 0.18-staff-space gap. The previous `0.65 x 1.1` box was squashing `accidentalSharp` (0.996 x 2.792) and `accidentalFlat` (0.904 x 2.456).
- **Ledger lines follow the notehead.** `renderLedgerLines()` uses `item.bounds.width` plus `legerLineExtension` on each side, so a whole note's ledger line is as wide as its 1.688-staff-space head rather than the black head's 1.18.
- **Tests.** `test/notehead-shapes.test.mjs` measures the MusicXML shape mapping, the rendered glyph ids, the selected glyph's stem anchor, the MEI/MuseScore shape mapping, and the natural rest/accidental metrics and staff-line anchors. `test/musicxml.test.mjs` now asserts a supported `<notehead>` is retained and an unsupported one warns. The advanced-beaming fixture reports the dense 32nd-rest overlap as `GEOMETRY_COLLISION` rather than hiding it.

### Changed files

- `Website/Notation/Notation Engine/src/document/model.ts`
- `Website/Notation/Notation Engine/src/glyphs/smufl.ts`
- `Website/Notation/Notation Engine/src/music/percussion.ts`
- `Website/Notation/Notation Engine/src/geometry/primitives.ts`
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/src/import/musicxml.ts`
- `Website/Notation/Notation Engine/src/import/mei.ts`
- `Website/Notation/Notation Engine/src/import/musescore.ts`
- `Website/Notation/Notation Engine/test/notehead-shapes.test.mjs` (new)
- `Website/Notation/Notation Engine/test/musicxml.test.mjs`
- `Website/Notation/Notation Engine/test/phase-7-remaining.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 255 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 72-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

These bullets record the boundary at that point; the same-day extension section below closes the shape set, fill, microtonal accidental, accidental-column and spacing items.

- The bounded MusicXML notehead set is `normal`, `x`, `cross`, `diamond`, `triangle`, `square`. `slash`, `circle-x`, `inverted triangle`, `circled`, `slashed`, `rectangle`, `none` and other SMuFL noteheads are not in the bundled glyph set; they warn and keep the note.
- `<notehead filled="...">` and MEI `head.fill` are reported but not applied; the duration still decides fill.
- Microtonal accidentals still have no SMuFL glyph in the bundle; they warn and draw the text fallback.
- Accidental columns in dense chords remain a spacing limitation (each accidental is placed to the left of its notehead; overlapping columns are not yet redistributed).
- The horizontal spacing law is still linear in onset, so a measure that packs many short rests can report `GEOMETRY_COLLISION` even though each glyph is now the right size. The diagnostic is the honest outcome; a spacing law that reserves each glyph's width is separate work.
- Ties and slurs keep their computed geometry; only their stroke thickness comes from `engravingDefaults` (SMuFL defines no tie or slur glyph).


## 2026-12-06 — Note-shape boundary extensions: full bounded shapes, fill, microtones, columns, spacing

**Status:** Implemented and verified. This section closes the five boundaries recorded at the end of "Notehead, rest and accidental shapes read SMuFL metrics".

### Completed work

- **The bounded notehead set is now 14 shapes.** `NoteheadShapeName` adds `inverted-triangle`, `rectangle`, `slash`, `circle-x`, `circled`, `slashed`, `back-slashed`, `plus` and `none` to `normal`, `x`, `diamond`, `triangle` and `square`. `noteheadGlyphName()` maps each shape and fill to its own Bravura glyph: `noteheadSlashHorizontalEnds` / `noteheadSlashWhiteHalf` / `noteheadSlashWhiteWhole`, `noteheadCircleX` / `...Half` / `...Whole`, `noteheadTriangleDownBlack` / `...Half` / `...Whole`, `noteheadCircled...`, `noteheadSlashed...1` and `...2`, `noteheadPlus...`, and `noteheadSquareBlack` / `...White` for both `square` and `rectangle`. MusicXML `<notehead>` (`slash`, `circle-x`, `inverted triangle`, `circled`, `slashed`, `back slashed`, `plus`, `rectangle`, `none`) and MEI `head.shape` populate the new values; a value outside the set still emits `UNSUPPORTED_NOTEHEAD` / `UNSUPPORTED_MEI_NOTEHEAD` and keeps the note.
- **`none` draws no ink but keeps its metric.** SMuFL's `noteheadNull` has no bbox, so it is not in the pinned data; `noteheadMetrics()` and `stemForNotehead()` borrow `noteheadBlack`'s 1.18 x 1.0 box and anchors, and `renderNotehead()` returns only the ledger lines and grace slash. The event, stem and spacing stay metrically identical to a black head.
- **A file can override the duration-derived fill.** `NoteheadFill` (`solid` | `void`) is carried by `NoteEvent`, `ChordEvent` and `UnpitchedEvent`. MusicXML `<notehead filled="yes|no|true|false">` and MEI `head.fill="solid|void"` (also `black`/`white`) populate it; an invalid value emits `INVALID_NOTEHEAD_FILL` / `INVALID_MEI_HEAD_FILL`. `notehead()` and `unpitchedNotehead()` use the override first, then the duration. A hollow quarter draws `noteheadHalf`; a filled half draws `noteheadBlack`; a hollow x quarter draws `noteheadXHalf`.
- **Microtonal accidentals use the Stein/Zimmermann glyphs.** `accidentalGlyphName()` maps `0.5` -> `accidentalQuarterToneSharpStein`, `-0.5` -> `accidentalQuarterToneFlatStein`, `1.5` -> `accidentalThreeQuarterTonesSharpStein`, and `-1.5` -> `accidentalThreeQuarterTonesFlatZimmermann`, beside the existing sharp/flat/natural/double glyphs. The four glyphs were added to the pinned set (94 glyphs). A fractional alter outside that set still has no glyph and keeps the text fallback.
- **A chord's accidentals are packed into columns.** `assignAccidentalColumns()` sorts a chord's accidentals top-to-bottom, reuses a column only when the next accidental clears the column's previous bottom by 0.2 staff spaces, and packs the columns left of the leftmost notehead with a 0.18-staff-space gap. `engraveVoice()` calls it once per event, so a three-note chord with three sharps gets three non-overlapping columns instead of three accidentals on one x.
- **Horizontal spacing reserves each onset's glyph width.** `src/geometry/spacing.ts` computes one table per part and measure: each onset reserves the widest notehead/rest at that onset plus its accidental widths and a 0.35-staff-space gap, then the remaining measure width is distributed by onset. A measure that packs five 32nd rests now spaces them by the natural `rest32nd` width instead of an even 10 px step, so the advanced-beaming fixture has no `GEOMETRY_COLLISION`. The table is shared by every staff of a part, so a cross-staff beam's treble and bass members keep the same x. An overfull measure still reports `GEOMETRY_COLLISION` / `GEOMETRY_MEASURE_OVERFLOW`; the law is not a guarantee that any content fits.
- **Cross-staff beam levels move together.** The collision resolver used to run once per beam level and shift the same stems twice, so a shifted primary beam and its stems could separate by the secondary beam's shift. `connectCrossStaffBeams()` now records the primary beam's resolved shift per group and applies it to every level; only the primary level replaces the stems. The cross-staff fixture's stem and beam remain on one lane.
- **Tests.** `test/notehead-shapes.test.mjs` adds the extended shape/glyph map, the `none` no-ink case, the solid/void fill override, the four microtonal accidental glyphs and the three-column chord. `test/geometry.test.mjs` states the new spacing contract (the black head's 1.18 + 0.35 gap is reserved before the proportional share), `test/phase-7-remaining.test.mjs` expects no diagnostics for the dense 32nd-rest fixture, and `test/layout-render.test.mjs` keeps the cross-staff stem lane and the unresolved-collision diagnostic.

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 259 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 74-file private tarball preview
  bundle -> 337,134 bytes (under the 500,000-byte budget)
git diff --check -> pass
```

### Boundary

- The shape set is bounded to the 14 names above; `cluster`, `arrow`, `harmonic` and other SMuFL heads still warn and keep the note.
- Microtonal accidentals are bounded to the four Stein/Zimmermann glyphs at 0.5/-0.5/1.5/-1.5; other fractional alters fall back to text.
- `rectangle` shares the square glyphs; SMuFL has no rectangle notehead in the pinned set. `back-slashed` uses the second slashed variant (`...2`), the closest bundled shape.
- The spacing law is a minimum-width reservation plus a proportional share, not a full optical spacing engine: it does not stretch short-duration notes beyond their reserved width, and an overfull measure still diagnoses rather than overflowing silently.
- Ties and slurs keep their computed geometry; only their stroke thickness comes from `engravingDefaults`.

## 2026-12-06 — Note-shape boundary extensions, part 2: clusters, arrows, five-quarter tones, multi-dots, tapered ties/slurs

**Status:** Implemented and verified. This section continues the boundary extension above.

### Completed work

- **Cluster and arrow heads.** `NoteheadShapeName` adds `cluster`, `arrow-up` and `arrow-down` (17 bounded shapes). `noteheadGlyphName()` maps them to `noteheadClusterQuarter2nd` / `...Half2nd` / `...Whole2nd` and `noteheadLargeArrowUp/Down` `Black` / `Half` / `Whole`. MusicXML `<notehead>cluster</notehead>`, `<notehead>arrow up</notehead>`, `<notehead>arrow down</notehead>` and MEI `head.shape` populate them. MusicXML `<notehead>harmonic</notehead>` maps to the diamond head, which is the SMuFL shape the file means.
- **Five-quarter-tone accidentals.** `accidentalGlyphName()` adds `2.5` -> `accidentalFiveQuarterTonesSharpArrowUp` and `-2.5` -> `accidentalFiveQuarterTonesFlatArrowDown` beside the quarter/three-quarter Stein/Zimmermann set. The pinned glyph set is now 105 glyphs.
- **Every dotted duration draws its dots.** `dotCount()` replaces the old three-value `isDottedDuration()` check (which only recognised `3/8`, `3/16` and `3/32`). It finds the power-of-two base and the dot count from the duration, so a dotted quarter (`3/4`), a dotted half (`3/2`) and a double- or triple-dotted value now draw the right number of dots.
- **Multiple augmentation dots.** `dotsForEvent()` returns one dot per dot count, spaced by `radius * 2.2` to the right of the notehead. `engraveVoice()` pushes every dot; the public `dotForEvent()` keeps its one-dot return for compatibility, and `dotCount()` / `dotsForEvent()` are exported for hosts that need the full set.
- **Dot-aware spacing.** `eventWidth()` adds `dotCount(event) * (augmentationDot width + 0.18)` to the reserved width of a note, rest or unpitched head, so the next onset starts after the last dot instead of on top of it.
- **Ties and slurs are tapered lenses.** `renderTaperedLens()` draws a filled outer and inner quadratic curve. The endpoint and midpoint thicknesses come from `tieEndpointThickness` / `tieMidpointThickness` and `slurEndpointThickness` / `slurMidpointThickness`; the normal is oriented toward the control point so an above-staff slur and a below-staff tie both taper correctly. SMuFL has no tie or slur glyph, so the geometry stays computed, but its thickness now follows the font's midpoint values instead of a constant stroke.
- **Tests.** `test/notehead-shapes.test.mjs` adds the cluster/arrow/harmonic glyph map, the five-quarter-tone accidentals, the dotted-quarter spacing reservation and the double/triple-dot counts. `test/phase-5r-smufl-geometry.test.mjs` now asserts the filled two-curve lens and both thickness attributes.

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 263 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 74-file private tarball preview
  bundle -> 344,467 bytes (under the 500,000-byte budget)
git diff --check -> pass
```

### Boundary

- The shape set is bounded to 17 names; MusicXML shape-note values (`do`, `re`, `mi`, `fa`, `fa up`, `so`, `la`, `ti`) and any other SMuFL head still warn and keep the note.
- `harmonic` is drawn with the diamond head; SMuFL has no dedicated harmonic notehead in the pinned set. `rectangle` shares the square glyphs and `back-slashed` uses the second slashed variant.
- Microtonal accidentals are bounded to `0.5`, `-0.5`, `1.5`, `-1.5`, `2.5` and `-2.5`; other fractional alters fall back to text.
- `dotCount()` supports one to three dots over a power-of-two base; a duration outside that grid draws no dot.
- The spacing law reserves notehead/rest, dots and accidental widths plus a 0.35-staff-space gap; it is not a full optical spacing engine, and an overfull measure still diagnoses.
- Ties and slurs stay computed lenses (SMuFL defines no tie/slur glyph); only their thicknesses come from `engravingDefaults`.

## 2026-12-06 — Note-shape boundary extensions, part 3: shape notes, dotted rests, four dots, power-law spacing

**Status:** Implemented and verified. This section continues the part-2 boundary extension.

### Completed work

- **Shape-note values draw the bundled `noteShape...` glyphs.** `NoteheadShapeName` adds `shape-do`, `shape-re`, `shape-mi`, `shape-fa`, `shape-fa-up`, `shape-so`, `shape-la` and `shape-ti` (25 bounded shapes). MusicXML `<notehead>do|re|mi|fa|fa up|so|la|ti</notehead>` and MEI `head.shape` populate them. The mapping uses SMuFL's shape-note family: do -> `noteShapeIsoscelesTriangle`, re -> `noteShapeMoon`, mi -> `noteShapeDiamond`, fa -> `noteShapeTriangleRight`, fa up/ti -> `noteShapeTriangleUp`, so -> `noteShapeSquare`, la -> `noteShapeKeystone`. Filled heads use `...Black`; half/whole heads use `...White`.
- **Dotted rests draw dots.** The rest branch of `engraveVoice()` now calls `dotsForBounds()`, so a dotted quarter/half/whole rest gets the same augmentation dot as a note. `dotsForBounds()` is the shared builder; `dotsForEvent()` wraps it for a notehead, and both are exported.
- **Four dots.** `dotCount()` now recognises one to four dots over a power-of-two base (`31/64` is a quadruple-dotted quarter). `dotsForEvent()` / `dotsForBounds()` draw every dot.
- **Power-law horizontal spacing.** The proportional share is now `(onset / measureWholeNotes) ** 0.6` instead of the linear fraction, so a short onset at the start of a measure receives a super-linear share of the remaining width. The minimum-width reservation (notehead/rest + dots + accidentals + 0.35 gap) is unchanged, and the table is still shared across a part's staves. The beam distance bound widened from 5 to 8 staff spaces so the wider short-note gaps still beam.
- **Tests.** `test/notehead-shapes.test.mjs` adds the eight shape-note glyphs, the dotted-rest dot, and the quadruple-dot count. `test/geometry.test.mjs` pins the power-law x and asserts it is wider than a linear share; the meter-aware test now expects the `0.6` power.
- **Pinned glyphs.** The bounded set is 119 glyphs.

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 267 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 74-file private tarball preview
  bundle -> 349,237 bytes (under the 500,000-byte budget)
git diff --check -> pass
```

### Boundary

- Shape-note values use SMuFL's closest shape-note glyph; SMuFL has no exact `so`/`la` pair beyond square/keystone, and `ti` shares the up-triangle. A value outside the 25 names still warns.
- `rectangle` shares the square glyphs; `back-slashed` uses the second slashed variant; `harmonic` uses the diamond.
- Microtonal accidentals are bounded to `0.5`, `-0.5`, `1.5`, `-1.5`, `2.5` and `-2.5`; other fractional alters fall back to text.
- `dotCount()` supports one to four dots over a power-of-two base; a duration outside that grid draws no dot.
- The spacing law is a minimum-width reservation plus a `0.6` power share; it does not reserve a flag's right-side ink, and an overfull measure still diagnoses.
- Ties and slurs stay computed tapered lenses (SMuFL defines no tie/slur glyph); only their thicknesses come from `engravingDefaults`.
- A double-whole (breve) note still uses the whole-note head; the model has no breve duration yet.

## 2026-12-06 — Note-shape boundary extensions, part 4: double-whole (breve) heads and stem correctness

**Status:** Implemented and verified. This section continues the part-3 boundary extension.

### Completed work

- **Breve (double-whole) noteheads.** The parser already read `<type>breve</type>` (2/1) but the geometry treated every value >= 1 as a whole note, so a breve drew `noteheadWhole`. `notehead()` / `unpitchedNotehead()` now carry `doubleWhole` (value >= 2) and `whole` (value >= 1 and not double whole). `noteheadGlyphName()` takes a `doubleWhole` flag and maps the shape to its own glyph: `noteheadDoubleWhole`, `noteheadXDoubleWhole`, `noteheadDiamondDoubleWhole`, `noteheadTriangleUp/DownDoubleWhole`, `noteheadDoubleWholeSquare`, `noteheadSlashWhiteDoubleWhole`, `noteheadCircleXDoubleWhole`, `noteheadCircledDoubleWhole`, `noteheadSlashedDoubleWhole1/2`, `noteheadPlusDoubleWhole`, `noteheadClusterDoubleWhole2nd`, `noteheadLargeArrowUp/DownDoubleWhole`, and the `noteShape...DoubleWhole` family. The pinned set is now 144 glyphs.
- **Whole and double-whole notes draw no stem.** `stemForNotehead()` used to return a stem for every head (the whole-note path fell back to the box edge), so a whole note rendered with a stem. `engraveVoice()` now skips the stem for `head.whole` and `head.doubleWhole`, and pushes a `null` beam input; whole/breve notes are not beamed. A whole-note fixture now has zero stems.
- **Breve rests and dotted breves.** `restGlyphName()` now maps `>= 2` to `restDoubleWhole`, `>= 4` to `restLonga` and `>= 8` to `restMaxima`, so a breve rest no longer draws a whole rest. `dotCount()` extends its power-of-two base to 4/1, so a dotted breve (`3/1`) keeps its dot.
- **Unpitched heads use their shape metrics.** `unpitchedNotehead()` used the fixed black-head box for every shaped percussion head. It now resolves the mapped `noteheadShape` through `noteheadMetrics()`, so a diamond/x/square percussion head gets its own bBox and stem anchor. The `filled` / `whole` / `doubleWhole` flags are computed the same way as a pitched head.
- **Tests.** `test/notehead-shapes.test.mjs` adds a whole-note no-stem assertion, the breve `noteheadDoubleWhole` / `noteheadXDoubleWhole` / `noteShapeIsoscelesTriangleDoubleWhole` glyphs, and the diamond whole head.

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 269 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 74-file private tarball preview
  bundle -> 374,595 bytes (under the 500,000-byte budget)
git diff --check -> pass
```

### Boundary

- The double-whole family is bounded to the 25 shapes above; a shape with no `...DoubleWhole` glyph falls back to the normal double-whole head.
- Longa/maxima rests use `restLonga` / `restMaxima`; their noteheads still use the double-whole head because SMuFL has no standard longa notehead. The parser maps `breve` from MusicXML and `longa` from MuseScore.
- `rectangle` / `back-slashed` / `harmonic` approximations remain as before.
- Microtonal accidentals remain bounded to the six alter values.
- The spacing law does not reserve a flag's right-side ink.
- Ties and slurs stay computed tapered lenses.

## 2026-12-06 — Note-shape boundary extensions, part 5: longa and maxima

**Status:** Implemented and verified. This section continues the part-4 boundary extension.

### Completed work

- **Longa and maxima noteheads.** MusicXML `<type>long</type>` (4/1) and `<type>maxima</type>` (8/1) are now in `typeDurationValue()`. `NoteheadGeometry` carries `longa` (value >= 4) and `maxima` (value >= 8), with `doubleWhole` / `whole` restricted below them. `noteheadGlyphName()` maps a longa to `mensuralNoteheadLongaWhite` and a maxima to `mensuralNoteheadMaximaWhite`; the pinned set is 146 glyphs. Both draw no stem (the `engraveVoice()` skip covers them), and `dotsForEvent()` keeps one dot on a dotted longa (6/1).
- **Rests already covered.** `restGlyphName()` maps `>= 4` to `restLonga` and `>= 8` to `restMaxima`; `dotCount()` now accepts a base up to 8/1 (log2 3), so a dotted maxima (12/1) also keeps its dot.
- **MusicXML `cross` is the plus head, not an x.** The old map sent both `cross` and `x` to the diagonal x head. `cross` is a plus-shaped cross, so MusicXML and MEI now map it to `plus`; `x` stays the diagonal head. A half `cross` draws `noteheadPlusHalf`, a half `x` draws `noteheadXHalf`.
- **An unsupported fractional alter keeps the note and names the alter.** `renderAccidental()` now falls back to the alter's own text (`+0.25`, `-0.25`) instead of `?`, beside the `SVG_MISSING_GLYPH` warning, so a file with an alter outside the six simple SMuFL fractions still shows what it asked for.
- **Flag ink is verified clear of the next onset.** An isolated 16th note followed by a quarter note keeps its flag left of the next notehead under the `0.6` power-law gap; no extra flag reservation is needed in the tested short-note cases.
- **Tests.** `test/notehead-shapes.test.mjs` adds the MusicXML long, the raw maxima, the dotted longa, the text accidental fallback and the flag gap.

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 273 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 74-file private tarball preview
  bundle -> 376,106 bytes (under the 500,000-byte budget)
git diff --check -> pass
```

### Boundary

- The shape set is 25 names; `other` and any unknown head warn. `cross` is the plus head and `x` is the diagonal head.
- Shape-note values use SMuFL's canonical shape-note family: do/fa/ti are triangles, so/la are square/keystone, re is a moon and mi is a diamond. This is the shape-note system's own repetition, not a missing glyph.
- `rectangle` shares the square glyphs; `back-slashed` uses the second slashed variant; `harmonic` uses the diamond.
- Microtonal accidentals are bounded to `0.5`, `-0.5`, `1.5`, `-1.5`, `2.5`, `-2.5`; other fractional alters keep the note and render their alter as text because SMuFL has no simple glyph for them.
- The spacing law is a minimum-width reservation plus a `0.6` power share; the flag ink is verified clear in the tested short-note cases, and an overfull measure still diagnoses.
- Ties and slurs stay computed tapered lenses (SMuFL defines no tie/slur glyph); only their thicknesses come from `engravingDefaults`.

## 2026-12-06 — Bravura-primary glyph audit: dynamics, hairpins and grace slash

**Status:** Implemented and verified. This section re-reads the completed phases with one rule: every musical symbol the engine draws must be a pinned Bravura (SMuFL) glyph unless SMuFL defines no glyph for it.

### Audit findings

Three symbols were not using Bravura and are now fixed:

- **Dynamics were text.** `<dynamics><p/></dynamics>` and friends rendered as a text run. `dynamicGlyphName()` now maps the MusicXML dynamic values to `dynamicPiano` … `dynamicFFFFFF`, `dynamicMezzo`, `dynamicMP`, `dynamicMF`, the sforzando/sforzato family, `dynamicRinforzando`, `dynamicPF`, `dynamicFortePiano`, `dynamicNiente` and `dynamicZ`. `MarkGeometry` now carries `directionKind`, so the renderer can tell a dynamic from a text direction; an `other-dynamics` value with no glyph still falls back to text.
- **Hairpins were two stroked lines.** `dynamicCrescendoHairpin` / `dynamicDiminuendoHairpin` are closed filled wedges in Bravura; `renderHairpin` now places that glyph in the span's bounds. The collision-aware `hairpinMark` geometry is unchanged.
- **The grace slash was a hand-drawn line.** `graceNoteSlashStemUp` / `graceNoteSlashStemDown` are now placed from the grace flag's `graceNoteSlashSW`/`NE` (up) or `NW`/`SE` (down) anchors, so the slash crosses the grace note exactly as the font intends. The old primitive line remains only as a fallback when the flag has no slash anchors.

### Glyph coverage guard

`test/glyph-coverage.test.mjs` enumerates every glyph name the mapping functions can produce — 25 notehead shapes × fill/whole/double-whole/longa/maxima, every rest, the six microtonal accidentals, the clefs, the articulations, the flags, the time-signature digits, the dynamic values, segno/coda, snap-pizzicato, the two grace slashes, the two hairpins and the augmentation dot — and fails if any name is outside the pinned Bravura table. `noteheadNull` is the single intentional exception: SMuFL gives it no bbox, and the renderer draws no ink for it.

### Verification evidence

```text
npm run verify -> pass
  format:check -> pass
  bravura:check -> pass; 5 pinned files verified
  tests -> 284 passed, 0 failed, 0 skipped, 0 TODO
  release:check -> pass; 74-file private tarball preview
  bundle -> 488,354 bytes (under the 500,000-byte budget)
pinned glyphs -> 224
git diff --check -> pass
```

### What is still not a glyph, and why

- **Ties, slurs, beams, stems, ledger lines, staff lines and barlines** are geometric by nature; SMuFL defines no glyph for a beam or a staff line, and the engine draws them from the engraving-default thicknesses.
- **Open-string** has no SMuFL glyph; the renderer draws the conventional circle (documented at the call site).
- **Tempo, lyrics, chord symbols and plain words** are text, not glyphs; only the dynamic and the navigation marks have SMuFL equivalents.
- **Common/cut time and metronome beat-unit notes** are not modelled yet: `<time symbol="common">` is parsed as 4/4 and a tempo direction carries only its number, so the renderer has no symbol to draw. `timeSigCommon`/`timeSigCutCommon` and the `metNote*` family are the glyphs to use once the model carries those values.
- **Fermatas, ornaments, pedals, ottava and tuplet numbers** are parsed or timed but not yet rendered; when they are added they must use `fermataAbove/Below`, the `ornament*` family, `keyboardPedal*`, `ottava*` and `tuplet0`–`tuplet9`. **Repeat barlines and repeat dots** are modelled but not yet drawn; `repeatLeft`/`repeatRight`/`repeatDot` are the glyphs to use.

## 2026-12-06 — Bounded public diagnostic summary contract

**Status:** Implemented and verified as a host-facing aggregation layer for import/export results. The full diagnostics array remains authoritative and unchanged.

### Completed work

Public `MusicImportResult` and `MusicExportResult` now include `diagnosticSummary`, containing total, error and warning counts, source-location coverage, truncation state, per-code counts, and stable categories (`unsupported`, `invalid`, `limit`, `geometry`, and `other`). Success, recovery, unsupported-format, malformed-input, and export-failure paths all populate the summary from the exact diagnostics array returned alongside it.

MIDI-prefixed malformed-input diagnostics are classified as `invalid`, while limit/truncation precedence remains unchanged. This preserves deterministic aggregation for the new adapter without weakening the existing diagnostic contract or hiding source-located details. Focused tests verify clean MusicXML import/export summaries, unsupported import/export failures, MIDI malformed-input grouping, and equality between summary totals and the retained diagnostics array.

### Changed files

- `Website/Notation/Notation Engine/src/diagnostics.ts`
- `Website/Notation/Notation Engine/src/formats/contracts.ts`
- `Website/Notation/Notation Engine/src/formats/api.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Notation/Notation Engine/README.md`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)

### Verification evidence

```text
npm run build -> pass; canonical browser runtime synchronized
node --test test/formats-foundation.test.mjs test/model.test.mjs -> pass; 31 passed, 0 failed, 0 TODO
npm run verify -> pass; 223 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 59-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

This slice does not alter parser recovery, diagnostic severities, or the full diagnostics array. It does not add UI behavior or a second Drum Preview parser. Future compatibility work remains responsible for field-specific loss policy and actual preview-fixture acceptance.


## 2026-12-06 — MIDI tempo-map preservation at measure boundaries

**Status:** Implemented and verified as the next bounded MIDI event-timing slice.

### Completed work

- Applies the latest parsed tempo at each bounded 4/4 measure boundary instead of retaining only the first tempo for the whole document.
- Emits deterministic `MIDI_TEMPO_CHANGE_MID_MEASURE` warnings when a tempo event falls inside a measure, while retaining the document and note timing.
- Keeps multi-measure MIDI voices structurally valid with deterministic measure-scoped voice IDs.
- Added a hand-authored format-0 regression covering a tempo change at the next measure boundary, mid-measure tempo diagnostics, exact note onset, clean diagnostics, and existing malformed-input behavior.

### Changed files

- `Website/Notation/Notation Engine/src/import/midi.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass; 224 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 59-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

Tempo remains represented at measure level in the bounded 4/4 MIDI importer; mid-measure tempo changes are diagnosed rather than represented as exact intra-measure tempo automation. MIDI percussion mapping, controllers, program/instrument semantics, arbitrary quantization, polyphonic voice reconstruction, cross-measure note splitting, export, lyrics, page engraving, and playback scheduling remain separate slices.


## 2026-12-06 — Bounded MIDI channel-10 percussion import

**Status:** Implemented and verified for the owned General MIDI channel-10 drum-note subset.

### Completed work

- Maps supported channel-10 note numbers to canonical `unpitched` events with percussion clef, no-tonal-key semantics, deterministic instrument declarations, and exact measure-relative timing.
- Covers owned mappings for kick, snare, closed/open hi-hat, toms, crash/ride cymbals, tambourine, cowbell, and triangle.
- Emits deterministic `UNSUPPORTED_MIDI_PERCUSSION_NOTE` warnings for channel-10 note numbers outside the bounded mapping while retaining supported events and the recovered document.
- Added a hand-authored format-0 regression covering percussion part metadata, instrument references, display positions, supported events, and unknown-note diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/import/midi.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass; 225 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 59-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

This slice does not infer every General MIDI drum key, preserve velocity as a canonical field, model sustain/controllers/program changes, or export MIDI. Unsupported drum notes remain explicitly diagnosed; MIDI program/instrument metadata, controller policy, quantization, export, and other format slices remain separate work.


## 2026-12-06 — Bounded MIDI track-name preservation

**Status:** Implemented and verified for MIDI Track Name meta events in the bounded event-timing importer.

### Completed work

- Reads UTF-8 MIDI Track Name (`0x03`) meta events and applies the first valid name associated with each recovered channel.
- Preserves the name as both the canonical part name and staff name, with deterministic channel-order behavior across format 0/1 tracks.
- Ignores invalid UTF-8 track names with a stable `MIDI_TRACK_NAME_INVALID` warning rather than failing note recovery.
- Added a hand-authored format-0 regression covering exact part/staff naming and clean diagnostics.

### Changed files

- `Website/Notation/Notation Engine/src/import/midi.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass; 226 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 59-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

This slice does not model MIDI program changes, controllers, velocity as canonical notation data, arbitrary text encodings beyond valid UTF-8, or export. If several tracks name the same channel, the first valid name in deterministic track order wins; remaining MIDI metadata stays explicitly bounded or diagnosed.


## 2026-12-06 — Deterministic MIDI overlapping-note diagnostics

**Status:** Implemented and verified for repeated same-channel, same-pitch note-on events.

### Completed work

- Detects a second note-on while the same channel/pitch is still open and emits a deterministic `MIDI_OVERLAPPING_NOTE` warning.
- Closes the earlier note at the new note-on tick when it has positive duration, preserving both recoverable note events instead of silently overwriting the earlier event.
- Discards only zero-length overlap recovery candidates, preventing invalid score durations while retaining the newest open note for the following note-off.
- Added a hand-authored format-0 regression covering warning count, exact rational onset positions, and positive recovered durations.

### Changed files

- `Website/Notation/Notation Engine/src/import/midi.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass; 227 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 59-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

This is bounded note-on/note-off recovery only; it does not implement sustain-pedal/controller semantics, polyphonic voice inference, arbitrary quantization, or MIDI export. Overlap handling remains event-timing recovery and does not claim editorial voice or engraving intent.


## 2026-12-06 — Deterministic diagnostics for unsupported MIDI meta events

**Status:** Implemented and verified for unsupported Standard MIDI File meta-event reporting.

### Completed work

- Retains supported Track Name, Set Tempo, and End-of-Track handling while emitting `MIDI_META_UNSUPPORTED` warnings for other meta-event types.
- Skips unsupported metadata safely without dropping recovered notes or invalidating the canonical document.
- Includes the stable meta-event type and track number in the warning message for deterministic troubleshooting.
- Added a hand-authored format-0 regression proving that an unsupported text meta event produces one warning while the valid note remains available.

### Changed files

- `Website/Notation/Notation Engine/src/import/midi.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run verify -> pass; 228 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 59-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

Unsupported MIDI meta events are diagnosed but not mapped into score semantics. This slice does not add MIDI controllers, sustain policy, program/instrument mapping, arbitrary quantization, SMPTE timing, or MIDI export; those remain separate bounded work.

## 2026-12-06 — Bounded deterministic MIDI event export

**Status:** Implemented and verified for the declared MIDI event/timing export subset.

### Completed work

- Added `exportMidi()` with deterministic SMF format 0 for one part and format 1 for multiple parts, using PPQ 480 and one track per part.
- Emits stable Track Name meta events, the first measure-level tempo event, pitched note/chord note-on/note-off events, and deterministic note-off-before-note-on ordering at equal ticks.
- Routes percussion parts and percussion-clef parts to MIDI channel 10 using the owned General MIDI mappings shared by the importer.
- Added public `exportMusic(document, "midi")` routing, `MidiExportResult` public export, and registry capability metadata with `event-timing` fidelity and explicit known losses.
- Emits stable diagnostics for additional staves, non-4/4 meter approximation, and unsupported percussion IDs; the public export result converts these diagnostics into a loss report.
- Added deterministic-byte, SMF header/track structure, track-name/tempo, pitched timing round-trip, channel-10 percussion, and additional-staff loss-report acceptance tests.

### Changed files

- `Website/Notation/Notation Engine/src/export/midi.ts`
- `Website/Notation/Notation Engine/src/formats/api.ts`
- `Website/Notation/Notation Engine/src/formats/registry.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/test/formats-foundation.test.mjs`
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run typecheck -> pass
npm run build -> pass; canonical browser runtime synchronized
node --test test/formats-foundation.test.mjs -> 19 passed, 0 failed, 0 skipped, 0 TODO
npm run verify -> pass; 232 tests passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 61-file private tarball preview
git diff --check -> pass
```

### Boundary and next step

This slice exports event/timing data only. It does not preserve exact voices, controllers, programs, velocity as a canonical field, sustain, arbitrary tempo automation, cross-measure note splitting, non-4/4 semantics without approximation, lyrics, beams, page engraving, or editorial layout. Unsupported content remains observable through deterministic diagnostics and loss reports. The next format slice remains deferred until this commit is pushed and the user authorizes continuation.

## 2026-12-06 — Phase 5R bounded slice: SMuFL + Bravura glyph source, owned catalog removed

**Status:** Implemented and verified for the bounded glyph-source migration. This is a Phase 5R slice, not a whole-phase completion claim.

### Pre-phase decisions (Section 4.6), recorded before implementation

1. **Pinned version.** Bravura 1.482 (`redist/otf/Bravura.otf`, `redist/Bravura.json`) and the SMuFL `glyphnames.json` metadata. Every file's SHA-256 is recorded in `third_party/bravura/SOURCE.md` and re-checked by `npm run bravura:check`.
2. **Build tool.** `opentype.js@1.3.4` (MIT), a development-time dependency only. `tools/convert-bravura.mjs` reads the pinned files and writes `src/glyphs/bravura-data.ts`; `tools/bravura-check.mjs` re-runs the conversion during `npm run verify` and fails if the committed module differs or a checksum does not match. The shipped engine imports no font package and performs no runtime font parsing.
3. **Text font policy.** Lyrics, titles, chord-symbol text and other prose keep the SVG renderer's existing text fallback (`M Sharing Text, sans-serif`). SMuFL covers music symbols only; this slice does not add a bundled text font.
4. **Browser ESM mirror size budget.** 500,000 bytes for `Website/Web/Web/notation-engine.js`. Measured after the MEI/ABC import pass: 312,769 bytes with the browser bundle minified (the unminified bundle was 529,146 bytes, so the build now sets `minify: true` and `charset: "utf8"` to stay inside the budget). The earlier unminified completion-pass size was 476,798 bytes.
5. **Subsetting.** The conversion stores only the 67 glyph outlines the engine draws, not the whole font. The outlines are used unmodified (the conversion only changes units and serializes the path); the OFL 1.1 license text and the Reserved Font Name notice are committed with the pinned files, and the engine ships SVG path data rather than a font.

### Completed work

- Removed the M Sharing-owned glyph catalog (`src/render/glyphs.ts`): no `m-sharing-original` provenance, no owned glyph metrics, no `GLYPH_CATALOG_VERSION`.
- Added one glyph-access module, `src/render/smufl.ts`, keyed by SMuFL glyph names. It exposes the pinned outline data, glyph metrics in staff spaces, and the engine-to-SMuFL name mappings (`noteheadGlyphName`, `restGlyphName`, `accidentalGlyphName`, `clefGlyphName`, `articulationGlyphName`, `flagGlyphName`, `timeSignatureDigitGlyphName`).
- Rewrote the SVG renderer to draw Bravura outlines for noteheads, rests, accidentals, augmentation dots, flags, clefs, key signatures, time-signature digits, articulations, navigation marks and snap-pizzicato. Clefs are anchored at their SMuFL reference origin; other glyphs are scaled into the engine's existing geometry boxes.
- Structural drawing (staff lines, ledger lines, stems, beams, ties, slurs, hairpins, open string) is now marked `data-primitive`; only real font glyphs carry `data-glyph-id`, and every such id is a SMuFL name.
- The score element reports `data-glyph-font="Bravura" data-glyph-font-version="1.482"`.
- Remapped the tests that asserted owned glyph names to SMuFL names, and replaced the owned-catalog test with a check that every drawn glyph resolves to a pinned SMuFL name with positive Bravura metrics.
- Repaired `tools/release-check.mjs` for npm 12, whose `npm pack --json` now returns an object keyed by package name instead of an array. Without this the pre-existing `npm run verify` gate failed at `release:check`.

### Changed files

- `Website/Notation/Notation Engine/src/render/glyphs.ts` (deleted)
- `Website/Notation/Notation Engine/src/render/bravura-glyphs.ts` (generated, committed)
- `Website/Notation/Notation Engine/src/render/smufl.ts` (new)
- `Website/Notation/Notation Engine/src/render/svg.ts`
- `Website/Notation/Notation Engine/src/index.ts`
- `Website/Notation/Notation Engine/tools/convert-bravura.mjs` (new)
- `Website/Notation/Notation Engine/tools/bravura-check.mjs` (new)
- `Website/Notation/Notation Engine/tools/release-check.mjs`
- `Website/Notation/Notation Engine/package.json`, `package-lock.json` (`opentype.js` dev dependency, `bravura:generate` / `bravura:check`, `verify` wiring)
- `Website/Notation/Notation Engine/third_party/bravura/` (Bravura.otf, Bravura.json, glyphnames.json, OFL.txt, FONTLOG.txt, SOURCE.md)
- `Website/Notation/Notation Engine/test/svg.test.mjs` and the Phase 7 test files whose glyph ids were remapped
- `Website/Web/Web/notation-engine.js` (generated by the Engine build)
- `Website/Notation/Notation Doc/DOC.md`

### Verification evidence

```text
npm run typecheck -> pass
npm run format:check -> pass
npm run bravura:check -> pass; 5 pinned files verified, generated glyph data matches a fresh conversion
npm run build -> pass; canonical browser runtime synchronized
node --test test/*.test.mjs -> 234 passed, 0 failed, 0 skipped, 0 TODO
npm run release:check -> pass; 63-file private tarball preview
npm run verify -> pass
```

### Boundary and next step

- At this point the engine's geometry constants (`NOTEHEAD_WIDTH`/`NOTEHEAD_HEIGHT` and related) were still engine-owned numbers, with Bravura outlines scaled into those boxes. The next section (2026-12-06, slice 2) re-derives them from SMuFL metrics and adopts `engravingDefaults`.
- Time-signature digits are drawn from SMuFL `timeSig0`–`timeSig9`; multi-digit numerators/denominators are stacked per digit.
- SMuFL defines no open-string glyph, so the open-string technique remains a drawn circle (`data-primitive="open-string"`) rather than a font glyph.
- The Drum Studio Preview parity check and a visual regression pass over the three video aspect ratios still need to run against this output; they are not part of the Node-only `npm run verify` gate.
- Phase 5R is not complete as a phase: the Preview parity evidence and the remaining Phase 7 fixture checks remain; the geometry re-derivation landed in slice 2 below.

## 2026-12-06 — Phase 5R slice 2: engraving geometry re-derived from SMuFL metadata

The first Phase 5R slice replaced the owned glyph catalog with Bravura outlines but left the engine's geometry constants in place. This slice removes them.

- **One glyph-access module outside the renderer.** The generated data and access API moved from `src/render/` to `src/glyphs/`: `bravura-data.ts` (generated) and `smufl.ts` (metrics, anchors, name mappings, placement). Geometry now reads glyph metrics without importing the renderer; the only remaining edge is the type-only `Rect` import, which is erased.
- **The generated data now carries the rest of Bravura's metadata.** `tools/convert-bravura.mjs` emits `SMUFL_ENGRAVING_DEFAULTS` (every numeric `engravingDefaults` entry) and `SMUFL_ANCHORS` (the `glyphsWithAnchors` records for the bounded glyph set), and `tools/bravura-check.mjs` still verifies the module against a fresh conversion.
- **Owned geometry constants are gone.** `NOTEHEAD_WIDTH` / `NOTEHEAD_HEIGHT` are `noteheadBlack`'s own bounds (1.18 × 1.0 staff spaces, replacing 1.25 × 0.85), and `STEM_WIDTH` is `engravingDefaults.stemThickness` (0.12). No `1.25` / `0.85` literal remains in `src/`.
- **Stems attach at SMuFL anchors.** `stemForNotehead` reads `stemUpSE` / `stemDownNW` from the notehead's glyph (x and y), scales them for the 0.62 grace-notehead, and falls back to the box edge only for a glyph without an anchor (whole notes, which carry no stem). For `noteheadBlack` the up-stem now sits at x = 1.18 staff spaces (the notehead's right edge) instead of 1.18 − stem width.
- **Engraving thicknesses come from `engravingDefaults`.** Beam thickness is `beamThickness` (0.5, replacing 0.35); staff-line and stem strokes are `staffLineThickness` / `stemThickness`; ledger lines use `legerLineThickness` and `legerLineExtension` (length 1.18 + 2 × 0.4 = 1.98 staff spaces, replacing 1.6); ties and slurs stroke at `tieEndpointThickness` / `slurEndpointThickness`; the augmentation dot is `augmentationDot`'s own 0.4-staff-space box; flags take the flag glyph's own bounds instead of a hand-built box.
- **`NoteheadGeometry` states what the renderer needs.** It now carries `whole` and `staffSpace`. This replaces the renderer's aspect-ratio guess for a whole note (which would have failed at 1.18 / 1.0) and the `bounds.height / 0.85` staff-space recovery.
- **Fixture change, and why.** The cross-staff unresolved-collision case moved its obstacle from G4 to F4 (onset 1/16 to 1/10). With the stem at the SMuFL anchor the routed stem clears a G4 notehead by one 0.5-staff-space lane, so the resolver now succeeds; F4 reaches high enough that no vertical shift clears it while preserving stem direction, which is the case the diagnostic exists for. The test still asserts the stable `GEOMETRY_CROSS_STAFF_BEAM_COLLISION` code and the original beam geometry.
- **New evidence.** `test/phase-5r-smufl-geometry.test.mjs` asserts the constants against `smuflGlyphMetrics` / `SMUFL_ENGRAVING_DEFAULTS`, every stem's start against its notehead's SMuFL anchor, beam height, staff-line stroke width, ledger-line length, dot width, and tie/slur stroke widths. `npm run verify` is green: 236 tests, 67-file release, 5 pinned Bravura files.

### Boundary of this slice

SMuFL defines no tie or slur anchors and no open-string glyph, so tie/slur geometry stays computed (only their thickness comes from `engravingDefaults`) and the open string stays a drawn circle. Rest boxes and articulation/mark boxes remain engine placement boxes into which the glyph is scaled; the engine still draws one beam line per group rather than secondary beam lines. The Drum Studio Preview browser acceptance run (PLAN Phase 7 / 5R item 6) still has to be repeated in the Web app; this repository's engine tests cover the same rendering code, but no browser harness for that preview lives here.

## 2026-12-06 — Phase 5R completion pass: fixture coverage, offline guard, mirror parity, TAB clef

- **TAB clef resolves.** The standard SVG renderer now maps a `TAB` clef to SMuFL `6stringTabClef` (or `4stringTabClef` when the staff's tuning has four strings), threading the staff's string count through `renderStaff` → `renderMeasure` → `renderMeasureHeader` and through `boundsIncludingClefs`. The linked-tablature fixture previously emitted `SVG_MISSING_GLYPH` for `TAB`; it now renders with no diagnostics. The two clefs were added to the bounded glyph set (69 glyphs).
- **Every accepted fixture resolves.** `test/phase-5r-fixtures.test.mjs` parses and renders all 24 MusicXML fixtures plus the compressed `.mxl` fixture, asserts no `SVG_MISSING_GLYPH`, asserts every drawn `data-glyph-id` is in the pinned `SMUFL_GLYPH_DATA` with positive metrics, and runs the shared `assertSvgBoundsEncloseAllMetadata` viewBox check. The helper moved to `test/svg-bounds.mjs` so both tests use one copy.
- **Canonical browser bundle.** `npm run build` writes `dist/notation-engine.js` inside the engine package and publishes a byte-identical copy to `Website/Web/Web/notation-engine.js`. The Web copy is the only notation file outside the package and is required because `wrangler.jsonc` serves only `Website/Web/Web/`; it follows the same published-copy pattern as `writer-entry-chooser.js`. `test/web-runtime.test.mjs` asserts the two files are byte-identical.
- **Offline and size guards.** `test/phase-5r-offline.test.mjs` scans every `src/**/*.ts`, the canonical bundle, the published Web copy, `notation-preview.js`, and `notation-editor.js` for `@font-face`, Google Fonts, CDN URLs, remote font/metadata URLs, `new FontFace`, `document.fonts`, and `XMLHttpRequest`; it also rejects runtime `opentype`/`fs` imports and asserts the mirror is ≤ 500,000 bytes (measured 312,769 with the minified bundle) and contains `SMUFL_GLYPH_DATA` / `BRAVURA_VERSION`.
- **Mirror parity is measured, not assumed.** `test/phase-5r-mirror-parity.test.mjs` copies the published ESM mirror to a temporary `.mjs`, imports it in Node, and asserts its `BRAVURA_VERSION`, `SMUFL_FONT_NAME`, glyph-name set, diagnostics, and rendered SVG are byte-identical to `dist/index.js` for the geometry fixture and the linked-tablature MusicXML fixture.
- **Tie/slur anchoring.** The geometry test now asserts a tie's and slur's endpoints sit on the from/to notehead boxes and carry the staff space used for their `engravingDefaults` thickness.
- **Owned-glyph wording.** The last test name and source comment that mentioned an "owned glyph" were reworded; historical DOC sections keep the term as history.
- **Verify.** `npm run verify` is green with the new tests; the release check includes the new test files.
- **Boundary.** SMuFL has no tie/slur anchors or open-string glyph, so tie/slur geometry stays computed and the open string stays a drawn circle. Rest and mark boxes remain engine placement boxes; secondary beam levels remain Phase 7 breadth; the standard SVG renderer keeps its five-line staff geometry while the dedicated tablature renderer owns the six-string display. The Drum Studio Preview browser acceptance run still has no harness in this repository; the mirror parity test is the available evidence that the published engine output matches the canonical build.

**Phase status (2026-12-06):** Phase 5R is complete for the engine/package scope. The earlier "not complete as a phase" note referred to the Preview parity and the remaining Phase 7 fixture checks; this completion pass added `test/phase-5r-fixtures.test.mjs` (all accepted fixtures resolve), `test/phase-5r-mirror-parity.test.mjs` (the published mirror is byte-identical), and `test/web-runtime.test.mjs` (the canonical bundle and the Web copy are byte-identical). The Web Preview browser acceptance remains a Section 3.1 consumer item because no browser harness lives in this repository. The owned glyph catalog and `src/render/glyphs.ts` are gone.

## 2026-12-06 — Remaining glyph coverage: fermatas, ornaments, metronome, tuplets, repeats, pedals, ottava, common/cut time

**Status:** Implemented and verified for the bounded subset described below. This closes the Section 9.1 items that have a SMuFL glyph; the remaining boundaries are listed at the end.

### What changed

- **Common/cut time.** `Meter.symbol` carries MusicXML `<time symbol="common|cut">`; the parser defaults the numeric meter when beats/beat-type are omitted; the writer round-trips the attribute; the renderer draws `timeSigCommon` / `timeSigCutCommon`.
- **Fermatas.** `<fermata type="..." placement="...">` is parsed into `fermatas` on note/chord/unpitched/rest events. Normal, angled, square, double-angled and double-square map to the `fermata*Above/Below` glyph family; double-dot, half-curve and curlew use the normal glyph. The writer emits the same element.
- **Ornaments.** `<ornaments>` is parsed into ten semantic names (trill, mordent, inverted-mordent, turn, inverted-turn, delayed-turn, delayed-inverted-turn, vertical-turn, shake, haydn). The renderer uses `ornamentTrill`, `ornamentMordent`, `ornamentShortTrill`, `ornamentTurn`, `ornamentTurnInverted`, `ornamentTurnSlash`, `ornamentShake3` and `ornamentHaydn`; delayed turns are offset to the right. The writer round-trips the child names. Wavy-line and tremolo remain unsupported.
- **Metronome beat unit.** `beat-unit` and `beat-unit-dot` are parsed into the tempo direction. The renderer draws `metNote*` plus `augmentationDot` and the `= N` text; the writer emits the same metronome elements.
- **Tuplet numbers/brackets.** A per-voice group of consecutive events that carry the same tuplet ratio gets a bracket and `tuplet0`–`tuplet9` number. Events that only carry `<time-modification>` are not yet grouped; that propagation remains partial.
- **Repeat barlines/dots.** The renderer draws a normal barline at every measure end, and a thick/thin repeat barline with two `repeatDot` glyphs for forward/backward repeats. The parser and writer already carried `barline.repeat`.
- **Pedals.** `<pedal type="start|stop|change|continue">` becomes a direction mark; the renderer uses `keyboardPedalPed`, `keyboardPedalUp` and `keyboardPedalHalf`. The dashed continuation line and onset placement remain partial.
- **Ottava.** `<octave-shift type="up|down" size="8">` becomes an `ottava` direction; the renderer uses `ottavaAlta` / `ottavaBassa`. Sizes 15 and 22 have no SMuFL glyph and are diagnosed as unsupported.
- **Notation Editor.** The browser bundle was rebuilt and published to `Website/Web/Web/notation-engine.js`; `notation-editor.js` imports it with `?v=2026-12-06` and the HTML script tag is keyed the same way. `test/remaining-glyphs.test.mjs` exercises the editor's `layoutScore` + `renderScoreLayoutSvg` path and finds the new glyphs.

### Verification

```text
npm run verify -> pass
node --test test/*.test.mjs -> 284 passed, 0 failed
pinned glyphs -> 224
bundle -> 488,354 bytes (under the 500,000-byte budget)
```

### Boundary

The items this section listed as remaining were implemented in the boundary follow-up section below. The current partials are listed there and in PLAN.md Section 9.1. Geometry-only marks (ties, slurs, beams, stems, staff/ledger lines, barlines) and text (tempo numbers, lyrics, chord symbols, titles, plain words) stay documented exceptions.

## 2026-12-06 — Boundary follow-ups: wavy-line, tremolo, 15/22 ottava, pedal offsets/spans, endings/navigation, time-modification

**Status:** Implemented for the bounded subset below; the remaining partials are listed at the end.

### What changed

- **Time-modification.** `<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>` now supplies the tuplet ratio when `<notations><tuplet>` is absent. Every note in the group carries the ratio, so the tuplet bracket and number group correctly.
- **Tremolo.** `<tremolo type="single|start|stop">1..5</tremolo>` is parsed into a `tremolo` field and drawn with `tremolo1`–`tremolo5`. The writer round-trips the element.
- **Wavy-line.** `<wavy-line type="start|stop|continue">` is parsed into `wavyLine`; the renderer tiles `wiggleTrill` from the start event to the stop event (or a short span when no stop is present). The writer emits the child inside `<ornaments>`.
- **15/22 ottava.** Sizes 15 and 22 are accepted and drawn with the documented text fallback (`15ma`/`15mb`, `22ma`/`22mb`) because SMuFL has no 15/22 glyph; the writer keeps the `size` attribute.
- **Pedal offsets and spans.** `<direction><offset>N</offset>` is parsed into `DirectionMark.onsetPosition`; every direction is placed at its onset instead of the measure start. Pedal start/stop pairs in one measure get a dashed `pedal-line` span. The writer still emits the pedal glyph elements.
- **Repeat endings and navigation.** A barline ending start/stop gets a bracket and the ending number; `D.C.`, `D.S.`, `Fine` and `To Coda` controls are drawn as text marks. The existing `navigation.test.mjs` traversal and round-trip tests remain green.
- **Editor.** The browser bundle was rebuilt and published; `notation-editor.js` and `notation-editor.html` use `?v=2026-12-06b` so a browser that cached the previous bundle fetches the new one.

### Verification

```text
npm run verify -> pass
node --test test/*.test.mjs -> 290 passed, 0 failed
pinned glyphs -> 230
bundle -> 497,854 bytes (under the 500,000-byte budget; 2,146 bytes remain)
```

### Boundary

- Pedal spans are paired within one measure; a start in one measure and a stop in another draw the glyphs but no connecting line.
- Wavy-line spans are paired within one voice and one measure; a span that crosses a barline is not carried.
- Tremolo `start`/`stop` pairs are drawn as individual marks, not as one multi-note span.
- Ending brackets are drawn per measure and are contiguous across adjacent measures; there is no single multi-measure ending-span object.
- Navigation control text is drawn only when the measure has at least one event, so an empty measure cannot overflow its allocated width.
- 15/22 ottava stays a text fallback by design because SMuFL has no 15/22 glyph.
