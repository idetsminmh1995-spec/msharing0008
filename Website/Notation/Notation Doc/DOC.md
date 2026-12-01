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
